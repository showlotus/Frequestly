import { v4 as uuidv4 } from "uuid";
import {
  MockRecordType,
  MockType,
  RQMockCollection,
  RQMockMetadataSchema,
  RQMockSchema,
} from "components/features/mocksV2/types";
import { LOGGED_OUT_STATE_UID } from "backend/utils";
import mocksLocalDb, { LocalMockRecord } from "./mocksLocalDb";
import { deleteMockRule, reconcileMockRules, upsertMockRule } from "features/mocks/localMockRules";

type MockCollectionData = Pick<RQMockCollection, "name" | "desc" | "type">;
type StoredRecord = (RQMockSchema | RQMockCollection) & { id: string; deleted?: boolean };

const getRecord = async (id: string): Promise<StoredRecord | undefined> => {
  return (await mocksLocalDb.mocks.get(id)) as StoredRecord | undefined;
};

const getAllRecords = async (): Promise<StoredRecord[]> => {
  return (await mocksLocalDb.mocks.toArray()) as StoredRecord[];
};

const putRecord = async (record: StoredRecord): Promise<void> => {
  await mocksLocalDb.mocks.put(record as unknown as LocalMockRecord);
};

const getCollectionPath = async (collectionId?: string): Promise<string> => {
  if (!collectionId) {
    return "";
  }
  const collection = await getRecord(collectionId);
  if (collection && collection.recordType === MockRecordType.COLLECTION) {
    return (collection as RQMockCollection).path ?? "";
  }
  return "";
};

const syncMockRuleById = async (mockId: string): Promise<void> => {
  const mock = await getRecord(mockId);
  if (!mock || mock.recordType === MockRecordType.COLLECTION || mock.deleted) {
    await deleteMockRule(mockId);
    return;
  }
  const path = await getCollectionPath((mock as RQMockSchema).collectionId);
  await upsertMockRule(mock as RQMockSchema, path);
};

export const getLocalMocks = async (type: MockType): Promise<RQMockMetadataSchema[]> => {
  const all = await getAllRecords();
  const collectionPaths = new Map<string, string>();

  all.forEach((record) => {
    if (record.recordType === MockRecordType.COLLECTION && !record.deleted) {
      collectionPaths.set(record.id, (record as RQMockCollection).path ?? "");
    }
  });

  await reconcileMockRules(
    all
      .filter((record) => !record.deleted && record.recordType !== MockRecordType.COLLECTION)
      .map((record) => ({
        mock: record as RQMockSchema,
        collectionPath: collectionPaths.get((record as RQMockSchema).collectionId ?? "") ?? "",
      }))
  );

  return all
    .filter((record) => !record.deleted && record.type === type)
    .map((record) => ({ ...record })) as RQMockMetadataSchema[];
};

export const getLocalMock = async (mockId: string): Promise<RQMockSchema | null> => {
  const record = await getRecord(mockId);
  if (!record || record.deleted) {
    return null;
  }
  return { ...record } as RQMockSchema;
};

export const createLocalMock = async (
  mockData: RQMockSchema,
  collectionId?: string,
  collectionPath?: string
): Promise<string | null> => {
  const id = uuidv4();
  const now = Date.now();
  const mockCollectionId = collectionId ?? mockData.collectionId ?? "";
  const storedCollectionPath = await getCollectionPath(mockCollectionId);
  const path = storedCollectionPath || collectionPath || "";

  const record = {
    ...mockData,
    id,
    collectionId: mockCollectionId,
    recordType: MockRecordType.MOCK,
    ownerId: LOGGED_OUT_STATE_UID,
    createdBy: LOGGED_OUT_STATE_UID,
    lastUpdatedBy: LOGGED_OUT_STATE_UID,
    deleted: false,
    createdTs: now,
    updatedTs: now,
  } as unknown as StoredRecord;

  await putRecord(record);
  await upsertMockRule(record as RQMockSchema, path);
  return id;
};

export const updateLocalMock = async (
  mockId: string,
  mockData: RQMockSchema
): Promise<boolean | null> => {
  const existing = await getRecord(mockId);
  if (!existing) {
    return false;
  }

  const isCollection =
    existing.recordType === MockRecordType.COLLECTION || mockData?.recordType === MockRecordType.COLLECTION;

  const updated = {
    ...existing,
    ...mockData,
    id: mockId,
    recordType: isCollection ? MockRecordType.COLLECTION : MockRecordType.MOCK,
    lastUpdatedBy: LOGGED_OUT_STATE_UID,
    updatedTs: Date.now(),
  } as unknown as StoredRecord;

  await putRecord(updated);

  if (!isCollection) {
    await syncMockRuleById(mockId);
  }
  return true;
};

export const deleteLocalMock = async (mockId: string): Promise<boolean> => {
  const existing = await getRecord(mockId);
  if (!existing) {
    return false;
  }
  await putRecord({
    ...existing,
    deleted: true,
    collectionId: "",
    updatedTs: Date.now(),
  } as unknown as StoredRecord);
  await deleteMockRule(mockId);
  return true;
};

export const deleteLocalMocks = async (mockIds: string[]): Promise<boolean> => {
  for (const mockId of mockIds) {
    await deleteLocalMock(mockId);
  }
  return true;
};

export const createLocalCollection = async (
  mockCollectionData: MockCollectionData
): Promise<RQMockCollection | null> => {
  const id = uuidv4();
  const now = Date.now();
  const record = {
    ...mockCollectionData,
    id,
    recordType: MockRecordType.COLLECTION,
    ownerId: LOGGED_OUT_STATE_UID,
    createdBy: LOGGED_OUT_STATE_UID,
    lastUpdatedBy: LOGGED_OUT_STATE_UID,
    deleted: false,
    createdTs: now,
    updatedTs: now,
  } as unknown as StoredRecord;

  await putRecord(record);
  return { ...record } as RQMockCollection;
};

export const updateLocalCollections = async (
  collections: Partial<RQMockCollection>[]
): Promise<boolean | null> => {
  for (const collection of collections) {
    if (!collection.id) {
      continue;
    }
    const existing = await getRecord(collection.id);
    if (!existing) {
      continue;
    }
    await putRecord({
      ...existing,
      ...collection,
      lastUpdatedBy: LOGGED_OUT_STATE_UID,
      updatedTs: Date.now(),
    } as unknown as StoredRecord);
  }

  for (const collection of collections) {
    if (!collection.id) {
      continue;
    }
    const stored = await getRecord(collection.id);
    if (!stored || stored.deleted) {
      continue;
    }
    const path = (stored as RQMockCollection).path ?? "";
    const all = await getAllRecords();
    const childMocks = all.filter(
      (record) =>
        !record.deleted &&
        record.recordType !== MockRecordType.COLLECTION &&
        (record as RQMockSchema).collectionId === collection.id
    );
    for (const mock of childMocks) {
      await upsertMockRule(mock as RQMockSchema, path);
    }
  }

  return true;
};

export const updateLocalMocksCollection = async (
  mockIds: string[],
  collectionId: string,
  collectionPath: string = ""
): Promise<boolean | null> => {
  const storedPath = await getCollectionPath(collectionId);
  const path = storedPath || collectionPath || "";

  for (const mockId of mockIds) {
    const existing = await getRecord(mockId);
    if (!existing) {
      continue;
    }
    const updated = {
      ...existing,
      collectionId: collectionId ?? "",
      lastUpdatedBy: LOGGED_OUT_STATE_UID,
      updatedTs: Date.now(),
    } as unknown as StoredRecord;
    await putRecord(updated);
    if (updated.recordType !== MockRecordType.COLLECTION) {
      await upsertMockRule(updated as RQMockSchema, path);
    }
  }

  return true;
};
