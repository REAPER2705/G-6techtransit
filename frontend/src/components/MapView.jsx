import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { INDORE_BENGALI_SQUARE_CENTER, TILE_LAYER_ATTRIBUTION, TILE_LAYER_URL } from '../constants/geo';

const busIcon = new L.Icon({
  iconUrl: '/markers/bus.png',
  iconSize: [40, 40],
  iconAnchor: [20, 20],
  popupAnchor: [0, -20]
});

const MapView = ({ busPosition, stopPosition }) => {
  const center = busPosition || stopPosition || INDORE_BENGALI_SQUARE_CENTER;

  return (
    <MapContainer center={center} zoom={14} style={{ height: '320px', width: '100%' }}>
      <TileLayer url={TILE_LAYER_URL} attribution={TILE_LAYER_ATTRIBUTION} />
      {busPosition && (
        <Marker position={busPosition} icon={busIcon}>
          <Popup>Bus live location</Popup>
        </Marker>
      )}
      {stopPosition && (
        <Marker position={stopPosition}>
          <Popup>Your stop</Popup>
        </Marker>
      )}
    </MapContainer>
  );
};

export default MapView;
