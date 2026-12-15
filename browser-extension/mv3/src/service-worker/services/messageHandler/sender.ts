import config from "common/config";
import { safeSendRuntimeMessage, safeSendTabMessage } from "common/runtime";
import { tabService } from "../tabService";

export const sendMessageToApp = async (messageObject: unknown) => {
  if (config.APP_IN_EXTENSION) {
    return safeSendRuntimeMessage(messageObject);
  }

  const appTabs = await tabService.getAppTabs();
  return Promise.all(appTabs.map(({ id }) => safeSendTabMessage(id, messageObject)));
};
