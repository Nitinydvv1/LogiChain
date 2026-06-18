import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldAlert, AlertTriangle, ArrowRight, ShieldCheck } from 'lucide-react';

export default function AlertFeed({ alerts }) {
  return (
    <div className="glass-panel border border-slate-800 rounded-lg p-4 flex flex-col h-64 bg-slate-900/60 relative">
      <div className="flex items-center gap-2 mb-3 border-b border-slate-850 pb-2">
        <ShieldAlert className="text-amber-400 w-4 h-4 animate-pulse" />
        <h2 className="font-mono tracking-widest text-xs font-bold text-slate-300">GEOFENCE STATUS ALERT FEED</h2>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar space-y-2 pr-1">
        <AnimatePresence initial={false}>
          {alerts.length === 0 ? (
            <div className="text-slate-600 font-mono text-xs text-center py-16">
              [SYS] Monitoring geofence entry/exit events...
            </div>
          ) : (
            alerts.map((alert, index) => {
              const isArrived = alert.status === 'Arrived';
              const timeStr = new Date(alert.timestamp).toLocaleTimeString();
              
              return (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: -10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.2 }}
                  className={`border rounded p-2.5 font-mono text-xs flex items-center justify-between relative overflow-hidden ${
                    isArrived
                      ? 'bg-amber-500/10 border-amber-500/40 shadow-glow-amber text-amber-200'
                      : 'bg-rose-500/10 border-rose-500/40 shadow-glow-rose text-rose-200'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div className="p-1 rounded bg-slate-950/80">
                      {isArrived ? (
                        <AlertTriangle className="w-4 h-4 text-amber-400 animate-bounce" />
                      ) : (
                        <ArrowRight className="w-4 h-4 text-rose-400" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-black text-[10px] uppercase tracking-wider px-1 bg-slate-950/60 rounded">
                          {isArrived ? 'ENTRY DETECTED' : 'EXIT DETECTED'}
                        </span>
                        <span className="text-[10px] text-slate-400 font-normal">{timeStr}</span>
                      </div>
                      <p className="mt-1 text-slate-200 text-xs">
                        Stop #{alert.stopNumber} - <span className="underline">{alert.address.split(' ')[0]}</span>
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] text-slate-400">Driver:</span>
                    <p className="font-bold text-slate-100">{alert.driverId}</p>
                  </div>

                  {/* Left indicator bar */}
                  <div className={`absolute left-0 top-0 h-full w-[3px] ${isArrived ? 'bg-amber-400' : 'bg-rose-400'}`} />
                </motion.div>
              );
            })
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
