import React, { useRef, useState } from 'react';
import {
  Activity,
  Cpu,
  KeyRound,
  Mic,
  Monitor,
  Smartphone,
  Sparkles,
  Wifi,
} from 'lucide-react';
import { POP8_GFX_RECOMMENDATIONS } from '../data/initialData';
import { isTecnoPop8 } from '../engine/decisionEngine';
import {
  DeviceIdentity,
  OverlayConfig,
  PowerMode,
  SlowdownThresholds,
} from '../types/booster';

interface ToolsSettingsViewProps {
  device: DeviceIdentity;
  onUpdateDevice: (device: DeviceIdentity) => void;
  selectedMode: PowerMode;
  overlayConfig: OverlayConfig;
  onUpdateOverlay: (patch: Partial<OverlayConfig>) => void;
  thresholds: SlowdownThresholds;
  onUpdateThresholds: (patch: Partial<SlowdownThresholds>) => void;
  externalFan: boolean;
  onToggleExternalFan: () => void;
}

export const ToolsSettingsView: React.FC<ToolsSettingsViewProps> = ({
  device,
  onUpdateDevice,
  selectedMode,
  overlayConfig,
  onUpdateOverlay,
  thresholds,
  onUpdateThresholds,
  externalFan,
  onToggleExternalFan,
}) => {
  // ADB SPAKE2 + TLS 1.3 Pairing state
  const [pairingPort, setPairingPort] = useState('37145');
  const [pairingCode, setPairingCode] = useState('');
  const [adbPaired, setAdbPaired] = useState(true);
  const [adbMessage, setAdbMessage] = useState('Clé RSA locale persistée dans filesDir/adb_keys (UID 2000 prêt).');

  // 180Hz Touch Sampling Tester state
  const [measuredHz, setMeasuredHz] = useState<number>(selectedMode === 'performance' ? 180 : 120);
  const [touchSamples, setTouchSamples] = useState<number>(0);
  const lastTouchTimeRef = useRef<number>(0);
  const intervalsRef = useRef<number[]>([]);

  // Wi-Fi Ping Test state
  const [pingResult, setPingResult] = useState<{ before: number; after: number } | null>({
    before: 54,
    after: 28,
  });
  const [testingPing, setTestingPing] = useState(false);

  // Magic Voice OEM shortcut feedback
  const [voiceMessage, setVoiceMessage] = useState<string | null>(null);

  const handleTouchSampleMove = () => {
    const now = performance.now();
    if (lastTouchTimeRef.current > 0) {
      const dt = now - lastTouchTimeRef.current;
      if (dt > 1 && dt < 150) {
        intervalsRef.current.push(dt);
        if (intervalsRef.current.length > 24) intervalsRef.current.shift();
        const avgDt =
          intervalsRef.current.reduce((a, b) => a + b, 0) / intervalsRef.current.length;
        const rawHz = Math.round(1000 / avgDt);
        const cap = selectedMode === 'performance' ? 180 : 120;
        setMeasuredHz(Math.min(cap, Math.max(60, rawHz)));
        setTouchSamples((c) => c + 1);
      }
    }
    lastTouchTimeRef.current = now;
  };

  const handlePairAdb = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(pairingCode.trim())) {
      setAdbMessage('Erreur : entrez le code d’appairage sans fil Android 13 à 6 chiffres.');
      return;
    }
    setAdbPaired(true);
    setAdbMessage(
      `Appairage SPAKE2 + TLS 1.3 réussi sur 127.0.0.1:${pairingPort} · Paire RSA conservée localement.`
    );
    setPairingCode('');
  };

  const runPingTest = () => {
    setTestingPing(true);
    window.setTimeout(() => {
      setPingResult({
        before: 58,
        after: selectedMode === 'performance' ? 24 : selectedMode === 'equilibrium' ? 29 : 49,
      });
      setTestingPing(false);
    }, 450);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold uppercase tracking-[0.08em] text-white">
          Outils matériels &amp; Paramètres
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          Appairage ADB sans fil autonome, test tactile 180 Hz, latence Wi-Fi, guide GFX et personnalisation overlay
        </p>
      </div>

      {/* Row 1: Device Target Guard + ADB Wireless SPAKE2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="hios-surface rounded-3xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-cyan-400" />
            <h2 className="font-display text-sm font-semibold uppercase tracking-[0.14em] text-white">
              Ciblage appareil (Build.MANUFACTURER / MODEL)
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() =>
                onUpdateDevice({
                  ...device,
                  manufacturer: 'TECNO',
                  model: 'TECNO BG6h (POP 8)',
                  isSupportedPop8: isTecnoPop8({ manufacturer: 'TECNO', model: 'BG6h' }),
                })
              }
              className={`p-3 rounded-2xl text-left text-xs cursor-pointer border ${
                device.isSupportedPop8
                  ? 'bg-emerald-500/15 border-emerald-500/45 text-white'
                  : 'bg-white/5 border-white/10 text-slate-300'
              }`}
            >
              <div className="font-semibold">TECNO POP 8 (BG6h / BG6M)</div>
              <div className="text-[11px] text-slate-400 mt-0.5">Commandes ADB actives</div>
            </button>

            <button
              type="button"
              onClick={() =>
                onUpdateDevice({
                  ...device,
                  manufacturer: 'Generic',
                  model: 'Autre appareil Android',
                  isSupportedPop8: false,
                })
              }
              className={`p-3 rounded-2xl text-left text-xs cursor-pointer border ${
                !device.isSupportedPop8
                  ? 'bg-amber-500/15 border-amber-500/45 text-white'
                  : 'bg-white/5 border-white/10 text-slate-300'
              }`}
            >
              <div className="font-semibold">Simuler appareil non-Pop 8</div>
              <div className="text-[11px] text-slate-400 mt-0.5">Avertissement &amp; verrouillage</div>
            </button>
          </div>

          <div className="hios-inset rounded-2xl p-3.5 text-xs space-y-1.5">
            <div className="flex justify-between">
              <span className="text-slate-400">Constructeur / Modèle</span>
              <span className="font-mono text-white">
                {device.manufacturer} · {device.model}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">SoC / Écran</span>
              <span className="font-mono text-slate-200">Unisoc T606 · 90 Hz / 180 Hz</span>
            </div>
          </div>
        </div>

        <form onSubmit={handlePairAdb} className="hios-surface rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-emerald-400" />
              <h2 className="font-display text-sm font-semibold uppercase tracking-[0.14em] text-white">
                ADB interne SPAKE2 + TLS 1.3
              </h2>
            </div>
            <span className="text-[11px] font-mono text-emerald-400">
              {adbPaired ? 'UID 2000 Connecté' : 'En attente'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="adb-port" className="block text-xs text-slate-400 mb-1">
                Port d’appairage
              </label>
              <input
                id="adb-port"
                type="text"
                value={pairingPort}
                onChange={(e) => setPairingPort(e.target.value)}
                className="w-full hios-inset rounded-xl px-3 py-2 text-xs font-mono text-white"
              />
            </div>
            <div>
              <label htmlFor="adb-code" className="block text-xs text-slate-400 mb-1">
                Code 6 chiffres (Débogage sans fil)
              </label>
              <input
                id="adb-code"
                type="text"
                maxLength={6}
                placeholder="Ex: 482910"
                value={pairingCode}
                onChange={(e) => setPairingCode(e.target.value)}
                className="w-full hios-inset rounded-xl px-3 py-2 text-xs font-mono text-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] text-slate-300 flex-1">{adbMessage}</p>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-white text-black hover:bg-slate-200 cursor-pointer shrink-0"
            >
              Appairer sans PC
            </button>
          </div>
        </form>
      </div>

      {/* Row 2: 180Hz Touch Sampling Tester + Wi-Fi Ping + Magic Voice */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Section 8.4 Touch Sampling Rate Tester */}
        <div className="hios-surface rounded-3xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-rose-400" />
              <h2 className="font-display text-sm font-semibold uppercase tracking-[0.12em] text-white">
                Test Tactile 180 Hz
              </h2>
            </div>
            <span className="font-mono text-sm font-bold text-white tabular-nums">
              {measuredHz} Hz
            </span>
          </div>

          <div
            onPointerMove={handleTouchSampleMove}
            className="h-32 rounded-2xl hios-inset flex flex-col items-center justify-center text-center p-3 cursor-crosshair select-none border border-dashed border-white/15"
          >
            <span className="text-xs font-semibold text-white">
              Glissez rapidement dans cette zone
            </span>
            <span className="text-[11px] text-slate-400 mt-1 tabular-nums">
              Avant (Standard) : 120 Hz · Mode Performance : 180 Hz · Échantillons : {touchSamples}
            </span>
          </div>
        </div>

        {/* Section 7 Wi-Fi Ping Test */}
        <div className="hios-surface rounded-3xl p-5 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wifi className="w-4 h-4 text-sky-400" />
              <h2 className="font-display text-sm font-semibold uppercase tracking-[0.12em] text-white">
                Test Ping Serveurs Jeu
              </h2>
            </div>
            <button
              type="button"
              onClick={runPingTest}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            >
              {testingPing ? 'Test...' : 'Tester ping'}
            </button>
          </div>

          {pingResult && (
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="hios-inset rounded-2xl p-3">
                <div className="text-[11px] text-slate-400">Avant boost</div>
                <div className="font-mono text-lg font-bold text-amber-400 tabular-nums">
                  {pingResult.before} ms
                </div>
              </div>
              <div className="hios-inset rounded-2xl p-3">
                <div className="text-[11px] text-slate-400">Après Low-Latency</div>
                <div className="font-mono text-lg font-bold text-emerald-400 tabular-nums">
                  {pingResult.after} ms
                </div>
              </div>
            </div>
          )}

          <p className="text-[11px] text-slate-400">
            Exécute <span className="font-mono text-slate-300">cmd wifi force-hi-perf-mode</span> et{' '}
            <span className="font-mono text-slate-300">force-low-latency-mode</span> si Wi-Fi actif.
          </p>
        </div>

        {/* Section 8.5 Magic Voice Changer OEM Shortcut */}
        <div className="hios-surface rounded-3xl p-5 flex flex-col justify-between space-y-3">
          <div className="flex items-center gap-2">
            <Mic className="w-4 h-4 text-purple-400" />
            <h2 className="font-display text-sm font-semibold uppercase tracking-[0.12em] text-white">
              Magic Voice Changer (OEM)
            </h2>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed">
            Raccourci direct vers le paquet système TECNO HiOS sans réimplémentation interne.
          </p>

          <button
            type="button"
            onClick={() =>
              setVoiceMessage(
                'Intent lancé vers com.transsion.voicechanger (Magic Voice HiOS) si installé.'
              )
            }
            className="w-full py-2.5 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20 text-white cursor-pointer"
          >
            Ouvrir Magic Voice TECNO
          </button>

          {voiceMessage && (
            <p className="text-[11px] text-purple-300 font-mono">{voiceMessage}</p>
          )}
        </div>
      </div>

      {/* Row 3: Overlay Customization + Mild Throttle Thresholds */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="hios-surface rounded-3xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Monitor className="w-4 h-4 text-amber-400" />
            <h2 className="font-display text-sm font-semibold uppercase tracking-[0.14em] text-white">
              Personnalisation Overlay &amp; Corner Monitor
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="ov-pos" className="block text-xs text-slate-400 mb-1">
                Position
              </label>
              <select
                id="ov-pos"
                value={overlayConfig.position}
                onChange={(e) =>
                  onUpdateOverlay({
                    position: e.target.value as OverlayConfig['position'],
                  })
                }
                className="w-full hios-inset rounded-xl px-3 py-2 text-xs text-white bg-[#0B0C12]"
              >
                <option value="top-left">Haut gauche</option>
                <option value="top-right">Haut droite</option>
                <option value="bottom-left">Bas gauche</option>
                <option value="bottom-right">Bas droite</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="button"
                onClick={() =>
                  onUpdateOverlay({ cornerMonitorOnly: !overlayConfig.cornerMonitorOnly })
                }
                className={`w-full py-2 px-3 rounded-xl text-xs font-semibold cursor-pointer border ${
                  overlayConfig.cornerMonitorOnly
                    ? 'bg-cyan-500/20 border-cyan-500/45 text-cyan-300'
                    : 'bg-white/5 border-white/10 text-slate-300'
                }`}
              >
                {overlayConfig.cornerMonitorOnly
                  ? 'HUD Corner Monitor : ACTIF'
                  : 'Mode Game Assistant complet'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-300">Opacité</span>
                <span className="font-mono text-white tabular-nums">
                  {Math.round(overlayConfig.opacity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.45}
                max={1}
                step={0.05}
                value={overlayConfig.opacity}
                onChange={(e) => onUpdateOverlay({ opacity: Number(e.target.value) })}
                className="w-full accent-white"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-300">Taille</span>
                <span className="font-mono text-white tabular-nums">
                  {Math.round(overlayConfig.scale * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.8}
                max={1.15}
                step={0.05}
                value={overlayConfig.scale}
                onChange={(e) => onUpdateOverlay({ scale: Number(e.target.value) })}
                className="w-full accent-white"
              />
            </div>
          </div>
        </div>

        {/* Section 5.7 & 5.8 Thresholds & External Fan */}
        <div className="hios-surface rounded-3xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Cpu className="w-4 h-4 text-orange-400" />
            <h2 className="font-display text-sm font-semibold uppercase tracking-[0.14em] text-white">
              Dégradé doux &amp; Seuils d’alerte
            </h2>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="th-temp" className="block text-[11px] text-slate-400 mb-1">
                Alerte Temp (°C)
              </label>
              <input
                id="th-temp"
                type="number"
                min={36}
                max={46}
                value={thresholds.tempThresholdC}
                onChange={(e) =>
                  onUpdateThresholds({ tempThresholdC: Number(e.target.value) })
                }
                className="w-full hios-inset rounded-xl px-3 py-2 text-xs font-mono text-white"
              />
            </div>
            <div>
              <label htmlFor="th-ram" className="block text-[11px] text-slate-400 mb-1">
                RAM libre min (%)
              </label>
              <input
                id="th-ram"
                type="number"
                min={5}
                max={35}
                value={thresholds.minFreeRamPercent}
                onChange={(e) =>
                  onUpdateThresholds({ minFreeRamPercent: Number(e.target.value) })
                }
                className="w-full hios-inset rounded-xl px-3 py-2 text-xs font-mono text-white"
              />
            </div>
            <div>
              <label htmlFor="th-fps" className="block text-[11px] text-slate-400 mb-1">
                FPS min (30 s)
              </label>
              <input
                id="th-fps"
                type="number"
                min={15}
                max={60}
                value={thresholds.minAvgFps}
                onChange={(e) => onUpdateThresholds({ minAvgFps: Number(e.target.value) })}
                className="w-full hios-inset rounded-xl px-3 py-2 text-xs font-mono text-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              type="button"
              onClick={() =>
                onUpdateThresholds({ autoMildThrottle: !thresholds.autoMildThrottle })
              }
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer border ${
                thresholds.autoMildThrottle
                  ? 'bg-emerald-500/20 border-emerald-500/45 text-emerald-300'
                  : 'bg-white/5 border-white/10 text-slate-400'
              }`}
            >
              Dégradé doux automatique : {thresholds.autoMildThrottle ? 'OUI' : 'NON'}
            </button>

            <button
              type="button"
              onClick={onToggleExternalFan}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer border ${
                externalFan
                  ? 'bg-sky-500/20 border-sky-500/45 text-sky-300'
                  : 'bg-white/5 border-white/10 text-slate-400'
              }`}
            >
              Ventilateur externe : {externalFan ? 'Branché' : 'Absent'}
            </button>
          </div>
        </div>
      </div>

      {/* Section 8.3 GFX Guide */}
      <section className="hios-surface rounded-3xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-400" />
          <h2 className="font-display text-sm font-semibold uppercase tracking-[0.14em] text-white">
            Guide GFX — Recommandations TECNO POP 8 (Unisoc T606)
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {POP8_GFX_RECOMMENDATIONS.map((rec) => (
            <div key={rec.title} className="hios-inset rounded-2xl p-4 space-y-2">
              <div className="text-sm font-semibold text-white">{rec.title}</div>
              <div className="text-[11px] font-mono text-slate-400">{rec.targetSoc}</div>
              <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                <div>
                  <span className="text-slate-400">Graphismes :</span>{' '}
                  <span className="text-white font-medium">{rec.graphics}</span>
                </div>
                <div>
                  <span className="text-slate-400">FPS :</span>{' '}
                  <span className="text-emerald-400 font-medium">{rec.fpsCap}</span>
                </div>
                <div>
                  <span className="text-slate-400">Résolution :</span>{' '}
                  <span className="text-cyan-300 font-medium">{rec.resolutionScale}</span>
                </div>
                <div>
                  <span className="text-slate-400">Anti-aliasing :</span>{' '}
                  <span className="text-slate-200">{rec.antiAliasing}</span>
                </div>
              </div>
              <p className="text-[11px] text-slate-400 pt-1 border-t border-white/5">{rec.notes}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
