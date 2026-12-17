import { ScriptExecutionWorker } from "../script-internals/scriptExecutionWorker/scriptExecutionWorker";
import { ScriptContext } from "../script-internals/scriptExecutionWorker/scriptExecutionWorkerInterface";

type SandboxRequest = {
  type: "executeScript";
  requestId: number;
  script: string;
  scriptContext: ScriptContext;
};

type SandboxResponse =
  | { type: "callback"; requestId: number; state: any }
  | { type: "result"; requestId: number; artifacts: { testResults: any[] } }
  | { type: "error"; requestId: number; error: { name?: string; message?: string; stack?: string } };

const serializeError = (error: unknown) => {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
      stack: error.stack,
    };
  }

  return {
    name: "Error",
    message: typeof error === "string" ? error : JSON.stringify(error),
  };
};

const executeScript = async (request: SandboxRequest, postMessage: (message: SandboxResponse) => void) => {
  const worker = new ScriptExecutionWorker();

  try {
    const artifacts = await worker.executeScript(request.script, request.scriptContext, (state) => {
      postMessage({
        type: "callback",
        requestId: request.requestId,
        state,
      });
    });

    postMessage({
      type: "result",
      requestId: request.requestId,
      artifacts,
    });
  } catch (error) {
    postMessage({
      type: "error",
      requestId: request.requestId,
      error: serializeError(error),
    });
  }
};

let isInitialized = false;

window.addEventListener("message", (event) => {
  if (event.source !== window.parent) {
    return;
  }

  const data = event.data;
  const port = event.ports?.[0];
  if (isInitialized || data?.type !== "rq-sandbox-init" || !port) {
    return;
  }

  isInitialized = true;
  port.onmessage = (messageEvent) => {
    const request = messageEvent.data as SandboxRequest;
    if (request?.type === "executeScript") {
      void executeScript(request, (message) => port.postMessage(message));
    }
  };
  port.start();
});
