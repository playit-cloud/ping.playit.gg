import { useEffect } from "react";
import PingExperienceLayout from "@/components/PingExperienceLayout";
import { usePingSession } from "@/shared/usePingSession";
import { useShareLinkState } from "@/shared/useShareLinkState";
import { useUserLocation } from "@/shared/useUserLocation";

export default function LatencyTesterPage() {
  const { userLocation, error } = useUserLocation();
  const session = usePingSession(Boolean(userLocation || error));
  const { testState, pingResults } = session;
  const { saveShare, resetShareState, shareState, handleShare } =
    useShareLinkState({
      getPayload: () =>
        testState.type === "complete"
          ? {
              clientIp: Object.values(pingResults)[0]?.clientIp,
              pingResults,
              bestTargetIndex: testState.bestTargetIndex,
              selectedTargetIndex: testState.selectedTargetIndex,
              userLocation,
            }
          : null,
    });

  useEffect(() => {
    if (testState.type === "complete" && shareState.status === "idle") {
      void saveShare();
    } else if (testState.type === "running" && shareState.status !== "idle") {
      resetShareState();
    }
  }, [testState.type, shareState.status, saveShare, resetShareState]);

  return (
    <PingExperienceLayout
      session={session}
      userLocation={userLocation}
      locationError={error}
      shareState={shareState}
      onShare={handleShare}
      onRun={session.startTest}
    />
  );
}
