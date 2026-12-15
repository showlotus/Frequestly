import { DESKTOP_APP_CONFIG } from "./desktopAppConfig";

export class PortScanner {
  async findActivePort(): Promise<number | null> {
    const startPort = DESKTOP_APP_CONFIG.DEFAULT_PORT;
    const endPort = startPort + DESKTOP_APP_CONFIG.PORT_SCAN_RANGE;

    for (let port = startPort; port <= endPort; port++) {
      try {
        const isPortActive = await this.checkPort(port);
        if (isPortActive) {
          return port;
        }
      } catch {
        continue;
      }
    }

    return null;
  }

  private checkPort(port: number): Promise<boolean> {
    return new Promise((resolve, reject) => {
      let settled = false;
      const ws = new WebSocket(`ws://${DESKTOP_APP_CONFIG.BASE_IP}:${port}`);
      let timeout: ReturnType<typeof setTimeout>;

      const finish = (error?: Error) => {
        if (settled) {
          return;
        }
        settled = true;
        clearTimeout(timeout);
        try {
          ws.close();
        } catch {
          // Ignore close errors on failed sockets
        }
        if (error) {
          reject(error);
        } else {
          resolve(true);
        }
      };

      timeout = setTimeout(() => {
        finish(new Error("Connection timeout"));
      }, DESKTOP_APP_CONFIG.TIMEOUTS.CONNECTION);

      ws.onopen = () => {
        ws.send(JSON.stringify({ type: "handshake" }));
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === "handshakeResponse") {
            finish();
          }
        } catch {
          finish(new Error("Invalid handshake response"));
        }
      };

      ws.onerror = () => {
        finish(new Error("Connection failed"));
      };
    });
  }
}
