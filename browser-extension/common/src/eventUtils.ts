import { CLIENT_MESSAGES } from "./constants";
import { safeSendRuntimeMessage } from "./runtime";

export const sendEventToBackground = (eventName: string, eventParams: Record<string, any> = {}) => {
  const eventTs = Date.now();
  eventParams["log_source"] = "extension";

  safeSendRuntimeMessage({
    action: CLIENT_MESSAGES.ADD_EVENT,
    payload: {
      eventName,
      eventParams,
      eventTs,
    },
  });
};
