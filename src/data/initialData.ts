import {
  DecisionWeights,
  DeviceIdentity,
  GameEntry,
  OverlayConfig,
  PreSessionSnapshot,
  SessionRecord,
  SlowdownThresholds,
  TelemetryState,
  WhitelistItem,
} from '../types/booster';

export const DEFAULT_DEVICE: DeviceIdentity = {
  manufacturer: 'TECNO',
  model: 'TECNO BG6h (POP 8)',
  androidVersion: 'Android 13 (Go Edition)',
  hiosVersion: 'HiOS 13',
  soc: 'Unisoc T606 (2×A75 + 6×A55 · Mali-G57 MP1)',
  refreshRateHz: 90,
  touchSamplingHz: 180,
  isSupportedPop8: true,
};

export const INITIAL_TELEMETRY: TelemetryState = {
  cpuLoadPercent: 46,
  gpuLoadPercent: 54,
  ramUsedMb: 2380,
  ramTotalMb: 4096,
  ramAvailableMb: 1716,
  temperatureC: 36.2,
  thermalHeadroom: 'NORMAL',
  batteryPercent: 78,
  isCharging: false,
  activeCpuCores: 6,
  wifiConnected: true,
  wifiRssiDbm: -51,
  pingMs: 28,
  fps: 84,
  screenOn: true,
  powerWatts: 3.2,
};

export const INITIAL_GAMES: GameEntry[] = [
  {
    id: 'freefire-max',
    packageName: 'com.dts.freefiremax',
    name: 'Free Fire MAX',
    category: '3D_HEAVY',
    assignedMode: 'performance',
    inBoosterList: true,
    lastPlayed: 'Il y a 25 min',
    accentHex: '#FF6D00',
    estimatedRamMb: 1380,
    targetFps: 90,
    iconCode: 'FF',
  },
  {
    id: 'pubg-mobile',
    packageName: 'com.tencent.ig',
    name: 'PUBG Mobile',
    category: '3D_HEAVY',
    assignedMode: 'performance',
    inBoosterList: true,
    lastPlayed: 'Hier · 21:40',
    accentHex: '#EAB308',
    estimatedRamMb: 1620,
    targetFps: 60,
    iconCode: 'PM',
  },
  {
    id: 'efootball',
    packageName: 'jp.konami.pesam',
    name: 'eFootball 2025',
    category: '3D_HEAVY',
    assignedMode: 'equilibrium',
    inBoosterList: true,
    lastPlayed: 'Il y a 2 j',
    accentHex: '#3B82F6',
    estimatedRamMb: 1290,
    targetFps: 60,
    iconCode: 'EF',
  },
  {
    id: 'mobile-legends',
    packageName: 'com.mobile.legends',
    name: 'Mobile Legends',
    category: '3D_HEAVY',
    assignedMode: 'equilibrium',
    inBoosterList: true,
    lastPlayed: 'Il y a 3 j',
    accentHex: '#06B6D4',
    estimatedRamMb: 1180,
    targetFps: 60,
    iconCode: 'ML',
  },
  {
    id: 'subway-surfers',
    packageName: 'com.kiloo.subwaysurf',
    name: 'Subway Surfers',
    category: '2D_LIGHT',
    assignedMode: 'economy',
    inBoosterList: true,
    lastPlayed: 'Il y a 4 j',
    accentHex: '#10B981',
    estimatedRamMb: 340,
    targetFps: 60,
    iconCode: 'SS',
  },
  {
    id: 'candy-crush',
    packageName: 'com.king.candycrushsaga',
    name: 'Candy Crush Saga',
    category: '2D_LIGHT',
    assignedMode: 'economy',
    inBoosterList: false,
    lastPlayed: 'Jamais boosté',
    accentHex: '#EC4899',
    estimatedRamMb: 260,
    targetFps: 60,
    iconCode: 'CC',
  },
];

export const INITIAL_SESSIONS: SessionRecord[] = [
  {
    id: 'sess-1',
    gameName: 'Free Fire MAX',
    packageName: 'com.dts.freefiremax',
    requestedMode: 'performance',
    effectiveMode: 'performance',
    durationSec: 1420,
    avgFps: 76,
    maxTempC: 40.8,
    ramFreedMb: 440,
    timestamp: 'Aujourd’hui · 11:15',
  },
  {
    id: 'sess-2',
    gameName: 'PUBG Mobile',
    packageName: 'com.tencent.ig',
    requestedMode: 'performance',
    effectiveMode: 'equilibrium',
    durationSec: 1860,
    avgFps: 56,
    maxTempC: 42.6,
    ramFreedMb: 510,
    timestamp: 'Hier · 21:40',
  },
  {
    id: 'sess-3',
    gameName: 'eFootball 2025',
    packageName: 'jp.konami.pesam',
    requestedMode: 'equilibrium',
    effectiveMode: 'equilibrium',
    durationSec: 940,
    avgFps: 58,
    maxTempC: 38.4,
    ramFreedMb: 320,
    timestamp: '15 déc. · 18:10',
  },
];

export const INITIAL_WEIGHTS: DecisionWeights = {
  thermalSafetyWeight: 1.0,
  batteryGuardWeight: 1.0,
  memoryTrimWeight: 1.0,
  performanceBiasWeight: 1.0,
  sessionsSinceLastUpdate: 3,
};

export const INITIAL_OVERLAY_CONFIG: OverlayConfig = {
  position: 'top-left',
  scale: 1,
  opacity: 0.88,
  cornerMonitorOnly: false,
  showFps: true,
};

export const INITIAL_WHITELIST: WhitelistItem[] = [
  { id: 'w1', label: 'WhatsApp (Messages prioritaires)', type: 'app', identifier: 'com.whatsapp', enabled: true },
  { id: 'w2', label: 'Discord (Vocal escouade)', type: 'app', identifier: 'com.discord', enabled: true },
  { id: 'w3', label: 'Appels Favoris (Famille)', type: 'contact', identifier: '+225 07 •• •• 42', enabled: true },
  { id: 'w4', label: 'Telegram', type: 'app', identifier: 'org.telegram.messenger', enabled: false },
];

export const INITIAL_THRESHOLDS: SlowdownThresholds = {
  tempThresholdC: 40,
  minFreeRamPercent: 15,
  minAvgFps: 30,
  autoMildThrottle: true,
};

export const DEFAULT_PRE_SESSION: PreSessionSnapshot = {
  peak_refresh_rate: '90.0',
  min_refresh_rate: '60.0',
  thermal_control_enabled: '1',
  restricted_device_performance: '0,0',
  low_power: '0',
  window_animation_scale: '1.0',
  transition_animation_scale: '1.0',
  animator_duration_scale: '1.0',
  high_touch_sensitivity_enable: '0',
  touch_sampling_rate: '120',
  data_saver_mode: '0',
  zen_mode: '0',
  game_mode: 'standard',
};

export interface GfxRecommendation {
  title: string;
  targetSoc: string;
  graphics: string;
  fpsCap: string;
  resolutionScale: string;
  antiAliasing: string;
  notes: string;
}

export const POP8_GFX_RECOMMENDATIONS: GfxRecommendation[] = [
  {
    title: 'Free Fire MAX / FPS Compétitif',
    targetSoc: 'Unisoc T606 · Mali-G57 MP1 · 4 Go RAM',
    graphics: 'Fluide / Standard',
    fpsCap: 'Élevé (90 Hz panneau)',
    resolutionScale: '0.75x (Android 13 Downscale)',
    antiAliasing: 'Désactivé',
    notes: 'Maintient 65–84 FPS stables sans dépasser 41 °C sur BG6h.',
  },
  {
    title: 'PUBG Mobile / Battle Royale 3D',
    targetSoc: 'Unisoc T606 · Android 13 Go',
    graphics: 'Fluide (Smooth)',
    fpsCap: 'Extrême / 60 FPS',
    resolutionScale: '0.75x recommandé',
    antiAliasing: 'Désactivé (Ombres Off)',
    notes: 'Libérer ≥ 500 Mo RAM avant lancement via am kill-all.',
  },
  {
    title: 'Mobile Legends / MOBA 5v5',
    targetSoc: 'Unisoc T606 · 90 Hz Display',
    graphics: 'Moyen',
    fpsCap: 'Haute fréquence (60 FPS)',
    resolutionScale: '1.0x natif (720×1612)',
    antiAliasing: 'Contours Off',
    notes: 'Mode Équilibre + Wi-Fi Low-Latency idéal pour ping < 35 ms.',
  },
  {
    title: 'Jeux 2D & Puzzle (Subway Surfers)',
    targetSoc: 'Économie optimisée',
    graphics: 'Standard natif',
    fpsCap: '60 FPS (Verrouillé)',
    resolutionScale: '1.0x (Downscale ignoré)',
    antiAliasing: 'Natif',
    notes: 'Le cerveau ignore automatiquement peak_refresh_rate 90 Hz pour économiser 28 % de batterie.',
  },
];
