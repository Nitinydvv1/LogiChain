import React from 'react';
import { Compass, ShieldAlert } from 'lucide-react';

// Projected coordinate bounds for New Delhi GPS
const minLng = 77.0700;
const maxLng = 77.2600;
const minLat = 28.6000;
const maxLat = 28.7300;

// Coordinate Projection Helper
const project = (lng, lat) => {
  if (!lng || !lat) return { x: 0, y: 0 };
  const x = ((lng - minLng) / (maxLng - minLng)) * 100;
  const y = (1 - (lat - minLat) / (maxLat - minLat)) * 100; // SVG starts at top-left
  return { x: Math.max(0, Math.min(100, x)), y: Math.max(0, Math.min(100, y)) };
};

export default function RouteMap({ activeDriverLoc, stops, driverId }) {
  // Static route path points matching ROUTE_WAYPOINTS in simulate.js
  const routePoints = [
    [77.0800, 28.7200],
    [77.0900, 28.7120],
    [77.0970, 28.7080],
    [77.1025, 28.7041], // Stop 1
    [77.1200, 28.6900],
    [77.1500, 28.6600],
    [77.1850, 28.6300],
    [77.2090, 28.6139], // Stop 2
    [77.2150, 28.6130],
    [77.2220, 28.6125],
    [77.2295, 28.6129], // Stop 3
    [77.2340, 28.6250],
    [77.2380, 28.6400],
    [77.2410, 28.6562], // Stop 4
    [77.2450, 28.6700],
    [77.2500, 28.6800],
  ];

  // Map route points to SVG coordinate strings
  const routePolylinePoints = routePoints
    .map(([lng, lat]) => {
      const { x, y } = project(lng, lat);
      return `${x}%,${y}%`;
    })
    .join(' ');

  // Driver project coordinates
  const driverPos = activeDriverLoc ? project(activeDriverLoc[0], activeDriverLoc[1]) : null;

  return (
    <div className="glass-panel border border-slate-800 rounded-lg p-4 flex flex-col h-[400px] bg-slate-900/40 relative overflow-hidden">
      {/* Title */}
      <div className="flex items-center justify-between mb-4 border-b border-slate-850 pb-2 z-10">
        <div className="flex items-center gap-2">
          <Compass className="text-emerald-400 w-4 h-4 animate-spin-slow" />
          <h2 className="font-mono tracking-widest text-xs font-bold text-slate-300">LIVE ROUTE TELEMETRY GRID</h2>
        </div>
        <span className="font-mono text-[9px] text-slate-500 bg-slate-950/40 px-2 py-0.5 rounded border border-slate-800">
          GRID: DELHI_NCR
        </span>
      </div>

      {/* SVG Canvas Map */}
      <div className="flex-1 w-full bg-slate-950/70 border border-slate-850/60 rounded relative overflow-hidden p-2">
        {/* Dynamic decorative grid background */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#0f172a_1px,transparent_1px),linear-gradient(to_bottom,#0f172a_1px,transparent_1px)] bg-[size:30px_30px] opacity-40" />

        {/* Vector SVG Elements */}
        <svg className="w-full h-full absolute inset-0 pointer-events-none" style={{ overflow: 'visible' }}>
          {/* Static pre-calculated route trail */}
          <polyline
            points={routePolylinePoints.replace(/%/g, '')}
            fill="none"
            stroke="#1e293b"
            strokeWidth="3"
            strokeDasharray="4,4"
            className="w-full h-full"
            style={{ vectorEffect: 'non-scaling-stroke' }}
          />

          {/* Active Route segments line */}
          <polyline
            points={routePolylinePoints.replace(/%/g, '')}
            fill="none"
            stroke="rgba(52, 211, 153, 0.2)"
            strokeWidth="2"
            style={{ vectorEffect: 'non-scaling-stroke' }}
          />

          {/* Stop Geofence circles (radii visual representation) */}
          {stops.map((stop, i) => {
            const { x, y } = project(stop.coordinates[0], stop.coordinates[1]);
            // Stop color mapping based on status
            let color = 'rgba(148, 163, 184, 0.15)'; // Slate-400 (Pending)
            let strokeColor = 'rgba(148, 163, 184, 0.4)';
            if (stop.status === 'Arrived') {
              color = 'rgba(251, 191, 36, 0.2)'; // Amber
              strokeColor = 'rgba(251, 191, 36, 0.8)';
            } else if (stop.status === 'Departed') {
              color = 'rgba(52, 211, 153, 0.1)'; // Emerald
              strokeColor = 'rgba(52, 211, 153, 0.6)';
            }

            return (
              <g key={stop.stopNumber}>
                {/* Geofence area */}
                <circle
                  cx={`${x}%`}
                  cy={`${y}%`}
                  r={stop.radiusInMeters / 15} // Mock scaling for visual proportions
                  fill={color}
                  stroke={strokeColor}
                  strokeWidth="1"
                  strokeDasharray={stop.status === 'Pending' ? '2,2' : 'none'}
                />
              </g>
            );
          })}

          {/* Active Target route connection */}
          {driverPos && stops.find(s => s.status !== 'Departed') && (
            (() => {
              const activeStop = stops.find(s => s.status !== 'Departed');
              const stopPos = project(activeStop.coordinates[0], activeStop.coordinates[1]);
              return (
                <line
                  x1={`${driverPos.x}%`}
                  y1={`${driverPos.y}%`}
                  x2={`${stopPos.x}%`}
                  y2={`${stopPos.y}%`}
                  stroke="rgba(56, 189, 248, 0.5)"
                  strokeWidth="1.5"
                  strokeDasharray="3,3"
                />
              );
            })()
          )}
        </svg>

        {/* HTML Stop nodes absolute overlays */}
        {stops.map((stop, i) => {
          const { x, y } = project(stop.coordinates[0], stop.coordinates[1]);
          const isArrived = stop.status === 'Arrived';
          const isDeparted = stop.status === 'Departed';

          return (
            <div
              key={stop.stopNumber}
              className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group cursor-help z-10"
              style={{ left: `${x}%`, top: `${y}%` }}
              title={`${stop.address} (${stop.status})`}
            >
              {/* Node dot */}
              <div
                className={`w-5 h-5 rounded-full flex items-center justify-center font-mono text-[9px] font-bold border transition-all duration-300 ${
                  isArrived
                    ? 'bg-slate-900 border-amber-400 text-amber-400 shadow-glow-amber radar-glow-amber'
                    : isDeparted
                    ? 'bg-slate-900 border-emerald-400 text-emerald-400 shadow-glow-emerald'
                    : 'bg-slate-950 border-slate-700 text-slate-400'
                }`}
              >
                {stop.stopNumber}
              </div>

              {/* Popup Stop Label */}
              <div className="absolute top-6 bg-slate-950/90 border border-slate-800 text-slate-300 text-[8px] font-mono py-0.5 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-20 pointer-events-none">
                {stop.address.replace(' Stop', '')} ({stop.status})
              </div>
            </div>
          );
        })}

        {/* HTML Driver position overlay */}
        {driverPos && (
          <div
            className="absolute -translate-x-1/2 -translate-y-1/2 z-20 flex flex-col items-center"
            style={{ left: `${driverPos.x}%`, top: `${driverPos.y}%` }}
          >
            {/* Pulse Rings */}
            <div className="w-6 h-6 rounded-full flex items-center justify-center relative bg-emerald-500/10 border border-emerald-400/80 shadow-glow-emerald radar-glow">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
            </div>

            {/* Label tag */}
            <div className="mt-1 bg-emerald-950/90 border border-emerald-400 text-emerald-300 text-[8px] font-mono font-bold px-1.5 py-0.5 rounded whitespace-nowrap shadow-md">
              {driverId}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
