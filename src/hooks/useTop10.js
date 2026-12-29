import { useCallback, useState } from "react";
import {
  TOP10_LIMIT,
  qualifiesForTop10,
  readTop10,
  saveTop10,
} from "../utils/top10";

export function useTop10(storageKey, limit = TOP10_LIMIT) {
  const [snapshot, setSnapshot] = useState(() => ({
    key: storageKey,
    scores: readTop10(storageKey, limit),
  }));

  // Derive synchronously when the caller switches boards (for example from
  // 5-round to 10-round mode) without an extra state-sync effect.
  const scores =
    snapshot.key === storageKey
      ? snapshot.scores
      : readTop10(storageKey, limit);

  const refresh = useCallback(() => {
    const next = readTop10(storageKey, limit);
    setSnapshot({ key: storageKey, scores: next });
    return next;
  }, [storageKey, limit]);

  const qualifies = useCallback(
    (entry) =>
      qualifiesForTop10(readTop10(storageKey, limit), entry, limit),
    [storageKey, limit],
  );

  const addScore = useCallback(
    (entry) => {
      const next = saveTop10(storageKey, entry, limit);
      setSnapshot({ key: storageKey, scores: next });
      return next;
    },
    [storageKey, limit],
  );

  return { scores, qualifies, addScore, refresh };
}
