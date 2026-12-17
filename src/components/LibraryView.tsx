import React, { useState } from 'react';
import { BellOff, Check, PackagePlus, Play, Plus, ShieldCheck } from 'lucide-react';
import { MODE_THEMES } from '../engine/decisionEngine';
import { GameCategory, GameEntry, PowerMode, WhitelistItem } from '../types/booster';

interface LibraryViewProps {
  games: GameEntry[];
  onToggleGameInList: (gameId: string) => void;
  onChangeGameMode: (gameId: string, mode: PowerMode) => void;
  onAddGame: (game: Omit<GameEntry, 'id' | 'lastPlayed'>) => void;
  onLaunchGame: (game: GameEntry) => void;
  whitelist: WhitelistItem[];
  onToggleWhitelist: (id: string) => void;
  onAddWhitelist: (label: string, type: 'app' | 'contact', identifier: string) => void;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  games,
  onToggleGameInList,
  onChangeGameMode,
  onAddGame,
  onLaunchGame,
  whitelist,
  onToggleWhitelist,
  onAddWhitelist,
}) => {
  const [filter, setFilter] = useState<'all' | 'listed' | '3D_HEAVY' | '2D_LIGHT'>('all');
  const [newGameName, setNewGameName] = useState('');
  const [newGamePkg, setNewGamePkg] = useState('');
  const [newGameCat, setNewGameCat] = useState<GameCategory>('3D_HEAVY');
  const [newGameMode, setNewGameMode] = useState<PowerMode>('performance');
  const [packagePrompt, setPackagePrompt] = useState<{ name: string; pkg: string } | null>(null);

  const [wlLabel, setWlLabel] = useState('');
  const [wlType, setWlType] = useState<'app' | 'contact'>('contact');

  const filteredGames = games.filter((g) => {
    if (filter === 'listed') return g.inBoosterList;
    if (filter === '3D_HEAVY') return g.category === '3D_HEAVY';
    if (filter === '2D_LIGHT') return g.category === '2D_LIGHT';
    return true;
  });

  const handleManualAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newGameName.trim();
    const cleanPkg = newGamePkg.trim() || `com.game.${cleanName.toLowerCase().replace(/\s+/g, '')}`;
    if (!cleanName) return;

    onAddGame({
      name: cleanName,
      packageName: cleanPkg,
      category: newGameCat,
      assignedMode: newGameMode,
      inBoosterList: true,
      accentHex: newGameCat === '3D_HEAVY' ? '#F97316' : '#10B981',
      estimatedRamMb: newGameCat === '3D_HEAVY' ? 1200 : 300,
      targetFps: newGameCat === '3D_HEAVY' ? 90 : 60,
      iconCode: cleanName.slice(0, 2).toUpperCase(),
    });
    setNewGameName('');
    setNewGamePkg('');
  };

  return (
    <div className="space-y-6">
      {/* Header + Simulated ACTION_PACKAGE_ADDED */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold uppercase tracking-[0.08em] text-white">
            Bibliothèque de jeux
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Liste-only stricte · Attribution individuelle du mode · Détection CATEGORY_GAME
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            setPackagePrompt({
              name: 'Call of Duty: Warzone Mobile',
              pkg: 'com.activision.callofduty.warzone',
            })
          }
          className="px-4 py-2.5 rounded-xl bg-white/8 hover:bg-white/15 border border-white/10 text-xs font-semibold text-white flex items-center gap-2 cursor-pointer shrink-0 min-h-[42px]"
        >
          <PackagePlus className="w-4 h-4 text-emerald-400" />
          <span>Simuler installation (PACKAGE_ADDED)</span>
        </button>
      </div>

      {/* PACKAGE_ADDED Prompt */}
      {packagePrompt && (
        <div
          role="dialog"
          aria-label="Nouveau jeu détecté"
          className="hios-surface rounded-2xl p-4 border border-emerald-500/45 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div>
            <p className="text-sm font-semibold text-white">
              Ajouter « {packagePrompt.name} » au Game Booster ?
            </p>
            <p className="text-xs text-slate-400 font-mono mt-0.5">
              ACTION_PACKAGE_ADDED · CATEGORY_GAME · {packagePrompt.pkg}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setPackagePrompt(null)}
              className="px-3.5 py-2 rounded-xl text-xs font-medium bg-white/5 hover:bg-white/10 text-slate-300 cursor-pointer"
            >
              Ignorer
            </button>
            <button
              type="button"
              onClick={() => {
                onAddGame({
                  name: packagePrompt.name,
                  packageName: packagePrompt.pkg,
                  category: '3D_HEAVY',
                  assignedMode: 'performance',
                  inBoosterList: true,
                  accentHex: '#EF4444',
                  estimatedRamMb: 1580,
                  targetFps: 60,
                  iconCode: 'WZ',
                });
                setPackagePrompt(null);
              }}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-black cursor-pointer"
            >
              Ajouter &amp; Assigner Performance
            </button>
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: 'all', label: `Tous (${games.length})` },
          { id: 'listed', label: `Liste active (${games.filter((g) => g.inBoosterList).length})` },
          { id: '3D_HEAVY', label: 'Jeux 3D lourds' },
          { id: '2D_LIGHT', label: 'Jeux 2D légers' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id as typeof filter)}
            className={`px-3.5 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
              filter === tab.id
                ? 'bg-white text-black font-semibold'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Games Table / List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filteredGames.map((game) => {
          const theme = MODE_THEMES[game.assignedMode];
          return (
            <div
              key={game.id}
              className="hios-surface rounded-2xl p-4 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center font-display font-bold text-sm text-white shrink-0"
                    style={{
                      background: `linear-gradient(135deg, ${game.accentHex}, #11131D)`,
                    }}
                  >
                    {game.iconCode}
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm font-semibold text-white truncate">{game.name}</h2>
                    <p className="text-[11px] font-mono text-slate-400 truncate">
                      {game.packageName}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {game.category === '3D_HEAVY' ? '3D Exigeant' : '2D Léger'} · ~{game.estimatedRamMb} Mo
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={game.inBoosterList}
                  aria-label={`Activer le booster pour ${game.name}`}
                  onClick={() => onToggleGameInList(game.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors ${
                    game.inBoosterList
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-white/5 text-slate-400 border border-white/10'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{game.inBoosterList ? 'Dans la liste' : 'Exclu'}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-white/8">
                <div className="flex items-center gap-1.5">
                  {(['economy', 'equilibrium', 'performance'] as PowerMode[]).map((m) => {
                    const mt = MODE_THEMES[m];
                    const active = game.assignedMode === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => onChangeGameMode(game.id, m)}
                        className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors"
                        style={{
                          backgroundColor: active ? mt.color : 'rgba(255,255,255,0.05)',
                          color: active ? (m === 'equilibrium' ? '#09090B' : '#FFFFFF') : '#94A3B8',
                        }}
                      >
                        {mt.label}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  disabled={!game.inBoosterList}
                  onClick={() => onLaunchGame(game)}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  style={{
                    backgroundColor: theme.color,
                    color: game.assignedMode === 'equilibrium' ? '#09090B' : '#FFFFFF',
                  }}
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Tester</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom 2-col: Manual Add Game + DND Whitelist */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form onSubmit={handleManualAdd} className="hios-surface rounded-3xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Plus className="w-4 h-4 text-slate-300" />
            <h2 className="font-display text-sm font-semibold uppercase tracking-[0.14em] text-white">
              Ajouter un jeu manuellement
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="game-name-input" className="block text-xs text-slate-400 mb-1">
                Nom du jeu
              </label>
              <input
                id="game-name-input"
                type="text"
                required
                placeholder="Ex: Asphalt 9"
                value={newGameName}
                onChange={(e) => setNewGameName(e.target.value)}
                className="w-full hios-inset rounded-xl px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-white/30"
              />
            </div>
            <div>
              <label htmlFor="game-pkg-input" className="block text-xs text-slate-400 mb-1">
                Package Android (optionnel)
              </label>
              <input
                id="game-pkg-input"
                type="text"
                placeholder="com.gameloft.android..."
                value={newGamePkg}
                onChange={(e) => setNewGamePkg(e.target.value)}
                className="w-full hios-inset rounded-xl px-3 py-2 text-sm text-white font-mono placeholder:text-slate-500 focus:outline-none focus:border-white/30"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="game-cat-select" className="block text-xs text-slate-400 mb-1">
                Catégorie moteur
              </label>
              <select
                id="game-cat-select"
                value={newGameCat}
                onChange={(e) => setNewGameCat(e.target.value as GameCategory)}
                className="w-full hios-inset rounded-xl px-3 py-2 text-sm text-white bg-[#0B0C12]"
              >
                <option value="3D_HEAVY">3D Lourd (90 Hz / Downscale)</option>
                <option value="2D_LIGHT">2D Léger (Optimisation batterie)</option>
              </select>
            </div>
            <div>
              <label htmlFor="game-mode-select" className="block text-xs text-slate-400 mb-1">
                Mode assigné
              </label>
              <select
                id="game-mode-select"
                value={newGameMode}
                onChange={(e) => setNewGameMode(e.target.value as PowerMode)}
                className="w-full hios-inset rounded-xl px-3 py-2 text-sm text-white bg-[#0B0C12]"
              >
                <option value="performance">Performance</option>
                <option value="equilibrium">Équilibre</option>
                <option value="economy">Économie</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl text-xs font-semibold uppercase tracking-wider bg-white text-black hover:bg-slate-200 cursor-pointer"
          >
            Ajouter à la liste
          </button>
        </form>

        {/* Section 8.6 DND Whitelist */}
        <div className="hios-surface rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BellOff className="w-4 h-4 text-amber-400" />
              <h2 className="font-display text-sm font-semibold uppercase tracking-[0.14em] text-white">
                Liste blanche Ne pas déranger
              </h2>
            </div>
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          </div>

          <div className="space-y-2">
            {whitelist.map((item) => (
              <div
                key={item.id}
                className="hios-inset rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white truncate">{item.label}</div>
                  <div className="text-[11px] font-mono text-slate-400 truncate">
                    {item.type === 'app' ? 'App' : 'Contact'} · {item.identifier}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleWhitelist(item.id)}
                  className={`px-3 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                    item.enabled
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-white/5 text-slate-400'
                  }`}
                >
                  {item.enabled ? 'Autorisé' : 'Bloqué'}
                </button>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2 pt-1">
            <select
              aria-label="Type d'exception"
              value={wlType}
              onChange={(e) => setWlType(e.target.value as 'app' | 'contact')}
              className="hios-inset rounded-xl px-2.5 py-2 text-xs text-white bg-[#0B0C12]"
            >
              <option value="contact">Contact</option>
              <option value="app">App</option>
            </select>
            <input
              type="text"
              placeholder="Ajouter contact ou package..."
              value={wlLabel}
              onChange={(e) => setWlLabel(e.target.value)}
              className="flex-1 hios-inset rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-500"
            />
            <button
              type="button"
              onClick={() => {
                if (!wlLabel.trim()) return;
                onAddWhitelist(
                  wlLabel.trim(),
                  wlType,
                  wlType === 'app' ? `com.${wlLabel.trim().toLowerCase()}` : wlLabel.trim()
                );
                setWlLabel('');
              }}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            >
              Ajouter
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
