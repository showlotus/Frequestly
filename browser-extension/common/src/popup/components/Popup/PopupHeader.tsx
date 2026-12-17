import React, { useCallback } from "react";
import { Button, Col, Row, Switch, Typography, Tooltip } from "antd";
import { getAppURL } from "../../../appUrl";
import { safeCreateTab } from "../../../runtime";
import { EVENT, sendEvent } from "../../events";
import { getExtensionVersion } from "../../utils";

interface PopupHeaderProps {
  isExtensionEnabled: boolean;
  handleToggleExtensionStatus: (newStatus: boolean) => void;
}

const PopupHeader: React.FC<PopupHeaderProps> = ({ isExtensionEnabled, handleToggleExtensionStatus }) => {
  const onOpenAppButtonClick = useCallback(() => {
    safeCreateTab(getAppURL("/rules/my-rules?source=popup"));
    sendEvent(EVENT.OPEN_APP_CLICKED);
  }, []);

  return (
    <div className="popup-header">
      <div className="popup-header-workspace-section">
        <img className="product-logo" src="/resources/images/48x48.png" />
        <span className="extension-version">v{getExtensionVersion()}</span>
      </div>

      <Row align="middle" gutter={16}>
        <Col>
          <Row align="middle">
            <Tooltip
              open={!isExtensionEnabled}
              title="Please switch on the Requestly extension. When paused, rules won't be applied and sessions won't be recorded."
              overlayClassName="enable-extension-tooltip"
              color="var(--neutrals-black)"
              overlayInnerStyle={{ fontSize: "14px" }}
            >
              <Switch
                checked={isExtensionEnabled}
                onChange={handleToggleExtensionStatus}
                size="small"
                className="pause-switch"
              />
            </Tooltip>
            <Typography.Text>{`Requestly ${isExtensionEnabled ? "running" : "paused"}`}</Typography.Text>
          </Row>
        </Col>
        <Col>
          <Button type="primary" className="open-app-btn" onClick={onOpenAppButtonClick}>
            Open dashboard
          </Button>
        </Col>
      </Row>
    </div>
  );
};

export default PopupHeader;
