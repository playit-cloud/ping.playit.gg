import { useEffect, useRef, useState } from "react";
import { Check, Link2, RotateCw } from "lucide-react";
import type { ShareState } from "@/shared/shareState";

type Props = {
  shareState: ShareState;
};

export default function ShareResultPanel({ shareState }: Props) {
  const [feedback, setFeedback] = useState<"copied" | "manual" | null>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (feedback !== "copied") return;
    const timer = setTimeout(() => setFeedback(null), 2500);
    return () => clearTimeout(timer);
  }, [feedback]);

  async function copyLink(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setFeedback("copied");
    } catch {
      input.current?.focus();
      input.current?.select();
      setFeedback("manual");
    }
  }

  if (shareState.status === "error") {
    return (
      <div className="share-panel">
        <p className="error" role="alert">
          Couldn’t create a share link.
        </p>
        <button className="button secondary" onClick={shareState.retry}>
          <RotateCw /> Try again
        </button>
      </div>
    );
  }

  if (shareState.status !== "ready") {
    return (
      <p className="share-panel" aria-live="polite">
        Creating share link…
      </p>
    );
  }

  const copied = feedback === "copied";
  return (
    <div className="share-panel">
      <input
        ref={input}
        aria-label="Link to results"
        value={shareState.url}
        readOnly
        onFocus={(event) => event.target.select()}
      />
      <button
        className="button secondary"
        aria-live="polite"
        onClick={() => copyLink(shareState.url)}
      >
        {copied ? <Check /> : <Link2 />}
        {copied ? "Copied" : "Copy link"}
      </button>
      {feedback === "manual" && (
        <p role="alert">
          Couldn’t access the clipboard. Copy the selected link manually.
        </p>
      )}
    </div>
  );
}
