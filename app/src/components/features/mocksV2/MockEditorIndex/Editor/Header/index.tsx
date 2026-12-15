import React from "react";
import { Row, Layout, Tooltip, Col } from "antd";
import { RQBreadcrumb, RQButton } from "lib/design-system-v2/components";
import { MockType } from "components/features/mocksV2/types";
import "./index.css";
import { trackMockEditorClosed } from "modules/analytics/events/features/mocksV2";
import { useLocation } from "react-router-dom";
import { Conditional } from "components/common/Conditional";
import { RBACButton } from "features/rbac";
import { KEYBOARD_SHORTCUTS } from "../../../../../../constants/keyboardShortcuts";

interface HeaderProps {
  isNewMock: boolean;
  mockType: string;
  savingInProgress: boolean;
  handleClose: Function;
  handleSave: () => void;
  isEditorReadOnly: boolean;
}

export const MockEditorHeader: React.FC<HeaderProps> = ({
  isNewMock,
  mockType,
  savingInProgress,
  handleClose,
  handleSave,
}) => {
  const location = useLocation();

  return (
    <Layout.Header className="mock-editor-layout-header">
      <Row className="w-full">
        <Col span={4} className="header-left-section">
          <Tooltip title={`Back to ${mockType === MockType.API ? "mocks" : "files"}`} placement="bottom">
            <RQButton
              type="transparent"
              icon={<img alt="back" width="14px" height="12px" src="/assets/media/common/left-arrow.svg" />}
              onClick={() => {
                trackMockEditorClosed(mockType, "back_button");
                handleClose();
              }}
            />
          </Tooltip>
          <Conditional condition={!location.pathname.includes("rules")}>
            <RQBreadcrumb />
          </Conditional>
        </Col>
        <Col className="header-right-section">
          <RQButton
            type="secondary"
            onClick={() => {
              trackMockEditorClosed(mockType, "cancel_button");
              handleClose();
            }}
          >
            Cancel
          </RQButton>

          <RBACButton
            permission="create"
            resource="mock_api"
            type="primary"
            showHotKeyText
            hotKey={KEYBOARD_SHORTCUTS.FILE_SERVER.SAVE_FILE.hotKey}
            loading={savingInProgress}
            onClick={handleSave}
            tooltipTitle="Saving is not allowed in view-only mode."
          >
            {isNewMock ? (savingInProgress ? "Creating" : "Create") : savingInProgress ? "Saving" : "Save"}
          </RBACButton>
        </Col>
      </Row>
    </Layout.Header>
  );
};
