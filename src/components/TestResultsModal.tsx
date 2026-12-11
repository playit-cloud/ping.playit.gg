import { ArrowUpRight } from "lucide-react";
import Modal from "./Modal";
import ShareResultPanel from "./ShareResultPanel";
import { regionLabel, serverCity } from "@/shared/formatRegion";
import type { ShareState } from "@/shared/shareState";
import type { PingResults, PingSummary } from "@/shared/shareTypes";

type Props = {
  onClose: () => void;
  pingResults: PingResults;
  shareState: ShareState;
  sharedCreatedAt?: string;
};

function RouteSummary({
  title,
  result,
  region,
}: {
  title: string;
  result?: PingSummary;
  region?: string;
}) {
  const city = serverCity(result);
  const sameCity = region?.split(",")[0] === city;
  return (
    <div>
      <h3>{title}</h3>
      {result && !result.error ? (
        <>
          <strong>
            {Math.round(result.latencyAvg)} <small>ms</small>
          </strong>
          <p>
            {region && !sameCity && (
              <>
                {region}
                <span className="route-divider"> · </span>
              </>
            )}
            <span className="route-city">{sameCity ? region : city}</span>
          </p>
        </>
      ) : (
        <p className="error">Unreachable</p>
      )}
    </div>
  );
}

export default function TestResultsModal({
  onClose,
  pingResults,
  shareState,
  sharedCreatedAt,
}: Props) {
  const global = pingResults.GlobalAnycast;
  const [regionalId, regional] =
    Object.entries(pingResults)
      .filter(([id, result]) => id !== "GlobalAnycast" && !result.error)
      .sort(([, a], [, b]) => a.latencyAvg - b.latencyAvg)[0] ?? [];
  const regionalName = regionalId && regionLabel(regionalId);
  const comparable = global && !global.error && regional;
  const savings = comparable
    ? Math.round(global.latencyAvg) - Math.round(regional.latencyAvg)
    : 0;
  const faster = savings > 0 && global.dc_id !== regional.dc_id;
  const globalEstimate = faster ? global.latencyAvg + regional.latencyAvg : 0;
  const regionalEstimate = faster ? regional.latencyAvg * 2 : 0;

  return (
    <Modal
      title={sharedCreatedAt ? "Shared test results" : "Test results"}
      onClose={onClose}
    >
      {sharedCreatedAt && (
        <p>Recorded {new Date(sharedCreatedAt).toLocaleString()}</p>
      )}
      <div className="comparison">
        <RouteSummary title="Global Anycast" result={global} />
        <RouteSummary
          title="Best regional"
          result={regional}
          region={regionalName}
        />
      </div>
      {!comparable ? (
        <p>
          Some servers were unreachable. Run the test again to compare both
          routes.
        </p>
      ) : faster ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p>
              A regional tunnel measured <b>{savings} ms lower</b> ping.
            </p>
            <a
              className="text-link"
              href="https://playit.gg/account/upgrade?ref=ping"
              target="_blank"
              rel="noopener noreferrer"
            >
              Get Premium <ArrowUpRight />
            </a>
          </div>
          <div className="estimate">
            <h3>Estimated in-game latency</h3>
            <p>
              Global Anycast · Free <b>{Math.round(globalEstimate)} ms</b>
            </p>
            <progress
              aria-label="Global estimate"
              max={globalEstimate}
              value={globalEstimate}
            />
            <p>
              {regionalName} · Premium <b>{Math.round(regionalEstimate)} ms</b>
            </p>
            <progress
              aria-label="Regional estimate"
              max={globalEstimate}
              value={regionalEstimate}
            />
          </div>
        </>
      ) : (
        <p>
          {global.dc_id === regional.dc_id
            ? "Global Anycast and the best regional route reached the same server."
            : savings < 0
              ? `Global Anycast measured ${-savings} ms lower ping than the best regional route.`
              : "Global Anycast matched the best regional ping."}
        </p>
      )}
      <p>
        Actual in-game latency also depends on the game host’s connection.{" "}
        <a
          className="text-link"
          href="https://playit.gg/support/how-to-lower-ping/"
          target="_blank"
          rel="noopener noreferrer"
        >
          Learn more <ArrowUpRight />
        </a>
      </p>
      <ShareResultPanel shareState={shareState} />
    </Modal>
  );
}
