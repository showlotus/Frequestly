export const LOCAL_MOCK_BASE_URL = "https://mock.local.test";

export const generateLocalMockUrl = ({
  endpoint,
  collectionPath = "",
}: {
  endpoint: string;
  collectionPath?: string;
}) => {
  const path = collectionPath ? `${collectionPath}/${endpoint}` : endpoint;
  return `${LOCAL_MOCK_BASE_URL}/${path}`;
};
