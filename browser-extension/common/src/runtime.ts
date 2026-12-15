const INJECTABLE_URL_PROTOCOLS = ["http:", "https:"];

export const isExtensionContextValid = (): boolean => {
  try {
    return typeof chrome !== "undefined" && !!chrome.runtime?.id;
  } catch {
    return false;
  }
};

export const isInjectableUrl = (url?: string): boolean => {
  if (!url) {
    return false;
  }

  try {
    return INJECTABLE_URL_PROTOCOLS.includes(new URL(url).protocol);
  } catch {
    return false;
  }
};

export const safeSendRuntimeMessage = async <T = any>(message: unknown): Promise<T | undefined> => {
  if (!isExtensionContextValid()) {
    return undefined;
  }

  try {
    return (await chrome.runtime.sendMessage(message)) as T;
  } catch {
    return undefined;
  }
};

export const safeSendTabMessage = async <T = any>(
  tabId: number | undefined,
  message: unknown,
  options?: { frameId?: number; documentId?: string }
): Promise<T | undefined> => {
  if (
    !isExtensionContextValid() ||
    typeof chrome.tabs === "undefined" ||
    typeof tabId !== "number" ||
    tabId < 0
  ) {
    return undefined;
  }

  try {
    const response = options
      ? await chrome.tabs.sendMessage(tabId, message, options)
      : await chrome.tabs.sendMessage(tabId, message);
    return response as T;
  } catch {
    return undefined;
  }
};

export const safeExecuteScript = async (injection: any, tabUrl?: string): Promise<unknown> => {
  if (!isExtensionContextValid()) {
    return undefined;
  }

  if (tabUrl !== undefined && !isInjectableUrl(tabUrl)) {
    return undefined;
  }

  try {
    return await chrome.scripting.executeScript(injection);
  } catch {
    return undefined;
  }
};

export const safeCreateTab = async (url: string): Promise<chrome.tabs.Tab | undefined> => {
  if (!isExtensionContextValid()) {
    return undefined;
  }

  try {
    return await chrome.tabs.create({ url });
  } catch {
    return undefined;
  }
};

export const safeQueryTabs = async (queryInfo: chrome.tabs.QueryInfo): Promise<chrome.tabs.Tab[]> => {
  if (!isExtensionContextValid()) {
    return [];
  }

  try {
    return await chrome.tabs.query(queryInfo);
  } catch {
    return [];
  }
};
