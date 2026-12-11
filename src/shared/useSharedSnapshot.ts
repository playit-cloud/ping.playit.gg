import { useEffect, useState } from "react";
import { getSharedSnapshot } from "@/api/shareResults";
import type { ShareSnapshot } from "@/shared/shareTypes";

type SharedSnapshotState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ready"; snapshot: ShareSnapshot }
  | { status: "error"; message: string; retry: () => void };

export function useSharedSnapshot(shareId?: string) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<SharedSnapshotState>(
    shareId ? { status: "loading" } : { status: "idle" },
  );

  useEffect(() => {
    if (!shareId) {
      setState({ status: "idle" });
      return;
    }

    const controller = new AbortController();
    setState({ status: "loading" });

    (async () => {
      try {
        const snapshot = await getSharedSnapshot(shareId, controller.signal);
        setState({ status: "ready", snapshot });
      } catch {
        if (controller.signal.aborted) {
          return;
        }

        setState({
          status: "error",
          message:
            "This link may be incorrect or the results may be unavailable. Check the link or try again.",
          retry: () => setAttempt((value) => value + 1),
        });
      }
    })();

    return () => controller.abort();
  }, [shareId, attempt]);

  return state;
}
