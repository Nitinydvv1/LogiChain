import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Radio, MapPin, Navigation, Compass } from 'lucide-react';

export default function Sidebar({ fleets, activeDriverId, onSelectDriver }) {
  return (
    <div className="w-full lg:w-80 glass-panel border border-slate-800 rounded-lg p-4 flex flex-col h-full bg-slate-900/60">
      <div className="flex items-center gap-2 mb-4 border-b border-slate-800 pb-3">
        <Radio className="text-emerald-400 animate-pulse w-5 h-5" />
        <h2 className="font-mono tracking-widest text-sm font-bold text-slate-300">ACTIVE FLEET CONTROL</h2>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar space-y-3">
        <AnimatePresence>
          {fleets.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-slate-500 font-mono text-xs text-center py-8"
            >
              Waiting for live telemetry telemetry stream...
            </motion.div>
          ) : (
            fleets.map((fleet) => {
              const isSelected = fleet.driverId === activeDriverId;
              const hasAlert = fleet.lastAlertStatus && fleet.lastAlertStatus === 'Arrived';
              
              return (
                <motion.div
                  key={fleet.driverId}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 10 }}
                  onClick={() => onSelectDriver(fleet.driverId)}
                  className={`cursor-pointer rounded p-3 border transition-all duration-200 relative overflow-hidden ${
                    isSelected
                      ? 'bg-emerald-500/10 border-emerald-500 shadow-glow-emerald'
                      : hasAlert
                      ? 'bg-amber-500/5 border-amber-500/50 hover:bg-slate-800/50'
                      : 'bg-slate-950/40 border-slate-800 hover:bg-slate-800/40'
                  }`}
                >
                  {/* Active driver status blinker */}
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${fleet.online ? 'bg-emerald-400 animate-pulse' : 'bg-slate-600'}`} />
                      <span className="font-mono text-xs font-bold text-slate-200">{fleet.driverId}</span>
                    </div>
                    {fleet.speed && (
                      <span className="font-mono text-[10px] text-slate-400 flex items-center gap-1">
                        <Compass className="w-3 h-3 text-sky-400 animate-spin" style={{ animationDuration: '6s' }} />
                        {fleet.speed} km/h
                      </span>
                    )}
                  </div>

                  <div className="space-y-1 text-slate-400 font-mono text-[10px]">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3 h-3 text-sky-400" />
                      <span>GPS: [{fleet.coordinates?.[0]?.toFixed(4)}, {fleet.coordinates?.[1]?.toFixed(4)}]</span>
                    </div>

                    {fleet.activeStopNumber ? (
                      <div className="flex items-center gap-1.5 mt-1">
                        <Navigation className="w-3 h-3 text-emerald-400" />
                        <span>Target: Stop #{fleet.activeStopNumber}</span>
                      </div>
                    ) : (
                      <div className="text-slate-500 mt-1">No active destination stop</div>
                    )}
                  </div>

                  {/* Arrive Status Badge */}
                  {fleet.lastAlertStatus && (
                    <div className={`mt-2 py-0.5 px-2 rounded text-[9px] font-mono w-max ${
                      fleet.lastAlertStatus === 'Arrived'
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                    }`}>
                      STATUS: {fleet.lastAlertStatus.toUpperCase()}
                    </div>
                  )}

                  {/* Cyberpunk grid background highlight when selected */}
                  {isSelected && (
                    <div className="absolute right-0 bottom-0 w-2 h-2 border-r border-b border-emerald-400" />
                  )}
                </motion.div>
              );
            })
          )}
        </AnimatePresence>
      </div>

      <div className="border-t border-slate-800 pt-3 mt-3 flex justify-between text-slate-500 text-[9px] font-mono">
        <span>GATEWAY: CONNECTED</span>
        <span>LATENCY: SECURE</span>
      </div>
    </div>
  );
}
