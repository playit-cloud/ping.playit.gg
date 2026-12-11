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
