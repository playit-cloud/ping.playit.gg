import { useCallback, useEffect, useRef, useState } from "react";
import { testPings } from "@/api/pingTester";
import pingTargets from "@/shared/pingTargets";
import {
  getBestTargetIndex,
  normalizeSelectedTargetIndex,
  type TestState,
} from "@/shared/testState";
import type { PingResults, ShareSnapshot } from "@/shared/shareTypes";

export function usePingSession(autoStart = false) {
  const [pingResults, setPingResults] = useState<PingResults>({});
  const [testState, setTestState] = useState<TestState>({ type: "waiting" });
  const [showResults, setShowResults] = useState(false);
  const testController = useRef<AbortController | undefined>(undefined);

  const applySnapshot = useCallback((snapshot: ShareSnapshot) => {
    const results = snapshot.pingResults;
    const bestTargetIndex =
      normalizeSelectedTargetIndex(results, snapshot.bestTargetIndex) ??
      getBestTargetIndex(results);

    setPingResults(results);
    setShowResults(false);
    setTestState(
      bestTargetIndex === undefined
        ? { type: "all-failed" }
        : {
            type: "complete",
            bestTargetIndex,
            selectedTargetIndex: normalizeSelectedTargetIndex(
              results,
              snapshot.selectedTargetIndex,
            ),
          },
    );
  }, []);

  const stopTest = () => {
    testController.current?.abort();
    setTestState({
      type: "stopped",
      bestTargetIndex: getBestTargetIndex(pingResults),
    });
  };

  const startTest = useCallback(async () => {
    testController.current?.abort();
    testController.current = new AbortController();
    const { signal } = testController.current;
    setShowResults(false);
    const results: PingResults = {};
    setPingResults({});

    for (const [index, target] of pingTargets.entries()) {
      setTestState({ type: "running", currentTargetIndex: index });
      try {
        const result = await testPings(target.target, {
          signal,
          onUpdate: (summary) => {
            if (!signal.aborted) {
              setTestState({
                type: "running",
                currentTargetIndex: index,
                sample: { ...summary },
              });
            }
          },
        });
        if (signal.aborted) return;
        results[target.id] = result;
        setPingResults({ ...results });
      } catch (error) {
        if (signal.aborted) return;
        throw error;
      }
    }

    const bestTargetIndex = getBestTargetIndex(results);
    setTestState(
      bestTargetIndex === undefined
        ? { type: "all-failed" }
        : {
            type: "complete",
            bestTargetIndex,
            selectedTargetIndex: undefined,
          },
    );
  }, []);

  useEffect(() => {
    if (!autoStart) return;
    const tid = setTimeout(() => {
      if (!testController.current) void startTest();
    }, 100);
    return () => clearTimeout(tid);
  }, [autoStart, startTest]);

  useEffect(() => () => testController.current?.abort(), []);

  const toggleSelectedTarget = useCallback((index: number) => {
    setTestState((state) =>
      state.type === "complete" || state.type === "stopped"
        ? {
            ...state,
            selectedTargetIndex:
              state.selectedTargetIndex === index ||
              state.bestTargetIndex === index
                ? undefined
                : index,
          }
        : state,
    );
  }, []);

  return {
    // Only finalized measurements can win, survive a stop, or be shared.
    pingResults:
      testState.type === "running" && testState.sample
        ? {
            ...pingResults,
            [pingTargets[testState.currentTargetIndex].id]: testState.sample,
          }
        : pingResults,
    bestTargetIndex:
      testState.type === "complete" || testState.type === "stopped"
        ? testState.bestTargetIndex
        : getBestTargetIndex(pingResults),
    testState,
    showResults,
    setShowResults,
    startTest,
    stopTest,
    dismissAllFailed: () =>
      setTestState({ type: "all-failed", dismissed: true }),
    toggleSelectedTarget,
    applySnapshot,
  };
}
