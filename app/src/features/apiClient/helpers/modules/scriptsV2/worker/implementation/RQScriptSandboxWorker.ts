import { RQWorker } from "../interface/RQWorker";
import {
  ScriptExecutionError,
  ScriptPendingWorkFlushingError,
  ScriptWorkload,
  WorkErrorType,
  WorkResult,
  WorkResultType,
} from "../../workloadManager/workLoadTypes";

type SandboxMessage =
  | { type: "callback"; requestId: number; state: any }
  | { type: "result"; requestId: number; artifacts: { testResults: any[] } }
  | { type: "error"; requestId: number; error: { name?: string; message?: string } };

type PendingWork = {
  resolve: (result: WorkResult) => void;
  postScriptExecutionCallback: ScriptWorkload["postScriptExecutionCallback"];
};

const SANDBOX_IFRAME_URL = "/sandbox.html";

export class RQScriptSandboxWorker implements RQWorker {
  private iframe: HTMLIFrameElement;
  private port: MessagePort;
  private ready: Promise<void>;
  private nextRequestId = 1;
  private pending = new Map<number, PendingWork>();
  private onErrorCallback?: (evt: Event) => void;

  constructor() {
    const iframe = document.createElement("iframe");
    iframe.src = SANDBOX_IFRAME_URL;
    iframe.setAttribute("sandbox", "allow-scripts");
    iframe.setAttribute("aria-hidden", "true");
    iframe.style.display = "none";
    this.iframe = iframe;

    const channel = new MessageChannel();
    this.port = channel.port1;
    this.port.onmessage = (event: MessageEvent) => this.handleMessage(event);
    this.port.start();

    this.ready = new Promise<void>((resolve, reject) => {
      iframe.onload = () => {
        if (!iframe.contentWindow) {
          reject(new Error("Sandbox iframe failed to load"));
          return;
        }
        iframe.contentWindow.postMessage({ type: "rq-sandbox-init" }, "*", [channel.port2]);
        resolve();
      };
      iframe.addEventListener("error", (event) => {
        this.onErrorCallback?.(event);
        reject(new Error("Sandbox iframe failed to load"));
      });
    });

    document.body.appendChild(iframe);
  }

  setOnErrorCallback(onError: (evt: Event) => void): void {
    this.onErrorCallback = onError;
  }

  async work(workload: ScriptWorkload): Promise<WorkResult> {
    try {
      await this.ready;
      const requestId = this.nextRequestId++;

      return await new Promise<WorkResult>((resolve) => {
        this.pending.set(requestId, {
          resolve,
          postScriptExecutionCallback: workload.postScriptExecutionCallback,
        });
        this.port.postMessage({
          type: "executeScript",
          requestId,
          script: workload.script,
          scriptContext: workload.scriptContext,
        });
      });
    } catch (error) {
      return this.buildErrorResult(error);
    }
  }

  private handleMessage(event: MessageEvent<SandboxMessage>): void {
    const message = event.data;
    if (!message || typeof message.requestId !== "number") {
      return;
    }

    const pendingWork = this.pending.get(message.requestId);
    if (!pendingWork) {
      return;
    }

    if (message.type === "callback") {
      Promise.resolve(pendingWork.postScriptExecutionCallback(message.state)).catch((error) => {
        console.error("Error while applying script state changes:", error);
      });
      return;
    }

    this.pending.delete(message.requestId);

    if (message.type === "result") {
      pendingWork.resolve({
        type: WorkResultType.SUCCESS,
        testExecutionResults: message.artifacts?.testResults ?? [],
      });
      return;
    }

    pendingWork.resolve(this.buildErrorResult(message.error));
  }

  private buildErrorResult(error: { name?: string; message?: string } | Error): WorkResult {
    const name = error?.name || "Error";
    const message = error?.message || "Unknown script execution error";

    let type = WorkErrorType.UNKNOWN;
    if (name === ScriptExecutionError.name) {
      type = WorkErrorType.SCRIPT_EXECUTION_FAILED;
    } else if (name === ScriptPendingWorkFlushingError.name) {
      type = WorkErrorType.SCRIPT_PENDING_WORK_FLUSHING_FAILED;
    }

    return {
      type: WorkResultType.ERROR,
      error: {
        type,
        name,
        message,
      },
    };
  }

  terminate(): void {
    this.pending.forEach(({ resolve }) => {
      resolve({
        type: WorkResultType.ERROR,
        error: {
          type: WorkErrorType.UNKNOWN,
          name: "ScriptExecutionTerminated",
          message: "Script execution terminated",
        },
      });
    });
    this.pending.clear();
    this.port?.close();
    this.iframe?.remove();
  }
}
