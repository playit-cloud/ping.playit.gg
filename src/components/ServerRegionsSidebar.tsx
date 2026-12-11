import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Search,
  Trophy,
  X,
} from "lucide-react";
import pingTargets from "@/shared/pingTargets";
import { formatRegion, regionLabel, serverCity } from "@/shared/formatRegion";
import type { PingResults } from "@/shared/shareTypes";
import type { TestState } from "@/shared/testState";
import RegionIcon from "./RegionIcon";

type Props = {
  pingResults: PingResults;
  testState: TestState;
  onSelectTarget: (index: number) => void;
};

const columns = { name: "Region", latencyAvg: "Ping", latencyJitter: "Jitter" };
type Column = keyof typeof columns;
const rows = pingTargets.map((target, index) => ({
  index,
  id: target.id,
  name: regionLabel(target.name),
}));

export default function ServerRegionsSidebar({
  pingResults,
  testState,
  onSelectTarget,
}: Props) {
  const [sort, setSort] = useState<{ key: Column; direction: number }>();
  const [query, setQuery] = useState<string>();
  const list = useRef<HTMLDivElement>(null);
  const runningIndex =
    testState.type === "running" ? testState.currentTargetIndex : undefined;
  const selectable =
    testState.type === "complete" || testState.type === "stopped";
  const searchButton = useRef<HTMLButtonElement>(null);
  const focusedIndex = selectable
    ? (testState.selectedTargetIndex ?? testState.bestTargetIndex)
    : runningIndex;

  useEffect(() => {
    const container = list.current;
    const row = container?.querySelector<HTMLElement>(
      '.testing, [aria-pressed="true"]',
    );
    if (!container || !row || sort || query) return;
    const observer = new ResizeObserver(() => {
      if (
        row.offsetTop < container.scrollTop ||
        row.offsetTop + row.offsetHeight >
          container.scrollTop + container.clientHeight
      ) {
        container.scrollTop = Math.max(
          0,
          row.offsetTop -
            Math.floor(container.clientHeight / row.offsetHeight / 2) *
              row.offsetHeight,
        );
      }
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [focusedIndex, sort, query]);

  const search = query?.trim().toLowerCase();
  const visible = rows.filter(
    (row) =>
      !search ||
      formatRegion(row.id).toLowerCase().includes(search) ||
      row.name.toLowerCase().includes(search) ||
      serverCity(pingResults[row.id]).toLowerCase().includes(search),
  );
  if (sort) {
    const { key, direction } = sort;
    visible.sort((a, b) => {
      if (key === "name") return direction * a.name.localeCompare(b.name);
      const left = pingResults[a.id];
      const right = pingResults[b.id];
      if (!left || left.error) return right && !right.error ? 1 : 0;
      if (!right || right.error) return -1;
      return direction * (left[key] - right[key]);
    });
  }

  return (
    <section className="regions panel" aria-label="Server regions">
      <div className="regions-heading">
        {query === undefined ? (
          <h2>
            Server regions <span>{pingTargets.length}</span>
          </h2>
        ) : (
          <input
            type="search"
            placeholder="Search by region or city"
            aria-label="Search regions"
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.preventDefault();
                setQuery(undefined);
                searchButton.current?.focus();
              }
            }}
          />
        )}
        <button
          ref={searchButton}
          className="icon-button"
          aria-label={query === undefined ? "Search regions" : "Close search"}
          onClick={() => setQuery(query === undefined ? "" : undefined)}
        >
          {query === undefined ? <Search /> : <X />}
        </button>
      </div>
      <div className="region-grid column-labels">
        {(Object.keys(columns) as Column[]).map((key) => {
          const current = sort?.key === key;
          const Icon = !current
            ? ArrowUpDown
            : sort.direction === 1
              ? ArrowUp
              : ArrowDown;
          return (
            <button
              key={key}
              aria-pressed={current}
              aria-description={
                current
                  ? sort.direction === 1
                    ? "Sorted ascending"
                    : "Sorted descending"
                  : undefined
              }
              onClick={() => {
                setSort(
                  current && sort.direction === -1
                    ? undefined
                    : { key, direction: current ? -1 : 1 },
                );
                if (list.current) list.current.scrollTop = 0;
              }}
            >
              <span>
                {columns[key]}
                {key !== "name" && (
                  <span className="column-unit" aria-hidden>
                    {" "}
                    (ms)
                  </span>
                )}
              </span>
              <Icon />
            </button>
          );
        })}
      </div>
      <div
        className="region-list"
        ref={list}
        tabIndex={0}
        aria-label="Region measurements"
      >
        {!visible.length && <p>No matching regions</p>}
        {visible.map(({ index, id, name }) => {
          const result = pingResults[id];
          const active = index === runningIndex;
          const selected = selectable && focusedIndex === index;
          const best = selectable && testState.bestTargetIndex === index;
          const ping =
            result && !result.error ? Math.round(result.latencyAvg) : undefined;
          return (
            <button
              key={id}
              disabled={!selectable || ping === undefined}
              className={`region-grid region-row ${active ? "testing" : ""}`}
              aria-pressed={selected}
              title={result?.error || serverCity(result) || formatRegion(id)}
              onClick={() => onSelectTarget(index)}
            >
              <span className="region-name">
                <RegionIcon id={id} />
                <span>{name}</span>
                {best && <Trophy aria-label="Best region" size={15} />}
              </span>
              {result?.error ? (
                <span className="error">Failed</span>
              ) : ping === undefined ? (
                <>
                  <span>{active ? "…" : "—"}</span>
                  <span>—</span>
                </>
              ) : (
                <>
                  <span
                    className={
                      ping < 80 ? "success" : ping < 150 ? "fair" : "slow"
                    }
                  >
                    {ping} <small>ms</small>
                  </span>
                  <span className="jitter">
                    {result.latencyJitter.toFixed(1)} <small>ms</small>
                  </span>
                </>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
