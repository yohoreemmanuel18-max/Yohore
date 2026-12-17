import React from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  BatteryLow,
  Cpu,
  Flame,
  Gauge,
  Leaf,
  Play,
  ShieldAlert,
  SlidersHorizontal,
  Thermometer,
  Wifi,
  Zap,
} from 'lucide-react';
import { MODE_THEMES } from '../engine/decisionEngine';
import {
  DecisionResult,
  DeviceIdentity,
  GameEntry,
  PowerMode,
  TelemetryState,
  ThermalHeadroom,
} from '../types/booster';
import { CircularGauge } from './CircularGauge';

interface DashboardViewProps {
  selectedMode: PowerMode;
  onSelectMode: (mode: PowerMode) => void;
  decision: DecisionResult;
  telemetry: TelemetryState;
  onUpdateTelemetry: (patch: Partial<TelemetryState>) => void;
  device: DeviceIdentity;
  games: GameEntry[];
  onLaunchGame: (game: GameEntry) => void;
  onSimulateUnlistedApp: () => void;
  onOpenBrain: () => void;
  morphKey: number;
}

const MODE_LIST: PowerMode[] = ['economy', 'equilibrium', 'performance'];

export const DashboardView: React.FC<DashboardViewProps> = ({
  selectedMode,
  onSelectMode,
  decision,
  telemetry,
  onUpdateTelemetry,
  device,
  games,
  onLaunchGame,
  onSimulateUnlistedApp,
  onOpenBrain,
  morphKey,
}) => {
  const effectiveTheme = MODE_THEMES[decision.effectiveMode];
  const listedGames = games.filter((g) => g.inBoosterList);

  const getModeIcon = (mode: PowerMode, color: string) => {
    if (mode === 'economy') return <Leaf className="w-6 h-6" style={{ color }} />;
    if (mode === 'equilibrium') return <Gauge className="w-6 h-6" style={{ color }} />;
    return <Flame className="w-6 h-6" style={{ color }} />;
  };

  return (
    <div className="space-y-6">
      {/* Device Guard Warning if not TECNO POP 8 */}
      {!device.isSupportedPop8 && (
        <div
          role="alert"
          className="hios-surface rounded-2xl p-4 border border-amber-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-amber-300">
                Appareil non TECNO POP 8 détecté ({device.manufacturer} {device.model})
              </p>
              <p className="text-xs text-slate-300 mt-0.5">
                Les commandes ADB spécifiques au TECNO BG6h/BG6M (90 Hz, 180 Hz tactile, downscale T606) sont désactivées par sécurité.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Decision Engine Override Notice */}
      {decision.overridden && decision.overrideReason && (
        <div
          role="status"
          className="hios-surface rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hios-mode-transition"
          style={{ borderColor: `${effectiveTheme.color}66` }}
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" style={{ color: effectiveTheme.color }} />
            <div>
              <p className="text-sm font-semibold text-white">
                Garde-fou du cerveau actif : bascule automatique en {effectiveTheme.label}
              </p>
              <p className="text-xs text-slate-300 mt-0.5">{decision.overrideReason}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenBrain}
            className="px-4 py-2 rounded-xl text-xs font-semibold uppercase tracking-wider bg-white/10 hover:bg-white/15 text-white whitespace-nowrap shrink-0 transition-colors min-h-[40px]"
          >
            Voir les décisions
          </button>
        </div>
      )}

      {/* Section 2.4 Top Title + 3 Mode Cards */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1
              className="font-display text-2xl sm:text-3xl font-semibold tracking-[0.06em] uppercase hios-mode-transition"
              style={{
                color: effectiveTheme.color,
                textShadow: `0 0 22px ${effectiveTheme.glow}`,
              }}
            >
              Tecno Game Booster
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              {device.model} · {device.soc} · {device.androidVersion} · {device.hiosVersion}
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span>ADB interne UID 2000</span>
            <span aria-hidden="true">·</span>
            <span>Accessibilité &lt; 10 ms</span>
          </div>
        </div>

        {/* 3 Mode Cards Side by Side */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4" role="group" aria-label="Modes de performance">
          {MODE_LIST.map((modeKey) => {
            const theme = MODE_THEMES[modeKey];
            const isSelected = selectedMode === modeKey;
            const isEffective = decision.effectiveMode === modeKey;
            return (
              <button
                key={modeKey}
                type="button"
                aria-label={`Mode ${theme.label}`}
                aria-pressed={isEffective}
                onClick={() => onSelectMode(modeKey)}
                className="hios-surface rounded-3xl p-5 text-left relative overflow-hidden hios-mode-transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white cursor-pointer"
                style={{
                  borderColor: isEffective ? theme.color : 'rgba(255,255,255,0.07)',
                  boxShadow: isEffective
                    ? `0 0 28px ${theme.glow}, inset 0 1px 0 rgba(255,255,255,0.14)`
                    : undefined,
                }}
              >
                <div className="flex items-center justify-between gap-3">
                  <div
                    className="w-12 h-12 rounded-2xl hios-inset flex items-center justify-center shrink-0 hios-mode-transition"
                    style={{
                      boxShadow: isEffective ? `0 0 16px ${theme.glow}` : undefined,
                    }}
                  >
                    {getModeIcon(modeKey, theme.color)}
                  </div>
                  {isEffective && (
                    <span
                      className="px-2.5 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider text-black"
                      style={{ backgroundColor: theme.color }}
                    >
                      Actif
                    </span>
                  )}
                  {!isEffective && isSelected && decision.overridden && (
                    <span className="text-[11px] font-medium text-slate-400">Demandé</span>
                  )}
                </div>

                <h2
                  className="mt-4 font-display text-lg font-semibold tracking-wide uppercase"
                  style={{ color: isEffective ? theme.color : '#F8FAFC' }}
                >
                  {theme.label}
                </h2>
                <p className="mt-1 text-xs text-slate-400 leading-relaxed">{theme.description}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Center Global Performance Score + Hardware Telemetry */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-5 hios-surface rounded-3xl p-6 flex flex-col items-center justify-center text-center">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-400 mb-4">
            Score de performance global
          </p>
          <CircularGauge
            value={decision.globalScore}
            max={100}
            label={effectiveTheme.bannerTitle}
            unit="/100"
            color={effectiveTheme.color}
            size={168}
            strokeWidth={11}
            compact={decision.effectiveMode === 'economy'}
            morphKey={morphKey}
            subtitle={`+${decision.estimatedGainPercent}% estimé`}
          />
          <div className="mt-5 grid grid-cols-3 gap-3 w-full pt-4 border-t border-white/5">
            <div>
              <div className="text-[11px] text-slate-400">FPS Cible</div>
              <div className="font-mono text-sm font-semibold text-white tabular-nums mt-0.5">
                {telemetry.fps} FPS
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Écran / Tactile</div>
              <div className="font-mono text-sm font-semibold text-white tabular-nums mt-0.5">
                {decision.effectiveMode === 'economy' ? '60 Hz' : '90 Hz'} · 180 Hz
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Commandes ADB</div>
              <div className="font-mono text-sm font-semibold text-white tabular-nums mt-0.5">
                {decision.commands.filter((c) => c.status !== 'skipped').length}/{decision.commands.length}
              </div>
            </div>
          </div>
        </div>

        {/* Live Telemetry & Hardware Simulator Controls */}
        <div className="lg:col-span-7 hios-surface rounded-3xl p-6 flex flex-col justify-between space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <SlidersHorizontal className="w-4 h-4" style={{ color: effectiveTheme.color }} />
              <h2 className="font-display text-sm font-semibold uppercase tracking-[0.14em] text-white">
                État matériel &amp; Simulateur de capteurs (Pop 8)
              </h2>
            </div>
            <span className="text-xs text-slate-400 tabular-nums">
              {telemetry.powerWatts.toFixed(1)} W
            </span>
          </div>

          {/* 4 Live Hardware Metric Readouts */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="hios-inset rounded-2xl p-3">
              <div className="flex items-center gap-1.5 text-xs text-blue-400">
                <Cpu className="w-3.5 h-3.5" />
                <span>CPU T606</span>
              </div>
              <div className="mt-1.5 font-mono text-lg font-bold text-white tabular-nums">
                {telemetry.cpuLoadPercent}%
              </div>
              <div className="text-[11px] text-slate-400 tabular-nums">
                {telemetry.activeCpuCores}/8 cœurs
              </div>
            </div>

            <div className="hios-inset rounded-2xl p-3">
              <div className="flex items-center gap-1.5 text-xs text-purple-400">
                <Zap className="w-3.5 h-3.5" />
                <span>GPU Mali-G57</span>
              </div>
              <div className="mt-1.5 font-mono text-lg font-bold text-white tabular-nums">
                {telemetry.gpuLoadPercent}%
              </div>
              <div className="text-[11px] text-slate-400">
                {decision.effectiveMode === 'performance' ? 'Boost 0.75x' : 'Standard'}
              </div>
            </div>

            <div className="hios-inset rounded-2xl p-3">
              <div className="flex items-center gap-1.5 text-xs text-cyan-400">
                <Gauge className="w-3.5 h-3.5" />
                <span>RAM Libre</span>
              </div>
              <div className="mt-1.5 font-mono text-lg font-bold text-white tabular-nums">
                {telemetry.ramAvailableMb} Mo
              </div>
              <div className="text-[11px] text-slate-400 tabular-nums">
                sur {telemetry.ramTotalMb} Mo
              </div>
            </div>

            <div className="hios-inset rounded-2xl p-3">
              <div className="flex items-center gap-1.5 text-xs text-orange-400">
                <Thermometer className="w-3.5 h-3.5" />
                <span>Température</span>
              </div>
              <div className="mt-1.5 font-mono text-lg font-bold text-white tabular-nums">
                {telemetry.temperatureC.toFixed(1)} °C
              </div>
              <div className="text-[11px] text-slate-400">{telemetry.thermalHeadroom}</div>
            </div>
          </div>

          {/* Interactive Sliders to trigger Decision Engine Guardrails live */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <label htmlFor="sim-temp" className="text-slate-300 font-medium">
                  Température SoC / Batterie
                </label>
                <span className="font-mono text-orange-400 tabular-nums">
                  {telemetry.temperatureC.toFixed(1)} °C
                </span>
              </div>
              <input
                id="sim-temp"
                type="range"
                min={30}
                max={48}
                step={0.5}
                value={telemetry.temperatureC}
                onChange={(e) => {
                  const temp = Number(e.target.value);
                  const headroom: ThermalHeadroom =
                    temp >= 44 ? 'SEVERE' : temp >= 40 ? 'MODERATE' : 'NORMAL';
                  onUpdateTelemetry({ temperatureC: temp, thermalHeadroom: headroom });
                }}
                className="w-full accent-orange-500 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <label htmlFor="sim-battery" className="text-slate-300 font-medium">
                  Niveau Batterie
                </label>
                <span className="font-mono text-emerald-400 tabular-nums">
                  {telemetry.batteryPercent}% {telemetry.isCharging ? '(En charge)' : ''}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <input
                  id="sim-battery"
                  type="range"
                  min={5}
                  max={100}
                  step={1}
                  value={telemetry.batteryPercent}
                  onChange={(e) => onUpdateTelemetry({ batteryPercent: Number(e.target.value) })}
                  className="w-full accent-emerald-500 cursor-pointer"
                />
                <button
                  type="button"
                  aria-label="Basculer état de charge"
                  onClick={() => onUpdateTelemetry({ isCharging: !telemetry.isCharging })}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium shrink-0 flex items-center gap-1 transition-colors cursor-pointer ${
                    telemetry.isCharging
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-white/5 text-slate-400 border border-white/10'
                  }`}
                >
                  {telemetry.isCharging ? (
                    <BatteryCharging className="w-3.5 h-3.5" />
                  ) : (
                    <BatteryLow className="w-3.5 h-3.5" />
                  )}
                  <span>{telemetry.isCharging ? 'Charge' : 'Batterie'}</span>
                </button>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <label htmlFor="sim-ram" className="text-slate-300 font-medium">
                  RAM disponible (4 Go total)
                </label>
                <span className="font-mono text-cyan-400 tabular-nums">
                  {telemetry.ramAvailableMb} Mo
                </span>
              </div>
              <input
                id="sim-ram"
                type="range"
                min={320}
                max={3400}
                step={40}
                value={telemetry.ramAvailableMb}
                onChange={(e) => {
                  const avail = Number(e.target.value);
                  onUpdateTelemetry({
                    ramAvailableMb: avail,
                    ramUsedMb: Math.max(0, telemetry.ramTotalMb - avail),
                  });
                }}
                className="w-full accent-cyan-500 cursor-pointer"
              />
            </div>

            <div className="flex items-end justify-between gap-2">
              <div className="flex-1">
                <span className="block text-xs text-slate-300 font-medium mb-1.5">
                  Headroom thermique
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['NORMAL', 'MODERATE', 'SEVERE'] as ThermalHeadroom[]).map((hr) => (
                    <button
                      key={hr}
                      type="button"
                      onClick={() => onUpdateTelemetry({ thermalHeadroom: hr })}
                      className={`py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                        telemetry.thermalHeadroom === hr
                          ? 'bg-white text-black'
                          : 'bg-white/5 text-slate-400 hover:bg-white/10'
                      }`}
                    >
                      {hr}
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="button"
                aria-label="Basculer Wi-Fi"
                onClick={() => onUpdateTelemetry({ wifiConnected: !telemetry.wifiConnected })}
                className={`px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 shrink-0 cursor-pointer ${
                  telemetry.wifiConnected
                    ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                    : 'bg-white/5 text-slate-400 border border-white/10'
                }`}
              >
                <Wifi className="w-3.5 h-3.5" />
                <span>{telemetry.wifiConnected ? `${telemetry.pingMs}ms` : 'Hors ligne'}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Recent Games List + Instant Launch Simulation */}
      <section className="hios-surface rounded-3xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold uppercase tracking-[0.14em] text-white">
              Jeux récents de la liste
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Détection instantanée (&lt; 10 ms) par AccessibilityService · Liste-only stricte
            </p>
          </div>

          <button
            type="button"
            onClick={onSimulateUnlistedApp}
            className="px-3.5 py-2 rounded-xl text-xs font-medium bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 transition-colors cursor-pointer min-h-[40px]"
          >
            Tester app hors liste (Chrome)
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {listedGames.map((game) => {
            const gameTheme = MODE_THEMES[game.assignedMode];
            return (
              <div
                key={game.id}
                className="hios-inset rounded-2xl p-4 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center font-display font-bold text-sm text-white shrink-0 shadow-md"
                    style={{
                      background: `linear-gradient(135deg, ${game.accentHex}, #11131D)`,
                      boxShadow: `0 4px 14px ${game.accentHex}44`,
                    }}
                  >
                    {game.iconCode}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white truncate">{game.name}</div>
                    <div className="flex items-center gap-2 mt-1">
                      <span
                        className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider text-black"
                        style={{ backgroundColor: gameTheme.color }}
                      >
                        {gameTheme.label}
                      </span>
                      <span className="text-[11px] text-slate-400 truncate">{game.lastPlayed}</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onLaunchGame(game)}
                  aria-label={`Lancer ${game.name}`}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold uppercase tracking-wider text-white flex items-center gap-1.5 shrink-0 cursor-pointer transition-transform active:scale-95 min-h-[44px]"
                  style={{
                    backgroundColor: gameTheme.color,
                    color: game.assignedMode === 'equilibrium' ? '#09090B' : '#FFFFFF',
                    boxShadow: `0 0 16px ${gameTheme.glow}`,
                  }}
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Lancer</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
