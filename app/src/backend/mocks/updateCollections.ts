import firebaseApp from "../../firebase";
import { doc, getFirestore, Timestamp, writeBatch } from "firebase/firestore";
import { RQMockCollection } from "components/features/mocksV2/types";
import { LOGGED_OUT_STATE_UID } from "backend/utils";
import { updateLocalCollections } from "./localStore";

export const updateCollections = async (
  uid: string,
  collections: Partial<RQMockCollection>[]
): Promise<boolean | null> => {
  if (!uid || uid === LOGGED_OUT_STATE_UID) {
    return updateLocalCollections(collections);
  }

  const result = await updateCollectionsInFirebase(uid, collections);

  return result;
};

const updateCollectionsInFirebase = async (uid: string, collections: Partial<RQMockCollection>[]): Promise<boolean> => {
  try {
    const db = getFirestore(firebaseApp);
    const collectionsBatch = writeBatch(db);

    collections.forEach((collection) => {
      if (collection.id) {
        const collectionRef = doc(db, "mocks", collection.id);

        collectionsBatch.set(
          collectionRef,
          { ...collection, lastUpdatedBy: uid, updatedTs: Timestamp.now().toMillis() },
          { merge: true }
        );
      }
    });

    await collectionsBatch.commit();

    return true;
  } catch (error) {
    return false;
  }
};
