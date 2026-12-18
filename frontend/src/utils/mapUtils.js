import * as turf from '@turf/turf';

const uuid = () => (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `stop-${Date.now()}-${Math.random().toString(16).slice(2)}`);

export const lineToGeoJSON = (layer) => {
  if (!layer || typeof layer.toGeoJSON !== 'function') return null;
  const geo = layer.toGeoJSON();
  if (!geo || geo.geometry?.type !== 'LineString') {
    return null;
  }
  return geo.geometry;
};

export const markerToStop = (marker, seq, name = `Stop ${seq + 1}`) => {
  if (!marker) return null;
  const latlng = marker.getLatLng();
  return {
    id: uuid(),
    name,
    lat: Number(latlng.lat.toFixed(6)),
    lng: Number(latlng.lng.toFixed(6)),
    seq: seq ?? 0
  };
};

export const reindexStops = (stops = [], options = {}) => {
  const { sort = true } = options;
  const source = sort
    ? stops
        .slice()
        .sort((a, b) => (a.seq ?? 0) - (b.seq ?? 0))
    : stops.slice();
  return source.map((stop, index) => ({ ...stop, seq: index }));
};

export const reorderStopsAlongLine = (lineGeom, stops = []) => {
  if (!lineGeom || !Array.isArray(lineGeom.coordinates) || lineGeom.coordinates.length < 2) {
    return reindexStops(stops);
  }

  try {
    const line = turf.lineString(lineGeom.coordinates);
    const enriched = stops.map((stop) => {
      const point = turf.point([stop.lng, stop.lat]);
      const snapped = turf.nearestPointOnLine(line, point, { units: 'meters' });
      return {
        ...stop,
        _distAlongLine: snapped.properties.location || 0
      };
    });

    return enriched
      .sort((a, b) => a._distAlongLine - b._distAlongLine)
      .map((stop, index) => ({ ...stop, seq: index, _distAlongLine: undefined }));
  } catch (error) {
    console.warn('Failed to reorder stops along line', error);
    return reindexStops(stops);
  }
};

export const haversineDistance = (a, b) => {
  if (!a || !b) return Infinity;
  const toRad = (value) => (value * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const aVal = sinLat * sinLat + sinLng * sinLng * Math.cos(lat1) * Math.cos(lat2);
  const c = 2 * Math.atan2(Math.sqrt(aVal), Math.sqrt(1 - aVal));
  return R * c;
};

const toFiniteCoord = (val) => {
  if (val === null || val === undefined || val === '') return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : null;
};

export const isValidCoord = (lat, lng) =>
  typeof lat === 'number' &&
  typeof lng === 'number' &&
  Number.isFinite(lat) &&
  Number.isFinite(lng) &&
  Math.abs(lat) <= 90 &&
  Math.abs(lng) <= 180 &&
  !(lat === 0 && lng === 0);

export const extractOrderedStops = (route) => {
  if (!route || !Array.isArray(route.stops)) {
    return { allStops: [], mappableStops: [] };
  }

  const allStops = route.stops
    .map((stop, index) => {
      if (!stop || typeof stop !== 'object') return null;
      const seq = Number.isFinite(Number(stop.seq ?? stop.sequence))
        ? Number(stop.seq ?? stop.sequence)
        : index + 1;
      const lat = toFiniteCoord(stop.lat ?? stop.latitude);
      const lng = toFiniteCoord(stop.lng ?? stop.longitude);
      const hasCoords = isValidCoord(lat, lng);
      return {
        _id: stop._id || `${seq}-${stop.name || index}`,
        name: stop.name || `Stop ${seq}`,
        seq,
        lat,
        lng,
        hasCoords,
        firstShiftArrival: stop.firstShiftArrival || '',
        secondShiftArrival: stop.secondShiftArrival || ''
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.seq - b.seq);

  const mappableStops = allStops.filter((s) => s.hasCoords);
  return { allStops, mappableStops };
};

export const extractRoutePolyline = (route, mappableStops = []) => {
  if (Array.isArray(route?.geojson?.coordinates) && route.geojson.coordinates.length >= 2) {
    const coords = route.geojson.coordinates
      .map(([lng, lat]) => [toFiniteCoord(lat), toFiniteCoord(lng)])
      .filter(([lat, lng]) => isValidCoord(lat, lng));
    if (coords.length >= 2) return coords;
  }

  if (mappableStops.length >= 2) {
    return mappableStops.map((s) => [s.lat, s.lng]);
  }

  return [];
};
