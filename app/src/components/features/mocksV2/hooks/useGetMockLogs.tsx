import { getMockLogsQuery, Log } from "backend/mocks/getMockLogs";
import { onSnapshot } from "firebase/firestore";
import { useSelector } from "react-redux";
import { getUserAuthDetails } from "store/slices/global/user/selectors";
import { LOGGED_OUT_STATE_UID } from "backend/utils";
import { useEffect, useState } from "react";

interface Props {
  mockId: string;
}

export default function useGetMockLogs({ mockId }: Props) {
  const user = useSelector(getUserAuthDetails);
  const isLocalMode = !user?.details?.profile?.uid || user?.details?.profile?.uid === LOGGED_OUT_STATE_UID;
  const [logs, setLogs] = useState<Log[]>([]);

  useEffect(() => {
    if (isLocalMode) {
      setLogs([]);
      return;
    }
    if (mockId) {
      const query = getMockLogsQuery(mockId);
      const unsubscribe = onSnapshot(query, (snapshot) => {
        const newLogsData = snapshot.docs.map((doc) => {
          const logData = doc.data();
          return {
            id: doc.id,
            createdAt: logData.createdAt as Log["createdAt"],
            har: logData.HarEntry as Log["har"],
          };
        });
        setLogs(newLogsData);
      });

      return () => {
        unsubscribe();
      };
    }
  }, [mockId, isLocalMode]);

  return logs;
}
