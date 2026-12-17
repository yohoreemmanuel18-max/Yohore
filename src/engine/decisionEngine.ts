import {
  AdbCommandSpec,
  DecisionResult,
  DecisionWeights,
  DeviceIdentity,
  GameEntry,
  PowerMode,
  PreSessionSnapshot,
  SessionRecord,
  SlowdownThresholds,
  TelemetryState,
} from '../types/booster';

export const MODE_THEMES = {
  economy: {
    id: 'economy' as PowerMode,
    label: 'Économie',
    shortLabel: 'ÉCONOMIE',
    bannerTitle: 'MODE ÉCONOMIE',
    color: '#00C853',
    glow: 'rgba(0, 200, 83, 0.36)',
    tint: 'rgba(0, 200, 83, 0.14)',
    description: 'Autonomie maximale · 60 Hz · Battery Saver',
  },
  equilibrium: {
    id: 'equilibrium' as PowerMode,
    label: 'Équilibre',
    shortLabel: 'ÉQUILIBRE',
    bannerTitle: 'MODE ÉQUILIBRE',
    color: '#FFC107',
    glow: 'rgba(255, 193, 7, 0.36)',
    tint: 'rgba(255, 193, 7, 0.14)',
    description: 'Stabilité thermique · 60–90 Hz · Faible latence Wi-Fi',
  },
  performance: {
    id: 'performance' as PowerMode,
    label: 'Performance',
    shortLabel: 'PERFORMANCE',
    bannerTitle: 'MODE PERFORMANCE',
    color: '#D50000',
    glow: 'rgba(213, 0, 0, 0.42)',
    tint: 'rgba(213, 0, 0, 0.15)',
    description: 'Puissance maximale · 90 Hz · Tactile 180 Hz',
  },
};

export function isTecnoPop8(device: Pick<DeviceIdentity, 'manufacturer' | 'model'>): boolean {
  const mfg = device.manufacturer.trim().toUpperCase();
  const mdl = device.model.trim().toUpperCase();
  return mfg === 'TECNO' && (mdl.includes('BG6H') || mdl.includes('BG6M'));
}

export function getFpsColor(fps: number): string {
  if (fps > 60) return '#00C853';
  if (fps >= 30) return '#FFC107';
  return '#D50000';
}

export function computeGlobalPerformanceScore(
  telemetry: TelemetryState,
  effectiveMode: PowerMode,
  weights: DecisionWeights
): number {
  const ramFreeRatio = telemetry.ramTotalMb > 0 ? telemetry.ramAvailableMb / telemetry.ramTotalMb : 0;
  const thermalPenalty = Math.max(0, telemetry.temperatureC - 34) * 2.1 * weights.thermalSafetyWeight;
  const batteryBonus = telemetry.isCharging ? 6 : telemetry.batteryPercent < 20 ? -14 * weights.batteryGuardWeight : 0;
  const modeBonus =
    effectiveMode === 'performance' ? 14 * weights.performanceBiasWeight : effectiveMode === 'equilibrium' ? 7 : 0;
  const wifiBonus = telemetry.wifiConnected && telemetry.pingMs < 45 ? 6 : 0;

  const base =
    62 +
    ramFreeRatio * 22 * weights.memoryTrimWeight +
    modeBonus +
    wifiBonus +
    batteryBonus -
    thermalPenalty;

  return Math.max(18, Math.min(99, Math.round(base)));
}

export function evaluateDecisionEngine(params: {
  requestedMode: PowerMode;
  telemetry: TelemetryState;
  game: GameEntry;
  device: DeviceIdentity;
  weights: DecisionWeights;
  thresholds: SlowdownThresholds;
  forcedCommandIds?: string[];
  externalFanAttached?: boolean;
}): DecisionResult {
  const {
    requestedMode,
    telemetry,
    game,
    device,
    weights,
    thresholds,
    forcedCommandIds = [],
    externalFanAttached = false,
  } = params;

  const pop8Supported = isTecnoPop8(device);
  const alerts: string[] = [];
  let effectiveMode: PowerMode = requestedMode;
  let overridden = false;
  let overrideReason: string | null = null;

  // Section 5.4 Guardrails (priority over user mode)
  if (telemetry.temperatureC > 45) {
    effectiveMode = 'economy';
    overridden = requestedMode !== 'economy';
    overrideReason = 'Température critique (> 45 °C) : mode Économie forcé pendant 60 s avant réévaluation.';
    alerts.push('Température > 45 °C détectée : refroidissement forcé actif.');
  } else if (telemetry.batteryPercent < 20 && !telemetry.isCharging) {
    effectiveMode = 'economy';
    overridden = requestedMode !== 'economy';
    overrideReason = 'Batterie < 20 % hors charge : mode Économie imposé pour protéger l’autonomie.';
    alerts.push('Batterie faible (< 20 %) : passage automatique en Économie.');
  } else if (telemetry.temperatureC > 42) {
    alerts.push('Température > 42 °C : boosts CPU/tactile fixes et downscale agressif désactivés.');
  }

  if (telemetry.batteryPercent < 10) {
    alerts.push('Batterie critique (< 10 %) : tous les boosts non essentiels sont désactivés.');
  }

  const freeRamPct = telemetry.ramTotalMb > 0 ? (telemetry.ramAvailableMb / telemetry.ramTotalMb) * 100 : 100;
  const slowdownAlertTriggered =
    telemetry.temperatureC > thresholds.tempThresholdC ||
    freeRamPct < thresholds.minFreeRamPercent ||
    telemetry.fps < thresholds.minAvgFps ||
    telemetry.thermalHeadroom === 'MODERATE' ||
    telemetry.thermalHeadroom === 'SEVERE';

  const mildThrottleRecommended =
    telemetry.thermalHeadroom === 'MODERATE' || telemetry.thermalHeadroom === 'SEVERE';

  const pkg = game.packageName;
  const commands: AdbCommandSpec[] = [];

  const pushCmd = (
    id: string,
    command: string,
    preCheckCommand: string,
    preCheckValue: string | null,
    category: AdbCommandSpec['category'],
    description: string,
    shouldApply: boolean,
    skipReason: string
  ) => {
    const isForced = forcedCommandIds.includes(id);

    // Non-Pop 8 device lock (Section 1.1)
    if (!pop8Supported) {
      commands.push({
        id,
        command,
        preCheckCommand,
        preCheckValue,
        category,
        description,
        status: 'skipped',
        reason: 'Appareil non TECNO POP 8 (BG6h/BG6M) : commandes système désactivées.',
      });
      return;
    }

    // Golden Rule (Section 6): never execute if pre-check returns null or fails
    if (preCheckValue === null || preCheckValue.trim() === '') {
      commands.push({
        id,
        command,
        preCheckCommand,
        preCheckValue,
        category,
        description,
        status: 'skipped',
        reason: 'Règle d’or ADB : lecture préalable nulle ou non supportée.',
      });
      return;
    }

    if (shouldApply) {
      commands.push({
        id,
        command,
        preCheckCommand,
        preCheckValue,
        category,
        description,
        status: 'applied',
        reason: 'Conditions matérielles validées par le cerveau.',
      });
    } else if (isForced) {
      commands.push({
        id,
        command,
        preCheckCommand,
        preCheckValue,
        category,
        description,
        status: 'forced',
        reason: `Forcé manuellement (« Appliquer quand même ») malgré : ${skipReason}`,
      });
    } else {
      commands.push({
        id,
        command,
        preCheckCommand,
        preCheckValue,
        category,
        description,
        status: 'skipped',
        reason: skipReason,
      });
    }
  };

  const isLightGame = game.category === '2D_LIGHT';
  const lowBattery = telemetry.batteryPercent < 10;
  const highTemp = telemetry.temperatureC > 42;
  const severeThermal = telemetry.thermalHeadroom === 'SEVERE';
  const ramAbove3Gb = telemetry.ramAvailableMb > 3072;
  const ramBelow500Mb = telemetry.ramAvailableMb < 500;
  const wifiReady = telemetry.wifiConnected && telemetry.screenOn;

  if (effectiveMode === 'performance') {
    pushCmd(
      'perf-refresh-peak',
      'settings put system peak_refresh_rate 90.0 && settings put system min_refresh_rate 90.0 && settings put system user_refresh_rate 90.0',
      'settings get system peak_refresh_rate',
      '90.0',
      'refresh',
      'Verrouillage écran 90 Hz (Unisoc T606)',
      !isLightGame && !lowBattery,
      isLightGame ? 'Jeu léger 2D : fréquence 90 Hz non nécessaire.' : 'Batterie < 10 % : économie requise.'
    );

    pushCmd(
      'perf-downscale',
      `cmd game downscale 0.75 ${pkg}`,
      `cmd game list-modes ${pkg}`,
      'standard,performance,battery',
      'game',
      'Mise à l’échelle GPU 0.75x (Android 13)',
      !isLightGame && !highTemp,
      isLightGame ? 'Jeu léger 2D : downscale ignoré.' : 'Température > 42 °C : downscale annulé.'
    );

    pushCmd(
      'perf-fps',
      `cmd game set --fps 90 ${pkg}`,
      `cmd game list-modes ${pkg}`,
      'standard,performance,battery',
      'game',
      'Cible native 90 FPS (GameManager)',
      !isLightGame,
      'Jeu léger 2D : cmd game set --fps ignoré.'
    );

    pushCmd(
      'perf-gamemode',
      `cmd game mode performance ${pkg}`,
      `cmd game list-modes ${pkg}`,
      'standard,performance,battery',
      'game',
      'Profil Performance natif Android 13',
      true,
      ''
    );

    pushCmd(
      'perf-fixed-power',
      'cmd power set-fixed-performance-mode-enabled true',
      'dumpsys power | grep mFixedPerformanceMode',
      'false',
      'power',
      'Stabilisation fréquences CPU/GPU Unisoc T606',
      !highTemp && !severeThermal && !lowBattery,
      severeThermal
        ? 'Headroom thermique SEVERE : mode fixe interdit.'
        : highTemp
          ? 'Température > 42 °C : set-fixed-performance désactivé.'
          : 'Batterie < 10 % : boost puissance désactivé.'
    );

    pushCmd(
      'perf-thermal-off',
      'settings put global thermal_control_enabled 0',
      'settings get global thermal_control_enabled',
      '1',
      'thermal',
      'Relâchement thermique (ventilateur externe requis)',
      externalFanAttached && !highTemp && !severeThermal,
      !externalFanAttached
        ? 'Sécurité : réservé à un usage avec ventilateur externe.'
        : 'Température ou headroom critique : contrôle thermique maintenu à 1.'
    );

    pushCmd(
      'perf-touch',
      'settings put system high_touch_sensitivity_enable 1 && settings put global game_touch_response 1 && settings put system touch_sampling_rate 180',
      'settings get system touch_sampling_rate',
      '120',
      'touch',
      'Échantillonnage tactile 180 Hz (Pop 8)',
      !highTemp && !lowBattery,
      highTemp ? 'Température > 42 °C : boosts tactiles désactivés.' : 'Batterie < 10 % : boost tactile désactivé.'
    );

    pushCmd(
      'perf-kill-all',
      'am kill-all',
      'cat /proc/meminfo | grep MemAvailable',
      `${telemetry.ramAvailableMb * 1024} kB`,
      'memory',
      'Libération mémoire d’arrière-plan',
      !ramAbove3Gb || ramBelow500Mb,
      'RAM disponible > 3 Go : nettoyage am kill-all inutile.'
    );

    pushCmd(
      'perf-wifi',
      'cmd wifi force-hi-perf-mode enabled && cmd wifi force-low-latency-mode enabled',
      'dumpsys wifi | grep Wi-Fi',
      wifiReady ? 'enabled' : null,
      'wifi',
      'Wi-Fi Haute Performance & Faible Latence',
      wifiReady && !lowBattery,
      'Wi-Fi inactif, écran éteint ou batterie < 10 %.'
    );

    pushCmd(
      'perf-dnd',
      'cmd notification set_dnd priority',
      'settings get global zen_mode',
      '0',
      'dnd',
      'Ne pas déranger prioritaire en session',
      true,
      ''
    );
  } else if (effectiveMode === 'equilibrium') {
    pushCmd(
      'eq-refresh',
      'settings put system peak_refresh_rate 90.0 && settings put system min_refresh_rate 60.0',
      'settings get system peak_refresh_rate',
      '90.0',
      'refresh',
      'Plage adaptative 60–90 Hz',
      !isLightGame,
      'Jeu léger 2D : plage adaptative standard conservée.'
    );

    pushCmd(
      'eq-fps',
      `cmd game set --fps 60 ${pkg}`,
      `cmd game list-modes ${pkg}`,
      'standard,performance,battery',
      'game',
      'Verrouillage stable à 60 FPS',
      !isLightGame,
      'Jeu léger 2D : cmd game set --fps ignoré.'
    );

    pushCmd(
      'eq-kill-all',
      'am kill-all',
      'cat /proc/meminfo | grep MemAvailable',
      `${telemetry.ramAvailableMb * 1024} kB`,
      'memory',
      'Libération douce des processus en veille',
      !ramAbove3Gb || ramBelow500Mb,
      'RAM disponible > 3 Go : am kill-all ignoré.'
    );

    pushCmd(
      'eq-wifi',
      'cmd wifi force-low-latency-mode enabled',
      'dumpsys wifi | grep Wi-Fi',
      wifiReady ? 'enabled' : null,
      'wifi',
      'Wi-Fi mode Faible Latence',
      wifiReady,
      'Wi-Fi inactif ou écran éteint.'
    );
  } else {
    // Economy mode
    pushCmd(
      'eco-low-power',
      'settings put global low_power 1',
      'settings get global low_power',
      '0',
      'power',
      'Activation Battery Saver système',
      true,
      ''
    );

    pushCmd(
      'eco-refresh',
      'settings put system peak_refresh_rate 60.0 && settings put system min_refresh_rate 60.0',
      'settings get system peak_refresh_rate',
      '90.0',
      'refresh',
      'Limitation écran à 60 Hz',
      !isLightGame,
      'Jeu léger 2D : peak_refresh_rate ignoré.'
    );

    pushCmd(
      'eco-fps',
      `cmd game mode battery ${pkg} && cmd game set --fps 60 ${pkg}`,
      `cmd game list-modes ${pkg}`,
      'standard,performance,battery',
      'game',
      'Profil batterie Android 13 + 60 FPS',
      !isLightGame,
      'Jeu léger 2D : profil natif standard conservé.'
    );

    pushCmd(
      'eco-wifi-off',
      'cmd wifi force-low-latency-mode disabled && cmd wifi force-hi-perf-mode disabled',
      'dumpsys wifi | grep Wi-Fi',
      wifiReady ? 'enabled' : null,
      'wifi',
      'Désactivation boosts radio Wi-Fi',
      wifiReady,
      'Wi-Fi non connecté.'
    );

    pushCmd(
      'eco-fixed-off',
      'cmd power set-fixed-performance-mode-enabled false',
      'dumpsys power | grep mFixedPerformanceMode',
      'true',
      'power',
      'Libération des verrous CPU/GPU',
      true,
      ''
    );

    pushCmd(
      'eco-kill-priority',
      'am kill-all',
      'cat /proc/meminfo | grep MemAvailable',
      `${telemetry.ramAvailableMb * 1024} kB`,
      'memory',
      'Nettoyage mémoire d’urgence (< 500 Mo libre)',
      ramBelow500Mb,
      'RAM libre >= 500 Mo : nettoyage agressif non requis en Économie.'
    );
  }

  // Section 5.8 Mild Throttle automatic command
  if (thresholds.autoMildThrottle && mildThrottleRecommended) {
    pushCmd(
      'mild-throttle',
      'settings put global restricted_device_performance 1,1',
      'settings get global restricted_device_performance',
      '0,0',
      'thermal',
      'Dégradé doux thermique automatique (MODERATE > 30 s)',
      true,
      ''
    );
  }

  const globalScore = computeGlobalPerformanceScore(telemetry, effectiveMode, weights);
  const estimatedGainPercent =
    effectiveMode === 'performance' ? 24 : effectiveMode === 'equilibrium' ? 14 : 6;
  const estimatedRamFreedMb = ramAbove3Gb
    ? 0
    : Math.min(680, Math.max(140, Math.round((telemetry.ramTotalMb - telemetry.ramAvailableMb) * 0.28)));

  return {
    requestedMode,
    effectiveMode,
    overridden,
    overrideReason,
    globalScore,
    commands,
    alerts,
    slowdownAlertTriggered,
    mildThrottleRecommended,
    estimatedGainPercent,
    estimatedRamFreedMb,
  };
}

export function buildRestorationCommands(pkg: string, preSession: PreSessionSnapshot): AdbCommandSpec[] {
  return [
    {
      id: 'restore-game',
      command: `cmd game mode standard ${pkg} && cmd game downscale 1.0 ${pkg} && cmd game set --fps 0 ${pkg} && device_config delete game_overlay ${pkg}`,
      preCheckCommand: `cmd game list-modes ${pkg}`,
      preCheckValue: 'standard,performance,battery',
      category: 'restore',
      description: '1. Restauration GameManager Android 13',
      status: 'applied',
      reason: 'Sortie de session détectée.',
    },
    {
      id: 'restore-power-thermal',
      command: `cmd power set-fixed-performance-mode-enabled false && settings put global thermal_control_enabled ${preSession.thermal_control_enabled} && settings put global restricted_device_performance ${preSession.restricted_device_performance}`,
      preCheckCommand: 'settings get global thermal_control_enabled',
      preCheckValue: '0',
      category: 'restore',
      description: '2. Rétablissement contrôle thermique & puissance',
      status: 'applied',
      reason: 'Restauration des valeurs pré-session.',
    },
    {
      id: 'restore-refresh',
      command: `settings put system peak_refresh_rate ${preSession.peak_refresh_rate} && settings put system min_refresh_rate ${preSession.min_refresh_rate}`,
      preCheckCommand: 'settings get system peak_refresh_rate',
      preCheckValue: '90.0',
      category: 'restore',
      description: '3. Rétablissement fréquence d’affichage d’origine',
      status: 'applied',
      reason: 'Restauration pré-session.',
    },
    {
      id: 'restore-touch-anim',
      command: `settings put system high_touch_sensitivity_enable ${preSession.high_touch_sensitivity_enable} && settings put system touch_sampling_rate ${preSession.touch_sampling_rate} && settings put global window_animation_scale ${preSession.window_animation_scale} && settings put global transition_animation_scale ${preSession.transition_animation_scale} && settings put global animator_duration_scale ${preSession.animator_duration_scale}`,
      preCheckCommand: 'settings get global window_animation_scale',
      preCheckValue: '0',
      category: 'restore',
      description: '4. Rétablissement tactile & animations HiOS',
      status: 'applied',
      reason: 'Restauration pré-session.',
    },
    {
      id: 'restore-wifi-dnd',
      command: `cmd wifi force-hi-perf-mode disabled && cmd wifi force-low-latency-mode disabled && settings put global low_power ${preSession.low_power} && cmd notification set_dnd none`,
      preCheckCommand: 'settings get global zen_mode',
      preCheckValue: '1',
      category: 'restore',
      description: '5. Rétablissement Wi-Fi, Battery Saver & Ne pas déranger',
      status: 'applied',
      reason: 'Sortie complète de session.',
    },
  ];
}

export function updateWeightsFromSession(
  current: DecisionWeights,
  session: SessionRecord
): DecisionWeights {
  const nextCount = current.sessionsSinceLastUpdate + 1;
  if (nextCount < 5) {
    return {
      ...current,
      sessionsSinceLastUpdate: nextCount,
    };
  }

  // Every 5 sessions, adjust weights gently based on thermal & FPS outcome (Section 5.5)
  const clamp = (v: number) => Math.max(0.75, Math.min(1.35, Number(v.toFixed(2))));
  const thermalDelta = session.maxTempC > 42 ? 0.06 : -0.02;
  const perfDelta = session.avgFps < 45 ? -0.04 : 0.04;

  return {
    thermalSafetyWeight: clamp(current.thermalSafetyWeight + thermalDelta),
    batteryGuardWeight: current.batteryGuardWeight,
    memoryTrimWeight: clamp(current.memoryTrimWeight + (session.ramFreedMb > 250 ? 0.03 : 0)),
    performanceBiasWeight: clamp(current.performanceBiasWeight + perfDelta),
    sessionsSinceLastUpdate: 0,
  };
}
