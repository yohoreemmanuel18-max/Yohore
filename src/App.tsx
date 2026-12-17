import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Brain,
  Code2,
  Gamepad2,
  LayoutDashboard,
  Play,
  Sliders,
  Zap,
} from 'lucide-react';
import { BrainHistoryView } from './components/BrainHistoryView';
import { DashboardView } from './components/DashboardView';
import { GameSessionSimulator } from './components/GameSessionSimulator';
import { KotlinProjectView } from './components/KotlinProjectView';
import { LibraryView } from './components/LibraryView';
import { ToolsSettingsView } from './components/ToolsSettingsView';
import {
  DEFAULT_DEVICE,
  DEFAULT_PRE_SESSION,
  INITIAL_GAMES,
  INITIAL_OVERLAY_CONFIG,
  INITIAL_SESSIONS,
  INITIAL_TELEMETRY,
  INITIAL_THRESHOLDS,
  INITIAL_WEIGHTS,
  INITIAL_WHITELIST,
} from './data/initialData';
import {
  buildRestorationCommands,
  evaluateDecisionEngine,
  MODE_THEMES,
  updateWeightsFromSession,
} from './engine/decisionEngine';
import {
  DecisionWeights,
  DeviceIdentity,
  GameEntry,
  OverlayConfig,
  PowerMode,
  SessionRecord,
  SlowdownThresholds,
  TelemetryState,
  WhitelistItem,
} from './types/booster';

type AppTab = 'dashboard' | 'session' | 'library' | 'history' | 'settings' | 'kotlin';

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const autostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [games, setGames] = useState<GameEntry[]>(() =>
    loadStored('tgb_games_v1', INITIAL_GAMES)
  );
  const [sessions, setSessions] = useState<SessionRecord[]>(() =>
    loadStored('tgb_sessions_v1', INITIAL_SESSIONS)
  );
  const [weights, setWeights] = useState<DecisionWeights>(() =>
    loadStored('tgb_weights_v1', INITIAL_WEIGHTS)
  );
  const [overlayConfig, setOverlayConfig] = useState<OverlayConfig>(() =>
    loadStored('tgb_overlay_v1', INITIAL_OVERLAY_CONFIG)
  );
  const [whitelist, setWhitelist] = useState<WhitelistItem[]>(() =>
    loadStored('tgb_whitelist_v1', INITIAL_WHITELIST)
  );
  const [thresholds, setThresholds] = useState<SlowdownThresholds>(() =>
    loadStored('tgb_thresholds_v1', INITIAL_THRESHOLDS)
  );

  const [device, setDevice] = useState<DeviceIdentity>(DEFAULT_DEVICE);
  const [telemetry, setTelemetry] = useState<TelemetryState>(INITIAL_TELEMETRY);
  const [selectedMode, setSelectedMode] = useState<PowerMode>('performance');
  const [activeTab, setActiveTab] = useState<AppTab>(autostart ? 'session' : 'dashboard');
  const [activeGameId, setActiveGameId] = useState<string>(INITIAL_GAMES[0].id);
  const [forcedCommandIds, setForcedCommandIds] = useState<string[]>([]);
  const [dndEnabled, setDndEnabled] = useState<boolean>(true);
  const [externalFan, setExternalFan] = useState<boolean>(false);
  const [morphKey, setMorphKey] = useState<number>(0);
  const [slowdownDismissed, setSlowdownDismissed] = useState<boolean>(false);
  const [systemBanner, setSystemBanner] = useState<string | null>(null);

  // Persist user data locally
  useEffect(() => {
    try {
      window.localStorage.setItem('tgb_games_v1', JSON.stringify(games));
      window.localStorage.setItem('tgb_sessions_v1', JSON.stringify(sessions));
      window.localStorage.setItem('tgb_weights_v1', JSON.stringify(weights));
      window.localStorage.setItem('tgb_overlay_v1', JSON.stringify(overlayConfig));
      window.localStorage.setItem('tgb_whitelist_v1', JSON.stringify(whitelist));
      window.localStorage.setItem('tgb_thresholds_v1', JSON.stringify(thresholds));
    } catch {
      // ignore storage quota errors
    }
  }, [games, sessions, weights, overlayConfig, whitelist, thresholds]);

  const activeGame = useMemo(
    () => games.find((g) => g.id === activeGameId) ?? games[0],
    [games, activeGameId]
  );

  const decision = useMemo(
    () =>
      evaluateDecisionEngine({
        requestedMode: selectedMode,
        telemetry,
        game: activeGame,
        device,
        weights,
        thresholds,
        forcedCommandIds,
        externalFanAttached: externalFan,
      }),
    [selectedMode, telemetry, activeGame, device, weights, thresholds, forcedCommandIds, externalFan]
  );

  const effectiveTheme = MODE_THEMES[decision.effectiveMode];

  // Update CSS custom properties smoothly when mode changes
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--mode-color', effectiveTheme.color);
    root.style.setProperty('--mode-glow', effectiveTheme.glow);
    root.style.setProperty('--mode-tint', effectiveTheme.tint);
  }, [effectiveTheme]);

  // Adjust simulated FPS & loads when effective mode or temp changes
  useEffect(() => {
    setTelemetry((prev) => {
      const targetFps =
        decision.effectiveMode === 'performance'
          ? Math.max(26, Math.min(90, 88 - Math.max(0, Math.round((prev.temperatureC - 38) * 3))))
          : decision.effectiveMode === 'equilibrium'
            ? 58
            : 44;
      const targetPower =
        decision.effectiveMode === 'performance'
          ? 3.8
          : decision.effectiveMode === 'equilibrium'
            ? 2.7
            : 1.8;
      if (prev.fps === targetFps && prev.powerWatts === targetPower) return prev;
      return {
        ...prev,
        fps: targetFps,
        powerWatts: targetPower,
      };
    });
  }, [decision.effectiveMode, telemetry.temperatureC]);

  const handleSelectMode = (mode: PowerMode) => {
    setSelectedMode(mode);
    setMorphKey((k) => k + 1);
  };

  const handleLaunchGame = (game: GameEntry) => {
    if (!game.inBoosterList) {
      setSystemBanner(
        `${game.name} n’est pas dans votre liste : le Game Booster reste strictement inactif.`
      );
      window.setTimeout(() => setSystemBanner(null), 3500);
      return;
    }
    setActiveGameId(game.id);
    setSelectedMode(game.assignedMode);
    setForcedCommandIds([]);
    setActiveTab('session');
  };

  const handleSimulateUnlistedApp = () => {
    setSystemBanner(
      'AccessibilityService (< 10 ms) : com.android.chrome détecté au premier plan — absent de la liste, aucune commande exécutée.'
    );
    window.setTimeout(() => setSystemBanner(null), 4000);
  };

  const handleBoostApply = () => {
    const freed = decision.estimatedRamFreedMb || 280;
    setTelemetry((prev) => ({
      ...prev,
      ramAvailableMb: Math.min(prev.ramTotalMb - 900, prev.ramAvailableMb + freed),
      ramUsedMb: Math.max(900, prev.ramUsedMb - freed),
      fps: Math.min(90, prev.fps + 4),
    }));
    return {
      gainPercent: decision.estimatedGainPercent,
      ramFreedMb: freed,
    };
  };

  const handleApplyMildThrottle = () => {
    setSelectedMode('equilibrium');
    setTelemetry((prev) => ({
      ...prev,
      fps: 60,
      temperatureC: Math.max(36, prev.temperatureC - 2.0),
      thermalHeadroom: 'NORMAL',
    }));
    setSlowdownDismissed(true);
    setSystemBanner('Dégradé doux appliqué : 60 Hz · 60 FPS · am kill-all exécuté.');
    window.setTimeout(() => setSystemBanner(null), 3500);
  };

  const handleExitSessionComplete = (session: SessionRecord) => {
    setSessions((prev) => [session, ...prev].slice(0, 20));
    setWeights((prev) => updateWeightsFromSession(prev, session));
    setActiveTab('dashboard');
    setSystemBanner(
      `Restauration système terminée à la sortie de ${session.gameName} (90 Hz / GameMode standard / Wi-Fi).`
    );
    window.setTimeout(() => setSystemBanner(null), 4000);
  };

  const restorationCommands = useMemo(
    () => buildRestorationCommands(activeGame.packageName, DEFAULT_PRE_SESSION),
    [activeGame.packageName]
  );

  const navItems: { id: AppTab; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Accueil', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'library', label: 'Bibliothèque', icon: <Gamepad2 className="w-4 h-4" /> },
    { id: 'history', label: 'Cerveau', icon: <Brain className="w-4 h-4" /> },
    { id: 'settings', label: 'Outils', icon: <Sliders className="w-4 h-4" /> },
    { id: 'kotlin', label: 'Kotlin', icon: <Code2 className="w-4 h-4" /> },
  ];

  return (
    <div
      data-mode={decision.effectiveMode}
      className="min-h-screen bg-[#0A0A0F] text-slate-100 flex flex-col pb-20 md:pb-10"
      style={{
        backgroundImage: `radial-gradient(circle at 82% -10%, ${effectiveTheme.tint}, transparent 42%), radial-gradient(circle at 12% 15%, rgba(56,189,248,0.06), transparent 36%)`,
      }}
    >
      {/* Top 3-Zone Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-white/8 bg-[#0A0A0F]/85 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 md:gap-8">
          {/* Zone 1: Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className="flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer min-w-0"
          >
            <Zap
              className="w-5 h-5 shrink-0 hios-mode-transition"
              style={{
                color: effectiveTheme.color,
                filter: `drop-shadow(0 0 10px ${effectiveTheme.color})`,
              }}
            />
            <span className="font-display text-sm sm:text-base font-semibold tracking-[0.04em] sm:tracking-[0.06em] uppercase text-white truncate">
              Tecno Game Booster
            </span>
          </button>

          {/* Zone 2: Single-line Nav Links (Desktop) */}
          <nav
            aria-label="Navigation principale"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'text-white border-current'
                      : 'border-transparent hover:text-slate-200'
                  }`}
                  style={active ? { color: effectiveTheme.color } : undefined}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => {
                if (activeTab === 'session') {
                  setActiveTab('dashboard');
                } else {
                  const firstListed = games.find((g) => g.inBoosterList) ?? games[0];
                  handleLaunchGame(firstListed);
                }
              }}
              className="px-3 sm:px-4 py-2 rounded-xl text-xs font-semibold uppercase tracking-wider whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer hios-mode-transition min-h-[40px]"
              style={{
                backgroundColor: effectiveTheme.color,
                color: decision.effectiveMode === 'equilibrium' ? '#09090B' : '#FFFFFF',
                boxShadow: `0 0 18px ${effectiveTheme.glow}`,
              }}
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span className="hidden sm:inline">
                {activeTab === 'session' ? 'Tableau de bord' : 'Simuler session'}
              </span>
              <span className="sm:hidden">
                {activeTab === 'session' ? 'Accueil' : 'Jouer'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-5">
        {/* Global Feedback Toast / Unlisted App Notice */}
        {systemBanner && (
          <div
            role="status"
            className="hios-surface rounded-2xl px-4 py-3 border border-white/15 flex items-center justify-between gap-3 text-xs text-slate-200"
          >
            <span>{systemBanner}</span>
            <button
              type="button"
              onClick={() => setSystemBanner(null)}
              className="text-slate-400 hover:text-white font-semibold cursor-pointer"
            >
              Fermer
            </button>
          </div>
        )}

        {/* Section 5.7 Passive Slowdown Alert on Dashboard */}
        {activeTab === 'dashboard' && decision.slowdownAlertTriggered && !slowdownDismissed && (
          <div
            role="alert"
            className="hios-surface rounded-2xl px-4 py-3 border border-amber-500/45 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2.5 text-xs text-amber-200">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                ⚠️ Le système commence à ralentir ({telemetry.temperatureC.toFixed(1)} °C ·{' '}
                {telemetry.ramAvailableMb} Mo libre · {telemetry.fps} FPS)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('history')}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white/10 hover:bg-white/15 text-white cursor-pointer"
              >
                Voir les détails
              </button>
              <button
                type="button"
                onClick={handleApplyMildThrottle}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-black cursor-pointer"
              >
                Appliquer le dégradé doux
              </button>
              <button
                type="button"
                onClick={() => setSlowdownDismissed(true)}
                className="px-3 py-1.5 rounded-lg text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                Ignorer
              </button>
            </div>
          </div>
        )}

        {activeTab === 'dashboard' && (
          <DashboardView
            selectedMode={selectedMode}
            onSelectMode={handleSelectMode}
            decision={decision}
            telemetry={telemetry}
            onUpdateTelemetry={(patch) => setTelemetry((prev) => ({ ...prev, ...patch }))}
            device={device}
            games={games}
            onLaunchGame={handleLaunchGame}
            onSimulateUnlistedApp={handleSimulateUnlistedApp}
            onOpenBrain={() => setActiveTab('history')}
            morphKey={morphKey}
          />
        )}

        {activeTab === 'session' && (
          <GameSessionSimulator
            game={activeGame}
            selectedMode={selectedMode}
            onChangeMode={handleSelectMode}
            decision={decision}
            telemetry={telemetry}
            overlayConfig={overlayConfig}
            dndEnabled={dndEnabled}
            onToggleDnd={() => setDndEnabled((v) => !v)}
            onBoostApply={handleBoostApply}
            onNavigateTab={(tab) => setActiveTab(tab)}
            onExitSessionComplete={handleExitSessionComplete}
            restorationCommands={restorationCommands}
            skipEntryAnimation={autostart}
          />
        )}

        {activeTab === 'library' && (
          <LibraryView
            games={games}
            onToggleGameInList={(id) =>
              setGames((prev) =>
                prev.map((g) => (g.id === id ? { ...g, inBoosterList: !g.inBoosterList } : g))
              )
            }
            onChangeGameMode={(id, mode) =>
              setGames((prev) =>
                prev.map((g) => (g.id === id ? { ...g, assignedMode: mode } : g))
              )
            }
            onAddGame={(newGame) =>
              setGames((prev) => [
                {
                  ...newGame,
                  id: `game-${Date.now()}`,
                  lastPlayed: 'Nouvellement ajouté',
                },
                ...prev,
              ])
            }
            onLaunchGame={handleLaunchGame}
            whitelist={whitelist}
            onToggleWhitelist={(id) =>
              setWhitelist((prev) =>
                prev.map((w) => (w.id === id ? { ...w, enabled: !w.enabled } : w))
              )
            }
            onAddWhitelist={(label, type, identifier) =>
              setWhitelist((prev) => [
                ...prev,
                { id: `wl-${Date.now()}`, label, type, identifier, enabled: true },
              ])
            }
          />
        )}

        {activeTab === 'history' && (
          <BrainHistoryView
            decision={decision}
            activeGame={activeGame}
            weights={weights}
            sessions={sessions}
            onForceCommand={(cmdId) =>
              setForcedCommandIds((prev) => (prev.includes(cmdId) ? prev : [...prev, cmdId]))
            }
            onApplyMildThrottle={handleApplyMildThrottle}
            onDismissSlowdown={() => setSlowdownDismissed(true)}
            slowdownDismissed={slowdownDismissed}
          />
        )}

        {activeTab === 'settings' && (
          <ToolsSettingsView
            device={device}
            onUpdateDevice={setDevice}
            selectedMode={decision.effectiveMode}
            overlayConfig={overlayConfig}
            onUpdateOverlay={(patch) => setOverlayConfig((prev) => ({ ...prev, ...patch }))}
            thresholds={thresholds}
            onUpdateThresholds={(patch) => setThresholds((prev) => ({ ...prev, ...patch }))}
            externalFan={externalFan}
            onToggleExternalFan={() => setExternalFan((v) => !v)}
          />
        )}

        {activeTab === 'kotlin' && <KotlinProjectView />}
      </main>

      {/* Mobile Bottom Thumb-Zone Navigation (< 15% viewport height) */}
      <nav
        aria-label="Navigation mobile"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-[#0B0C12]/92 backdrop-blur-lg border-t border-white/10 grid grid-cols-5 items-center px-1"
      >
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className="flex flex-col items-center justify-center min-h-[44px] cursor-pointer"
              style={{ color: active ? effectiveTheme.color : '#94A3B8' }}
            >
              {item.icon}
              <span className="text-[10px] font-medium mt-1 truncate max-w-[68px]">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
