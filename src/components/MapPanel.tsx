import { Activity, AudioLines, CheckCircle2, Trophy } from "lucide-react";
import MapChart from "./MapChart";
import { regionLabel } from "@/shared/formatRegion";
import pingTargets from "@/shared/pingTargets";
import type { PingResults } from "@/shared/shareTypes";
import type { TestState } from "@/shared/testState";

type Props = {
  userLocation?: [number, number];
  locationError?: string;
  pingResults: PingResults;
  testState: TestState;
  shared: boolean;
  bestIndex?: number;
};

export default function MapPanel({
  userLocation,
  locationError,
  pingResults,
  testState,
  shared,
  bestIndex,
}: Props) {
  const running = testState.type === "running";
  const complete = testState.type === "complete";
  const stopped = testState.type === "stopped";
  const best = bestIndex === undefined ? undefined : pingTargets[bestIndex];
  const active = running
    ? pingTargets[testState.currentTargetIndex]
    : (complete || stopped) && testState.selectedTargetIndex !== undefined
      ? pingTargets[testState.selectedTargetIndex]
      : best;
  const result = active && pingResults[active.id];
  const measured = result && !result.error ? result : undefined;
  const count = running
    ? testState.currentTargetIndex
    : Object.keys(pingResults).length;
  const activeName = active ? regionLabel(active.name) : "";
  let title = "Starting test…";
  if (running) title = `Testing ${activeName}…`;
  else if (stopped)
    title = active ? `Test stopped · ${activeName}` : "Test stopped";
  else if (complete)
    title = `${shared ? "Shared results" : "Test complete"} · ${activeName}`;
  else if (testState.type === "all-failed") title = "No servers reached";

  return (
    <section className="overview" aria-label="Test overview">
      <MapChart
        userLocation={userLocation}
        locationError={locationError}
        focusedId={measured?.dc_id}
        followSelection={complete || stopped}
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
          <span>
            <b>{count}</b> / {pingTargets.length}{" "}
            <span className="count-unit">regions</span>
          </span>
        </div>
        <progress
          aria-label="Regions tested"
          className={
            stopped || testState.type === "all-failed"
              ? "incomplete"
              : undefined
          }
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
              <Trophy /> {running || stopped ? "Best so far" : "Best region"}
            </dt>
            <dd>{best ? regionLabel(best.name) : "—"}</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
