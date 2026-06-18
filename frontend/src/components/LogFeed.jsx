import React, { useEffect, useRef } from 'react';
import { Terminal, ShieldAlert, ArrowRight, ShieldCheck } from 'lucide-react';

export default function LogFeed({ events }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [events]);

  return (
    <div className="glass-panel border border-slate-800 rounded-lg p-4 flex flex-col h-[280px] bg-slate-950/70 overflow-hidden relative">
      {/* Header */}
      <div className="flex items-center justify-between mb-3 border-b border-slate-850 pb-2">
        <div className="flex items-center gap-2">
          <Terminal className="text-sky-400 w-4 h-4" />
          <h2 className="font-mono tracking-widest text-xs font-bold text-slate-300">LIVE SYSTEM TRIGGER LOGS</h2>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
          <span className="text-slate-500 font-mono text-[9px]">WS MONITOR</span>
        </div>
      </div>

      {/* Logs Scroll Pane */}
      <div className="flex-1 overflow-y-auto custom-scrollbar font-mono text-[11px] text-slate-400 space-y-2 pr-1">
        {events.length === 0 ? (
          <div className="text-slate-600 text-center py-16">
            [SYS] Waiting for geofence triggers...
          </div>
        ) : (
          events.map((evt, i) => {
            const timeStr = new Date(evt.timestamp).toLocaleTimeString();
            const isArrived = evt.status === 'Arrived';
            const isDeparted = evt.status === 'Departed';

            return (
              <div key={i} className="leading-5 hover:bg-slate-900/40 px-1.5 py-0.5 rounded transition-colors duration-150 flex items-start gap-1.5">
                <span className="text-slate-500 flex-shrink-0">[{timeStr}]</span>{' '}
                <div className="flex-1">
                  {isArrived ? (
                    <span className="text-amber-400 font-bold">
                      ⚠️ GEOFENCE_ENTRY: Driver <span className="underline">{evt.driverId}</span> entered Stop #{evt.stopNumber} ({evt.address.split(' ')[0]}) radius
                    </span>
                  ) : isDeparted ? (
                    <span className="text-emerald-400 font-bold">
                      ✓ GEOFENCE_EXIT: Driver <span className="underline">{evt.driverId}</span> departed Stop #{evt.stopNumber} ({evt.address.split(' ')[0]}) radius
                    </span>
                  ) : (
                    <span>
                      [GPS] Driver {evt.driverId} location update: [{evt.coordinates[0].toFixed(5)}, {evt.coordinates[1].toFixed(5)}]
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
