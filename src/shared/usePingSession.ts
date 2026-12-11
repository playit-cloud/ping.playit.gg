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

  const resetToWaiting = useCallback(() => {
    testController.current?.abort();
    setTestState({ type: "waiting" });
    setShowResults(false);
  }, []);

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
              setPingResults({ ...results, [target.id]: { ...summary } });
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
      state.type === "complete"
        ? {
            ...state,
            selectedTargetIndex:
              state.selectedTargetIndex === index ? undefined : index,
          }
        : state,
    );
  }, []);

  return {
    pingResults,
    testState,
    showResults,
    setShowResults,
    startTest,
    stopTest: resetToWaiting,
    dismissAllFailed: resetToWaiting,
    toggleSelectedTarget,
    applySnapshot,
  };
}
