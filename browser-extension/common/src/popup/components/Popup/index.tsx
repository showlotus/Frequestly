import React, { useCallback, useEffect, useState } from "react";
import PopupTabs from "../PopupTabs";
import { EXTENSION_MESSAGES } from "../../../constants";
import config from "../../../config";
import { safeQueryTabs, safeSendRuntimeMessage } from "../../../runtime";
import PopupHeader from "./PopupHeader";
import { HttpsRuleOptions } from "../HttpsRuleOptions";
import { EVENT, sendEvent } from "../../events";
import SessionRecordingView from "../SessionRecording/SessionRecordingView";
import { getExtensionVersion } from "../../utils";
import { BlockedExtensionView } from "../BlockedExtensionView/BlockedExtensionView";
import DesktopAppProxy from "../DesktopAppProxy/DesktopAppProxy";
import { ConnectedToDesktopView } from "../DesktopAppProxy/components/ConnectedToDesktopView/ConnectedToDesktopView";
import "./popup.css";
import { message } from "antd";
import { ApiClientContainer } from "../ApiClientContainer/ApiClientContainer";

const Popup: React.FC = () => {
  const [ifNoRulesPresent, setIfNoRulesPresent] = useState<boolean>(true);
  const [isExtensionEnabled, setIsExtensionEnabled] = useState<boolean>(true);
  const [isBlockedOnTab, setIsBlockedOnTab] = useState<boolean>(false);
  const [currentTab, setCurrentTab] = useState<chrome.tabs.Tab>(null);
  const [isProxyApplied, setIsProxyApplied] = useState<boolean>(false);
  const [isDesktopAppOpen, setIsDesktopAppOpen] = useState(false);
  const [isSessionReplayEnabled, setIsSessionReplayEnabled] = useState<boolean>(false);

  useEffect(() => {
    safeQueryTabs({ active: true, currentWindow: true }).then(([activeTab]) => {
      setCurrentTab(activeTab);
    });
  }, []);

  useEffect(() => {
    safeSendRuntimeMessage<boolean>({ action: EXTENSION_MESSAGES.CHECK_IF_NO_RULES_PRESENT }).then(
      (noRulesPresent) => {
        if (typeof noRulesPresent !== "boolean") {
          return;
        }
        setIfNoRulesPresent(noRulesPresent);
        sendEvent(EVENT.POPUP_OPENED, {
          onboarding_screen_viewed: noRulesPresent,
        });
      }
    );

    safeSendRuntimeMessage<boolean>({ action: EXTENSION_MESSAGES.CHECK_IF_EXTENSION_ENABLED }).then((isEnabled) => {
      if (typeof isEnabled === "boolean") {
        setIsExtensionEnabled(isEnabled);
      }
    });
  }, []);

  useEffect(() => {
    safeSendRuntimeMessage<boolean>({
      action: EXTENSION_MESSAGES.IS_EXTENSION_BLOCKED_ON_TAB,
      tabUrl: currentTab?.url,
    }).then((isBlocked) => {
      if (typeof isBlocked === "boolean") {
        setIsBlockedOnTab(isBlocked);
      }
    });
  }, [currentTab]);

  useEffect(() => {
    safeSendRuntimeMessage<boolean>({
      action: EXTENSION_MESSAGES.IS_SESSION_REPLAY_ENABLED,
    }).then((isEnabled) => {
      if (typeof isEnabled === "boolean") {
        setIsSessionReplayEnabled(isEnabled);
      }
    });
  }, []);

  const checkIfDesktopAppOpen = useCallback(() => {
    if (config.APP_IN_EXTENSION) {
      setIsDesktopAppOpen(false);
      return;
    }

    safeSendRuntimeMessage<boolean>({ action: EXTENSION_MESSAGES.CHECK_IF_DESKTOP_APP_OPEN }).then((isOpen) => {
      setIsDesktopAppOpen(!!isOpen);
    });
  }, []);

  useEffect(() => {
    checkIfDesktopAppOpen();
  }, [checkIfDesktopAppOpen]);

  const handleToggleExtensionStatus = useCallback((newStatus: boolean) => {
    console.log("[Popup] handleToggleExtensionStatus", {
      newStatus,
    });
    safeSendRuntimeMessage<{ success?: boolean; updatedStatus?: boolean }>({
      action: EXTENSION_MESSAGES.TOGGLE_EXTENSION_STATUS,
      newStatus,
    }).then((response) => {
      console.log("[Popup] handleToggleExtensionStatus response", {
        response,
      });
      if (!response?.success) {
        message.error("Cannot update extension status. Please contact support.", 0.75);
        return;
      }
      setIsExtensionEnabled(response.updatedStatus);
      sendEvent(EVENT.EXTENSION_STATUS_TOGGLED, {
        isEnabled: response.updatedStatus,
      });
    });
  }, []);

  const isConnectedToDesktopApp = !config.APP_IN_EXTENSION && isProxyApplied;

  return (
    <>
      <div className="popup">
        {isConnectedToDesktopApp ? (
          <ConnectedToDesktopView onDisconnectClick={() => setIsProxyApplied(false)} />
        ) : (
          <>
            <PopupHeader
              isExtensionEnabled={isExtensionEnabled}
              handleToggleExtensionStatus={handleToggleExtensionStatus}
            />
            <div className="popup-body">
              {isBlockedOnTab ? (
                <BlockedExtensionView />
              ) : (
                <>
                  {!isExtensionEnabled && <div className="extension-paused-overlay"></div>}
                  <div className="popup-content">
                    {ifNoRulesPresent || isProxyApplied || isDesktopAppOpen ? (
                      <HttpsRuleOptions />
                    ) : (
                      <PopupTabs isSessionReplayEnabled={isSessionReplayEnabled} />
                    )}
                    {isSessionReplayEnabled && <SessionRecordingView />}
                    {!config.APP_IN_EXTENSION && (
                      <DesktopAppProxy
                        isProxyApplied={isProxyApplied}
                        onProxyStatusChange={setIsProxyApplied}
                        isDesktopAppOpen={isDesktopAppOpen}
                      />
                    )}
                    <ApiClientContainer />
                  </div>
                </>
              )}
            </div>
          </>
        )}

        <div className="popup-footer">
          <div className="extension-version">v{getExtensionVersion()}</div>
        </div>
      </div>
    </>
  );
};

export default Popup;
