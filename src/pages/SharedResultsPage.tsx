import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import PingExperienceLayout from "@/components/PingExperienceLayout";
import { usePingSession } from "@/shared/usePingSession";
import { useShareLinkState } from "@/shared/useShareLinkState";
import { useSharedSnapshot } from "@/shared/useSharedSnapshot";

export default function SharedResultsPage() {
  const { shareId } = useParams();
  const navigate = useNavigate();
  const session = usePingSession();
  const { applySnapshot } = session;
  const { markLoadedShare, shareState, handleShare } = useShareLinkState({
    getPayload: () => null,
  });
  const shared = useSharedSnapshot(shareId);

  useEffect(() => {
    if (shared.status === "ready" && shareId) {
      applySnapshot(shared.snapshot);
      markLoadedShare(shareId);
    }
  }, [applySnapshot, markLoadedShare, shareId, shared]);

  return (
    <PingExperienceLayout
      session={session}
      userLocation={
        shared.status === "ready" ? shared.snapshot.userLocation : undefined
      }
      shared={shared}
      shareState={shareState}
      onShare={handleShare}
      onRun={() => navigate("/")}
    />
  );
}
