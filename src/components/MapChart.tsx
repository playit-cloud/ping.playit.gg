import { memo, useState } from "react";
import { Globe2, Maximize, Minus, Plus } from "lucide-react";
import {
  ComposableMap,
  Geographies,
  ZoomableGroup,
  useMapContext,
  type Point,
} from "react-simple-maps";
import datacenters from "@/shared/pingDcs";
import { formatRegion } from "@/shared/formatRegion";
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

function city(name: string) {
  return formatRegion(name.replace(/(Ca|\d+)$/, ""));
}

function arc([x, y]: Point, [tx, ty]: Point) {
  const lift = Math.min(140, Math.hypot(tx - x, ty - y) * 0.4);
  return `M${x},${y} Q${(x + tx) / 2},${Math.min(y, ty) - lift} ${tx},${ty}`;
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
  pingResults: PingResults;
};

export default function MapChart({
  userLocation,
  locationError,
  focusedId,
  pingResults,
}: Props) {
  const [view, setView] = useState(initialView);
  const focused = datacenters.find((dc) => dc.id === focusedId);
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
          onClick={() => setView({ ...view, zoom: view.zoom * 2 })}
        >
          <Plus />
        </button>
        <button
          aria-label="Zoom out"
          disabled={view.zoom <= 1}
          onClick={() =>
            setView(
              view.zoom <= 2 ? initialView : { ...view, zoom: view.zoom / 2 },
            )
          }
        >
          <Minus />
        </button>
        <button aria-label="Reset map" onClick={() => setView(initialView)}>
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
            ? `Active server in ${city(focused.name)}`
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
            <circle cx="2.5" cy="2.5" r="1.6" fill="#5d6e8b" />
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
          <li className="origin">{locationError || "Your location"}</li>
        )}
        <li className="destination">Active server</li>
        <li>Server location</li>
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
              stroke="#ff984b"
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
          stroke="#ff882f"
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
        />
      )}
      {servers.map((dc) => (
        <g
          key={dc.id}
          transform={`translate(${projection(dc.location)}) scale(${1 / zoom})`}
        >
          <title>{city(dc.name)}</title>
          <circle r="8" fill="#92a8cf" opacity=".22" />
          <circle r="4.6" fill="#c1d2ec" stroke="#293444" strokeWidth="1.5" />
        </g>
      ))}
      {origin && (
        <g
          transform={`translate(${origin}) scale(${1 / zoom})`}
          className="origin"
        >
          <circle r="20" fill="currentColor" opacity=".19" />
          <circle r="8" fill="currentColor" stroke="white" strokeWidth="2" />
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
          <circle r="7" fill="currentColor" stroke="#fff1db" strokeWidth="2" />
          <text y={labelBelow ? 39 : -25} textAnchor="middle">
            {city(focused.name)}
          </text>
        </g>
      )}
    </>
  );
}
