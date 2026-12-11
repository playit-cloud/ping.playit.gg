import { useCallback, useEffect, useRef, useState } from "react";
import { createShare } from "@/api/shareResults";
import type { ShareState } from "@/shared/shareState";
import type { CreateShareRequest } from "@/shared/shareTypes";

export function useShareLinkState(payload: CreateShareRequest | null) {
  const [shareState, setShareState] = useState<ShareState>({ status: "idle" });
  const pending = useRef<AbortController | null>(null);

  const saveShare = useCallback(async () => {
    if (!payload || pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    setShareState({ status: "saving" });
    try {
      const { shareUrl } = await createShare(payload, controller.signal);
      if (!controller.signal.aborted) {
        setShareState({ status: "ready", url: shareUrl });
      }
    } catch {
      if (!controller.signal.aborted) {
        setShareState({
          status: "error",
          retry: () => setShareState({ status: "idle" }),
        });
      }
    } finally {
      if (pending.current === controller) pending.current = null;
    }
  }, [payload]);

  useEffect(() => {
    if (!payload) {
      pending.current?.abort();
      pending.current = null;
      if (shareState.status !== "idle") setShareState({ status: "idle" });
    } else if (shareState.status === "idle") {
      void saveShare();
    }
  }, [payload, saveShare, shareState.status]);

  useEffect(() => () => pending.current?.abort(), []);

  return shareState;
}
