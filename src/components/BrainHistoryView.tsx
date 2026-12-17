import React from 'react';
import {
  AlertTriangle,
  Brain,
  CheckCircle2,
  Clock,
  ShieldAlert,
  Sliders,
  XCircle,
  Zap,
} from 'lucide-react';
import { MODE_THEMES } from '../engine/decisionEngine';
import {
  DecisionResult,
  DecisionWeights,
  GameEntry,
  SessionRecord,
} from '../types/booster';

interface BrainHistoryViewProps {
  decision: DecisionResult;
  activeGame: GameEntry;
  weights: DecisionWeights;
  sessions: SessionRecord[];
  onForceCommand: (cmdId: string) => void;
  onApplyMildThrottle: () => void;
  onDismissSlowdown: () => void;
  slowdownDismissed: boolean;
}

export const BrainHistoryView: React.FC<BrainHistoryViewProps> = ({
  decision,
  activeGame,
  weights,
  sessions,
  onForceCommand,
  onApplyMildThrottle,
  onDismissSlowdown,
  slowdownDismissed,
}) => {
  const effectiveTheme = MODE_THEMES[decision.effectiveMode];
  const applied = decision.commands.filter((c) => c.status === 'applied' || c.status === 'forced');
  const skipped = decision.commands.filter((c) => c.status === 'skipped');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold uppercase tracking-[0.08em] text-white">
          Cerveau de décision &amp; Historique
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          Transparence complète des règles pondérées, garde-fous thermiques et apprentissage toutes les 5 sessions
        </p>
      </div>

      {/* Section 5.7 Slowdown Alert Notification Preview (Does NOT auto-apply!) */}
      {decision.slowdownAlertTriggered && !slowdownDismissed && (
        <div
          role="alert"
          className="hios-surface rounded-2xl p-5 border border-amber-500/50 space-y-3"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold text-amber-300">
                  ⚠️ Le système commence à ralentir
                </h2>
                <p className="text-xs text-slate-300 mt-1">
                  Notification passive envoyée : aucune modification automatique n’est appliquée sans votre choix.
                </p>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onApplyMildThrottle}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-black cursor-pointer"
            >
              Appliquer le dégradé doux
            </button>
            <button
              type="button"
              onClick={onDismissSlowdown}
              className="px-4 py-2 rounded-xl text-xs font-medium bg-white/8 hover:bg-white/15 text-slate-200 cursor-pointer"
            >
              Ignorer pour cette session
            </button>
          </div>
        </div>
      )}

      {/* Section 5.6 Brain Transparency Panel */}
      <section className="hios-surface rounded-3xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Brain className="w-5 h-5" style={{ color: effectiveTheme.color }} />
            <div>
              <h2 className="font-display text-base font-semibold uppercase tracking-[0.12em] text-white">
                Décisions du cerveau — {activeGame.name}
              </h2>
              <p className="text-xs text-slate-400">
                Mode demandé : {MODE_THEMES[decision.requestedMode].label} · Mode effectif :{' '}
                <span className="font-semibold" style={{ color: effectiveTheme.color }}>
                  {effectiveTheme.label}
                </span>
              </p>
            </div>
          </div>

          <div className="text-xs font-mono text-slate-300 tabular-nums">
            {applied.length} appliquée(s) · {skipped.length} ignorée(s)
          </div>
        </div>

        {decision.alerts.length > 0 && (
          <div className="space-y-1.5">
            {decision.alerts.map((al, i) => (
              <div
                key={i}
                className="hios-inset rounded-xl px-3.5 py-2 text-xs text-amber-300 flex items-center gap-2"
              >
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{al}</span>
              </div>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Applied Commands */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              <span>Commandes ADB appliquées ({applied.length})</span>
            </h3>
            {applied.length === 0 ? (
              <p className="text-xs text-slate-400 hios-inset rounded-xl p-3">
                Aucune commande active (vérifiez les garde-fous ou le ciblage Pop 8).
              </p>
            ) : (
              applied.map((cmd) => (
                <div key={cmd.id} className="hios-inset rounded-xl p-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white">{cmd.description}</span>
                    <span
                      className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full ${
                        cmd.status === 'forced'
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-emerald-500/20 text-emerald-300'
                      }`}
                    >
                      {cmd.status === 'forced' ? 'Forcée' : 'Appliquée'}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono text-cyan-300 break-all">{cmd.command}</div>
                  <div className="text-[11px] text-slate-400">
                    Pré-lecture : <span className="font-mono">{cmd.preCheckCommand}</span> →{' '}
                    <span className="text-slate-200">{cmd.preCheckValue ?? 'null'}</span>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Skipped Commands + "Appliquer quand même" */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
              <XCircle className="w-4 h-4 text-rose-400" />
              <span>Commandes ignorées ({skipped.length})</span>
            </h3>
            {skipped.length === 0 ? (
              <p className="text-xs text-slate-400 hios-inset rounded-xl p-3">
                Toutes les commandes du profil ont été exécutées.
              </p>
            ) : (
              skipped.map((cmd) => (
                <div key={cmd.id} className="hios-inset rounded-xl p-3 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold text-slate-200">{cmd.description}</div>
                      <div className="text-[11px] text-amber-300/90 mt-0.5">{cmd.reason}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onForceCommand(cmd.id)}
                      className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-white/10 hover:bg-white/20 text-white shrink-0 cursor-pointer"
                    >
                      Appliquer quand même
                    </button>
                  </div>
                  <div className="text-[11px] font-mono text-slate-400 break-all">{cmd.command}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Section 5.5 Adaptive Weights + Session History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 hios-surface rounded-3xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-cyan-400" />
            <h2 className="font-display text-sm font-semibold uppercase tracking-[0.14em] text-white">
              Apprentissage local (5 sessions)
            </h2>
          </div>

          <div className="hios-inset rounded-2xl p-3.5 space-y-2.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">Progression cycle</span>
              <span className="font-mono font-bold text-white tabular-nums">
                {weights.sessionsSinceLastUpdate} / 5 sessions
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-cyan-400 transition-all"
                style={{ width: `${(weights.sessionsSinceLastUpdate / 5) * 100}%` }}
              />
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div className="hios-inset rounded-xl px-3 py-2 flex justify-between">
              <span className="text-slate-300">Poids sécurité thermique</span>
              <span className="font-mono text-orange-400 tabular-nums">
                {weights.thermalSafetyWeight.toFixed(2)}×
              </span>
            </div>
            <div className="hios-inset rounded-xl px-3 py-2 flex justify-between">
              <span className="text-slate-300">Poids garde batterie</span>
              <span className="font-mono text-emerald-400 tabular-nums">
                {weights.batteryGuardWeight.toFixed(2)}×
              </span>
            </div>
            <div className="hios-inset rounded-xl px-3 py-2 flex justify-between">
              <span className="text-slate-300">Poids nettoyage RAM</span>
              <span className="font-mono text-cyan-400 tabular-nums">
                {weights.memoryTrimWeight.toFixed(2)}×
              </span>
            </div>
            <div className="hios-inset rounded-xl px-3 py-2 flex justify-between">
              <span className="text-slate-300">Biais Performance</span>
              <span className="font-mono text-rose-400 tabular-nums">
                {weights.performanceBiasWeight.toFixed(2)}×
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 hios-surface rounded-3xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-slate-300" />
            <h2 className="font-display text-sm font-semibold uppercase tracking-[0.14em] text-white">
              Historique des sessions ({sessions.length})
            </h2>
          </div>

          <div className="space-y-2.5">
            {sessions.map((s) => {
              const st = MODE_THEMES[s.effectiveMode];
              return (
                <div
                  key={s.id}
                  className="hios-inset rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-white">{s.gameName}</span>
                      <span
                        className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase text-black"
                        style={{ backgroundColor: st.color }}
                      >
                        {st.label}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{s.timestamp}</div>
                  </div>

                  <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
                    <span className="text-slate-300">{Math.round(s.durationSec / 60)} min</span>
                    <span className="text-emerald-400">{s.avgFps} FPS</span>
                    <span className="text-orange-400">{s.maxTempC.toFixed(1)} °C</span>
                    <span className="text-cyan-400">+{s.ramFreedMb} Mo</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
