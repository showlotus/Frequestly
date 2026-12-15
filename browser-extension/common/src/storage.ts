import { STORAGE_TYPE } from "./constants";
import { isExtensionContextValid } from "./runtime";

type StoreObject = { [key: string]: any };

export const getSuperObject = async (): Promise<StoreObject> => {
  if (!isExtensionContextValid()) {
    return {};
  }

  return new Promise((resolve) => {
    try {
      chrome.storage[STORAGE_TYPE].get(null, (records) => {
        try {
          if (chrome.runtime.lastError) {
            resolve({});
            return;
          }
          resolve(records ?? {});
        } catch {
          resolve({});
        }
      });
    } catch {
      resolve({});
    }
  });
};

export const getAllRecords = async (): Promise<unknown[]> => {
  const superObject = await getSuperObject();
  return Object.values(superObject).filter((val) => !!val);
};

export const saveObject = async (object: StoreObject): Promise<void> => {
  if (!isExtensionContextValid()) {
    return;
  }

  try {
    await chrome.storage[STORAGE_TYPE].set(object);
  } catch {
    // Extension context may be invalidated while the call is in flight
  }
};

export const saveRecord = async <T>(key: string, record: T): Promise<void> => {
  await saveObject({ [key]: record });
};

export const getRecord = async <T>(key: string): Promise<T> => {
  if (!isExtensionContextValid()) {
    return undefined;
  }

  return new Promise((resolve) => {
    try {
      chrome.storage[STORAGE_TYPE].get(key, (records) => {
        try {
          if (chrome.runtime.lastError) {
            resolve(undefined);
            return;
          }
          resolve(records?.[key]);
        } catch {
          resolve(undefined);
        }
      });
    } catch {
      resolve(undefined);
    }
  });
};

export const getRecords = async <T>(keys: string[]): Promise<T[]> => {
  if (!isExtensionContextValid()) {
    return [];
  }

  try {
    const records = await chrome.storage[STORAGE_TYPE].get(keys);
    return Object.values(records ?? {});
  } catch {
    return [];
  }
};

export const removeRecord = async (key: string): Promise<void> => {
  if (!isExtensionContextValid()) {
    return;
  }

  try {
    await chrome.storage[STORAGE_TYPE].remove(key);
  } catch {
    // Extension context may be invalidated while the call is in flight
  }
};

export const clearAllRecords = async (): Promise<void> => {
  if (!isExtensionContextValid()) {
    return;
  }

  try {
    await chrome.storage[STORAGE_TYPE].clear();
  } catch {
    // Extension context may be invalidated while the call is in flight
  }
};

export enum ChangeType {
  MODIFIED,
  CREATED,
  DELETED,
}

export interface Change<T = unknown> {
  changeType: ChangeType;
  key: string;
  oldValue?: T;
  newValue?: T;
}

export interface RecordChangeFilters<T> {
  changeTypes?: ChangeType[];
  keyFilter?: string;
  valueFilter?: (value: T) => boolean;
}

export const onRecordChange = <T = unknown>(
  filters: RecordChangeFilters<T>,
  callback: (changes: Change<T>[]) => void
): void => {
  if (!isExtensionContextValid()) {
    return;
  }

  try {
    chrome.storage.onChanged.addListener((storeChanges, areaName) => {
      if (areaName === STORAGE_TYPE) {
        const changes: Change<T>[] = [];

        Object.entries(storeChanges).forEach(([key, storeChange]) => {
          let changeType: ChangeType;
          let testValue: T;

          if (typeof storeChange.newValue !== "undefined") {
            if (typeof storeChange.oldValue !== "undefined") {
              changeType = ChangeType.MODIFIED;
            } else {
              changeType = ChangeType.CREATED;
            }
            testValue = storeChange.newValue;
          } else if (typeof storeChange.oldValue !== "undefined") {
            changeType = ChangeType.DELETED;
            testValue = storeChange.oldValue;
          } else {
            return;
          }

          if (filters?.changeTypes?.length && !filters.changeTypes.includes(changeType)) {
            return;
          }

          if (filters?.keyFilter && key !== filters.keyFilter) {
            return;
          }

          if (filters?.valueFilter && !filters.valueFilter(testValue)) {
            return;
          }

          changes.push({ changeType, key, ...storeChange });
        });

        if (changes.length) {
          callback(changes);
        }
      }
    });
  } catch {
    // Extension context is no longer available
  }
};
