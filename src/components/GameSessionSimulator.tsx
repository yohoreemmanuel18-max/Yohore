import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  BellOff,
  Camera,
  ExternalLink,
  Gauge,
  LogOut,
  RefreshCw,
  Rocket,
  ShieldCheck,
  Video,
  Wifi,
  X,
  Zap,
} from 'lucide-react';
import { getFpsColor, MODE_THEMES } from '../engine/decisionEngine';
import {
  AdbCommandSpec,
  DecisionResult,
  GameEntry,
  OverlayConfig,
  PowerMode,
  SessionRecord,
  TelemetryState,
} from '../types/booster';
import { CircularGauge } from './CircularGauge';

interface GameSessionSimulatorProps {
  game: GameEntry;
  selectedMode: PowerMode;
  onChangeMode: (mode: PowerMode) => void;
  decision: DecisionResult;
  telemetry: TelemetryState;
  overlayConfig: OverlayConfig;
  dndEnabled: boolean;
  onToggleDnd: () => void;
  onBoostApply: () => { gainPercent: number; ramFreedMb: number };
  onNavigateTab: (tab: 'history' | 'library' | 'settings') => void;
  onExitSessionComplete: (session: SessionRecord) => void;
  restorationCommands: AdbCommandSpec[];
  skipEntryAnimation?: boolean;
}

export const GameSessionSimulator: React.FC<GameSessionSimulatorProps> = ({
  game,
  selectedMode,
  onChangeMode,
  decision,
  telemetry,
  overlayConfig,
  dndEnabled,
  onToggleDnd,
  onBoostApply,
  onNavigateTab,
  onExitSessionComplete,
  restorationCommands,
  skipEntryAnimation = false,
}) => {
  const theme = MODE_THEMES[decision.effectiveMode];
  const [entryPhase, setEntryPhase] = useState<'playing' | 'done'>(
    skipEntryAnimation ? 'done' : 'playing'
  );
  const [entryStep, setEntryStep] = useState<number>(0);
  const [panelOpen, setPanelOpen] = useState<boolean>(false);
  const [panelSide, setPanelSide] = useState<'left' | 'right'>('left');
  const [boostClaimText, setBoostClaimText] = useState<string | null>(null);
  const [boostFlash, setBoostFlash] = useState<boolean>(false);
  const [recording, setRecording] = useState<boolean>(false);
  const [recordSeconds, setRecordSeconds] = useState<number>(0);
  const [freeformApp, setFreeformApp] = useState<string | null>(null);
  const [captureFlash, setCaptureFlash] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showFpsBadge, setShowFpsBadge] = useState<boolean>(overlayConfig.showFps);
  const [morphKey, setMorphKey] = useState<number>(0);
  const [sessionSeconds, setSessionSeconds] = useState<number>(0);
  const [exitSummary, setExitSummary] = useState<SessionRecord | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerPosRef = useRef<{ x: number; y: number }>({ x: 320, y: 200 });
  const scoreRef = useRef<number>(0);
  const [gameHits, setGameHits] = useState<number>(0);

  // Entry Animation timeline (Section 3.1: 1.5s, NO dark veil, skippable by tap)
  useEffect(() => {
    if (entryPhase === 'done') return;
    const t1 = window.setTimeout(() => setEntryStep(1), 150); // logo + rings
    const t2 = window.setTimeout(() => setEntryStep(2), 500); // MODE text
    const t3 = window.setTimeout(() => setEntryStep(3), 700); // Boost Activé pill
    const t4 = window.setTimeout(() => setEntryStep(4), 950); // overlay slides in
    const t5 = window.setTimeout(() => setEntryPhase('done'), 1500); // fade out at 1.5s
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
      window.clearTimeout(t5);
    };
  }, [entryPhase]);

  // Session & Recording timers
  useEffect(() => {
    if (exitSummary) return;
    const id = window.setInterval(() => {
      setSessionSeconds((s) => s + 1);
      if (recording) setRecordSeconds((r) => r + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [recording, exitSummary]);

  // Auto-dismiss exit summary after 3s (Section 3.4)
  useEffect(() => {
    if (!exitSummary) return;
    const id = window.setTimeout(() => {
      onExitSessionComplete(exitSummary);
    }, 3000);
    return () => window.clearTimeout(id);
  }, [exitSummary, onExitSessionComplete]);

  // Interactive Live Game Canvas (90Hz / 60Hz tactical arena)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const targets = Array.from({ length: 6 }, (_, i) => ({
      x: 120 + i * 110,
      y: 120 + ((i * 73) % 180),
      vx: (i % 2 === 0 ? 1 : -1) * (1.2 + i * 0.25),
      vy: (i % 3 === 0 ? 1 : -1) * 1.1,
      r: 18,
    }));

    const render = (now: number) => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Rich game world sky/arena gradient (kept completely bright and unobstructed)
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#13203b');
      grad.addColorStop(0.5, '#1b3556');
      grad.addColorStop(1, '#0f172a');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Horizon tactical grid
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
      ctx.lineWidth = 1;
      const step = 48;
      const offset = (now * 0.04) % step;
      for (let x = -step; x < w + step; x += step) {
        ctx.beginPath();
        ctx.moveTo(x + offset, 0);
        ctx.lineTo(x + offset, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // Moving targets
      const speedMult = decision.effectiveMode === 'performance' ? 1.25 : decision.effectiveMode === 'equilibrium' ? 1.0 : 0.78;
      targets.forEach((t) => {
        t.x += t.vx * speedMult;
        t.y += t.vy * speedMult;
        if (t.x < t.r || t.x > w - t.r) t.vx *= -1;
        if (t.y < t.r || t.y > h - t.r) t.vy *= -1;

        ctx.beginPath();
        ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
        ctx.fillStyle = `${game.accentHex}33`;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = game.accentHex;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(t.x, t.y, 4, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
      });

      // Player reticle
      const { x: px, y: py } = pointerPosRef.current;
      ctx.strokeStyle = theme.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(px - 30, py);
      ctx.lineTo(px - 10, py);
      ctx.moveTo(px + 10, py);
      ctx.lineTo(px + 30, py);
      ctx.moveTo(px, py - 30);
      ctx.lineTo(px, py - 10);
      ctx.moveTo(px, py + 10);
      ctx.lineTo(px, py + 30);
      ctx.stroke();

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, [decision.effectiveMode, game.accentHex, theme.color]);

  const handleCanvasPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = e.currentTarget.width / rect.width;
    const scaleY = e.currentTarget.height / rect.height;
    pointerPosRef.current = {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handleCanvasClick = () => {
    if (entryPhase === 'playing') {
      setEntryPhase('done');
      return;
    }
    scoreRef.current += 1;
    setGameHits(scoreRef.current);
  };

  const handleModeSwitch = (mode: PowerMode) => {
    setMorphKey((k) => k + 1);
    onChangeMode(mode);
    setToastMessage(`Mode ${MODE_THEMES[mode].label} appliqué après morphing`);
    window.setTimeout(() => setToastMessage(null), 1800);
  };

  const handleBoostClick = () => {
    const res = onBoostApply();
    setBoostFlash(true);
    setBoostClaimText(`+${res.gainPercent}% Performance · +${res.ramFreedMb} Mo libérés`);
    window.setTimeout(() => setBoostFlash(false), 380);
    window.setTimeout(() => setBoostClaimText(null), 850);
  };

  const handleCapture = () => {
    setCaptureFlash(true);
    setToastMessage('Capture enregistrée dans /Pictures/GameSpace');
    window.setTimeout(() => setCaptureFlash(false), 260);
    window.setTimeout(() => setToastMessage(null), 2000);
  };

  const handleExitGame = () => {
    setPanelOpen(false);
    setRecording(false);
    const summary: SessionRecord = {
      id: `sess-${Date.now()}`,
      gameName: game.name,
      packageName: game.packageName,
      requestedMode: selectedMode,
      effectiveMode: decision.effectiveMode,
      durationSec: Math.max(12, sessionSeconds),
      avgFps: telemetry.fps,
      maxTempC: telemetry.temperatureC,
      ramFreedMb: decision.estimatedRamFreedMb || 310,
      timestamp: 'À l’instant',
    };
    setExitSummary(summary);
  };

  const formatTimer = (sec: number) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const overlayPositionClass = {
    'top-left': 'top-4 left-4',
    'top-right': 'top-4 right-4',
    'bottom-left': 'bottom-4 left-4',
    'bottom-right': 'bottom-4 right-4',
  }[overlayConfig.position];

  const fpsColor = getFpsColor(telemetry.fps);
  const compactMode = decision.effectiveMode === 'economy';

  return (
    <div className="space-y-4">
      {/* Top Session Bar */}
      <div className="hios-surface rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            className="px-2.5 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider text-black"
            style={{ backgroundColor: theme.color }}
          >
            Session active · {theme.label}
          </span>
          <span className="text-sm font-semibold text-white">{game.name}</span>
          <span className="text-xs text-slate-400 font-mono hidden sm:inline">
            {game.packageName}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-slate-300 tabular-nums">
            {formatTimer(sessionSeconds)} · Score jeu {gameHits}
          </span>
          <button
            type="button"
            onClick={handleExitGame}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white flex items-center gap-1.5 cursor-pointer transition-colors min-h-[40px]"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Quitter le jeu</span>
          </button>
        </div>
      </div>

      {/* Live Game Screen Viewport */}
      <div
        data-testid="game-viewport"
        className="relative rounded-3xl overflow-hidden border border-white/10 shadow-2xl select-none"
        style={{ height: '560px' }}
      >
        {/* Interactive Game Canvas — NEVER dimmed or darkened */}
        <canvas
          ref={canvasRef}
          width={960}
          height={560}
          onPointerMove={handleCanvasPointer}
          onClick={handleCanvasClick}
          className="w-full h-full block cursor-crosshair"
        />

        {/* Camera capture flash (only on screenshot button) */}
        {captureFlash && (
          <div className="absolute inset-0 bg-white/40 pointer-events-none transition-opacity" />
        )}

        {/* REC Indicator (Section 8.7) */}
        {recording && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-black/60 backdrop-blur-md border border-red-500/50 flex items-center gap-2 text-xs font-mono text-white z-20">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
            <span>REC {formatTimer(recordSeconds)}</span>
          </div>
        )}

        {/* SECTION 3.1: Transparent Entry Animation (1.5s, skippable by tap, NO dark veil) */}
        {entryPhase === 'playing' && (
          <button
            type="button"
            aria-label="Passer l’animation d’entrée"
            onClick={() => setEntryPhase('done')}
            className="absolute inset-0 z-30 bg-transparent flex flex-col items-center justify-center cursor-pointer"
          >
            <div className="relative flex items-center justify-center">
              {/* Shockwave rings */}
              {entryStep >= 1 && (
                <>
                  <span
                    className="absolute w-24 h-24 rounded-full border-2 animate-shockwave-1 pointer-events-none"
                    style={{ borderColor: theme.color }}
                  />
                  <span
                    className="absolute w-24 h-24 rounded-full border-2 animate-shockwave-2 pointer-events-none"
                    style={{ borderColor: theme.color }}
                  />
                  <span
                    className="absolute w-24 h-24 rounded-full border animate-shockwave-3 pointer-events-none"
                    style={{ borderColor: theme.color }}
                  />
                </>
              )}

              {/* Glowing Booster Logo (no opaque card behind it) */}
              <div
                className="w-20 h-20 rounded-full flex items-center justify-center transition-transform duration-300"
                style={{
                  transform: entryStep >= 1 ? 'scale(1)' : 'scale(0.6)',
                  boxShadow: `0 0 42px ${theme.color}`,
                }}
              >
                <Zap
                  className="w-11 h-11"
                  style={{ color: theme.color, filter: `drop-shadow(0 0 14px ${theme.color})` }}
                />
              </div>
            </div>

            {entryStep >= 2 && (
              <div
                className="mt-5 font-display text-2xl sm:text-3xl font-bold tracking-[0.22em] uppercase"
                style={{
                  color: theme.color,
                  textShadow: `0 0 24px ${theme.color}`,
                }}
              >
                {theme.bannerTitle}
              </div>
            )}

            {entryStep >= 3 && (
              <div
                className="mt-5 px-5 py-2 rounded-full backdrop-blur-md flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-white"
                style={{
                  backgroundColor: 'rgba(15, 18, 28, 0.7)',
                  border: `1px solid ${theme.color}`,
                  boxShadow: `0 0 18px ${theme.glow}`,
                }}
              >
                <Rocket className="w-4 h-4" style={{ color: theme.color }} />
                <span>Boost Activé · Appuyer pour passer</span>
              </div>
            )}
          </button>
        )}

        {/* SECTION 2.6: Edge Handles (Left and Right, pulsing, interactive) */}
        {(entryPhase === 'done' || entryStep >= 4) && !exitSummary && (
          <>
            <button
              type="button"
              aria-label="Ouvrir le panneau latéral depuis le bord gauche"
              onClick={() => {
                setPanelSide('left');
                setPanelOpen(true);
              }}
              className="absolute left-0 top-1/2 -translate-y-1/2 w-7 h-14 flex items-center justify-start pl-1 z-20 cursor-pointer"
            >
              <span
                className="w-2 h-10 rounded-full flex items-center justify-center animate-edge-handle"
                style={{
                  backgroundColor: 'rgba(255,255,255,0.48)',
                  boxShadow: `0 0 10px ${theme.color}`,
                }}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: theme.color }}
                />
              </span>
            </button>

            <button
              type="button"
              aria-label="Ouvrir le panneau latéral depuis le bord droit"
              onClick={() => {
                setPanelSide('right');
                setPanelOpen(true);
              }}
              className="absolute right-0 top-1/2 -translate-y-1/2 w-7 h-14 flex items-center justify-end pr-1 z-20 cursor-pointer"
            >
              <span
                className="w-2 h-10 rounded-full flex items-center justify-center animate-edge-handle"
                style={{
                  backgroundColor: 'rgba(255,255,255,0.48)',
                  boxShadow: `0 0 10px ${theme.color}`,
                }}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: theme.color }}
                />
              </span>
            </button>
          </>
        )}

        {/* SECTION 2.5 / 2.7: Floating Game Assistant OR Corner Monitor */}
        {(entryPhase === 'done' || entryStep >= 4) && !exitSummary && (
          <div
            className={`absolute ${overlayPositionClass} z-20 transition-all duration-300`}
            style={{
              opacity: overlayConfig.opacity,
              transform: `scale(${overlayConfig.scale})`,
              transformOrigin: overlayConfig.position.replace('-', ' '),
            }}
          >
            {overlayConfig.cornerMonitorOnly ? (
              <div
                className="rounded-xl px-3 py-1.5 backdrop-blur-md bg-[#0D0E16]/80 border flex items-center gap-3 text-[11px] font-mono text-white tabular-nums"
                style={{ borderColor: `${theme.color}55` }}
              >
                <span>{telemetry.pingMs} ms</span>
                <span>{decision.effectiveMode === 'economy' ? '60' : '90'} Hz</span>
                <span>{telemetry.ramAvailableMb} Mo</span>
                <span>{telemetry.temperatureC.toFixed(1)} °C</span>
              </div>
            ) : (
              <div
                className="rounded-2xl p-3 backdrop-blur-md bg-[#0C0D14]/82 border w-64 shadow-xl space-y-2.5"
                style={{ borderColor: `${theme.color}66` }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {showFpsBadge && (
                      <span
                        className="font-mono text-sm font-bold tabular-nums px-2 py-0.5 rounded-lg bg-black/45"
                        style={{ color: fpsColor }}
                      >
                        {telemetry.fps} FPS
                      </span>
                    )}
                    <span className="text-[11px] font-medium text-slate-300 tabular-nums">
                      {telemetry.pingMs} ms
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPanelOpen(true)}
                    className="px-2 py-1 rounded-lg text-[10px] font-semibold uppercase tracking-wider bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                  >
                    Panneau
                  </button>
                </div>

                {/* Compact Linear Hardware Bars */}
                <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[10px]">
                  <div>
                    <div className="flex justify-between text-slate-300 tabular-nums">
                      <span>CPU</span>
                      <span>{telemetry.cpuLoadPercent}%</span>
                    </div>
                    <div className="h-1 rounded-full bg-white/10 mt-0.5 overflow-hidden">
                      <div
                        className="h-full bg-blue-400"
                        style={{ width: `${telemetry.cpuLoadPercent}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-slate-300 tabular-nums">
                      <span>GPU</span>
                      <span>{telemetry.gpuLoadPercent}%</span>
                    </div>
                    <div className="h-1 rounded-full bg-white/10 mt-0.5 overflow-hidden">
                      <div
                        className="h-full bg-purple-400"
                        style={{ width: `${telemetry.gpuLoadPercent}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-slate-300 tabular-nums">
                      <span>RAM</span>
                      <span>{Math.round((telemetry.ramUsedMb / telemetry.ramTotalMb) * 100)}%</span>
                    </div>
                    <div className="h-1 rounded-full bg-white/10 mt-0.5 overflow-hidden">
                      <div
                        className="h-full bg-cyan-400"
                        style={{
                          width: `${Math.round((telemetry.ramUsedMb / telemetry.ramTotalMb) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-slate-300 tabular-nums">
                      <span>Temp</span>
                      <span>{telemetry.temperatureC.toFixed(0)}°C</span>
                    </div>
                    <div className="h-1 rounded-full bg-white/10 mt-0.5 overflow-hidden">
                      <div
                        className="h-full bg-orange-400"
                        style={{ width: `${Math.min(100, (telemetry.temperatureC / 50) * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Integrated 3-Mode Selector + DND */}
                <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-white/10">
                  {(['economy', 'equilibrium', 'performance'] as PowerMode[]).map((m) => {
                    const mt = MODE_THEMES[m];
                    const active = decision.effectiveMode === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => handleModeSwitch(m)}
                        className="flex-1 py-1 rounded-lg text-[10px] font-semibold uppercase tracking-wide transition-all cursor-pointer"
                        style={{
                          backgroundColor: active ? mt.color : 'rgba(255,255,255,0.06)',
                          color: active ? (m === 'equilibrium' ? '#09090B' : '#FFFFFF') : '#CBD5E1',
                        }}
                      >
                        {mt.label.slice(0, 4)}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    aria-label="Basculer Ne pas déranger"
                    onClick={onToggleDnd}
                    className={`p-1.5 rounded-lg cursor-pointer ${
                      dndEnabled ? 'bg-amber-500/25 text-amber-300' : 'bg-white/5 text-slate-400'
                    }`}
                  >
                    <BellOff className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* SECTION 8.8: Freeform Multi-Window Overlay App */}
        {freeformApp && (
          <div className="absolute bottom-5 right-5 z-25 w-64 rounded-2xl hios-surface p-3.5 border border-white/15 shadow-2xl">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <span className="text-xs font-semibold text-white">
                Fenêtre libre · {freeformApp}
              </span>
              <button
                type="button"
                aria-label="Fermer fenêtre flottante"
                onClick={() => setFreeformApp(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="py-3 text-xs text-slate-300 space-y-1.5">
              <p className="font-mono text-[11px] text-cyan-300">
                am start-activity --windowingMode 5
              </p>
              <p className="text-slate-400">
                Mode Freeform actif sans quitter {game.name}.
              </p>
            </div>
          </div>
        )}

        {/* Toast inside game */}
        {toastMessage && (
          <div
            className="absolute bottom-5 left-1/2 -translate-x-1/2 z-30 px-4 py-2 rounded-full bg-[#0E101A]/90 backdrop-blur-md text-xs font-medium text-white shadow-lg"
            style={{ border: `1px solid ${theme.color}` }}
          >
            {toastMessage}
          </div>
        )}

        {/* SECTION 2.3: Slide-out Game Control Panel (Side Drawer) */}
        {panelOpen && !exitSummary && (
          <div
            role="dialog"
            aria-label="Panneau de contrôle HiOS"
            className={`absolute top-0 bottom-0 ${
              panelSide === 'left' ? 'left-0 rounded-r-3xl' : 'right-0 rounded-l-3xl'
            } w-full max-w-[350px] z-35 hios-surface p-5 flex flex-col justify-between overflow-y-auto`}
            style={{
              borderColor: `${theme.color}55`,
              boxShadow: `0 0 36px ${theme.glow}`,
            }}
          >
            {/* Top Bar: Active Mode Badge + Thin Close X */}
            <div className="flex items-center justify-between gap-3">
              <span
                className="px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-widest"
                style={{
                  backgroundColor: theme.color,
                  color: decision.effectiveMode === 'equilibrium' ? '#09090B' : '#FFFFFF',
                  boxShadow: `0 0 14px ${theme.glow}`,
                }}
              >
                {theme.bannerTitle}
              </span>
              <button
                type="button"
                aria-label="Fermer le panneau de contrôle"
                onClick={() => setPanelOpen(false)}
                className="w-9 h-9 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Section 1: 2x2 Performance Gauges (CPU blue, GPU purple, RAM cyan, Temp orange) */}
            <div className="grid grid-cols-2 gap-4 my-4">
              <CircularGauge
                value={telemetry.cpuLoadPercent}
                label="CPU"
                unit="%"
                color="#3B82F6"
                size={88}
                compact={compactMode}
                morphKey={morphKey}
              />
              <CircularGauge
                value={telemetry.gpuLoadPercent}
                label="GPU"
                unit="%"
                color="#A855F7"
                size={88}
                compact={compactMode}
                morphKey={morphKey}
              />
              <CircularGauge
                value={Math.round((telemetry.ramUsedMb / telemetry.ramTotalMb) * 100)}
                label="RAM"
                unit="%"
                color="#06B6D4"
                size={88}
                compact={compactMode}
                morphKey={morphKey}
              />
              <CircularGauge
                value={telemetry.temperatureC}
                max={60}
                label="Température"
                unit="°C"
                color="#F97316"
                size={88}
                compact={compactMode}
                morphKey={morphKey}
              />
            </div>

            {/* Section 2: Horizontal Row of 6 Round Neon Quick Action Buttons */}
            <div className="space-y-3">
              <div className="relative grid grid-cols-6 gap-1.5">
                {boostClaimText && (
                  <div
                    className="absolute -top-11 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-[#0A0C14]/95 backdrop-blur-md whitespace-nowrap text-xs font-bold animate-boost-claim pointer-events-none z-40 shadow-lg"
                    style={{
                      color: theme.color,
                      border: `1px solid ${theme.color}88`,
                      textShadow: `0 0 12px ${theme.color}`,
                    }}
                  >
                    {boostClaimText}
                  </div>
                )}

                <button
                  type="button"
                  aria-label="Boost immédiat"
                  onClick={handleBoostClick}
                  className="flex flex-col items-center gap-1 cursor-pointer group"
                >
                  <span
                    className="w-11 h-11 rounded-full hios-inset flex items-center justify-center transition-transform active:scale-90"
                    style={{
                      borderColor: theme.color,
                      boxShadow: boostFlash
                        ? `0 0 24px ${theme.color}`
                        : `0 0 10px ${theme.glow}`,
                    }}
                  >
                    <Zap className="w-4 h-4" style={{ color: theme.color }} />
                  </span>
                  <span className="text-[9px] text-slate-300">Boost</span>
                </button>

                <button
                  type="button"
                  aria-label="Changer de mode"
                  onClick={() => {
                    const order: PowerMode[] = ['economy', 'equilibrium', 'performance'];
                    const next = order[(order.indexOf(decision.effectiveMode) + 1) % 3];
                    handleModeSwitch(next);
                  }}
                  className="flex flex-col items-center gap-1 cursor-pointer"
                >
                  <span
                    className="w-11 h-11 rounded-full hios-inset flex items-center justify-center"
                    style={{ borderColor: theme.color, boxShadow: `0 0 10px ${theme.glow}` }}
                  >
                    <RefreshCw className="w-4 h-4" style={{ color: theme.color }} />
                  </span>
                  <span className="text-[9px] text-slate-300">Mode</span>
                </button>

                <button
                  type="button"
                  aria-label="Afficher ou masquer FPS"
                  onClick={() => setShowFpsBadge((v) => !v)}
                  className="flex flex-col items-center gap-1 cursor-pointer"
                >
                  <span
                    className="w-11 h-11 rounded-full hios-inset flex items-center justify-center"
                    style={{
                      borderColor: showFpsBadge ? theme.color : undefined,
                      boxShadow: showFpsBadge ? `0 0 12px ${theme.glow}` : undefined,
                    }}
                  >
                    <Gauge
                      className="w-4 h-4"
                      style={{ color: showFpsBadge ? theme.color : '#94A3B8' }}
                    />
                  </span>
                  <span className="text-[9px] text-slate-300">FPS</span>
                </button>

                <button
                  type="button"
                  aria-label="Ne pas déranger"
                  onClick={onToggleDnd}
                  className="flex flex-col items-center gap-1 cursor-pointer"
                >
                  <span
                    className="w-11 h-11 rounded-full hios-inset flex items-center justify-center"
                    style={{
                      borderColor: dndEnabled ? theme.color : undefined,
                      boxShadow: dndEnabled ? `0 0 12px ${theme.glow}` : undefined,
                    }}
                  >
                    <BellOff
                      className="w-4 h-4"
                      style={{ color: dndEnabled ? theme.color : '#94A3B8' }}
                    />
                  </span>
                  <span className="text-[9px] text-slate-300">NPD</span>
                </button>

                <button
                  type="button"
                  aria-label="Optimiser réseau Wi-Fi"
                  onClick={() => {
                    setToastMessage('Wi-Fi Hi-Perf & Low-Latency vérifié');
                    window.setTimeout(() => setToastMessage(null), 1800);
                  }}
                  className="flex flex-col items-center gap-1 cursor-pointer"
                >
                  <span
                    className="w-11 h-11 rounded-full hios-inset flex items-center justify-center"
                    style={{
                      borderColor: telemetry.wifiConnected ? theme.color : undefined,
                      boxShadow: telemetry.wifiConnected ? `0 0 10px ${theme.glow}` : undefined,
                    }}
                  >
                    <Wifi
                      className="w-4 h-4"
                      style={{ color: telemetry.wifiConnected ? theme.color : '#94A3B8' }}
                    />
                  </span>
                  <span className="text-[9px] text-slate-300">Réseau</span>
                </button>

                <button
                  type="button"
                  aria-label="Capture d'écran"
                  onClick={handleCapture}
                  className="flex flex-col items-center gap-1 cursor-pointer"
                >
                  <span className="w-11 h-11 rounded-full hios-inset flex items-center justify-center">
                    <Camera className="w-4 h-4 text-slate-200" />
                  </span>
                  <span className="text-[9px] text-slate-300">Capture</span>
                </button>
              </div>

              {/* Extra Game Space Actions: Screen Record + Freeform Window */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setRecording((r) => !r);
                    if (recording) setRecordSeconds(0);
                  }}
                  className={`py-2 px-3 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer border ${
                    recording
                      ? 'bg-red-500/20 border-red-500/50 text-red-300'
                      : 'bg-white/5 border-white/10 text-slate-200 hover:bg-white/10'
                  }`}
                >
                  <Video className="w-3.5 h-3.5" />
                  <span>{recording ? 'Arrêter REC' : 'Enregistrer'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setFreeformApp('WhatsApp')}
                  className="py-2 px-3 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer bg-white/5 border border-white/10 text-slate-200 hover:bg-white/10"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Ouvrir en fenêtre</span>
                </button>
              </div>
            </div>

            {/* Section 3: 3 Rectangular Bottom Navigation Buttons */}
            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-white/10">
              <button
                type="button"
                onClick={() => onNavigateTab('history')}
                className="py-2.5 rounded-xl bg-white/8 hover:bg-white/14 text-[11px] font-medium uppercase tracking-wider text-slate-200 cursor-pointer"
              >
                Historique
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('library')}
                className="py-2.5 rounded-xl bg-white/8 hover:bg-white/14 text-[11px] font-medium uppercase tracking-wider text-slate-200 cursor-pointer"
              >
                Bibliothèque
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('settings')}
                className="py-2.5 rounded-xl bg-white/8 hover:bg-white/14 text-[11px] font-medium uppercase tracking-wider text-slate-200 cursor-pointer"
              >
                Paramètres
              </button>
            </div>
          </div>
        )}

        {/* SECTION 3.4 & 8.9: Game Exit Summary Card + Automatic Restoration Sequence */}
        {exitSummary && (
          <div className="absolute inset-0 z-40 bg-black/65 backdrop-blur-md flex items-center justify-center p-4">
            <div
              className="hios-surface rounded-3xl p-6 max-w-md w-full space-y-4"
              style={{ borderColor: `${theme.color}66` }}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display text-lg font-semibold uppercase tracking-wider text-white">
                    Session terminée
                  </h3>
                  <p className="text-xs text-slate-400">{exitSummary.gameName}</p>
                </div>
                <span
                  className="px-2.5 py-1 rounded-full text-[11px] font-bold uppercase text-black"
                  style={{ backgroundColor: MODE_THEMES[exitSummary.effectiveMode].color }}
                >
                  {MODE_THEMES[exitSummary.effectiveMode].label}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="hios-inset rounded-2xl p-3">
                  <div className="text-[11px] text-slate-400">Durée</div>
                  <div className="font-mono text-base font-bold text-white tabular-nums mt-0.5">
                    {formatTimer(exitSummary.durationSec)}
                  </div>
                </div>
                <div className="hios-inset rounded-2xl p-3">
                  <div className="text-[11px] text-slate-400">FPS moyen</div>
                  <div className="font-mono text-base font-bold text-emerald-400 tabular-nums mt-0.5">
                    {exitSummary.avgFps}
                  </div>
                </div>
                <div className="hios-inset rounded-2xl p-3">
                  <div className="text-[11px] text-slate-400">RAM libérée</div>
                  <div className="font-mono text-base font-bold text-cyan-400 tabular-nums mt-0.5">
                    {exitSummary.ramFreedMb} Mo
                  </div>
                </div>
              </div>

              <div className="hios-inset rounded-2xl p-3 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Restauration système exécutée ({restorationCommands.length} étapes)</span>
                </div>
                {restorationCommands.slice(0, 3).map((rc) => (
                  <div key={rc.id} className="text-[11px] text-slate-400 truncate font-mono">
                    ✓ {rc.description}
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => onExitSessionComplete(exitSummary)}
                className="w-full py-2.5 rounded-xl text-xs font-semibold uppercase tracking-wider bg-white text-black hover:bg-slate-200 cursor-pointer"
              >
                Retour au tableau de bord
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
