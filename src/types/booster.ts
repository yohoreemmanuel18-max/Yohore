export type PowerMode = 'economy' | 'equilibrium' | 'performance';

export type ThermalHeadroom = 'NORMAL' | 'MODERATE' | 'SEVERE';

export type GameCategory = '3D_HEAVY' | '2D_LIGHT';

export interface ModeVisualTheme {
  id: PowerMode;
  label: string;
  shortLabel: string;
  bannerTitle: string;
  color: string;
  glow: string;
  tint: string;
  description: string;
}

export interface DeviceIdentity {
  manufacturer: string;
  model: string;
  androidVersion: string;
  hiosVersion: string;
  soc: string;
  refreshRateHz: number;
  touchSamplingHz: number;
  isSupportedPop8: boolean;
}

export interface TelemetryState {
  cpuLoadPercent: number;
  gpuLoadPercent: number;
  ramUsedMb: number;
  ramTotalMb: number;
  ramAvailableMb: number;
  temperatureC: number;
  thermalHeadroom: ThermalHeadroom;
  batteryPercent: number;
  isCharging: boolean;
  activeCpuCores: number;
  wifiConnected: boolean;
  wifiRssiDbm: number;
  pingMs: number;
  fps: number;
  screenOn: boolean;
  powerWatts: number;
}

export interface GameEntry {
  id: string;
  packageName: string;
  name: string;
  category: GameCategory;
  assignedMode: PowerMode;
  inBoosterList: boolean;
  lastPlayed: string;
  accentHex: string;
  estimatedRamMb: number;
  targetFps: number;
  iconCode: string;
}

export interface AdbCommandSpec {
  id: string;
  command: string;
  preCheckCommand: string;
  preCheckValue: string | null;
  category: 'refresh' | 'game' | 'power' | 'thermal' | 'memory' | 'wifi' | 'touch' | 'dnd' | 'restore';
  description: string;
  status: 'applied' | 'skipped' | 'forced';
  reason: string;
}

export interface DecisionWeights {
  thermalSafetyWeight: number;
  batteryGuardWeight: number;
  memoryTrimWeight: number;
  performanceBiasWeight: number;
  sessionsSinceLastUpdate: number;
}

export interface DecisionResult {
  requestedMode: PowerMode;
  effectiveMode: PowerMode;
  overridden: boolean;
  overrideReason: string | null;
  globalScore: number;
  commands: AdbCommandSpec[];
  alerts: string[];
  slowdownAlertTriggered: boolean;
  mildThrottleRecommended: boolean;
  estimatedGainPercent: number;
  estimatedRamFreedMb: number;
}

export interface SessionRecord {
  id: string;
  gameName: string;
  packageName: string;
  requestedMode: PowerMode;
  effectiveMode: PowerMode;
  durationSec: number;
  avgFps: number;
  maxTempC: number;
  ramFreedMb: number;
  timestamp: string;
}

export interface OverlayConfig {
  position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  scale: number;
  opacity: number;
  cornerMonitorOnly: boolean;
  showFps: boolean;
}

export interface WhitelistItem {
  id: string;
  label: string;
  type: 'app' | 'contact';
  identifier: string;
  enabled: boolean;
}

export interface SlowdownThresholds {
  tempThresholdC: number;
  minFreeRamPercent: number;
  minAvgFps: number;
  autoMildThrottle: boolean;
}

export interface PreSessionSnapshot {
  peak_refresh_rate: string;
  min_refresh_rate: string;
  thermal_control_enabled: string;
  restricted_device_performance: string;
  low_power: string;
  window_animation_scale: string;
  transition_animation_scale: string;
  animator_duration_scale: string;
  high_touch_sensitivity_enable: string;
  touch_sampling_rate: string;
  data_saver_mode: string;
  zen_mode: string;
  game_mode: string;
}
