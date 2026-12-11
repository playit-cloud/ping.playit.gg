import { ChartNoAxesColumn, Play, RotateCw, Square } from "lucide-react";
import AppShell from "./AppShell";
import MapPanel from "./MapPanel";
import ServerRegionsSidebar from "./ServerRegionsSidebar";
import TestResultsModal from "./TestResultsModal";
import AllTestsFailedModal from "./AllTestsFailedModal";
import type { ShareState } from "@/shared/shareState";
import type { usePingSession } from "@/shared/usePingSession";
import type { useSharedSnapshot } from "@/shared/useSharedSnapshot";

type Props = {
  session: ReturnType<typeof usePingSession>;
  userLocation?: [number, number];
  locationError?: string;
  shared?: ReturnType<typeof useSharedSnapshot>;
  shareState: ShareState;
  onShare: () => void;
  onRun: () => void;
};

export default function PingExperienceLayout({
  session,
  userLocation,
  locationError,
  shared,
  shareState,
  onShare,
  onRun,
}: Props) {
  const { testState, pingResults, showResults, setShowResults } = session;
  const complete = testState.type === "complete";
  const running = testState.type === "running";
  const createdAt =
    shared?.status === "ready" ? shared.snapshot.createdAt : undefined;

  return (
    <AppShell
      shared={!!shared}
      actions={
        <>
          {complete && (
            <button
              className="button secondary"
              onClick={() => setShowResults(true)}
            >
              <ChartNoAxesColumn /> View results
            </button>
          )}
          <button
            className="button primary"
            onClick={running ? session.stopTest : onRun}
          >
            {running ? (
              <>
                <Square size={14} fill="currentColor" /> Stop test
              </>
            ) : complete && !shared ? (
              <>
                <RotateCw /> Run again
              </>
            ) : (
              <>
                <Play fill="currentColor" size={15} /> Run test
              </>
            )}
          </button>
        </>
      }
    >
      <MapPanel
        userLocation={userLocation}
        locationError={locationError}
        testState={testState}
        pingResults={pingResults}
        shared={shared}
      />
      <ServerRegionsSidebar
        pingResults={pingResults}
        testState={testState}
        onSelectTarget={(index) => {
          session.toggleSelectedTarget(index);
          if (window.matchMedia("(max-width: 940px)").matches) {
            document
              .querySelector(".overview")
              ?.scrollIntoView({ block: "nearest" });
          }
        }}
      />
      {showResults && (
        <TestResultsModal
          onClose={() => setShowResults(false)}
          pingResults={pingResults}
          onShare={onShare}
          shareState={shareState}
          sharedCreatedAt={createdAt}
        />
      )}
      {testState.type === "all-failed" && (
        <AllTestsFailedModal
          onClose={session.dismissAllFailed}
          onRetry={onRun}
        />
      )}
    </AppShell>
  );
}
