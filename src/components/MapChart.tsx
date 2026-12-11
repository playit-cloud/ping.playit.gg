import { memo, useEffect, useState } from "react";
import { Globe2, Maximize, Minus, Plus } from "lucide-react";
import {
  ComposableMap,
  Geographies,
  ZoomableGroup,
  useMapContext,
  type Point,
} from "react-simple-maps";
import datacenters from "@/shared/pingDcs";
import { cityLabel } from "@/shared/formatRegion";
import type { PingResults } from "@/shared/shareTypes";

const center: Point = [0, 13];
const initialView = { coordinates: center, zoom: 1 };
const servers = datacenters.filter(
  (dc, index) =>
    datacenters.findIndex(
      ({ location }) =>
        location[0] === dc.location[0] && location[1] === dc.location[1],
    ) === index,
);

function arc([x, y]: Point, [tx, ty]: Point) {
  const lift = Math.min(140, Math.hypot(tx - x, ty - y) * 0.4);
  return `M${x},${y} Q${(x + tx) / 2},${Math.min(y, ty) - lift} ${tx},${ty}`;
}

function Heart() {
  return (
    <path
      className="heart"
      d="M-10 -8h6v2h2v2h4v-2h2v-2h6v2h2v8h-2v2H8v2H6v2H4v2H2v2h-4v-2h-2V8h-2V6h-2V4h-2V2h-2v-8h2z"
    />
  );
}

function ServerMarker() {
  return <path className="server" d="M0 -6 6 0 0 6 -6 0Z" />;
}

const Land = memo(function Land() {
  return (
    <Geographies geography="/features.json" fill="url(#land-dots)">
      {({ geographies }) =>
        geographies.map(
          (geo) =>
            geo.id !== "ATA" && <path key={geo.rsmKey} d={geo.svgPath} />,
        )
      }
    </Geographies>
  );
});

type Props = {
  userLocation?: Point;
  locationError?: string;
  focusedId?: number;
  followSelection: boolean;
  pingResults: PingResults;
};

export default function MapChart({
  userLocation,
  locationError,
  focusedId,
  followSelection,
  pingResults,
}: Props) {
  const [view, setView] = useState(initialView);
  const focused = datacenters.find((dc) => dc.id === focusedId);
  useEffect(() => {
    if (followSelection && focused) {
      setView((current) =>
        current.zoom > 1
          ? { ...current, coordinates: focused.location }
          : current,
      );
    }
  }, [followSelection, focused]);

  const reached = new Set(
    Object.values(pingResults)
      .filter((r) => !r.error)
      .map((r) => r.dc_id),
  );

  return (
    <div className="network-map panel">
      <h2>
        <Globe2 /> Network map
      </h2>
      <div className="map-controls">
        <button
          aria-label="Zoom in"
          disabled={view.zoom >= 4}
          title="Zoom in"
          onClick={() =>
            setView({
              coordinates:
                view.zoom === 1 && focused
                  ? focused.location
                  : view.coordinates,
              zoom: Math.min(view.zoom * 2, 4),
            })
          }
        >
          <Plus />
        </button>
        <button
          aria-label="Zoom out"
          title="Zoom out"
          disabled={view.zoom <= 1}
          onClick={() =>
            setView(
              view.zoom <= 2 ? initialView : { ...view, zoom: view.zoom / 2 },
            )
          }
        >
          <Minus />
        </button>
        <button
          aria-label="Reset map"
          title="Reset map"
          disabled={view.zoom === 1}
          onClick={() => setView(initialView)}
        >
          <Maximize />
        </button>
      </div>
      <ComposableMap
        width={1000}
        height={510}
        projection="geoNaturalEarth1"
        role="img"
        aria-label={
          focused
            ? `Active server in ${cityLabel(focused.name)}`
            : "Playit server locations"
        }
        projectionConfig={{ scale: 179, center }}
        className={view.zoom > 1 ? "zoomed" : undefined}
      >
        <defs>
          <pattern
            id="land-dots"
            width="5"
            height="5"
            patternUnits="userSpaceOnUse"
          >
            <rect width="5" height="5" fill="#16365e" />
            <circle cx="2.5" cy="2.5" r="1.25" fill="#35629a" />
          </pattern>
        </defs>
        <ZoomableGroup
          zoom={view.zoom}
          center={view.coordinates}
          maxZoom={4}
          translateExtent={[
            [0, 0],
            [1000, 510],
          ]}
          filterZoomEvent={(event) =>
            view.zoom > 1 &&
            event instanceof Event &&
            ["mousedown", "touchstart"].includes(event.type)
          }
          onMoveEnd={setView}
        >
          <Land />
          <Routes
            userLocation={userLocation}
            focused={focused}
            reached={reached}
            zoom={view.zoom}
          />
        </ZoomableGroup>
      </ComposableMap>
      <ul className="legend">
        {(userLocation || locationError) && (
          <li>
            {userLocation && (
              <svg viewBox="-12 -10 24 24" aria-hidden className="origin">
                <Heart />
              </svg>
            )}
            {locationError || "Your location"}
          </li>
        )}
        <li>
          <svg viewBox="-8 -8 16 16" aria-hidden className="destination">
            <ServerMarker />
          </svg>
          Active server
        </li>
        <li>
          <svg viewBox="-8 -8 16 16" aria-hidden>
            <ServerMarker />
          </svg>
          Server location
        </li>
      </ul>
    </div>
  );
}

function Routes({
  userLocation,
  focused,
  reached,
  zoom,
}: {
  userLocation?: Point;
  focused?: (typeof datacenters)[number];
  reached: Set<number>;
  zoom: number;
}) {
  const { projection } = useMapContext();
  const origin = userLocation && projection(userLocation);
  const destination = focused && projection(focused.location);
  const labelBelow =
    origin && destination && Math.abs(origin[0] - destination[0]) < 105;
  // At city scale the client and server can occupy the same point.
  // Move the heart into the "You" label when the server would cover it.
  const overlap =
    origin &&
    destination &&
    Math.hypot(origin[0] - destination[0], origin[1] - destination[1]) * zoom <
      36;
  return (
    <>
      {origin &&
        servers
          .filter((dc) => reached.has(dc.id) && dc.id !== focused?.id)
          .map((dc) => (
            <path
              key={dc.id}
              d={arc(origin, projection(dc.location)!)}
              fill="none"
              stroke="var(--accent-hover)"
              strokeOpacity=".34"
              strokeWidth="1.35"
              vectorEffect="non-scaling-stroke"
            />
          ))}
      {origin && destination && (
        <path
          className="route"
          d={arc(origin, destination)}
          fill="none"
          vectorEffect="non-scaling-stroke"
        />
      )}
      {servers.map((dc) => (
        <g
          key={dc.id}
          transform={`translate(${projection(dc.location)}) scale(${1 / zoom})`}
        >
          <title>{cityLabel(dc.name)}</title>
          <ServerMarker />
        </g>
      ))}
      {origin && (
        <g
          transform={`translate(${origin}) scale(${1 / zoom})`}
          className={overlap ? "origin nearby" : "origin"}
        >
          <Heart />
          <text y="-23" textAnchor="middle">
            You
          </text>
        </g>
      )}
      {destination && focused && (
        <g
          transform={`translate(${destination}) scale(${1 / zoom})`}
          className="destination"
        >
          <circle r="22" fill="currentColor" opacity=".2" />
          <circle
            className="beacon"
            r="15"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <ServerMarker />
          <text y={labelBelow ? 39 : -25} textAnchor="middle">
            {cityLabel(focused.name)}
          </text>
        </g>
      )}
    </>
  );
}
