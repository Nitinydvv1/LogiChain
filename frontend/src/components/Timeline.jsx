import React from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Clock, MapPin } from 'lucide-react';

export default function Timeline({ stops }) {
  return (
    <div className="glass-panel border border-slate-800 rounded-lg p-4 flex flex-col h-[280px] bg-slate-900/60 overflow-hidden">
      {/* Title */}
      <div className="flex items-center justify-between mb-4 border-b border-slate-850 pb-2">
        <div className="flex items-center gap-2">
          <Clock className="text-emerald-400 w-4 h-4" />
          <h2 className="font-mono tracking-widest text-xs font-bold text-slate-300">TRIP ITINERARY TIMELINE</h2>
        </div>
        <span className="font-mono text-[9px] text-slate-500">
          STOPS: {stops.length}
        </span>
      </div>

      {/* Timeline Scroll Box */}
      <div className="flex-1 overflow-y-auto custom-scrollbar space-y-4 pr-1">
        {stops.length === 0 ? (
          <div className="text-slate-600 font-mono text-xs text-center py-12">
            No active stops loaded.
          </div>
        ) : (
          stops.map((stop, index) => {
            const isPending = stop.status === 'Pending';
            const isArrived = stop.status === 'Arrived';
            const isDeparted = stop.status === 'Departed';

            return (
              <div key={stop.stopNumber} className="relative flex gap-4 pl-2 font-mono text-xs">
                {/* Timeline connector line */}
                {index < stops.length - 1 && (
                  <div
                    className={`absolute left-[17px] top-[24px] bottom-[-22px] w-[2px] transition-colors duration-500 ${
                      isDeparted ? 'bg-emerald-500' : 'bg-slate-800'
                    }`}
                  />
                )}

                {/* Node icon with custom states */}
                <div className="relative z-10 flex-shrink-0">
                  {isDeparted ? (
                    <div className="w-5 h-5 rounded-full bg-slate-950 border-2 border-emerald-400 text-emerald-400 flex items-center justify-center shadow-[0_0_8px_rgba(52,211,153,0.4)]">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    </div>
                  ) : isArrived ? (
                    <div className="relative w-5 h-5 flex items-center justify-center">
                      <div className="absolute inset-0 rounded-full border border-amber-400 bg-amber-400/20 animate-ping"></div>
                      <div className="w-5 h-5 rounded-full bg-slate-950 border-2 border-amber-400 text-amber-400 flex items-center justify-center text-[10px] shadow-[0_0_8px_rgba(251,191,36,0.4)] font-bold">
                        {stop.stopNumber}
                      </div>
                    </div>
                  ) : (
                    <div className="w-5 h-5 rounded-full bg-slate-950 border border-slate-700 text-slate-500 flex items-center justify-center text-[10px] font-bold">
                      {stop.stopNumber}
                    </div>
                  )}
                </div>

                {/* Details card content */}
                <div className="flex-1 min-w-0 pb-1">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-black tracking-tight text-[11px] truncate ${
                        isArrived ? 'text-amber-400' : isDeparted ? 'text-emerald-400' : 'text-slate-300'
                      }`}
                    >
                      {stop.address}
                    </span>
                    <span
                      className={`text-[9px] uppercase px-1.5 py-0.5 rounded border ${
                        isArrived
                          ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                          : isDeparted
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                          : 'bg-slate-950 border-slate-800 text-slate-500'
                      }`}
                    >
                      {stop.status}
                    </span>
                  </div>

                  <p className="text-[10px] text-slate-500 mt-1 flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    <span>Coordinates: [{stop.coordinates[0].toFixed(4)}, {stop.coordinates[1].toFixed(4)}]</span>
                    <span className="mx-1">•</span>
                    <span>Radius: {stop.radiusInMeters}m</span>
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
