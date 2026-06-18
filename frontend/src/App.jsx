import React, { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import { Cpu, Link as LinkIcon, Radio } from 'lucide-react';
import Metrics from './components/Metrics';
import Sidebar from './components/Sidebar';
import DispatcherMap from './components/DispatcherMap';
import Timeline from './components/Timeline';
import LogFeed from './components/LogFeed';

const BACKEND_URL = 'http://localhost:5001';

export default function App() {
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [latency, setLatency] = useState(null);
  const [activeDriverId, setActiveDriverId] = useState('driver_cyber_01');

  // Telemetry States
  const [fleets, setFleets] = useState([]);
  const [stops, setStops] = useState([]);
  const [logEvents, setLogEvents] = useState([]); // Unified array tracking GPS & Alert logs
  const [activeTripId, setActiveTripId] = useState(null);

  // Global metrics stats
  const [stats, setStats] = useState({
    activeDrivers: 0,
    slaPercentage: 98.6,
    totalAlerts: 0,
    latency: null,
  });

  const loadTripConfig = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/trips`);
      const data = await response.json();
      if (data.success && data.trips.length > 0) {
        // Look for active trip or fallback to newest
        const activeTrip = data.trips.find((t) => t.status === 'Active') || data.trips[0];
        setStops(activeTrip.stops || []);
        setActiveTripId(activeTrip._id);
        setActiveDriverId(activeTrip.driverId);
      }
    } catch (error) {
      console.warn('Backend API connection warning. Ensure backend server is running.', error.message);
    }
  };

  // 1. Fetch initial active trip configuration on mount
  useEffect(() => {
    loadTripConfig();
  }, []);

  // 2. Establish Socket connection and listen to real-time events
  useEffect(() => {
    console.log(`Connecting admin socket to: ${BACKEND_URL}`);
    const newSocket = io(BACKEND_URL, {
      query: { role: 'admin' },
    });

    setSocket(newSocket);

    let pingInterval = null;

    newSocket.on('connect', () => {
      setConnected(true);
      console.log('✓ Admin dashboard websocket connection established.');

      // Pull latest active trip state from backend on connect/reconnect to sync HUD
      loadTripConfig();

      // Latency check interval
      pingInterval = setInterval(() => {
        const start = Date.now();
        newSocket.emit('ping', () => {
          const ms = Date.now() - start;
          setLatency(ms);
        });
      }, 5000);
    });

    // Inbound GPS coordinate ping handler
    newSocket.on('location_update', (data) => {
      const { driverId, coordinates, tripId, timestamp } = data;

      // Add GPS stream event to LogFeed
      setLogEvents((prev) => [
        ...prev.slice(-49),
        { type: 'gps', driverId, coordinates, timestamp }
      ]);

      // Update fleet list state
      setFleets((prev) => {
        const index = prev.findIndex((f) => f.driverId === driverId);
        const updatedInfo = {
          driverId,
          coordinates,
          online: true,
          activeStopNumber: stops.find((s) => s.status !== 'Departed')?.stopNumber || null,
          speed: Math.floor(Math.random() * 20) + 42, // Simulated speedometer
          timestamp,
        };

        if (index === -1) {
          return [...prev, updatedInfo];
        } else {
          const newFleets = [...prev];
          newFleets[index] = { ...newFleets[index], ...updatedInfo };
          return newFleets;
        }
      });
    });

    // Inbound Geofence alert handler
    newSocket.on('geofence_alert', (alertData) => {
      console.log('Geofence alarm received:', alertData);
      
      // Add Alert event to LogFeed
      setLogEvents((prev) => [
        ...prev.slice(-49),
        { type: 'alert', ...alertData }
      ]);

      // Increment metrics alerts count
      setStats((prev) => ({
        ...prev,
        totalAlerts: prev.totalAlerts + 1,
      }));

      // Update local stop status representation
      setStops((prevStops) => {
        return prevStops.map((stop) => {
          if (stop.stopNumber === alertData.stopNumber) {
            return { ...stop, status: alertData.status };
          }
          return stop;
        });
      });

      // Update last alert status inside fleets list
      setFleets((prevFleets) => {
        return prevFleets.map((fleet) => {
          if (fleet.driverId === alertData.driverId) {
            return { ...fleet, lastAlertStatus: alertData.status };
          }
          return fleet;
        });
      });
    });

    newSocket.on('disconnect', () => {
      setConnected(false);
      setLatency(null);
      if (pingInterval) clearInterval(pingInterval);
      console.log('Websocket disconnected.');
    });

    return () => {
      newSocket.disconnect();
      if (pingInterval) clearInterval(pingInterval);
    };
  }, [stops.length]); // Refresh listeners if stops structure changes

  // Update dynamic metric metrics state
  useEffect(() => {
    setStats((prev) => ({
      ...prev,
      activeDrivers: fleets.filter((f) => f.online).length,
      latency: latency,
    }));
  }, [fleets, latency]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col selection:bg-emerald-500 selection:text-slate-950">
      
      {/* Header bar */}
      <header className="border-b border-slate-800 bg-slate-900/40 backdrop-blur-md px-6 py-4 flex items-center justify-between z-[2000]">
        <div className="flex items-center gap-3">
          <div className="relative flex items-center justify-center">
            <Cpu className="text-emerald-400 w-6 h-6 animate-pulse" />
            <div className="absolute inset-0 bg-emerald-500/20 blur-md rounded-full filter" />
          </div>
          <div>
            <h1 className="font-mono font-black tracking-widest text-lg text-slate-200">
              LOGICHAIN // DISPATCHER_HUD
            </h1>
            <p className="text-[9px] text-slate-400 font-mono tracking-wider">
              REAL-TIME MULTI-STOP LOGISTICS & AUTOMATED GEOFENCING
            </p>
          </div>
        </div>

        {/* Real-time gateway status widget */}
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex flex-col items-end font-mono text-[10px] text-slate-400">
            <span>CLIENT ID: DISPATCH_GATEWAY_SECURE</span>
            <span>WS PORT: 5001</span>
          </div>
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded border font-mono text-xs ${
            connected 
              ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.3)]' 
              : 'bg-rose-500/10 border-rose-500/40 text-rose-400 shadow-[0_0_10px_rgba(244,63,94,0.3)]'
          }`}>
            <span className={`w-2 h-2 rounded-full ${connected ? 'bg-emerald-400 animate-pulse' : 'bg-rose-500'}`} />
            {connected ? 'SYSTEM ONLINE' : 'GATEWAY OFFLINE'}
          </div>
        </div>
      </header>

      {/* Main Grid Content */}
      <main className="flex-1 p-6 flex flex-col gap-6">
        
        {/* KPI Metric Summary row */}
        <Metrics stats={stats} />

        {/* Layout Row containing Map, sidebar, feeds */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch min-h-[580px]">
          
          {/* Sidebar (Left: Fleet controller list) */}
          <div className="lg:col-span-3 h-full">
            <Sidebar 
              fleets={fleets} 
              activeDriverId={activeDriverId} 
              onSelectDriver={setActiveDriverId} 
            />
          </div>

          {/* Leaflet Map (Center: Real-Time Interactive Track) */}
          <div className="lg:col-span-5 h-full min-h-[400px] lg:min-h-0">
            <DispatcherMap 
              driverCoordinates={fleets.find(f => f.driverId === activeDriverId)?.coordinates || null} 
              stops={stops}
              driverId={activeDriverId}
            />
          </div>

          {/* Timeline & Comms panel (Right: Itinerary & Logs) */}
          <div className="lg:col-span-4 flex flex-col gap-6 h-full justify-between">
            <Timeline stops={stops} />
            <LogFeed events={logEvents} />
          </div>

        </div>
      </main>

      {/* Footer bar */}
      <footer className="border-t border-slate-900 bg-slate-950 py-3 px-6 text-center text-[9px] font-mono text-slate-500 flex justify-between">
        <span>© 2026 LOGICHAIN CORE SYSTEMS</span>
        <span className="flex items-center gap-1">
          <LinkIcon className="w-3 h-3 text-emerald-500" />
          LEAFLET-WS INTEGRATION SECURED
        </span>
      </footer>
    </div>
  );
}
