import { EXTENSION_MESSAGES } from "common/constants";
import extensionIconManager from "../extensionIconManager";
import { removeProxy } from "../proxy";
import { DESKTOP_APP_CONFIG } from "./desktopAppConfig";
import { PortScanner } from "./portScanner";
import { WebSocketMessage } from "./types";
import { getConnectedBrowserAppId } from "./utils";
import { sendMessageToApp } from "../messageHandler/sender";
import { updateExtensionStatus } from "../utils";

export class WebSocketManager {
  private socket: WebSocket | null = null;
  private activePort: number | null = null;

  private async init(): Promise<boolean> {
    if (!this.activePort) {
      await this.findActivePort();
    }

    return this.activePort !== null;
  }

  async connect(): Promise<boolean> {
    if (this.isConnected()) {
      return true;
    }

    if (!(await this.init())) {
      return false;
    }

    return this.establishConnection();
  }

  async sendMessage(message: WebSocketMessage, awaitResponse = false): Promise<any> {
    if (!this.isConnected()) {
      throw new Error("WebSocket is not open");
    }

    const fullMessage = { ...message, source: "extension" };
    this.socket.send(JSON.stringify(fullMessage));

    if (!awaitResponse) {
      return null;
    }

    return new Promise((resolve) => {
      const handleResponse = (event: MessageEvent) => {
        const response = JSON.parse(event.data);
        if (response.source === "desktop-app" && response.action === message.action) {
          this.socket!.removeEventListener("message", handleResponse);
          resolve(response);
        }
      };
      this.socket!.addEventListener("message", handleResponse);
    });
  }

  async disconnect() {
    try {
      if (this.isConnected()) {
        await this.sendMessage({
          action: "browser-disconnected",
          appId: getConnectedBrowserAppId(),
        });
      }
    } catch (error) {
      console.error("Disconnect error:", error);
    } finally {
      this.cleanup();
    }
  }

  async checkConnection(): Promise<boolean> {
    if (!(await this.init())) {
      return false;
    }

    try {
      await fetch(`http://${DESKTOP_APP_CONFIG.BASE_IP}:${this.activePort}`);
      return true;
    } catch {
      this.activePort = null;
      return false;
    }
  }

  private isConnected(): boolean {
    return this.socket?.readyState === WebSocket.OPEN;
  }

  private async establishConnection(): Promise<boolean> {
    return new Promise((resolve) => {
      let settled = false;
      const socket = new WebSocket(`ws://${DESKTOP_APP_CONFIG.BASE_IP}:${this.activePort}`);
      this.socket = socket;

      socket.onopen = () => {
        console.log("WebSocket connection opened");
        settled = true;
        resolve(true);
      };

      socket.onmessage = (event) => this.handleMessage(event.data);

      socket.onerror = (error) => {
        console.error("WebSocket error:", error);
        if (settled) {
          return;
        }
        settled = true;
        this.cleanup();
        resolve(false);
      };

      socket.onclose = () => {
        console.log("WebSocket connection closed");
        if (!settled) {
          settled = true;
          resolve(false);
        }
        this.cleanup();
      };
    });
  }

  private async findActivePort(): Promise<void> {
    const portScanner = new PortScanner();
    this.activePort = await portScanner.findActivePort();
  }

  private handleMessage(data: string) {
    try {
      const message = JSON.parse(data) as WebSocketMessage;
      if (message.source !== "desktop-app") return;

      switch (message.action) {
        case "heartbeat":
          // Keep service worker alive
          this.sendMessage({ action: "heartbeat" });
          break;
        case "disconnect-extension":
          this.disconnect();
          break;
        default:
          console.log("Unknown action:", message.action);
      }
    } catch (error) {
      console.error("Message handling error:", error);
    }
  }

  private cleanup() {
    if (this.socket) {
      try {
        this.socket.close();
      } catch {
        // Ignore close errors on failed sockets
      }
      this.socket = null;
    }
    this.activePort = null;
    removeProxy();
    extensionIconManager.markDisconnectedFromDesktopApp();
    updateExtensionStatus(true);
    sendMessageToApp({
      action: EXTENSION_MESSAGES.DESKTOP_APP_CONNECTION_STATUS_UPDATED,
      payload: false,
    });
  }
}
