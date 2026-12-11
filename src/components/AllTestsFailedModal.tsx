import { ArrowUpRight, RotateCw } from "lucide-react";
import Modal from "./Modal";

type Props = {
  onClose: () => void;
  onRetry: () => void;
};

export default function AllTestsFailedModal({ onClose, onRetry }: Props) {
  return (
    <Modal title="No servers reached" onClose={onClose}>
      <p>
        None of the playit.gg regions responded. Check your internet connection
        and whether a firewall, VPN or browser extension is blocking requests.
      </p>
      <p>
        If your connection is working, try again in a few minutes or ask for
        help on Discord.
      </p>
      <div className="flex justify-end items-center gap-4 flex-wrap">
        <a
          href="https://discord.gg/AXAbujx"
          target="_blank"
          rel="noopener noreferrer"
          className="text-link"
        >
          Join Discord <ArrowUpRight />
        </a>
        <button className="button primary" onClick={onRetry}>
          <RotateCw /> Retry test
        </button>
      </div>
    </Modal>
  );
}
