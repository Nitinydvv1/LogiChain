import React from 'react';
import { Truck, ShieldAlert, CheckCircle, Navigation } from 'lucide-react';

export default function Metrics({ stats }) {
  const cards = [
    {
      title: 'ACTIVE FLEET SIZE',
      value: stats.activeDrivers,
      desc: 'Live telemetry tracking',
      icon: Truck,
      color: 'emerald',
      textColor: 'text-emerald-400',
      glowClass: 'shadow-glow-emerald border-emerald-500/30',
      bgGlow: 'bg-emerald-500/5',
      indicatorColor: 'bg-emerald-400',
    },
    {
      title: 'ACTIVE SLA COMPLIANCE',
      value: `${stats.slaPercentage}%`,
      desc: 'Ontime multi-stop rate',
      icon: CheckCircle,
      color: 'blue',
      textColor: 'text-sky-400',
      glowClass: 'shadow-glow-blue border-sky-500/30',
      bgGlow: 'bg-sky-500/5',
      indicatorColor: 'bg-sky-400',
    },
    {
      title: 'GEOFENCE TRANSITIONS',
      value: stats.totalAlerts,
      desc: 'Autoregistered alerts',
      icon: ShieldAlert,
      color: 'amber',
      textColor: 'text-amber-400',
      glowClass: 'shadow-glow-amber border-amber-500/30',
      bgGlow: 'bg-amber-500/5',
      indicatorColor: 'bg-amber-400',
    },
    {
      title: 'LATEST LATENCY',
      value: stats.latency ? `${stats.latency} ms` : '-- ms',
      desc: 'Redis-WS sync speed',
      icon: Navigation,
      color: 'rose',
      textColor: 'text-rose-400',
      glowClass: 'shadow-glow-rose border-rose-500/30',
      bgGlow: 'bg-rose-500/5',
      indicatorColor: 'bg-rose-400',
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {cards.map((card, i) => {
        const Icon = card.icon;
        return (
          <div
            key={i}
            className={`glass-panel rounded-lg p-4 relative overflow-hidden transition-all duration-300 hover:scale-[1.02] border ${card.glowClass} ${card.bgGlow}`}
          >
            {/* Top decorative line */}
            <div className={`absolute top-0 left-0 w-full h-[2px] ${card.indicatorColor}`} />

            <div className="flex justify-between items-start">
              <div>
                <p className="text-slate-400 text-xs tracking-widest font-mono mb-1">{card.title}</p>
                <h3 className={`text-3xl font-black font-mono tracking-tight ${card.textColor}`}>
                  {card.value}
                </h3>
              </div>
              <div className={`p-2 rounded bg-slate-950/40 border border-slate-800/60 ${card.textColor}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2">
              <span className={`w-1.5 h-1.5 rounded-full animate-ping ${card.indicatorColor}`} />
              <span className="text-slate-400 text-xs font-mono">{card.desc}</span>
            </div>

            {/* Futuristic corner elements */}
            <div className={`absolute bottom-0 right-0 w-3 h-3 border-r border-b ${card.textColor} opacity-20`} />
          </div>
        );
      })}
    </div>
  );
}
