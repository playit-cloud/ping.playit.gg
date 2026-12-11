import { Check, Link2 } from "lucide-react";
import type { ShareState } from "@/shared/shareState";

type Props = {
  onShare: () => void;
  shareState: ShareState;
};

export default function ShareResultPanel({ onShare, shareState }: Props) {
  const ready = shareState.status === "ready";
  const saving =
    shareState.status === "saving" || shareState.status === "loading";
  const copied = ready && shareState.copied;
  return (
    <div className="share-panel">
      {ready && (
        <input
          aria-label="Link to results"
          value={shareState.url}
          readOnly
          onFocus={(event) => event.target.select()}
        />
      )}
      {shareState.status === "error" && (
        <p className="error" role="alert">
          Couldn’t save this link. Try again.
        </p>
      )}
      <button className="button secondary" disabled={saving} onClick={onShare}>
        {copied ? <Check /> : <Link2 />}
        {copied
          ? "Copied"
          : saving
            ? "Saving…"
            : ready
              ? "Copy link"
              : "Share results"}
      </button>
    </div>
  );
}
