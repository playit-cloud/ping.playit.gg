export type ShareState =
  | { status: "idle" }
  | { status: "saving" }
  | { status: "ready"; url: string }
  | { status: "error"; retry: () => void };
