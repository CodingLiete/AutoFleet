import React from 'react';
import { Booking, Vehicle } from '../types/fleet';

interface LiveApproachMapProps {
  booking: Booking;
  vehicle: Vehicle;
  driverName: string;
}

export const LiveApproachMap: React.FC<LiveApproachMapProps> = ({
  booking,
  vehicle,
  driverName,
}) => {
  const progress = Math.min(100, Math.max(0, booking.driverApproachProgressPct || 0));
  const carX = Math.round(70 + (260 * progress) / 100);
  const carY = Math.round(155 - (100 * progress) / 100);
  const remainingMinutes = Math.max(1, Math.round(30 * (1 - progress / 100)));

  return (
    <div className="relative rounded-2xl border border-zinc-800 bg-[#0c0c0e] text-white overflow-hidden shadow-2xl shadow-black/60">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-[#141418] border-b border-zinc-800 text-xs">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#F2B705] animate-pulse" />
          <span className="font-bold text-white uppercase tracking-wider">Live Map Approche Chauffeur</span>
          <span className="text-zinc-600">·</span>
          <span className="font-mono text-[#F2B705] font-bold">{vehicle.gpsTrackerId}</span>
        </div>
        <div className="font-mono text-xs text-[#F2B705] font-bold bg-[#F2B705]/10 px-2.5 py-1 rounded-md border border-[#F2B705]/30">
          {booking.status === 'IN_PROGRESS'
            ? 'Course en cours (Validée PIN/QR)'
            : booking.status === 'DRIVER_EN_ROUTE'
            ? `ETA : ~${remainingMinutes} min (${progress}%)`
            : 'Standby départ (-30 min)'}
        </div>
      </div>

      <svg viewBox="0 0 420 210" className="w-full h-52 block bg-[#09090b]">
        <defs>
          <linearGradient id="routeGlow" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#CC4400" />
            <stop offset="50%" stopColor="#F2B705" />
            <stop offset="100%" stopColor="#FFA040" />
          </linearGradient>
          <radialGradient id="radarPulse" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(255, 95, 0, 0.55)" />
            <stop offset="100%" stopColor="rgba(255, 95, 0, 0)" />
          </radialGradient>
        </defs>

        {/* Fine telemetry grid */}
        <g stroke="rgba(255, 255, 255, 0.05)" strokeWidth="1">
          <line x1="0" y1="35" x2="420" y2="35" />
          <line x1="0" y1="70" x2="420" y2="70" />
          <line x1="0" y1="105" x2="420" y2="105" />
          <line x1="0" y1="140" x2="420" y2="140" />
          <line x1="0" y1="175" x2="420" y2="175" />
          <line x1="60" y1="0" x2="60" y2="210" />
          <line x1="130" y1="0" x2="130" y2="210" />
          <line x1="200" y1="0" x2="200" y2="210" />
          <line x1="270" y1="0" x2="270" y2="210" />
          <line x1="340" y1="0" x2="340" y2="210" />
        </g>

        {/* Secondary urban roads */}
        <path
          d="M 20 120 Q 150 95 240 135 T 400 90"
          fill="none"
          stroke="rgba(255, 255, 255, 0.08)"
          strokeWidth="2"
        />
        <path
          d="M 110 10 L 165 200 M 265 10 L 220 200"
          fill="none"
          stroke="rgba(255, 255, 255, 0.06)"
          strokeWidth="1.5"
        />

        {/* Wouri Estuary Stylized Water */}
        <path
          d="M 0 185 Q 140 165 250 195 T 420 175 L 420 210 L 0 210 Z"
          fill="rgba(255, 95, 0, 0.05)"
        />

        {/* Geofence Perimeter Zone */}
        <ellipse
          cx="210"
          cy="105"
          rx="188"
          ry="84"
          fill="rgba(255, 95, 0, 0.02)"
          stroke="rgba(255, 95, 0, 0.35)"
          strokeDasharray="6 4"
          strokeWidth="1.5"
        />
        <text x="28" y="24" fill="#A1A1AA" fontSize="9" fontFamily="monospace">
          GEOFENCE : {booking.travelZone === 'CITY' ? 'PÉRIMÈTRE URBAIN ACTIF' : 'CORRIDOR HORS-VILLE AUTORISÉ'}
        </text>

        {/* Planned Route Base Track */}
        <line
          x1="70"
          y1="155"
          x2="330"
          y2="55"
          stroke="rgba(255, 255, 255, 0.15)"
          strokeWidth="6"
          strokeLinecap="round"
        />

        {/* Active Illuminated Route Track with Sixt Orange Glow */}
        <line
          x1="70"
          y1="155"
          x2={carX}
          y2={carY}
          stroke="url(#routeGlow)"
          strokeWidth="6"
          strokeLinecap="round"
        />

        {/* Origin Node: Agence Centrale */}
        <circle cx="70" cy="155" r="7" fill="#0c0c0e" stroke="#71717A" strokeWidth="2.5" />
        <text x="24" y="176" fill="#A1A1AA" fontSize="10" fontWeight="600">
          Hub Central Bonanjo
        </text>

        {/* Destination Node: Client Pickup */}
        <circle cx="330" cy="55" r="14" fill="rgba(255, 95, 0, 0.2)" />
        <circle cx="330" cy="55" r="7" fill="#F2B705" stroke="#FFFFFF" strokeWidth="2.5" />
        <text x="218" y="36" fill="#FFFFFF" fontSize="10" fontWeight="700">
          {booking.pickupMode === 'AGENCY' ? 'Retrait Agence' : 'Pickup Client GPS'}
        </text>

        {/* Moving Vehicle Telemetry Marker */}
        <g transform={`translate(${carX}, ${carY})`}>
          <circle r="22" fill="url(#radarPulse)" />
          <circle r="7.5" fill="#F2B705" stroke="#FFFFFF" strokeWidth="2.5" />
          <rect
            x="-60"
            y="-32"
            width="120"
            height="21"
            rx="6"
            fill="#121214"
            stroke="#F2B705"
            strokeWidth="1.5"
          />
          <text
            x="0"
            y="-18"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="9.5"
            fontWeight="800"
            fontFamily="monospace"
          >
            {vehicle.registration} · {vehicle.currentGps.speedKmh || 42}km/h
          </text>
        </g>
      </svg>

      <div className="px-4 py-3 bg-[#141418] border-t border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-300">
        <span>
          Chauffeur : <strong className="text-white">{driverName}</strong>
        </span>
        <span className="truncate max-w-xs">
          Point de rencontre : <strong className="text-[#F2B705]">{booking.pickupAddress}</strong>
        </span>
      </div>
    </div>
  );
};

