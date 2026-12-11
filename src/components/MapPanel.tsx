import { Activity, AudioLines, CheckCircle2, Trophy } from "lucide-react";
import MapChart from "./MapChart";
import { regionLabel } from "@/shared/formatRegion";
import pingTargets from "@/shared/pingTargets";
import type { PingResults } from "@/shared/shareTypes";
import { getBestTargetIndex, type TestState } from "@/shared/testState";
import type { useSharedSnapshot } from "@/shared/useSharedSnapshot";

type Props = {
  userLocation?: [number, number];
  locationError?: string;
  pingResults: PingResults;
  testState: TestState;
  shared?: ReturnType<typeof useSharedSnapshot>;
};

export default function MapPanel({
  userLocation,
  locationError,
  pingResults,
  testState,
  shared,
}: Props) {
  const running = testState.type === "running";
  const complete = testState.type === "complete";
  const bestIndex = complete
    ? testState.bestTargetIndex
    : getBestTargetIndex(pingResults);
  const best = bestIndex === undefined ? undefined : pingTargets[bestIndex];
  const active = running
    ? pingTargets[testState.currentTargetIndex]
    : complete && testState.selectedTargetIndex !== undefined
      ? pingTargets[testState.selectedTargetIndex]
      : best;
  const result = active && pingResults[active.id];
  const measured = result && !result.error ? result : undefined;
  const count = running
    ? testState.currentTargetIndex + 1
    : Object.keys(pingResults).length;
  const activeName = active ? regionLabel(active.name) : "";
  let title = count ? "Test stopped" : "Ready to test";
  if (shared?.status === "error") title = shared.message;
  else if (shared?.status === "loading") title = "Loading results…";
  else if (running) title = `Testing ${activeName}…`;
  else if (complete)
    title = `${shared ? "Shared results" : "Test complete"} · ${activeName}`;
  else if (testState.type === "all-failed") title = "No servers reached";

  return (
    <section className="overview" aria-label="Test overview">
      <MapChart
        userLocation={userLocation}
        locationError={locationError}
        focusedId={measured?.dc_id}
        pingResults={pingResults}
      />
      <div className="readings panel">
        <div className="progress-heading">
          <h2 role="status">
            {running && (
              <span className="equalizer" aria-hidden>
                <i />
                <i />
                <i />
                <i />
                <i />
              </span>
            )}
            {complete && <CheckCircle2 className="success" />}
            {title}
          </h2>
          {shared?.status !== "error" && (
            <span>
              <b>{count}</b> / {pingTargets.length} regions
            </span>
          )}
        </div>
        <progress
          aria-label="Regions tested"
          value={count}
          max={pingTargets.length}
        />
        <dl className="metrics">
          <div>
            <dt>
              <Activity /> Ping
            </dt>
            <dd>
              {measured ? Math.round(measured.latencyAvg) : "—"}{" "}
              <small>ms</small>
            </dd>
          </div>
          <div>
            <dt>
              <AudioLines /> Jitter
            </dt>
            <dd>
              {measured ? measured.latencyJitter.toFixed(1) : "—"}{" "}
              <small>ms</small>
            </dd>
          </div>
          <div>
            <dt>
              <Trophy /> Best region
            </dt>
            <dd>{best ? regionLabel(best.name) : "—"}</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
