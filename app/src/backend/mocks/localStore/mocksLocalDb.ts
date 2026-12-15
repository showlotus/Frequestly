import Dexie, { EntityTable } from "dexie";
import { RQMockCollection, RQMockSchema } from "components/features/mocksV2/types";

export type LocalMockRecord = RQMockSchema | RQMockCollection;

type MocksLocalDb = Dexie & {
  mocks: EntityTable<LocalMockRecord, "id">;
};

const mocksLocalDb = new Dexie("mocksLocalStorageDB") as MocksLocalDb;

mocksLocalDb.version(1).stores({
  mocks: "id",
});

export default mocksLocalDb;
