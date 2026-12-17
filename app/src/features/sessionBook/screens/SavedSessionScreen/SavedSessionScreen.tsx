import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useParams } from "react-router-dom";
import { getAuthInitialization } from "store/selectors";
import { getUserAuthDetails } from "store/slices/global/user/selectors";
import { getRecording } from "backend/sessionRecording/getRecording";
import { sessionRecordingActions } from "store/features/session-recording/slice";
import { RQSessionEvents } from "@requestly/web-sdk";
import { decompressEvents } from "views/features/sessions/SessionViewer/sessionEventsUtils";
import PageLoader from "components/misc/PageLoader";
import { SavedSessionViewer } from "./components/SavedSessionViewer/SavedSessionViewer";
import PermissionError from "features/sessionBook/components/PermissionError";
import BadSessionError from "features/sessionBook/components/BadSessionError";
import NotFoundError from "features/sessionBook/components/NotFoundError";
import { isAppOpenedInIframe, isExtensionPage } from "utils/AppUtils";
import { decompressLocalSessionEvents, getLocalSession } from "features/sessionBook/utils/localSessions";
import "./savedSessionScreen.scss";
import { getActiveWorkspaceId } from "store/slices/workspaces/selectors";

enum SessionError {
  PermissionDenied = "PermissionDenied",
  NotFound = "NotFound",
  BadSessionEvents = "BadSessionEvents",
}

export const SavedSessionScreen: React.FC = () => {
  const { id } = useParams();
  const dispatch = useDispatch();
  const user = useSelector(getUserAuthDetails);
  const activeWorkspaceId = useSelector(getActiveWorkspaceId) ?? null;
  const isLocalMode = isExtensionPage();
  const [isFetching, setIsFetching] = useState(isLocalMode);
  const [showPermissionError, setShowPermissionError] = useState(false);
  const [showNotFoundError, setShowNotFoundError] = useState(false);
  const [showBadSessionError, setShowBadSessionError] = useState(false);

  const hasAuthInitialized = useSelector(getAuthInitialization);

  const isInsideIframe = useMemo(isAppOpenedInIframe, []);

  useEffect(() => {
    if (isLocalMode) {
      let isActive = true;
      setShowPermissionError(false);
      setShowNotFoundError(false);
      setShowBadSessionError(false);
      setIsFetching(true);

      getLocalSession(id ?? "")
        .then((record) => {
          if (!isActive) return;
          if (!record) {
            setShowNotFoundError(true);
            return;
          }

          dispatch(
            sessionRecordingActions.setSessionRecordingMetadata({ ...record.metadata, id, isRequestedByOwner: true })
          );
          try {
            const recordedSessionEvents: RQSessionEvents = decompressLocalSessionEvents(record);
            dispatch(sessionRecordingActions.setEvents(recordedSessionEvents));
            dispatch(
              sessionRecordingActions.setTrimmedSessiondata(null as unknown as { duration: number; events: RQSessionEvents })
            );
          } catch (e) {
            const err = new Error("Failed to decompress session events");
            err.name = SessionError.BadSessionEvents;
            throw err;
          }
        })
        .catch((err) => {
          if (!isActive) return;
          switch (err.name) {
            case SessionError.NotFound:
              setShowNotFoundError(true);
              break;
            case SessionError.BadSessionEvents:
              setShowBadSessionError(true);
              break;
            case SessionError.PermissionDenied:
            default:
              setShowPermissionError(true);
          }
        })
        .finally(() => {
          if (isActive) {
            setIsFetching(false);
          }
        });

      return () => {
        isActive = false;
      };
    }

    if (!hasAuthInitialized) return;

    setIsFetching(true);

    getRecording(id, user?.details?.profile?.uid, activeWorkspaceId, user?.details?.profile?.email)
      .then((res) => {
        setShowPermissionError(false);
        dispatch(sessionRecordingActions.setSessionRecordingMetadata({ id, ...res.payload }));
        try {
          const recordedSessionEvents: RQSessionEvents = decompressEvents(res.events);
          dispatch(sessionRecordingActions.setEvents(recordedSessionEvents));
        } catch (e) {
          const err = new Error("Failed to decompress session events");
          err.name = SessionError.BadSessionEvents;
          throw err;
        } finally {
          setIsFetching(false);
        }
      })
      .catch((err) => {
        switch (err.name) {
          case SessionError.NotFound:
            setShowNotFoundError(true);
            break;
          case SessionError.BadSessionEvents:
            setShowBadSessionError(true);
            break;
          case SessionError.PermissionDenied:
          default:
            setShowPermissionError(true);
        }
      });
  }, [
    dispatch,
    hasAuthInitialized,
    id,
    user?.details?.profile?.uid,
    user?.details?.profile?.email,
    activeWorkspaceId,
    isLocalMode,
  ]);

  if (showPermissionError) return <PermissionError isInsideIframe={isInsideIframe} />;
  if (showBadSessionError) return <BadSessionError />;
  if (showNotFoundError) return <NotFoundError />;

  if (isFetching) {
    return <PageLoader message="Fetching session details..." />;
  }

  return <SavedSessionViewer />;
};
