import { LOGGED_OUT_STATE_UID } from "backend/utils";

export const getMocksOwnerUid = (user: any): string => user?.details?.profile?.uid || LOGGED_OUT_STATE_UID;
