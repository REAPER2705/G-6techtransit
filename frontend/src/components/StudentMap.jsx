import { useEffect, useMemo, useRef } from 'react';
import { CircleMarker, MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ELURU_CENTER, TILE_LAYER_ATTRIBUTION, TILE_LAYER_URL } from '../constants/geo';
import { extractOrderedStops, extractRoutePolyline } from '../utils/mapUtils';

const DEFAULT_CENTER = ELURU_CENTER;
const BUS_ICON_URL = '/markers/bus.png';
const STOP_ICON_URL = '/markers/stop.png';

const createIcon = (iconUrl, options = {}) =>
  new L.Icon({
    iconUrl,
    iconSize: options.iconSize || [32, 48],
    iconAnchor: options.iconAnchor || [16, 46],
    popupAnchor: options.popupAnchor || [0, -36],
    className: options.className
  });

const busIcon = createIcon(BUS_ICON_URL, {
  iconSize: [40, 40],
  iconAnchor: [20, 20],
  popupAnchor: [0, -20]
});

const stopIcon = createIcon(STOP_ICON_URL, {
  iconSize: [32, 32],
  iconAnchor: [16, 32],
  popupAnchor: [0, -32]
});

const FitBounds = ({ busPosition, stopPosition, mappableStops, polylineCoords }) => {
  const map = useMap();
  useEffect(() => {
    if (!map) return;
    const points = [];

    if (polylineCoords.length > 0) {
      polylineCoords.forEach(([lat, lng]) => points.push([lat, lng]));
    } else if (mappableStops.length > 0) {
      mappableStops.forEach((s) => points.push([s.lat, s.lng]));
    }

    if (stopPosition) points.push([stopPosition.lat, stopPosition.lng]);
    if (busPosition) points.push([busPosition.lat, busPosition.lng]);

    if (!points.length) return;
    if (points.length === 1) {
      map.setView(points[0], 15, { animate: true });
      return;
    }
    const bounds = L.latLngBounds(points);
    map.fitBounds(bounds.pad(0.2), { animate: true });
  }, [busPosition, stopPosition, mappableStops, polylineCoords, map]);
  return null;
};

const AnimatedMarker = ({ position, icon, popupText }) => {
  const markerRef = useRef(null);
  useEffect(() => {
    if (markerRef.current && position) {
      markerRef.current.setLatLng(position);
    }
  }, [position]);

  if (!position) return null;
  return (
    <Marker ref={markerRef} position={position} icon={icon} title={popupText}>
      {popupText && <Popup>{popupText}</Popup>}
    </Marker>
  );
};

const isAssignedStopMatch = (stop, assignedStop) => {
  if (!assignedStop || !stop) return false;
  const assignedSeq = assignedStop.sequence ?? assignedStop.seq;
  if (assignedSeq != null && Number(stop.seq) === Number(assignedSeq)) return true;
  if (assignedStop._id && stop._id && String(assignedStop._id) === String(stop._id)) return true;
  if (assignedStop.name && stop.name) {
    return assignedStop.name.trim().toLowerCase() === stop.name.trim().toLowerCase();
  }
  return false;
};

const StudentMap = ({ busPosition, stopPosition, route, assignedStop, bus }) => {
  const { allStops, mappableStops } = useMemo(() => extractOrderedStops(route), [route]);
  const polylineCoords = useMemo(
    () => extractRoutePolyline(route, mappableStops),
    [route, mappableStops]
  );

  const center = useMemo(
    () =>
      busPosition ||
      stopPosition ||
      (mappableStops[0] ? { lat: mappableStops[0].lat, lng: mappableStops[0].lng } : DEFAULT_CENTER),
    [busPosition, stopPosition, mappableStops]
  );

  const hasAssignment = Boolean(bus || route);
  const missingCoordinates = Boolean(route && allStops.length > 0 && mappableStops.length === 0);

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">
            {route?.name ? `Route: ${route.name}` : 'Assigned Route Map'}
          </p>
          <p className="text-sm text-slate-600">
            {bus?.name
              ? `${bus.name}${bus.numberPlate ? ` (${bus.numberPlate})` : ''} • ${allStops.length} stop${allStops.length === 1 ? '' : 's'}`
              : 'Bus & your assigned route plotted on OpenStreetMap'}
          </p>
        </div>
        {assignedStop?.name && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700 border border-blue-200">
            Boarding: {assignedStop.name}
          </span>
        )}
      </div>

      {!hasAssignment ? (
        <div className="flex flex-col items-center justify-center px-6 py-12 text-center bg-slate-50">
          <p className="text-sm font-semibold text-slate-700">No Bus or Route Assigned</p>
          <p className="mt-1 text-xs text-slate-500 max-w-sm">
            You do not have an active bus assignment yet. Once the admin assigns you to a bus and stop, your route will appear here automatically.
          </p>
        </div>
      ) : (
        <>
          <MapContainer center={center} zoom={14} minZoom={5} className="h-80 w-full" scrollWheelZoom>
            <TileLayer url={TILE_LAYER_URL} attribution={TILE_LAYER_ATTRIBUTION} />

            {polylineCoords.length >= 2 && (
              <Polyline positions={polylineCoords} color="#2563eb" weight={5} opacity={0.8} />
            )}

            {mappableStops.map((stop) => {
              const isMine = isAssignedStopMatch(stop, assignedStop);
              if (isMine) {
                return (
                  <CircleMarker
                    key={`mine-ring-${stop._id}`}
                    center={[stop.lat, stop.lng]}
                    radius={16}
                    pathOptions={{ color: '#1d4ed8', fillColor: '#3b82f6', fillOpacity: 0.2, weight: 2 }}
                  />
                );
              }
              return (
                <CircleMarker
                  key={`stop-${stop._id}`}
                  center={[stop.lat, stop.lng]}
                  radius={7}
                  pathOptions={{ color: '#1e40af', fillColor: '#ffffff', fillOpacity: 1, weight: 2.5 }}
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
                </CircleMarker>
              );
            })}

            {stopPosition && (
              <Marker position={stopPosition} icon={stopIcon} title={assignedStop?.name || 'Your Boarding Stop'}>
                <Popup>
                  <div className="text-xs">
                    <p className="font-bold text-blue-700">Your Boarding Stop</p>
                    <p className="font-medium text-slate-800">{assignedStop?.name || 'Assigned Stop'}</p>
                  </div>
                </Popup>
              </Marker>
            )}

            {busPosition && (
              <AnimatedMarker
                position={busPosition}
                icon={busIcon}
                popupText={bus?.name ? `${bus.name} (Live GPS)` : 'Live Bus'}
              />
            )}

            <FitBounds
              busPosition={busPosition}
              stopPosition={stopPosition}
              mappableStops={mappableStops}
              polylineCoords={polylineCoords}
            />
          </MapContainer>

          {missingCoordinates && (
            <div className="border-t border-amber-100 bg-amber-50/70 px-4 py-3">
              <p className="text-xs font-semibold text-amber-800">
                Route stops do not have map coordinates yet — showing stop sequence:
              </p>
              <ol className="mt-2 flex flex-wrap gap-2">
                {allStops.map((stop) => {
                  const isMine = isAssignedStopMatch(stop, assignedStop);
                  return (
                    <li
                      key={stop._id}
                      className={`rounded-lg px-2.5 py-1 text-xs border ${
                        isMine
                          ? 'bg-blue-600 text-white border-blue-700 font-semibold'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      {stop.seq}. {stop.name}
                      {stop.firstShiftArrival ? ` (${stop.firstShiftArrival})` : ''}
                    </li>
                  );
                })}
              </ol>
            </div>
          )}
        </>
      )}
    </section>
  );
};

export default StudentMap;
