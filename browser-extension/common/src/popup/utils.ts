export const isExtensionManifestV3 = (): boolean => {
  try {
    return chrome.runtime.getManifest()["manifest_version"] === 3;
  } catch {
    return false;
  }
};

export const updateItemInCollection = <T extends { id: string }>(collection: T[], updatedItem: T): T[] => {
  return collection.map((item) => (item.id === updatedItem.id ? updatedItem : item));
};

export const getExtensionVersion = (): string => {
  try {
    return chrome.runtime.getManifest().version;
  } catch {
    return "";
  }
};
