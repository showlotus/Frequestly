import config from "common/config";
import { tabService } from "../tabService";

export const sendMessageToApp = async (messageObject: unknown) => {
  if (config.APP_IN_EXTENSION) {
    try {
      return await chrome.runtime.sendMessage(messageObject);
    } catch (error) {
      return null;
    }
  }

  const appTabs = await tabService.getAppTabs();
  return Promise.all(appTabs.map(({ id }) => chrome.tabs.sendMessage(id, messageObject)));
};
