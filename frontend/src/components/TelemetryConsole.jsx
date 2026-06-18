import React, { useEffect, useRef } from 'react';
import { Terminal, Copy } from 'lucide-react';

export default function TelemetryConsole({ logs }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  return (
    <div className="glass-panel border border-slate-800 rounded-lg p-4 flex flex-col h-64 bg-slate-950/70 relative">
      <div className="flex items-center justify-between mb-3 border-b border-slate-850 pb-2">
        <div className="flex items-center gap-2">
          <Terminal className="text-sky-400 w-4 h-4" />
          <h2 className="font-mono tracking-widest text-xs font-bold text-slate-300">REAL-TIME GPS TELEMETRY COMMS</h2>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
          <span className="text-slate-500 font-mono text-[9px]">RAW CONSOLE</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar font-mono text-xs text-slate-400 space-y-1.5 pr-2">
        {logs.length === 0 ? (
          <div className="text-slate-600 text-center py-16 text-xs">
            [SYS] Waiting for WebSocket pings... Run the telemetry simulator to begin.
          </div>
        ) : (
          logs.map((log, i) => {
            const timeStr = new Date(log.timestamp).toLocaleTimeString();
            return (
              <div key={i} className="leading-5 hover:bg-slate-900/40 px-1 rounded transition-colors duration-150">
                <span className="text-slate-500">[{timeStr}]</span>{' '}
                <span className="text-emerald-400">[{log.driverId}]</span>{' '}
                <span className="text-slate-300">PING Coordinates:</span>{' '}
                <span className="text-sky-400">[{log.coordinates[0].toFixed(5)}, {log.coordinates[1].toFixed(5)}]</span>{' '}
                {log.tripId && (
                  <>
                    <span className="text-slate-600">| Trip:</span>{' '}
                    <span className="text-slate-500 text-[10px]">{log.tripId.slice(-6)}</span>
                  </>
                )}
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
