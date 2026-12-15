import { useSelector } from "react-redux";
import { Header } from "antd/lib/layout/layout";
import WorkspaceSelector from "./WorkspaceSelector/WorkspaceSelector";
import DesktopAppProxyInfo from "components/sections/Navbars/NavbarRightContent/DesktopAppProxyInfo";
import { RQButton } from "lib/design-system-v2/components";
import Settings from "assets/icons/settings.svg?react";
import { redirectToSettings } from "utils/RedirectionUtils";
import { useNavigate } from "react-router-dom";
import { isSafariBrowser } from "actions/ExtensionActions";
import { getAppMode } from "store/selectors";
import { CONSTANTS as GLOBAL_CONSTANTS } from "@requestly/requestly-core";
import { Col } from "antd";
import PremiumPlanBadge from "./PremiumPlanBadge/PremiumPlanBadge";
import { getUserAuthDetails } from "store/slices/global/user/selectors";
import "./menuHeader.scss";

export const MenuHeader = () => {
  const navigate = useNavigate();
  const appMode = useSelector(getAppMode);
  const user = useSelector(getUserAuthDetails);

  return (
    <Header className="app-primary-header">
      <div className="app-primary-header-section app-primary-header__left">
        <WorkspaceSelector />
      </div>
      <div className="app-primary-header-section app-primary-header__mid no-drag">
        <DesktopAppProxyInfo />
      </div>
      <div className="app-primary-header-section app-primary-header__right no-drag">
        <div className="header-gap-wide">
          {!isSafariBrowser() &&
            (appMode === GLOBAL_CONSTANTS.APP_MODES.DESKTOP ||
              (appMode !== GLOBAL_CONSTANTS.APP_MODES.DESKTOP &&
                user?.details?.planDetails?.status !== "canceled")) && (
              <Col className="no-drag">
                <PremiumPlanBadge />
              </Col>
            )}

          {/* TEMPORARY DISABLED */}
          {/* <RQButton
            size="small"
            className="header-search-btn no-drag"
            onClick={() => dispatch(globalActions.updateIsCommandBarOpen(true))}
          >
            <div className="header-search-btn-content">
              <SearchOutlined /> Search
            </div>
            <div className="search-shortcut-annotation">⌘+K</div>
          </RQButton> */}
        </div>
        <div className="app-primary-header__right-section">
          <RQButton
            type="transparent"
            icon={<Settings />}
            onClick={() => redirectToSettings(navigate, window.location.pathname, "header")}
          />
        </div>
      </div>
    </Header>
  );
};
