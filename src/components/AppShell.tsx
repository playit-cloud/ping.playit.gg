import { useState, type ReactNode } from "react";
import { ArrowUpRight, CircleHelp } from "lucide-react";
import playitLogo from "@/images/playit-logo.png";
import Modal from "./Modal";

type Props = {
  actions: ReactNode;
  shared: boolean;
  children: ReactNode;
};

export default function AppShell({ actions, shared, children }: Props) {
  const [help, setHelp] = useState(false);
  return (
    <>
      <header className="topbar">
        <div className="container-width flex items-center justify-between">
          <a href="https://playit.gg">
            <img src={playitLogo} alt="playit.gg" />
          </a>
          <nav className="flex items-center">
            <button onClick={() => setHelp(true)}>
              <CircleHelp /> How it works
            </button>
            <a
              href="https://playit.gg"
              target="_blank"
              rel="noopener noreferrer"
            >
              Visit playit.gg <ArrowUpRight />
            </a>
          </nav>
        </div>
      </header>
      <main className="container-width">
        <div className="intro">
          <h1>
            {shared ? (
              <>
                Shared <span>results</span>
              </>
            ) : (
              <>
                Latency <span>test</span>
              </>
            )}
          </h1>
          <p>
            {shared
              ? "Saved measurements from a playit.gg latency test."
              : "Find the fastest playit.gg region for your connection."}
          </p>
          <div className="actions">{actions}</div>
        </div>
        <div className="dashboard">{children}</div>
      </main>
      {help && (
        <Modal title="How it works" onClose={() => setHelp(false)}>
          <p>
            Your browser sends a series of requests to each playit.gg region.
            The map shows the responding server and, when available, your
            approximate location.
          </p>
          <dl className="help-definitions">
            <dt>Ping</dt>
            <dd>
              The average round-trip time in milliseconds. Lower ping means a
              faster response.
            </dd>
            <dt>Jitter</dt>
            <dd>
              How much the round-trip times vary. Lower jitter means a steadier
              connection.
            </dd>
            <dt>Best region</dt>
            <dd>
              The region with the lowest average ping. Once the test finishes,
              select any measured region to inspect its route.
            </dd>
          </dl>
          <a
            className="text-link"
            href="https://playit.gg/support/how-to-lower-ping/"
            target="_blank"
            rel="noopener noreferrer"
          >
            How to lower your ping <ArrowUpRight />
          </a>
        </Modal>
      )}
    </>
  );
}
