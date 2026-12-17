import React, { useEffect } from "react";
import { Col } from "antd";
import { SettingsPrimarySidebar } from "../SettingsPrimarySidebar";
import { SettingsSidebar } from "../SettingsSidebar";
import { SecondarySidebarLayout } from "componentsV2/SecondarySidebar";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { trackAppSettingsViewed } from "features/settings/analytics";
import PATHS from "config/constants/sub/paths";
import { redirectToGlobalSettings, redirectToProfileSettings } from "utils/RedirectionUtils";
import { getUserAuthDetails } from "store/slices/global/user/selectors";
import { useSelector } from "react-redux";
import { isDesktopMode, isExtensionPage } from "utils/AppUtils";
import { isFeatureCompatible } from "utils/CompatibilityUtils";
import FEATURES from "config/constants/sub/features";
import { getUserOS } from "utils/osUtils";
import "./index.scss";

const SettingsIndex: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const user = useSelector(getUserAuthDetails);
  const isExtension = isExtensionPage();
  const { state } = location;

  useEffect(() => {
    trackAppSettingsViewed(location.pathname, state?.source);
  }, [location.pathname, state?.source]);

  useEffect(() => {
    if (location.pathname === PATHS.SETTINGS.RELATIVE) {
      if (!isExtension && user.details?.profile?.uid) {
        redirectToProfileSettings(navigate, window.location.pathname, "settings");
      } else {
        redirectToGlobalSettings(navigate);
      }
    }
  }, [navigate, location.pathname, user.details?.profile?.uid, isExtension]);

  const isDesktopFramelessMode = isDesktopMode() && isFeatureCompatible(FEATURES.FRAMELESS_DESKTOP_APP);

  const settingsContent = (
    <Col className="settings-content-wrapper">
      <Col className="settings-content">
        <Outlet />
        <br />
      </Col>
    </Col>
  );

  return (
    <div
      className={`settings-index-wrapper ${
        isDesktopFramelessMode ? `app-mode-desktop app-mode-desktop-${getUserOS()}` : ""
      }`}
    >
      {isDesktopFramelessMode && <div className="settings-header-draggable" />}
      {isExtension ? (
        <SecondarySidebarLayout secondarySidebar={<SettingsSidebar />}>{settingsContent}</SecondarySidebarLayout>
      ) : (
        <div className="settings-index">
          <SettingsPrimarySidebar />
          {settingsContent}
        </div>
      )}
    </div>
  );
};

export default SettingsIndex;
