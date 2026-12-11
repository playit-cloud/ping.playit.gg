import { useEffect, useState } from "react";

type UserLocationState = {
  userLocation?: [number, number];
  error?: string;
};

export function useUserLocation() {
  const [state, setState] = useState<UserLocationState>({});

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    let disposed = false;
    (async () => {
      try {
        const res = await fetch(
          "https://ipv4-check-perf.radar.cloudflare.com/api/info",
          { signal: controller.signal },
        );
        const { latitude, longitude } = await res.json();
        if (
          res.ok &&
          typeof latitude === "string" &&
          typeof longitude === "string" &&
          latitude.trim() &&
          longitude.trim() &&
          Math.abs(+latitude) <= 90 &&
          Math.abs(+longitude) <= 180
        ) {
          setState({ userLocation: [+longitude, +latitude] });
          return;
        }
      } catch {
        // Location is only needed to draw the route. Pings can still run.
      } finally {
        clearTimeout(timer);
      }
      if (!disposed) setState({ error: "Location unavailable" });
    })();

    return () => {
      disposed = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, []);

  return state;
}
