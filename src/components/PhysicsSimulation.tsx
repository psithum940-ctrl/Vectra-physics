import React, { useMemo, useState } from 'react';
import { RotateCcw, CheckCircle2, AlertTriangle } from 'lucide-react';
import { SimulationConfig } from '../types';

interface Props {
  config: SimulationConfig;
}

const SliderControl: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (val: number) => void;
  format?: (val: number) => string;
}> = ({ label, value, min, max, step, unit, onChange, format }) => (
  <div className="space-y-1.5">
    <div className="flex items-baseline justify-between text-xs">
      <label className="font-medium text-slate-700">{label}</label>
      <span className="font-mono tabular-nums text-slate-900">
        {format ? format(value) : value} {unit}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="physics-slider"
    />
  </div>
);

const MetricRow: React.FC<{ label: string; value: string; note?: string }> = ({
  label,
  value,
  note,
}) => (
  <div className="flex items-baseline justify-between py-2 border-b border-slate-100 last:border-b-0">
    <span className="text-xs text-slate-600">{label}</span>
    <div className="text-right">
      <span className="text-sm font-mono font-medium tabular-nums text-slate-900">{value}</span>
      {note && <span className="block text-[11px] text-slate-500">{note}</span>}
    </div>
  </div>
);

const UncertaintyBench: React.FC = () => {
  const [radius, setRadius] = useState(2.5);
  const [dr, setDr] = useState(0.1);
  const [height, setHeight] = useState(12.0);
  const [dh, setDh] = useState(0.2);

  const volume = Math.PI * radius * radius * height;
  const pctR = (dr / radius) * 100;
  const pctH = (dh / height) * 100;
  const pctV = 2 * pctR + pctH;
  const dV = (volume * pctV) / 100;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      <div className="lg:col-span-7 flex flex-col justify-center bg-[#F8F9FB] rounded-lg border border-slate-200 p-5">
        <div className="space-y-4">
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="font-medium text-slate-700">2 × (%Δr) — radius contribution</span>
              <span className="font-mono tabular-nums text-[#1D4ED8]">{(2 * pctR).toFixed(2)}%</span>
            </div>
            <div className="h-3 w-full bg-slate-200 rounded-sm overflow-hidden">
              <div
                className="h-full bg-[#1D4ED8] transition-all duration-150"
                style={{ width: `${Math.min((2 * pctR / Math.max(pctV, 0.01)) * 100, 100)}%` }}
              />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="font-medium text-slate-700">%Δh — height contribution</span>
              <span className="font-mono tabular-nums text-slate-700">{pctH.toFixed(2)}%</span>
            </div>
            <div className="h-3 w-full bg-slate-200 rounded-sm overflow-hidden">
              <div
                className="h-full bg-slate-500 transition-all duration-150"
                style={{ width: `${Math.min((pctH / Math.max(pctV, 0.01)) * 100, 100)}%` }}
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-slate-500">Cylinder volume V</p>
              <p className="font-mono text-xl font-medium tabular-nums text-slate-900 mt-0.5">
                {volume.toFixed(1)} ± {dV.toFixed(1)} <span className="text-xs text-slate-500">cm³</span>
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Total percentage uncertainty</p>
              <p className="font-mono text-xl font-medium tabular-nums text-[#1D4ED8] mt-0.5">
                {pctV.toFixed(2)}%
              </p>
            </div>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Because radius is squared in V = πr²h, reducing Δr improves volume precision twice as effectively as an equal fractional reduction in Δh.
          </p>
        </div>
      </div>

      <div className="lg:col-span-5 flex flex-col justify-between gap-4">
        <div className="space-y-4">
          <SliderControl label="Radius (r)" value={radius} min={1.0} max={8.0} step={0.1} unit="cm" onChange={setRadius} format={(v) => v.toFixed(1)} />
          <SliderControl label="Radius tolerance (Δr)" value={dr} min={0.01} max={0.4} step={0.01} unit="cm" onChange={setDr} format={(v) => v.toFixed(2)} />
          <SliderControl label="Height (h)" value={height} min={4.0} max={25.0} step={0.5} unit="cm" onChange={setHeight} format={(v) => v.toFixed(1)} />
          <SliderControl label="Height tolerance (Δh)" value={dh} min={0.05} max={1.0} step={0.05} unit="cm" onChange={setDh} format={(v) => v.toFixed(2)} />
        </div>
        <button
          onClick={() => {
            setRadius(2.5);
            setDr(0.1);
            setHeight(12.0);
            setDh(0.2);
          }}
          className="self-start inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset values
        </button>
      </div>
    </div>
  );
};

const ProjectileBench: React.FC = () => {
  const [speed, setSpeed] = useState(25);
  const [angle, setAngle] = useState(35);
  const g = 9.81;

  const { range, height, flightTime, vx, vy, pathD, apexX, apexY, scaleMaxX, scaleMaxY } = useMemo(() => {
    const rad = (angle * Math.PI) / 180;
    const vxVal = speed * Math.cos(rad);
    const vyVal = speed * Math.sin(rad);
    const tVal = (2 * vyVal) / g;
    const rVal = vxVal * tVal;
    const hVal = (vyVal * vyVal) / (2 * g);

    const maxX = 120;
    const maxY = 65;
    const padL = 44;
    const padR = 20;
    const padT = 20;
    const padB = 34;
    const W = 520 - padL - padR;
    const H = 250 - padT - padB;

    const toSvgX = (x: number) => padL + (x / maxX) * W;
    const toSvgY = (y: number) => padT + H - (y / maxY) * H;

    const pts: string[] = [];
    const steps = 40;
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * tVal;
      const x = vxVal * t;
      const y = Math.max(0, vyVal * t - 0.5 * g * t * t);
      pts.push(`${i === 0 ? 'M' : 'L'} ${toSvgX(x).toFixed(1)} ${toSvgY(y).toFixed(1)}`);
    }

    return {
      range: rVal,
      height: hVal,
      flightTime: tVal,
      vx: vxVal,
      vy: vyVal,
      pathD: pts.join(' '),
      apexX: toSvgX(rVal / 2),
      apexY: toSvgY(hVal),
      scaleMaxX: maxX,
      scaleMaxY: maxY,
    };
  }, [speed, angle]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      <div className="lg:col-span-8 bg-[#F8F9FB] rounded-lg border border-slate-200 p-3">
        <svg viewBox="0 0 520 250" className="w-full h-auto" role="img" aria-label="Projectile trajectory diagram">
          {/* Grid lines */}
          {[0, 30, 60, 90, 120].map((gx) => {
            const x = 44 + (gx / scaleMaxX) * 456;
            return (
              <g key={gx}>
                <line x1={x} y1={20} x2={x} y2={216} stroke="#E2E8F0" strokeWidth="1" />
                <text x={x} y={232} textAnchor="middle" className="fill-slate-500 text-[10px] font-mono">
                  {gx} m
                </text>
              </g>
            );
          })}
          {[0, 20, 40, 60].map((gy) => {
            const y = 216 - (gy / scaleMaxY) * 196;
            return (
              <g key={gy}>
                <line x1={44} y1={y} x2={500} y2={y} stroke="#E2E8F0" strokeWidth="1" />
                <text x={38} y={y + 3} textAnchor="end" className="fill-slate-500 text-[10px] font-mono">
                  {gy}
                </text>
              </g>
            );
          })}
          {/* Axes */}
          <line x1={44} y1={216} x2={500} y2={216} stroke="#64748B" strokeWidth="1.5" />
          <line x1={44} y1={20} x2={44} y2={216} stroke="#64748B" strokeWidth="1.5" />
          {/* Trajectory */}
          <path d={pathD} fill="none" stroke="#1D4ED8" strokeWidth="2.5" strokeLinecap="round" />
          {/* Apex guide */}
          {apexX <= 500 && apexY >= 20 && (
            <g>
              <line x1={apexX} y1={apexY} x2={apexX} y2={216} stroke="#94A3B8" strokeDasharray="4 4" strokeWidth="1" />
              <circle cx={apexX} cy={apexY} r={4.5} fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="2" />
              <text x={apexX} y={Math.max(14, apexY - 9)} textAnchor="middle" className="fill-slate-800 text-[10px] font-mono font-medium">
                H = {height.toFixed(1)} m
              </text>
            </g>
          )}
          {/* Origin */}
          <circle cx={44} cy={216} r={3.5} fill="#0F172A" />
        </svg>
      </div>

      <div className="lg:col-span-4 flex flex-col justify-between gap-4">
        <div className="space-y-4">
          <SliderControl label="Launch speed (u)" value={speed} min={8} max={34} step={1} unit="m s⁻¹" onChange={setSpeed} />
          <SliderControl label="Launch angle (θ)" value={angle} min={10} max={80} step={1} unit="°" onChange={setAngle} />
        </div>

        <div className="pt-2">
          <MetricRow label="Horizontal range (R)" value={`${range.toFixed(1)} m`} />
          <MetricRow label="Max height (H)" value={`${height.toFixed(2)} m`} />
          <MetricRow label="Time of flight (T)" value={`${flightTime.toFixed(2)} s`} />
          <MetricRow label="Components (uₓ, uᵧ)" value={`${vx.toFixed(1)}, ${vy.toFixed(1)} m s⁻¹`} />
        </div>
      </div>
    </div>
  );
};

const CircularBench: React.FC = () => {
  const [mass, setMass] = useState(0.5);
  const [radius, setRadius] = useState(0.8);
  const [speed, setSpeed] = useState(4.0);
  const g = 9.81;

  const fc = (mass * speed * speed) / radius;
  const omega = speed / radius;
  const weight = mass * g;
  const tTop = fc - weight;
  const tBot = fc + weight;
  const vMin = Math.sqrt(g * radius);
  const staysTaut = tTop >= 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      <div className="lg:col-span-6 bg-[#F8F9FB] rounded-lg border border-slate-200 p-4 flex items-center justify-center">
        <svg viewBox="0 0 280 230" className="w-full max-w-[280px] h-auto" role="img" aria-label="Vertical circular motion diagram">
          <circle cx={140} cy={115} r={76} fill="none" stroke="#94A3B8" strokeWidth="1.5" strokeDasharray="5 4" />
          <line x1={140} y1={115} x2={140} y2={39} stroke="#1D4ED8" strokeWidth="2" />
          <line x1={140} y1={115} x2={140} y2={191} stroke="#CBD5E1" strokeWidth="1.5" />
          <circle cx={140} cy={115} r={3.5} fill="#0F172A" />
          {/* Top bob */}
          <circle cx={140} cy={39} r={8} fill={staysTaut ? '#1D4ED8' : '#DC2626'} />
          <text x={156} y={36} className="fill-slate-800 text-[10px] font-mono">
            Top: {staysTaut ? `${tTop.toFixed(1)} N` : 'Slack'}
          </text>
          {/* Tangential arrow */}
          <line x1={148} y1={39} x2={196} y2={39} stroke="#0F172A" strokeWidth="1.5" />
          <polygon points="196,39 189,35 189,43" fill="#0F172A" />
          <text x={200} y={42} className="fill-slate-700 text-[10px] font-mono">v</text>
          {/* Bottom bob */}
          <circle cx={140} cy={191} r={8} fill="#475569" />
          <text x={156} y={195} className="fill-slate-800 text-[10px] font-mono">
            Bottom: {tBot.toFixed(1)} N
          </text>
          <text x={140} y={220} textAnchor="middle" className="fill-slate-500 text-[10px] font-mono">
            r = {radius.toFixed(2)} m · m = {mass.toFixed(2)} kg
          </text>
        </svg>
      </div>

      <div className="lg:col-span-6 flex flex-col justify-between gap-4">
        <div className="space-y-4">
          <SliderControl label="Mass (m)" value={mass} min={0.2} max={2.0} step={0.1} unit="kg" onChange={setMass} format={(v) => v.toFixed(1)} />
          <SliderControl label="Radius (r)" value={radius} min={0.4} max={2.0} step={0.1} unit="m" onChange={setRadius} format={(v) => v.toFixed(1)} />
          <SliderControl label="Speed (v)" value={speed} min={1.5} max={8.0} step={0.1} unit="m s⁻¹" onChange={setSpeed} format={(v) => v.toFixed(1)} />
        </div>

        <div>
          <div className="mb-2 flex items-center gap-1.5 text-xs font-medium">
            {staysTaut ? (
              <span className="inline-flex items-center gap-1.5 text-[#059669]">
                <CheckCircle2 className="w-3.5 h-3.5" /> String remains taut at apex (v ≥ {vMin.toFixed(2)} m s⁻¹)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-[#B45309]">
                <AlertTriangle className="w-3.5 h-3.5" /> Below critical speed ({vMin.toFixed(2)} m s⁻¹) — string goes slack
              </span>
            )}
          </div>
          <MetricRow label="Centripetal force (F꜀)" value={`${fc.toFixed(2)} N`} />
          <MetricRow label="Angular velocity (ω)" value={`${omega.toFixed(2)} rad s⁻¹`} />
          <MetricRow label="Tension at bottom" value={`${tBot.toFixed(2)} N`} />
        </div>
      </div>
    </div>
  );
};

const GravityBench: React.FC = () => {
  const [altitudeKm, setAltitudeKm] = useState(400);
  const G = 6.67e-11;
  const M = 5.97e24;
  const RE = 6.37e6;

  const r = RE + altitudeKm * 1000;
  const vOrb = Math.sqrt((G * M) / r);
  const vEsc = Math.sqrt((2 * G * M) / r);
  const gLocal = (G * M) / (r * r);
  const periodMin = (2 * Math.PI * r) / vOrb / 60;

  const orbitR = 46 + Math.min(altitudeKm / 36000, 1) * 58;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      <div className="lg:col-span-6 bg-[#F8F9FB] rounded-lg border border-slate-200 p-4 flex items-center justify-center">
        <svg viewBox="0 0 280 230" className="w-full max-w-[280px] h-auto" role="img" aria-label="Planetary orbit diagram">
          <circle cx={140} cy={115} r={orbitR} fill="none" stroke="#1D4ED8" strokeWidth="1.5" strokeDasharray="4 4" />
          <circle cx={140} cy={115} r={34} fill="#1E3A8A" opacity={0.14} stroke="#1E3A8A" strokeWidth="1.5" />
          <text x={140} y={118} textAnchor="middle" className="fill-[#1E3A8A] text-[10px] font-mono font-medium">
            Earth
          </text>
          <circle cx={140 + orbitR} cy={115} r={5.5} fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="1.5" />
          <line x1={140} y1={115} x2={140 + orbitR} y2={115} stroke="#64748B" strokeWidth="1" />
          <text x={140} y={220} textAnchor="middle" className="fill-slate-600 text-[10px] font-mono">
            r = {(r / 1e6).toFixed(2)} × 10⁶ m
          </text>
        </svg>
      </div>

      <div className="lg:col-span-6 flex flex-col justify-between gap-4">
        <div className="space-y-4">
          <SliderControl
            label="Orbital altitude (h)"
            value={altitudeKm}
            min={200}
            max={36000}
            step={200}
            unit="km"
            onChange={setAltitudeKm}
            format={(v) => v.toLocaleString()}
          />
          <p className="text-xs text-slate-600 leading-relaxed">
            Try sliding to ~35,800 km to reach geostationary altitude, where the orbital period matches Earth’s 24-hour rotation (1,440 min).
          </p>
        </div>

        <div>
          <MetricRow label="Orbital speed (v)" value={`${(vOrb / 1000).toFixed(2)} km s⁻¹`} />
          <MetricRow label="Escape speed (vₑₛ꜀)" value={`${(vEsc / 1000).toFixed(2)} km s⁻¹`} />
          <MetricRow label="Orbital period (T)" value={periodMin >= 180 ? `${(periodMin / 60).toFixed(2)} h` : `${periodMin.toFixed(1)} min`} />
          <MetricRow label="Local field strength (g)" value={`${gLocal.toFixed(2)} N kg⁻¹`} />
        </div>
      </div>
    </div>
  );
};

function wavelengthToHex(nm: number): string {
  if (nm < 440) return '#6D28D9';
  if (nm < 490) return '#2563EB';
  if (nm < 520) return '#0D9488';
  if (nm < 565) return '#16A34A';
  if (nm < 595) return '#D97706';
  if (nm < 625) return '#EA580C';
  return '#DC2626';
}

const InterferenceBench: React.FC = () => {
  const [lambdaNm, setLambdaNm] = useState(590);
  const [slitMm, setSlitMm] = useState(0.4);
  const [distM, setDistM] = useState(1.8);

  const fringeMm = ((lambdaNm * 1e-9) * distM) / (slitMm * 1e-3) * 1000;
  const waveColor = wavelengthToHex(lambdaNm);

  // Build intensity curve across -10mm to +10mm
  const pathD = useMemo(() => {
    const pts: string[] = [];
    const spanMm = 10;
    const W = 460;
    const H = 95;
    for (let i = 0; i <= 160; i++) {
      const xMm = -spanMm + (i / 160) * 2 * spanMm;
      const phase = (Math.PI * xMm) / Math.max(fringeMm, 0.25);
      const intensity = Math.pow(Math.cos(phase), 2);
      const svgX = 25 + (i / 160) * W;
      const svgY = 120 - intensity * H;
      pts.push(`${i === 0 ? 'M' : 'L'} ${svgX.toFixed(1)} ${svgY.toFixed(1)}`);
    }
    return pts.join(' ');
  }, [fringeMm]);

  const fringeBands = useMemo(() => {
    const bands = [];
    const count = 80;
    for (let i = 0; i < count; i++) {
      const xMm = -10 + ((i + 0.5) / count) * 20;
      const phase = (Math.PI * xMm) / Math.max(fringeMm, 0.25);
      const intensity = Math.pow(Math.cos(phase), 2);
      bands.push({ x: 25 + (i / count) * 460, w: 460 / count + 0.5, opacity: intensity });
    }
    return bands;
  }, [fringeMm]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      <div className="lg:col-span-8 bg-[#F8F9FB] rounded-lg border border-slate-200 p-3">
        <svg viewBox="0 0 510 190" className="w-full h-auto" role="img" aria-label="Double-slit interference intensity pattern">
          {/* Screen fringe band */}
          <rect x={25} y={142} width={460} height={22} rx={3} fill="#0F172A" />
          {fringeBands.map((b, i) => (
            <rect key={i} x={b.x} y={142} width={b.w} height={22} fill={waveColor} opacity={b.opacity} />
          ))}
          {/* Intensity curve */}
          <line x1={25} y1={120} x2={485} y2={120} stroke="#CBD5E1" strokeWidth="1" />
          <line x1={255} y1={16} x2={255} y2={120} stroke="#94A3B8" strokeDasharray="3 3" strokeWidth="1" />
          <path d={pathD} fill="none" stroke={waveColor} strokeWidth="2.2" />
          <text x={25} y={182} className="fill-slate-500 text-[10px] font-mono">−10 mm</text>
          <text x={255} y={182} textAnchor="middle" className="fill-slate-600 text-[10px] font-mono">Central maximum (0 mm)</text>
          <text x={485} y={182} textAnchor="end" className="fill-slate-500 text-[10px] font-mono">+10 mm</text>
        </svg>
      </div>

      <div className="lg:col-span-4 flex flex-col justify-between gap-4">
        <div className="space-y-4">
          <SliderControl label="Wavelength (λ)" value={lambdaNm} min={400} max={700} step={5} unit="nm" onChange={setLambdaNm} />
          <SliderControl label="Slit separation (d)" value={slitMm} min={0.15} max={1.0} step={0.05} unit="mm" onChange={setSlitMm} format={(v) => v.toFixed(2)} />
          <SliderControl label="Screen distance (D)" value={distM} min={0.8} max={3.0} step={0.1} unit="m" onChange={setDistM} format={(v) => v.toFixed(1)} />
        </div>
        <div>
          <MetricRow label="Fringe separation (w)" value={`${fringeMm.toFixed(2)} mm`} note="w = λD / d" />
        </div>
      </div>
    </div>
  );
};

const CapacitorBench: React.FC = () => {
  const [capacitanceUf, setCapacitanceUf] = useState(470);
  const [resistanceK, setResistanceK] = useState(10);
  const [v0, setV0] = useState(9.0);
  const [mode, setMode] = useState<'discharge' | 'charge'>('discharge');

  const tau = capacitanceUf * 1e-6 * resistanceK * 1e3;
  const tHalf = tau * Math.LN2;
  const energyJ = 0.5 * capacitanceUf * 1e-6 * v0 * v0;
  const maxT = 20;

  const pathD = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 100; i++) {
      const t = (i / 100) * maxT;
      const v = mode === 'discharge' ? v0 * Math.exp(-t / tau) : v0 * (1 - Math.exp(-t / tau));
      const x = 44 + (t / maxT) * 440;
      const y = 186 - (v / 12) * 156;
      pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  }, [tau, v0, mode]);

  const tauX = 44 + Math.min(tau / maxT, 1) * 440;
  const tauV = mode === 'discharge' ? v0 * Math.exp(-1) : v0 * (1 - Math.exp(-1));
  const tauY = 186 - (tauV / 12) * 156;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      <div className="lg:col-span-8 bg-[#F8F9FB] rounded-lg border border-slate-200 p-3">
        <div className="mb-2 flex items-center justify-between px-1">
          <span className="text-xs text-slate-600">Voltage vs. time (0–20 s)</span>
          <div className="inline-flex rounded-md bg-slate-200/80 p-0.5 text-xs">
            <button
              onClick={() => setMode('discharge')}
              className={`px-2.5 py-1 rounded transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'discharge' ? 'bg-white text-slate-900 font-medium shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Discharge
            </button>
            <button
              onClick={() => setMode('charge')}
              className={`px-2.5 py-1 rounded transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'charge' ? 'bg-white text-slate-900 font-medium shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Charge
            </button>
          </div>
        </div>
        <svg viewBox="0 0 510 214" className="w-full h-auto" role="img" aria-label="RC capacitor voltage response curve">
          {[0, 3, 6, 9, 12].map((v) => {
            const y = 186 - (v / 12) * 156;
            return (
              <g key={v}>
                <line x1={44} y1={y} x2={484} y2={y} stroke="#E2E8F0" strokeWidth="1" />
                <text x={38} y={y + 3} textAnchor="end" className="fill-slate-500 text-[10px] font-mono">
                  {v}V
                </text>
              </g>
            );
          })}
          {[0, 5, 10, 15, 20].map((t) => {
            const x = 44 + (t / maxT) * 440;
            return (
              <text key={t} x={x} y={204} textAnchor="middle" className="fill-slate-500 text-[10px] font-mono">
                {t}s
              </text>
            );
          })}
          <line x1={44} y1={30} x2={44} y2={186} stroke="#64748B" strokeWidth="1.5" />
          <line x1={44} y1={186} x2={484} y2={186} stroke="#64748B" strokeWidth="1.5" />
          <path d={pathD} fill="none" stroke="#1D4ED8" strokeWidth="2.5" />
          {tau <= maxT && (
            <g>
              <line x1={tauX} y1={tauY} x2={tauX} y2={186} stroke="#94A3B8" strokeDasharray="4 3" strokeWidth="1" />
              <circle cx={tauX} cy={tauY} r={4.5} fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="2" />
              <text x={Math.min(tauX + 6, 420)} y={tauY - 8} className="fill-slate-800 text-[10px] font-mono">
                τ = {tau.toFixed(2)}s ({tauV.toFixed(1)}V)
              </text>
            </g>
          )}
        </svg>
      </div>

      <div className="lg:col-span-4 flex flex-col justify-between gap-4">
        <div className="space-y-4">
          <SliderControl label="Capacitance (C)" value={capacitanceUf} min={100} max={1000} step={10} unit="μF" onChange={setCapacitanceUf} />
          <SliderControl label="Resistance (R)" value={resistanceK} min={2} max={25} step={1} unit="kΩ" onChange={setResistanceK} />
          <SliderControl label="Supply voltage (V₀)" value={v0} min={3} max={12} step={0.5} unit="V" onChange={setV0} format={(v) => v.toFixed(1)} />
        </div>
        <div>
          <MetricRow label="Time constant (τ = RC)" value={`${tau.toFixed(2)} s`} />
          <MetricRow label="Half-time (t₁/₂)" value={`${tHalf.toFixed(2)} s`} />
          <MetricRow label="Stored energy (½CV₀²)" value={`${(energyJ * 1000).toFixed(2)} mJ`} />
        </div>
      </div>
    </div>
  );
};

const IdealGasBench: React.FC = () => {
  const [tempK, setTempK] = useState(300);
  const [moles, setMoles] = useState(1.5);
  const R = 8.31;
  const molarMassKg = 0.028; // N2

  const makeCurve = (tVal: number) => {
    const pts: string[] = [];
    for (let i = 0; i <= 80; i++) {
      const vL = 10 + (i / 80) * 50; // 10 to 60 L (0.01 to 0.06 m^3)
      const pKpa = (moles * R * tVal) / (vL * 1e-3) / 1000;
      const x = 48 + ((vL - 10) / 50) * 432;
      const y = 186 - Math.min(pKpa / 900, 1) * 156;
      pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  };

  const pAt25L = ((moles * R * tempK) / 0.025) / 1000;
  const cRms = Math.sqrt((3 * R * tempK) / molarMassKg);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      <div className="lg:col-span-8 bg-[#F8F9FB] rounded-lg border border-slate-200 p-3">
        <svg viewBox="0 0 510 214" className="w-full h-auto" role="img" aria-label="Ideal gas pressure versus volume isotherm">
          {[0, 300, 600, 900].map((p) => {
            const y = 186 - (p / 900) * 156;
            return (
              <g key={p}>
                <line x1={48} y1={y} x2={480} y2={y} stroke="#E2E8F0" strokeWidth="1" />
                <text x={42} y={y + 3} textAnchor="end" className="fill-slate-500 text-[10px] font-mono">
                  {p}
                </text>
              </g>
            );
          })}
          {[10, 25, 40, 60].map((v) => {
            const x = 48 + ((v - 10) / 50) * 432;
            return (
              <text key={v} x={x} y={204} textAnchor="middle" className="fill-slate-500 text-[10px] font-mono">
                {v} L
              </text>
            );
          })}
          <line x1={48} y1={30} x2={48} y2={186} stroke="#64748B" strokeWidth="1.5" />
          <line x1={48} y1={186} x2={480} y2={186} stroke="#64748B" strokeWidth="1.5" />
          {/* Reference 300 K isotherm */}
          <path d={makeCurve(300)} fill="none" stroke="#CBD5E1" strokeWidth="1.8" strokeDasharray="4 4" />
          {/* Current isotherm */}
          <path d={makeCurve(tempK)} fill="none" stroke="#1D4ED8" strokeWidth="2.5" />
          <text x={476} y={24} textAnchor="end" className="fill-slate-500 text-[10px] font-mono">
            Dashed = 300 K reference · p (kPa)
          </text>
        </svg>
      </div>

      <div className="lg:col-span-4 flex flex-col justify-between gap-4">
        <div className="space-y-4">
          <SliderControl label="Temperature (T)" value={tempK} min={200} max={700} step={10} unit="K" onChange={setTempK} />
          <SliderControl label="Amount of gas (n)" value={moles} min={0.5} max={3.0} step={0.1} unit="mol" onChange={setMoles} format={(v) => v.toFixed(1)} />
        </div>
        <div>
          <MetricRow label="Pressure at 25 L" value={`${pAt25L.toFixed(0)} kPa`} />
          <MetricRow label="Nitrogen cᵣₘₛ" value={`${cRms.toFixed(0)} m s⁻¹`} note="M = 28 g mol⁻¹" />
          <MetricRow label="Celsius equivalent" value={`${(tempK - 273.15).toFixed(0)} °C`} />
        </div>
      </div>
    </div>
  );
};

const METALS = [
  { name: 'Sodium', phi: 2.28 },
  { name: 'Zinc', phi: 4.30 },
  { name: 'Copper', phi: 4.65 },
];

const PhotoelectricBench: React.FC = () => {
  const [metalIdx, setMetalIdx] = useState(1);
  const [lambdaNm, setLambdaNm] = useState(250);

  const metal = METALS[metalIdx];
  const photonEv = 1239.84 / lambdaNm;
  const kMaxEv = Math.max(0, photonEv - metal.phi);
  const thresholdNm = 1239.84 / metal.phi;
  const emits = photonEv >= metal.phi;

  // Graph axes: wavelength vs Ek max is curved, so plot classic f vs Ek max!
  // Frequency in 10^14 Hz: range 4 to 16 (approx 750nm to 187nm)
  const f14 = (3e8 / (lambdaNm * 1e-9)) / 1e14;
  const f0_14 = (metal.phi * 1.602e-19) / 6.626e-34 / 1e14;

  const toX = (f: number) => 46 + ((f - 2) / 14) * 432;
  const toY = (ev: number) => 182 - (ev / 5) * 148;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      <div className="lg:col-span-8 bg-[#F8F9FB] rounded-lg border border-slate-200 p-3">
        <svg viewBox="0 0 510 212" className="w-full h-auto" role="img" aria-label="Photoelectric kinetic energy versus frequency graph">
          {[0, 1, 2, 3, 4, 5].map((ev) => {
            const y = toY(ev);
            return (
              <g key={ev}>
                <line x1={46} y1={y} x2={478} y2={y} stroke="#E2E8F0" strokeWidth="1" />
                <text x={40} y={y + 3} textAnchor="end" className="fill-slate-500 text-[10px] font-mono">
                  {ev} eV
                </text>
              </g>
            );
          })}
          {[4, 8, 12, 16].map((f) => (
            <text key={f} x={toX(f)} y={200} textAnchor="middle" className="fill-slate-500 text-[10px] font-mono">
              {f}×10¹⁴ Hz
            </text>
          ))}
          <line x1={46} y1={34} x2={46} y2={182} stroke="#64748B" strokeWidth="1.5" />
          <line x1={46} y1={182} x2={478} y2={182} stroke="#64748B" strokeWidth="1.5" />
          {/* Line from f0 to f=16 */}
          <line
            x1={toX(Math.max(2, f0_14))}
            y1={toY(0)}
            x2={toX(16)}
            y2={toY(Math.max(0, (16e14 * 6.626e-34) / 1.602e-19 - metal.phi))}
            stroke="#1D4ED8"
            strokeWidth="2.4"
          />
          {/* Operating point */}
          {f14 >= 2 && f14 <= 16 && (
            <g>
              <line x1={toX(f14)} y1={toY(kMaxEv)} x2={toX(f14)} y2={182} stroke="#94A3B8" strokeDasharray="3 3" strokeWidth="1" />
              <circle
                cx={toX(f14)}
                cy={toY(kMaxEv)}
                r={5}
                fill={emits ? '#059669' : '#B45309'}
                stroke="#FFFFFF"
                strokeWidth="2"
              />
            </g>
          )}
          <text x={toX(f0_14)} y={172} textAnchor="middle" className="fill-slate-600 text-[10px] font-mono">
            f₀ = {f0_14.toFixed(1)}
          </text>
        </svg>
      </div>

      <div className="lg:col-span-4 flex flex-col justify-between gap-4">
        <div className="space-y-4">
          <div>
            <p className="text-xs font-medium text-slate-700 mb-1.5">Target metal (work function φ)</p>
            <div className="flex gap-1 bg-slate-100 p-1 rounded-md">
              {METALS.map((m, idx) => (
                <button
                  key={m.name}
                  onClick={() => setMetalIdx(idx)}
                  className={`flex-1 py-1.5 px-2 text-xs rounded transition-colors cursor-pointer whitespace-nowrap ${
                    metalIdx === idx ? 'bg-white text-slate-900 font-medium shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {m.name}
                </button>
              ))}
            </div>
          </div>

          <SliderControl label="Incident wavelength (λ)" value={lambdaNm} min={190} max={620} step={5} unit="nm" onChange={setLambdaNm} />
        </div>

        <div>
          <div className="mb-2 text-xs font-medium">
            {emits ? (
              <span className="inline-flex items-center gap-1.5 text-[#059669]">
                <CheckCircle2 className="w-3.5 h-3.5" /> Photoelectrons emitted (λ ≤ {thresholdNm.toFixed(0)} nm)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-[#B45309]">
                <AlertTriangle className="w-3.5 h-3.5" /> Below threshold — no emission
              </span>
            )}
          </div>
          <MetricRow label="Photon energy (hf)" value={`${photonEv.toFixed(2)} eV`} />
          <MetricRow label="Max kinetic energy" value={`${kMaxEv.toFixed(2)} eV`} />
          <MetricRow label="Stopping potential (Vₛ)" value={`${kMaxEv.toFixed(2)} V`} />
        </div>
      </div>
    </div>
  );
};

export const PhysicsSimulation: React.FC<Props> = ({ config }) => {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6">
      <div className="mb-5">
        <p className="text-xs font-medium text-[#1D4ED8] mb-1">Interactive Lab</p>
        <h3 className="font-editorial text-xl font-semibold text-slate-900">{config.title}</h3>
        <p className="text-sm text-slate-600 mt-1 max-w-2xl">{config.subtitle}</p>
      </div>
      {config.type === 'uncertainty' && <UncertaintyBench />}
      {config.type === 'projectile' && <ProjectileBench />}
      {config.type === 'circular' && <CircularBench />}
      {config.type === 'gravity' && <GravityBench />}
      {config.type === 'interference' && <InterferenceBench />}
      {config.type === 'capacitor' && <CapacitorBench />}
      {config.type === 'ideal_gas' && <IdealGasBench />}
      {config.type === 'photoelectric' && <PhotoelectricBench />}
    </section>
  );
};
