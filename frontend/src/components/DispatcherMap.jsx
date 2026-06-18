import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';

// Import Leaflet css
import 'leaflet/dist/leaflet.css';

// Fix path for Leaflet assets under bundling, but we are using custom icons anyway.
L.Icon.Default.imagePath = '/';

// Custom Map Controller to smoothly pan map to driver coords
function MapRecenter({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center && Array.isArray(center) && center.length === 2 && typeof center[0] === 'number') {
      map.setView(center, map.getZoom(), { animate: true, duration: 1.0 });
    }
  }, [center, map]);
  return null;
}

// 1. Custom Leaflet Marker Icons
const getStopIcon = (num, status) => {
  if (status === 'Arrived') {
    return L.divIcon({
      className: 'custom-marker-arrived',
      html: `
        <div class="relative w-8 h-8 flex items-center justify-center">
          <div class="absolute inset-0 rounded-full border-2 border-amber-400 bg-amber-400/20 animate-ping"></div>
          <div class="w-7 h-7 rounded-full bg-slate-950 border-2 border-amber-400 text-amber-400 font-mono font-bold flex items-center justify-center text-[10px] shadow-[0_0_10px_rgba(251,191,36,0.5)] z-10">${num}</div>
        </div>
      `,
      iconSize: [32, 32],
      iconAnchor: [16, 16],
    });
  }

  if (status === 'Departed') {
    return L.divIcon({
      className: 'custom-marker-completed',
      html: `
        <div class="w-7 h-7 rounded-full bg-slate-950 border-2 border-emerald-400 text-emerald-400 font-bold flex items-center justify-center text-[11px] shadow-[0_0_10px_rgba(52,211,153,0.5)]">
          ✓
        </div>
      `,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
    });
  }

  // Pending
  return L.divIcon({
    className: 'custom-marker-pending',
    html: `
      <div class="w-7 h-7 rounded-full bg-slate-900 border border-slate-700 text-slate-400 font-mono font-bold flex items-center justify-center text-[10px]">${num}</div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
};

const getDriverIcon = (driverId) => {
  return L.divIcon({
    className: 'custom-marker-driver',
    html: `
      <div class="flex flex-col items-center">
        <div class="relative w-9 h-9 rounded-full bg-slate-950 border-2 border-emerald-400 shadow-[0_0_15px_rgba(52,211,153,0.6)] flex items-center justify-center">
          <span class="absolute inset-0 rounded-full border border-emerald-400/40 animate-pulse"></span>
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2.5" stroke="currentColor" class="w-4 h-4 text-emerald-400">
            <path stroke-linecap="round" stroke-linejoin="round" d="M8.25 18.75a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 0 1-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124l-.321-5.137a1.875 1.875 0 0 0-1.885-1.758h-2.283a3 3 0 0 0-3 3v2.25h-9V13.5h9" />
          </svg>
        </div>
        <div class="mt-1.5 bg-slate-950 border border-emerald-400/50 text-emerald-300 font-mono text-[8px] font-bold px-1.5 py-0.5 rounded shadow-lg whitespace-nowrap">${driverId}</div>
      </div>
    `,
    iconSize: [40, 52],
    iconAnchor: [20, 42],
  });
};

export default function DispatcherMap({ driverCoordinates, stops, driverId }) {
  // Center of Delhi coordinates [Lat, Lng]
  const DEFAULT_CENTER = [28.6139, 77.2090];
  const mapCenter = driverCoordinates 
    ? [driverCoordinates[1], driverCoordinates[0]] // [Lat, Lng]
    : DEFAULT_CENTER;

  // Convert stops coordinate list to Leaflet latLng format for route rendering
  const polylineCoords = stops.map(stop => [stop.coordinates[1], stop.coordinates[0]]);

  return (
    <div className="w-full h-full relative rounded-lg overflow-hidden border border-slate-800 shadow-[0_0_20px_rgba(15,23,42,0.6)]">
      
      {/* HUD overlay coordinates indicator */}
      <div className="absolute top-3 left-3 bg-slate-950/80 border border-slate-800 text-[10px] font-mono p-2 rounded z-[1000] backdrop-blur text-slate-300">
        <div className="flex items-center gap-1.5 mb-1 text-slate-500">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
          STREAMING DATA
        </div>
        <div>DRIVER: {driverId || 'OFFLINE'}</div>
        {driverCoordinates && (
          <div>LATITUDE: {driverCoordinates[1].toFixed(5)} | LONGITUDE: {driverCoordinates[0].toFixed(5)}</div>
        )}
      </div>

      <MapContainer
        center={DEFAULT_CENTER}
        zoom={12}
        className="w-full h-full"
        zoomControl={false} // Custom placing zoom control to look nicer
      >
        {/* CartoDB Dark Matter base map tiles */}
        <TileLayer
          attribution='&copy; <a href="https://carto.com/attributions">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        />

        {/* Dynamic panning recruiter */}
        <MapRecenter center={mapCenter} />

        {/* Pre-defined Route Polyline */}
        {polylineCoords.length > 1 && (
          <>
            {/* Inner glow polyline */}
            <Polyline
              positions={polylineCoords}
              color="#34d399"
              weight={3}
              opacity={0.8}
            />
            {/* Outer blur polyline */}
            <Polyline
              positions={polylineCoords}
              color="rgba(52, 211, 153, 0.3)"
              weight={8}
              opacity={0.4}
            />
          </>
        )}

        {/* Stops (Geofence Areas & Node Markers) */}
        {stops.map((stop) => {
          const latLng = [stop.coordinates[1], stop.coordinates[0]];
          
          return (
            <React.Fragment key={stop.stopNumber}>
              {/* Geofence circular perimeter */}
              <Circle
                center={latLng}
                radius={stop.radiusInMeters}
                pathOptions={{
                  color: stop.status === 'Arrived' 
                    ? '#fbbf24' 
                    : stop.status === 'Departed' 
                    ? '#34d399' 
                    : '#64748b',
                  fillColor: stop.status === 'Arrived' 
                    ? '#fbbf24' 
                    : stop.status === 'Departed' 
                    ? '#34d399' 
                    : '#475569',
                  fillOpacity: stop.status === 'Arrived' 
                    ? 0.15 
                    : stop.status === 'Departed' 
                    ? 0.05 
                    : 0.08,
                  weight: 1,
                  dashArray: stop.status === 'Pending' ? '4,4' : 'none',
                }}
              />

              {/* Stop Marker with custom DivIcon */}
              <Marker
                position={latLng}
                icon={getStopIcon(stop.stopNumber, stop.status)}
              >
                <Popup>
                  <div className="font-mono text-slate-800 text-xs">
                    <p className="font-bold">Stop #{stop.stopNumber}: {stop.address}</p>
                    <p>Status: <span className="font-bold uppercase">{stop.status}</span></p>
                    <p>Geofence Radius: {stop.radiusInMeters} meters</p>
                  </div>
                </Popup>
              </Marker>
            </React.Fragment>
          );
        })}

        {/* Live Driver Marker */}
        {driverCoordinates && (
          <Marker
            position={mapCenter}
            icon={getDriverIcon(driverId)}
          >
            <Popup>
              <div className="font-mono text-slate-800 text-xs">
                <p className="font-bold">Live Location: {driverId}</p>
                <p>Lng/Lat: [{driverCoordinates[0].toFixed(5)}, {driverCoordinates[1].toFixed(5)}]</p>
              </div>
            </Popup>
          </Marker>
        )}
      </MapContainer>
    </div>
  );
}
