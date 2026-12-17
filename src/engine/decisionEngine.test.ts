import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRestorationCommands,
  computeGlobalPerformanceScore,
  evaluateDecisionEngine,
  getFpsColor,
  isTecnoPop8,
  updateWeightsFromSession,
} from './decisionEngine';
import {
  DecisionWeights,
  DeviceIdentity,
  GameEntry,
  PreSessionSnapshot,
  SlowdownThresholds,
  TelemetryState,
} from '../types/booster';

const pop8Device: DeviceIdentity = {
  manufacturer: 'TECNO',
  model: 'TECNO BG6h',
  androidVersion: 'Android 13 (Go Edition)',
  hiosVersion: 'HiOS 13',
  soc: 'Unisoc T606',
  refreshRateHz: 90,
  touchSamplingHz: 180,
  isSupportedPop8: true,
};

const baseWeights: DecisionWeights = {
  thermalSafetyWeight: 1.0,
  batteryGuardWeight: 1.0,
  memoryTrimWeight: 1.0,
  performanceBiasWeight: 1.0,
  sessionsSinceLastUpdate: 0,
};

const baseThresholds: SlowdownThresholds = {
  tempThresholdC: 40,
  minFreeRamPercent: 15,
  minAvgFps: 30,
  autoMildThrottle: true,
};

const heavyGame: GameEntry = {
  id: 'g1',
  packageName: 'com.dts.freefiremax',
  name: 'Free Fire MAX',
  category: '3D_HEAVY',
  assignedMode: 'performance',
  inBoosterList: true,
  lastPlayed: 'Il y a 2 h',
  accentHex: '#FF6D00',
  estimatedRamMb: 1450,
  targetFps: 90,
  iconCode: 'FF',
};

const lightGame: GameEntry = {
  id: 'g2',
  packageName: 'com.king.candycrushsaga',
  name: 'Candy Crush Saga',
  category: '2D_LIGHT',
  assignedMode: 'equilibrium',
  inBoosterList: true,
  lastPlayed: 'Hier',
  accentHex: '#EC4899',
  estimatedRamMb: 280,
  targetFps: 60,
  iconCode: 'CC',
};

const healthyTelemetry: TelemetryState = {
  cpuLoadPercent: 48,
  gpuLoadPercent: 52,
  ramUsedMb: 2200,
  ramTotalMb: 4096,
  ramAvailableMb: 1896,
  temperatureC: 35.5,
  thermalHeadroom: 'NORMAL',
  batteryPercent: 78,
  isCharging: false,
  activeCpuCores: 6,
  wifiConnected: true,
  wifiRssiDbm: -52,
  pingMs: 28,
  fps: 88,
  screenOn: true,
  powerWatts: 3.1,
};

test('isTecnoPop8 strictly validates TECNO BG6h and BG6M', () => {
  assert.equal(isTecnoPop8({ manufacturer: 'TECNO', model: 'BG6h' }), true);
  assert.equal(isTecnoPop8({ manufacturer: 'tecno', model: 'TECNO BG6M' }), true);
  assert.equal(isTecnoPop8({ manufacturer: 'Samsung', model: 'SM-A145F' }), false);
  assert.equal(isTecnoPop8({ manufacturer: 'TECNO', model: 'KJ5' }), false);
});

test('FPS color threshold maps green > 60, yellow 30-59, red < 30', () => {
  assert.equal(getFpsColor(61), '#00C853');
  assert.equal(getFpsColor(60), '#FFC107');
  assert.equal(getFpsColor(30), '#FFC107');
  assert.equal(getFpsColor(29), '#D50000');
});

test('Guardrail: temp > 45C forces Economy mode', () => {
  const result = evaluateDecisionEngine({
    requestedMode: 'performance',
    telemetry: { ...healthyTelemetry, temperatureC: 46.2, thermalHeadroom: 'SEVERE' },
    game: heavyGame,
    device: pop8Device,
    weights: baseWeights,
    thresholds: baseThresholds,
  });

  assert.equal(result.effectiveMode, 'economy');
  assert.equal(result.overridden, true);
  assert.equal(result.slowdownAlertTriggered, true);
});

test('Guardrail: battery < 20% non-charging forces Economy mode', () => {
  const result = evaluateDecisionEngine({
    requestedMode: 'performance',
    telemetry: { ...healthyTelemetry, batteryPercent: 16, isCharging: false },
    game: heavyGame,
    device: pop8Device,
    weights: baseWeights,
    thresholds: baseThresholds,
  });

  assert.equal(result.effectiveMode, 'economy');
  assert.equal(result.overridden, true);
});

test('Guardrail: temp > 42C disables fixed performance and touch boosts', () => {
  const result = evaluateDecisionEngine({
    requestedMode: 'performance',
    telemetry: { ...healthyTelemetry, temperatureC: 43.1 },
    game: heavyGame,
    device: pop8Device,
    weights: baseWeights,
    thresholds: baseThresholds,
  });

  assert.equal(result.effectiveMode, 'performance');
  const fixedPower = result.commands.find((c) => c.id === 'perf-fixed-power');
  const touchCmd = result.commands.find((c) => c.id === 'perf-touch');
  assert.equal(fixedPower?.status, 'skipped');
  assert.equal(touchCmd?.status, 'skipped');
});

test('Guardrail: RAM > 3 GB skips am kill-all; RAM < 500 MB prioritizes am kill-all in Economy', () => {
  const highRam = evaluateDecisionEngine({
    requestedMode: 'performance',
    telemetry: { ...healthyTelemetry, ramTotalMb: 4096, ramAvailableMb: 3300 },
    game: heavyGame,
    device: pop8Device,
    weights: baseWeights,
    thresholds: baseThresholds,
  });
  assert.equal(highRam.commands.find((c) => c.id === 'perf-kill-all')?.status, 'skipped');

  const lowRamEco = evaluateDecisionEngine({
    requestedMode: 'economy',
    telemetry: { ...healthyTelemetry, ramTotalMb: 4096, ramAvailableMb: 420 },
    game: heavyGame,
    device: pop8Device,
    weights: baseWeights,
    thresholds: baseThresholds,
  });
  assert.equal(lowRamEco.commands.find((c) => c.id === 'eco-kill-priority')?.status, 'applied');
});

test('Guardrail: 2D light games skip fps, peak_refresh_rate, and downscale', () => {
  const result = evaluateDecisionEngine({
    requestedMode: 'performance',
    telemetry: healthyTelemetry,
    game: lightGame,
    device: pop8Device,
    weights: baseWeights,
    thresholds: baseThresholds,
  });

  assert.equal(result.commands.find((c) => c.id === 'perf-refresh-peak')?.status, 'skipped');
  assert.equal(result.commands.find((c) => c.id === 'perf-downscale')?.status, 'skipped');
  assert.equal(result.commands.find((c) => c.id === 'perf-fps')?.status, 'skipped');
});

test('Force command ("Appliquer quand même") transitions skipped command to forced', () => {
  const result = evaluateDecisionEngine({
    requestedMode: 'performance',
    telemetry: healthyTelemetry,
    game: lightGame,
    device: pop8Device,
    weights: baseWeights,
    thresholds: baseThresholds,
    forcedCommandIds: ['perf-fps'],
  });

  assert.equal(result.commands.find((c) => c.id === 'perf-fps')?.status, 'forced');
});

test('Non-Pop 8 device disables all ADB system commands', () => {
  const result = evaluateDecisionEngine({
    requestedMode: 'performance',
    telemetry: healthyTelemetry,
    game: heavyGame,
    device: { ...pop8Device, manufacturer: 'Xiaomi', model: 'Redmi Note 12', isSupportedPop8: false },
    weights: baseWeights,
    thresholds: baseThresholds,
  });

  assert.ok(result.commands.every((c) => c.status === 'skipped'));
});

test('Weight learning updates every 5 sessions and persists within bounds', () => {
  let w = { ...baseWeights, sessionsSinceLastUpdate: 4 };
  w = updateWeightsFromSession(w, {
    id: 's1',
    gameName: 'Free Fire MAX',
    packageName: 'com.dts.freefiremax',
    requestedMode: 'performance',
    effectiveMode: 'performance',
    durationSec: 900,
    avgFps: 74,
    maxTempC: 43.2,
    ramFreedMb: 420,
    timestamp: '2026-12-17 12:00',
  });

  assert.equal(w.sessionsSinceLastUpdate, 0);
  assert.ok(w.thermalSafetyWeight > 1.0);
  assert.ok(w.performanceBiasWeight > 1.0);
});

test('Restoration sequence preserves exact pre-session values in order', () => {
  const snap: PreSessionSnapshot = {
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
  const cmds = buildRestorationCommands('com.dts.freefiremax', snap);
  assert.equal(cmds.length, 5);
  assert.ok(cmds[0].command.includes('cmd game mode standard com.dts.freefiremax'));
  assert.ok(cmds[1].command.includes('thermal_control_enabled 1'));
  assert.ok(cmds[2].command.includes('peak_refresh_rate 90.0'));
  assert.ok(cmds[4].command.includes('low_power 0'));
});

test('computeGlobalPerformanceScore stays within 18..99', () => {
  const score = computeGlobalPerformanceScore(healthyTelemetry, 'performance', baseWeights);
  assert.ok(score >= 18 && score <= 99);
});
