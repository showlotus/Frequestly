import { getAppURL } from "common/appUrl";
import { initContextMenu } from "./services/contextMenu";
import { handleInstallUninstall } from "./services/installUninstall";
import { initMessageHandler } from "./services/messageHandler.safari";

handleInstallUninstall();
initMessageHandler();
initContextMenu();

chrome.action.onClicked.addListener(() => {
  chrome.tabs.create({
    url: getAppURL("/api-client?source=popup"),
  });
});
