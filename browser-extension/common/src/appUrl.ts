import config from "./config";
import { isExtensionContextValid } from "./runtime";

const canUseExtensionURL = () => {
  try {
    return config.APP_IN_EXTENSION && isExtensionContextValid() && !!chrome.runtime?.getURL;
  } catch {
    return false;
  }
};

export const getAppURL = (path = "/rules/my-rules") => {
  if (canUseExtensionURL()) {
    try {
      const normalizedPath = path.startsWith("/") ? path : `/${path}`;
      return `${chrome.runtime.getURL("index.html")}#${normalizedPath}`;
    } catch {
      // Extension context may be invalidated
    }
  }

  return `${config.WEB_URL}${path}`;
};

export const getAppOrigin = () => {
  if (canUseExtensionURL()) {
    try {
      return new URL(chrome.runtime.getURL("")).origin;
    } catch {
      // Extension context may be invalidated
    }
  }

  return new URL(config.WEB_URL).origin;
};
