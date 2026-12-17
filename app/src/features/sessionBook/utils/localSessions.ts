import { RQSessionEvents } from "@requestly/web-sdk";
import { clientStorageService } from "services/clientStorageService";
import { generateObjectId } from "utils/FormattingHelper";
import { RecordingOptions, SessionRecordingMetadata, Visibility } from "../types";
import { compressEvents, decompressEvents, getSessionEventsToSave } from "./sessionEvents";

export const LOCAL_SESSIONS_MANIFEST_KEY = "rq_local_sessions_manifest";
const LOCAL_SESSION_RECORD_KEY_PREFIX = "rq_local_session_record_";

export interface LocalSessionRecord {
  metadata: SessionRecordingMetadata;
  events: string;
}

const getRecordKey = (id: string) => `${LOCAL_SESSION_RECORD_KEY_PREFIX}${id}`;

const getSessionTime = (session: SessionRecordingMetadata) =>
  session.sessionAttributes?.startTime ?? session.createdTs ?? 0;

const sortLocalSessions = (sessions: SessionRecordingMetadata[]) =>
  [...sessions].sort((a, b) => getSessionTime(b) - getSessionTime(a));

const getManifest = async (): Promise<SessionRecordingMetadata[]> => {
  const manifest = await clientStorageService.getStorageObject(LOCAL_SESSIONS_MANIFEST_KEY);
  return Array.isArray(manifest) ? manifest : [];
};

const saveManifest = (manifest: SessionRecordingMetadata[]) =>
  clientStorageService.saveStorageObject({ [LOCAL_SESSIONS_MANIFEST_KEY]: sortLocalSessions(manifest) });

export const getLocalSessions = async (): Promise<SessionRecordingMetadata[]> => {
  const manifest = await getManifest();
  return sortLocalSessions(manifest.filter((session) => Boolean(session?.id)));
};

export const getLocalSession = async (id: string): Promise<LocalSessionRecord | null> => {
  if (!id) {
    return null;
  }

  const record = await clientStorageService.getStorageObject(getRecordKey(id));
  if (!record?.metadata || typeof record.events !== "string") {
    return null;
  }

  return record as LocalSessionRecord;
};

export const decompressLocalSessionEvents = (record: LocalSessionRecord): RQSessionEvents =>
  decompressEvents(record.events);

export const saveLocalSession = async (
  metadata: SessionRecordingMetadata,
  events: RQSessionEvents,
  recordingOptions: RecordingOptions
): Promise<SessionRecordingMetadata> => {
  if (!events) {
    throw new Error("No session events available to save");
  }

  const now = Date.now();
  const id = `local_${now.toString(36)}_${generateObjectId()}${generateObjectId()}`;
  const savedMetadata: SessionRecordingMetadata = {
    ...metadata,
    id,
    isRequestedByOwner: true,
    visibility: Visibility.ONLY_ME,
    options: { ...recordingOptions },
    createdTs: metadata.createdTs ?? now,
    updatedTs: now,
  };
  const compressedEvents = compressEvents(getSessionEventsToSave(events, recordingOptions));

  await clientStorageService.saveStorageObject({
    [getRecordKey(id)]: { metadata: savedMetadata, events: compressedEvents },
  });

  const manifest = await getManifest();
  await saveManifest([savedMetadata, ...manifest.filter((session) => session.id !== id)]);
  return savedMetadata;
};

export const updateLocalSessionMetadata = async (
  id: string,
  partialUpdate: Partial<SessionRecordingMetadata>
): Promise<SessionRecordingMetadata | null> => {
  const record = await getLocalSession(id);
  if (!record) {
    return null;
  }

  const updatedMetadata: SessionRecordingMetadata = {
    ...record.metadata,
    ...partialUpdate,
    id,
    updatedTs: Date.now(),
  };

  await clientStorageService.saveStorageObject({
    [getRecordKey(id)]: { ...record, metadata: updatedMetadata },
  });

  const manifest = await getManifest();
  await saveManifest(manifest.map((session) => (session.id === id ? updatedMetadata : session)));
  return updatedMetadata;
};

export const deleteLocalSession = async (id: string): Promise<void> => {
  await clientStorageService.removeStorageObject(getRecordKey(id));
  const manifest = await getManifest();
  await saveManifest(manifest.filter((session) => session.id !== id));
};
