import React, { useEffect, useState } from "react";
import { RQButton } from "lib/design-system/components";
import { trackNewMockButtonClicked } from "modules/analytics/events/features/mocksV2";
import { AiOutlineCloudUpload } from "@react-icons/all-files/ai/AiOutlineCloudUpload";
import { Space, Typography } from "antd";
import { MockListSource, MockType, RQMockMetadataSchema } from "components/features/mocksV2/types";
import { MocksListContentHeader, MocksTable } from "features/mocks/screens/mocksList/components/MocksList/components";
import { MockEditorDataSchema } from "components/features/mocksV2/MockEditorIndex/types";
import { defaultEditorMock } from "components/features/mocksV2/MockEditorIndex/constants";
import MockEditorIndex from "components/features/mocksV2/MockEditorIndex";
import { useMocksActionContext } from "features/mocks/contexts/actions";

interface Props {
  records: RQMockMetadataSchema[];
  mockRecords: RQMockMetadataSchema[];
  mockType?: MockType;
  handleItemSelect: (mockId: string, url: string, isOldMock: boolean) => void;
  handleNameClick: (mockId: string, isOldMock: boolean) => void;

  // actions
  handleSelectAction?: (url: string) => void;
}

const MockPickerIndex: React.FC<Props> = ({
  records,
  mockRecords,
  mockType,
  handleItemSelect,
  handleSelectAction,
  handleNameClick,
}) => {
  const [showEditor, setShowEditor] = useState<boolean>(false);
  const [isNewMock, setIsNewMock] = useState<boolean>(false);
  const [selectedMockData, setSelectedMockData] = useState<MockEditorDataSchema>(null);
  const [showCreateMockState, setShowCreateMockState] = useState<boolean>(false);
  const { uploadMockAction } = useMocksActionContext() ?? {};

  const handleCreateNewMock = () => {
    trackNewMockButtonClicked(MockType.API, "picker_modal");
    setSelectedMockData(defaultEditorMock);
    setIsNewMock(true);
    setShowEditor(true);
  };

  const handleCloseEditor = () => {
    setShowEditor(false);
    setIsNewMock(false);
    setSelectedMockData(null);
  };

  useEffect(() => {
    setShowCreateMockState(!mockRecords?.length);
  }, [mockRecords?.length]);

  if (showEditor) {
    return (
      <MockEditorIndex
        isNew={isNewMock}
        mockType={selectedMockData?.type}
        fileType={selectedMockData?.fileType}
        selectOnSave={handleSelectAction}
        handleCloseEditorFromPicker={handleCloseEditor}
        isEditorOpenInModal={true}
      />
    );
  }

  if (mockRecords.length && !showCreateMockState) {
    return (
      <>
        <MocksListContentHeader
          source={MockListSource.PICKER_MODAL}
          handleCreateNewMockFromPickerModal={() => setShowCreateMockState(true)}
        />

        <MocksTable
          records={records}
          filteredRecords={mockRecords}
          handleItemSelect={handleItemSelect}
          handleNameClick={handleNameClick}
          handleSelectAction={handleSelectAction}
        />
      </>
    );
  } else if (showCreateMockState) {
    return (
      <div className="empty-mocks-picker-container">
        <Typography.Title level={4}>{mockRecords?.length ? "Create file" : "No files created yet"}</Typography.Title>
        <Typography.Text type="secondary" className="mt-8">
          Host JSON files locally and serve them to fetch/XHR requests on your pages.
        </Typography.Text>
        <Space className="mt-8">
          <RQButton
            type="default"
            icon={<AiOutlineCloudUpload />}
            className="upload-btn"
            onClick={() => uploadMockAction(mockType)}
          >
            <span> Upload File</span>
          </RQButton>
          <RQButton type="primary" className="getting-started-btn" onClick={handleCreateNewMock}>
            Create JSON file
          </RQButton>
        </Space>
      </div>
    );
  }
};

export default MockPickerIndex;
