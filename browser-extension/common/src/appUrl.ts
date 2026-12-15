import config from "./config";

export const getAppURL = (path = "/rules/my-rules") => {
  if (!config.APP_IN_EXTENSION) {
    return `${config.WEB_URL}${path}`;
  }

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${chrome.runtime.getURL("index.html")}#${normalizedPath}`;
};

export const getAppOrigin = () => {
  if (config.APP_IN_EXTENSION) {
    return new URL(chrome.runtime.getURL("")).origin;
  }

  return new URL(config.WEB_URL).origin;
};
