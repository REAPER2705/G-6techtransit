import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet';
import { useEffect, useMemo } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ELURU_CENTER, TILE_LAYER_ATTRIBUTION, TILE_LAYER_URL } from '../constants/geo';
import { extractOrderedStops, extractRoutePolyline } from '../utils/mapUtils';

const driverIcon = new L.Icon({
  iconUrl: '/markers/bus.png',
  iconSize: [40, 40],
  iconAnchor: [20, 20],
  popupAnchor: [0, -20]
});

const stopIcon = new L.Icon({
  iconUrl: '/markers/stop.png',
  iconSize: [30, 30],
  iconAnchor: [15, 30],
  popupAnchor: [0, -30]
});

const FitRouteBounds = ({ mappableStops, polylineCoords, lastPosition }) => {
  const map = useMap();
  useEffect(() => {
    if (!map) return;
    const points = [];
    if (polylineCoords.length > 0) {
      polylineCoords.forEach(([lat, lng]) => points.push([lat, lng]));
    } else if (mappableStops.length > 0) {
      mappableStops.forEach((s) => points.push([s.lat, s.lng]));
    }
    if (!points.length) {
      if (lastPosition) map.setView(lastPosition, 15, { animate: true });
      return;
    }
    if (points.length === 1) {
      map.setView(points[0], 15, { animate: true });
      return;
    }
    const bounds = L.latLngBounds(points);
    map.fitBounds(bounds.pad(0.2), { animate: true });
  }, [mappableStops, polylineCoords, map]);
  return null;
};

const LiveViewport = ({ position }) => {
  const map = useMap();
  useEffect(() => {
    if (!map || !position) return;
    map.setView(position, map.getZoom(), { animate: true });
  }, [map, position]);
  return null;
};

const DriverMap = ({ lastPosition, route, bus, children }) => {
  const { allStops, mappableStops } = useMemo(() => extractOrderedStops(route), [route]);
  const polylineCoords = useMemo(
    () => extractRoutePolyline(route, mappableStops),
    [route, mappableStops]
  );

  const center = useMemo(
    () =>
      lastPosition ||
      (mappableStops[0] ? { lat: mappableStops[0].lat, lng: mappableStops[0].lng } : ELURU_CENTER),
    [lastPosition, mappableStops]
  );

  const hasAssignment = Boolean(bus || route);
  const missingCoordinates = Boolean(route && allStops.length > 0 && mappableStops.length === 0);

  return (
    <section className="surface-card rounded-2xl p-4 shadow">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-orange-200">
            {route?.name ? `Route: ${route.name}` : 'Driver map'}
          </p>
          <p className="text-sm text-slate-200">
            {bus?.name
              ? `${bus.name}${bus.numberPlate ? ` (${bus.numberPlate})` : ''} • ${allStops.length} stop${allStops.length === 1 ? '' : 's'}`
              : 'Your live GPS and assigned route'}
          </p>
        </div>
      </div>

      {!hasAssignment ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-700/60 bg-slate-900/50 px-6 py-12 text-center">
          <p className="text-sm font-semibold text-slate-200">No Bus or Route Assigned</p>
          <p className="mt-1 text-xs text-slate-400 max-w-sm">
            You do not have an assigned bus or route yet. Once the admin assigns you to a bus, your route and stops will appear here automatically.
          </p>
        </div>
      ) : (
        <>
          <MapContainer center={center} zoom={14} className="h-80 w-full rounded-xl" scrollWheelZoom>
            <TileLayer url={TILE_LAYER_URL} attribution={TILE_LAYER_ATTRIBUTION} />
            {children}
            {polylineCoords.length >= 2 && (
              <Polyline positions={polylineCoords} color="#ff6b2c" weight={5} opacity={0.85} />
            )}
            {mappableStops.map((stop) => (
              <Marker
                key={`${stop._id}-${stop.seq}`}
                position={[stop.lat, stop.lng]}
                icon={stopIcon}
                title={stop.name}
              >
                <Popup>
                  <div className="text-xs">
                    <p className="font-semibold text-slate-800">
                      #{stop.seq} {stop.name}
                    </p>
                    {(stop.firstShiftArrival || stop.secondShiftArrival) && (
                      <p className="text-slate-500 mt-0.5">
                        {stop.firstShiftArrival ? `Shift 1: ${stop.firstShiftArrival}` : ''}
                        {stop.firstShiftArrival && stop.secondShiftArrival ? ' • ' : ''}
                        {stop.secondShiftArrival ? `Shift 2: ${stop.secondShiftArrival}` : ''}
                      </p>
                    )}
                  </div>
                </Popup>
              </Marker>
            ))}
            {lastPosition && (
              <Marker position={lastPosition} icon={driverIcon} title="You (Live GPS)">
                <Popup>Your Live GPS Location</Popup>
              </Marker>
            )}
            <FitRouteBounds
              mappableStops={mappableStops}
              polylineCoords={polylineCoords}
              lastPosition={lastPosition}
            />
            <LiveViewport position={lastPosition} />
          </MapContainer>

          {missingCoordinates && (
            <div className="mt-3 rounded-xl border border-amber-500/30 bg-amber-950/30 px-3 py-2.5">
              <p className="text-xs font-semibold text-amber-300">
                Route stops do not have map coordinates yet — stop sequence:
              </p>
              <ol className="mt-2 flex flex-wrap gap-1.5">
                {allStops.map((stop) => (
                  <li
                    key={stop._id}
                    className="rounded-md border border-slate-700 bg-slate-800/80 px-2 py-1 text-xs text-slate-200"
                  >
                    {stop.seq}. {stop.name}
                    {stop.firstShiftArrival ? ` (${stop.firstShiftArrival})` : ''}
                  </li>
                ))}
              </ol>
            </div>
          )}
        </>
      )}

      <p className="mt-2 text-xs text-slate-400">
        GPS updates refresh as soon as they are emitted from your device. If the marker does not move, check the tracking
        controls above.
      </p>
    </section>
  );
};

export default DriverMap;
