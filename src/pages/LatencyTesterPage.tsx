import PingExperienceLayout from "@/components/PingExperienceLayout";
import { usePingSession } from "@/shared/usePingSession";
import { useShareLinkState } from "@/shared/useShareLinkState";
import { useUserLocation } from "@/shared/useUserLocation";

export default function LatencyTesterPage() {
  const { userLocation, error } = useUserLocation();
  const session = usePingSession(true);
  const { testState, pingResults } = session;
  const shareState = useShareLinkState(
    testState.type === "complete"
      ? {
          clientIp: Object.values(pingResults)[0]?.clientIp,
          pingResults,
          bestTargetIndex: testState.bestTargetIndex,
          selectedTargetIndex: testState.selectedTargetIndex,
          userLocation,
        }
      : null,
  );

  return (
    <PingExperienceLayout
      session={session}
      userLocation={userLocation}
      locationError={error}
      shareState={shareState}
      onRun={session.startTest}
    />
  );
}
