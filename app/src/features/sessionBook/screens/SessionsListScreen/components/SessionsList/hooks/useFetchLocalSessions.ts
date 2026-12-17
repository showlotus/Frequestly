import { useEffect, useState } from "react";
import { getLocalSessions } from "features/sessionBook/utils/localSessions";
import { SessionRecordingMetadata } from "features/sessionBook/types";

export const useFetchLocalSessions = (refreshKey: boolean, enabled: boolean) => {
  const [isSessionsListLoading, setIsSessionsListLoading] = useState(enabled);
  const [sessions, setSessions] = useState<SessionRecordingMetadata[]>([]);

  useEffect(() => {
    if (!enabled) {
      setIsSessionsListLoading(false);
      return;
    }

    let isActive = true;
    setIsSessionsListLoading(true);

    getLocalSessions()
      .then((localSessions) => {
        if (!isActive) return;
        const rows = localSessions.map((session) => ({
          ...session,
          duration: session.sessionAttributes?.duration ?? 0,
          startTime: session.sessionAttributes?.startTime ?? 0,
          url: session.sessionAttributes?.url ?? "",
        })) as SessionRecordingMetadata[];
        setSessions(rows);
      })
      .catch(() => {
        if (isActive) {
          setSessions([]);
        }
      })
      .finally(() => {
        if (isActive) {
          setIsSessionsListLoading(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, [enabled, refreshKey]);

  return {
    sessions,
    isSessionsListLoading,
  };
};
