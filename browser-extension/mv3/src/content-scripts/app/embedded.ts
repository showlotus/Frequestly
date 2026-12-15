import { initMessageHandler } from "./messageHandler";
import { initExtensionMessageListener } from "../common/extensionMessageListener";

(window as any).global = window;

document.documentElement.setAttribute("rq-ext-version", chrome.runtime.getManifest()["version"]);
document.documentElement.setAttribute("rq-ext-mv", "3");
document.documentElement.setAttribute("rq-ext-id", chrome.runtime.id);

if (!window.location.hash) {
  window.location.hash = "#/rules/my-rules";
}

initMessageHandler();
initExtensionMessageListener();
