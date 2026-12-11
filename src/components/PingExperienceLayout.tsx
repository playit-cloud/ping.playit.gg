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
  onRun: () => void;
};

export default function PingExperienceLayout({
  session,
  userLocation,
  locationError,
  shared,
  shareState,
  onRun,
}: Props) {
  const { testState, pingResults, showResults, setShowResults } = session;
  const complete =
    testState.type === "complete" && (!shared || shared.status === "ready");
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
              className="button primary"
              onClick={() => setShowResults(true)}
            >
              <ChartNoAxesColumn /> View results
            </button>
          )}
          <button
            className={
              complete || running ? "button secondary" : "button primary"
            }
            disabled={!shared && testState.type === "waiting"}
            onClick={running ? session.stopTest : onRun}
          >
            {!shared && testState.type === "waiting" ? (
              "Starting…"
            ) : running ? (
              <>
                <Square size={14} fill="currentColor" /> Stop test
              </>
            ) : !shared ? (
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
      {shared && (shared.status !== "ready" || testState.type === "waiting") ? (
        <section className="share-notice panel">
          {shared.status === "error" ? (
            <>
              <h2 role="alert">Couldn’t load shared results</h2>
              <p>{shared.message}</p>
              <button className="button secondary" onClick={shared.retry}>
                <RotateCw /> Try again
              </button>
            </>
          ) : (
            <h2 role="status">Loading results…</h2>
          )}
        </section>
      ) : (
        <>
          <MapPanel
            userLocation={userLocation}
            locationError={locationError}
            testState={testState}
            pingResults={pingResults}
            shared={!!shared}
            bestIndex={session.bestTargetIndex}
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
              shareState={shareState}
              sharedCreatedAt={createdAt}
            />
          )}
          {testState.type === "all-failed" && !testState.dismissed && (
            <AllTestsFailedModal
              onClose={session.dismissAllFailed}
              onRetry={onRun}
            />
          )}
        </>
      )}
    </AppShell>
  );
}
