import { CLIENT_MESSAGES, EXTENSION_MESSAGES } from "common/constants";
import { isExtensionContextValid, safeSendRuntimeMessage } from "common/runtime";

export const initPageScriptMessageListener = () => {
  window.addEventListener("message", function (event) {
    if (event.source !== window || event.data.source !== "requestly:client") {
      return;
    }

    if (!isExtensionContextValid()) {
      return;
    }

    switch (event.data.action) {
      case "response_rule_applied":
      case "request_rule_applied":
        // tabId not populated from content script. Popuplate in service worker
        safeSendRuntimeMessage({
          action: EXTENSION_MESSAGES.RULE_EXECUTED,
          rule: event.data.rule,
          requestDetails: event.data.requestDetails,
        });
        break;
      case EXTENSION_MESSAGES.ON_BEFORE_AJAX_REQUEST:
        safeSendRuntimeMessage(event.data).then(() => {
          window.postMessage(
            {
              source: "requestly:client",
              action: CLIENT_MESSAGES.ON_BEFORE_AJAX_REQUEST_PROCESSED,
            },
            window.location.href
          );
        });
        break;
      case EXTENSION_MESSAGES.ON_ERROR_OCCURRED:
        safeSendRuntimeMessage(event.data).then(() => {
          window.postMessage(
            {
              source: "requestly:client",
              action: CLIENT_MESSAGES.ON_ERROR_OCCURRED_PROCESSED,
            },
            window.location.href
          );
        });
        break;
      case EXTENSION_MESSAGES.CACHE_SHARED_STATE:
        safeSendRuntimeMessage(event.data);
        break;
    }
  });
};
