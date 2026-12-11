import datacenters from "./pingDcs";
import type { PingSummary } from "./shareTypes";

export function formatRegion(name: string): string {
  return name.replace(/([a-z])([A-Z])/g, "$1 $2");
}

const shortNames: Record<string, string> = {
  SeattleWashington: "Seattle, WA",
  LosAngelesCalifornia: "Los Angeles, CA",
  DenverColorado: "Denver, CO",
  DallasTexas: "Dallas, TX",
  ChicagoIllinois: "Chicago, IL",
};

export function regionLabel(name: string) {
  return shortNames[name] ?? formatRegion(name);
}

export function cityLabel(name: string) {
  return formatRegion(name.replace(/(Ca|-?\d+)$/, ""))
    .replaceAll("-", " ")
    .replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
}

// The API uses slugs, while the map has a display name for each known server.
export function serverCity(result?: PingSummary) {
  if (!result || result.error) return "";
  const server = datacenters.find(({ id }) => id === result.dc_id);
  return cityLabel(server?.name ?? result.dc);
}
