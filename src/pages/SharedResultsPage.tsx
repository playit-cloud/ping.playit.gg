import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import PingExperienceLayout from "@/components/PingExperienceLayout";
import { usePingSession } from "@/shared/usePingSession";
import { buildShareLocation } from "@/api/shareResults";
import { useSharedSnapshot } from "@/shared/useSharedSnapshot";

export default function SharedResultsPage() {
  const { shareId } = useParams();
  const navigate = useNavigate();
  const session = usePingSession();
  const { applySnapshot } = session;
  const shared = useSharedSnapshot(shareId);

  useEffect(() => {
    if (shared.status === "ready" && shareId) {
      applySnapshot(shared.snapshot);
    }
  }, [applySnapshot, shareId, shared]);

  return (
    <PingExperienceLayout
      session={session}
      userLocation={
        shared.status === "ready" ? shared.snapshot.userLocation : undefined
      }
      shared={shared}
      shareState={
        shareId
          ? { status: "ready", url: buildShareLocation(shareId).toString() }
          : { status: "idle" }
      }
      onRun={() => navigate("/")}
    />
  );
}
