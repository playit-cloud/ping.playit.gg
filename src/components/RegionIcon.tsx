import { Earth, Globe2, Globe } from "lucide-react";
import us from "flag-icons/flags/1x1/us.svg";
import cl from "flag-icons/flags/1x1/cl.svg";
import india from "flag-icons/flags/1x1/in.svg";
import gb from "flag-icons/flags/1x1/gb.svg";
import de from "flag-icons/flags/1x1/de.svg";
import se from "flag-icons/flags/1x1/se.svg";
import pl from "flag-icons/flags/1x1/pl.svg";
import ro from "flag-icons/flags/1x1/ro.svg";
import jp from "flag-icons/flags/1x1/jp.svg";
import au from "flag-icons/flags/1x1/au.svg";
import eu from "flag-icons/flags/1x1/eu.svg";

const flags: Record<string, string> = {
  Europe: eu,
  India: india,
  Chile: cl,
  UnitedKingdom: gb,
  Germany: de,
  Sweden: se,
  Poland: pl,
  Romania: ro,
  Japan: jp,
  Australia: au,
};

export default function RegionIcon({ id }: { id: string }) {
  if (id === "GlobalAnycast") return <Globe className="region-icon global" />;
  if (id === "NorthAmerica" || id === "SouthAmerica")
    return <Earth className="region-icon americas" />;
  if (id === "Asia") return <Globe2 className="region-icon asia" />;
  return <img className="region-icon" src={flags[id] ?? us} alt="" />;
}
