import React from "react";
import { useLocation } from "react-router-dom";
import { Row } from "antd";
import APP_CONSTANTS from "config/constants";
import { Footer } from "antd/lib/layout/layout";
import { getExtensionVersion, isExtensionInstalled } from "actions/ExtensionActions";
import { getAppVersion, isAppInstalled } from "actions/DesktopActions";
import "./Footer.css";

const { PATHS } = APP_CONSTANTS;
const PAGES_WITHOUT_FOOTER = [PATHS.SETTINGS.RELATIVE];

const AppFooter: React.FC = () => {
  const { pathname } = useLocation();

  if (PAGES_WITHOUT_FOOTER.some((path) => pathname.includes(path))) return null;

  return (
    <Footer className="app-layout-footer">
      <Row align="middle" justify="space-between" className="w-full">
        <div className="display-flex items-center">
          {isExtensionInstalled() && <span className="extension-version">v{getExtensionVersion()}</span>}
          {isAppInstalled() && <span className="extension-version">v{getAppVersion()}</span>}
        </div>
      </Row>
    </Footer>
  );
};

export default AppFooter;
