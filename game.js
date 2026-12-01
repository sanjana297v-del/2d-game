"use strict";

(() => {
  const canvas = document.getElementById("forest");
  const ctx = canvas.getContext("2d");
  const titleScreen = document.getElementById("title-screen");
  const gameScreen = document.getElementById("game-screen");
  const gameOverScreen = document.getElementById("game-over-screen");
  const dangerIndicator = document.getElementById("danger-indicator");
  const dangerText = document.getElementById("danger-text");
  const restartButton = document.getElementById("restart-button");
  const modal = document.getElementById("instructions-modal");
  const flashButton = document.getElementById("flash-button");
  const walkButton = document.getElementById("walk-button");
  const runButton = document.getElementById("run-button");
  const jumpButton = document.getElementById("jump-button");
  const flashStatus = document.getElementById("flash-status");
  const flashMeterFill = document.getElementById("flash-meter-fill");
  const objectiveText = document.getElementById("objective-text");
  const checkpointProgress = document.getElementById("checkpoint-progress");
  const activeNodeName = document.getElementById("active-node-name");
  const activeNodeStatus = document.getElementById("active-node-status");
  const nodeStatusPip = document.getElementById("node-status-pip");
  const bridgeProgress = document.getElementById("bridge-progress");
  const bridgeStatus = document.getElementById("bridge-status");
  const prismCountLabel = document.getElementById("prism-count");
  const scoreCountLabel = document.getElementById("score-count");
  const diamondCountLabel = document.getElementById("diamond-count");
  const trialProgressLabel = document.getElementById("trial-progress");
  const boosterStatus = document.getElementById("booster-status");
  const boosterLabel = document.getElementById("booster-label");
  const completionScreen = document.getElementById("completion-screen");
  const finalScoreLabel = document.getElementById("final-score");
  const finalDiamondsLabel = document.getElementById("final-diamonds");
  const finalBonusesLabel = document.getElementById("final-bonuses");
  const completionReturnButton = document.getElementById("completion-return");
  const levelSelectScreen = document.getElementById("level-select-screen");
  const levelOneButton = document.getElementById("level-one-button");
  const levelTwoButton = document.getElementById("level-two-button");
  const levelOneStatus = document.getElementById("level-one-status");
  const levelTwoStatus = document.getElementById("level-two-status");
  const levelLabel = document.getElementById("level-label");
  const locationName = document.getElementById("location-name");
  const sceneRealm = document.getElementById("scene-realm");
  const sceneTime = document.getElementById("scene-time");
  const gameHintText = document.getElementById("game-hint-text");
  const staminaLabel = document.getElementById("stamina-label");
  const staminaFill = document.getElementById("stamina-fill");
  const staminaTrack = document.getElementById("stamina-track");
  const giftStatusRow = document.getElementById("gift-status-row");
  const worldMap = { width: 4800, height: 3000 };
  let activeLevel = 1;
  const pathCenterY = x => activeLevel === 2
    ? 1500 + Math.sin(x / 620) * 145 + Math.sin(x / 230) * 28
    : 1500 + Math.sin(x / 540) * 270 + Math.sin(x / 190) * 45;
  const walkableHalfWidth = 280;
  const heroSpeed = 155;
  const heroRunSpeed = 285;
  const maxActorRadius = 28;
  const hero = {
    x: 800, y: pathCenterY(800), targetX: 800, targetY: pathCenterY(800),
    facing: 1, path: [], pathIndex: 0
  };
  const camera = { x: 0, y: 0 };
  const lights = Array.from({ length: 44 }, (_, i) => ({
    x: (i * 197 + 83) % 1440,
    y: (i * 127 + 42) % 900,
    radius: 1.2 + ((i * 7) % 15) / 10,
    phase: i * 1.71,
    speed: .5 + (i % 5) * .17,
    hue: i % 4 === 0 ? 273 : i % 3 === 0 ? 47 : 145
  }));
  const mushrooms = [
    [170, 655, .8, 0], [246, 715, .62, 1], [355, 643, .55, 2],
    [1100, 695, .8, 1], [1185, 644, .6, 0], [1315, 725, .72, 2],
    [875, 682, .46, 1], [475, 754, .45, 0]
  ];
  const lanterns = Array.from({ length: 8 }, (_, i) => {
    const x = 340 + i * 570;
    return {
      x,
      y: pathCenterY(x) + (i % 2 ? 230 : -230),
      radius: 19,
      safeRadius: 128,
      lit: false
    };
  });
  const worldMushrooms = Array.from({ length: 38 }, (_, i) => {
    const x = 165 + i * 124;
    return {
      x,
      y: pathCenterY(x) + (i % 2 ? 168 : -168) + Math.sin(i * 2.4) * 24,
      scale: .58 + (i % 4) * .12,
      variant: i % 3,
      radius: 20,
      awakened: false
    };
  });
  const fireflies = Array.from({ length: 128 }, (_, i) => ({
    x: (i * 397 + 139) % worldMap.width,
    y: (i * 227 + 71) % worldMap.height,
    phase: i * 1.71,
    speed: .5 + (i % 5) * .17,
    hue: i % 4 === 0 ? 273 : i % 3 === 0 ? 47 : 145,
    radius: 1.2 + ((i * 7) % 12) / 10
  }));
  const forestTrees = [];
  const worldRocks = [];
  const solidObstacles = [];
  const obstacleBuckets = new Map();
  const owls = [
    { x: 1060, y: pathCenterY(1060) - 340 }, { x: 1900, y: 430 }, { x: 3220, y: 2500 },
    { x: 4180, y: 1740 }
  ];
  const flashRange = 450;
  const flashDuration = 3;
  const flashCooldown = 8;
  const bridgeLoweringDuration = .55;
  const bridgeHalfLength = 132;
  const gears = [1080, 2700, 4260].map((x, i) => ({
    x,
    label: ["I", "II", "III"][i],
    y: pathCenterY(x),
    radius: i === 2 ? 56 : 48,
    teeth: i === 2 ? 16 : 12,
    angle: i * .31,
    speed: (i % 2 ? -1 : 1) * (1.55 + i * .12),
    gateHalfWidth: 132,
    gapHalfWidth: 110,
    bridgeAngle: Math.PI / 2,
    frozenUntil: 0,
    safeUntilLeave: false,
    crossingFrom: null,
    crossed: false
  }));
  const pigmentNodes = gears.map((gear, index) => {
    const side = index % 2 ? -1 : 1;
    const x = gear.x - 220;
    return {
      id: `vine-node-${index + 1}`,
      name: ["Amber", "Violet", "Jade"][index],
      x,
      y: pathCenterY(x) + side * 198,
      side,
      gearIndex: index,
      accent: ["#ffd16a", "#b993ff", "#63e2c0"][index],
      glow: [
        "rgba(255, 195, 72, ALPHA)",
        "rgba(172, 119, 255, ALPHA)",
        "rgba(66, 221, 175, ALPHA)"
      ][index],
      cycle: 7.2,
      windowDuration: 2.4,
      phaseOffset: (index * 2.03) % 7.2,
      successUntil: 0,
      errorUntil: 0
    };
  });
  const crystalChallenges = gears.map((gear, gearIndex) => ({
    gearIndex,
    gear,
    gapHalfSpan: 238,
    platforms: []
  }));
  const crystalPlatforms = gears.flatMap((gear, gearIndex) => {
    const side = gearIndex % 2 ? -1 : 1;
    const patterns = [
      {
        offsetX: -172, offsetY: side * 24, type: gearIndex === 1 ? "horizontal" : "diagonal",
        moveX: 38, moveY: 78, speed: .82 + gearIndex * .17, phase: gearIndex * 1.8
      },
      {
        offsetX: 172, offsetY: -side * 18, type: gearIndex === 0 ? "vertical" : "diagonal",
        moveX: 29, moveY: 88, speed: 1.08 + gearIndex * .2, phase: 1.6 + gearIndex * 1.3
      }
    ];
    if (gearIndex === 2) {
      patterns.push({
        offsetX: 0, offsetY: side * 126, type: "horizontal",
        moveX: 46, moveY: 22, speed: 1.56, phase: 2.1
      });
    }
    const movingPlatforms = patterns.map((pattern, index) => ({
      id: `crystal-platform-${gearIndex + 1}-${index + 1}`,
      gearIndex,
      type: pattern.type,
      baseX: gear.x + pattern.offsetX,
      baseOffsetY: pattern.offsetY,
      moveX: pattern.moveX,
      moveY: pattern.moveY,
      speed: pattern.speed,
      phase: pattern.phase,
      width: index === 2 ? 104 : 118,
      height: index === 2 ? 58 : 66,
      x: gear.x + pattern.offsetX,
      y: pathCenterY(gear.x + pattern.offsetX) + pattern.offsetY,
      angle: 0,
      previousX: gear.x + pattern.offsetX,
      previousY: pathCenterY(gear.x + pattern.offsetX) + pattern.offsetY,
      lastParticleAt: 0
    }));
    const wheelPlatform = {
      id: `crystal-wheel-platform-${gearIndex + 1}`,
      gearIndex,
      type: "wheel",
      radius: 116,
      phase: gearIndex * .92,
      width: 102,
      height: 62,
      x: gear.x + 116,
      y: pathCenterY(gear.x),
      angle: 0,
      previousX: gear.x + 116,
      previousY: pathCenterY(gear.x),
      lastParticleAt: 0
    };
    const allPlatforms = [...movingPlatforms, wheelPlatform];
    crystalChallenges[gearIndex].platforms = allPlatforms;
    return allPlatforms;
  });
  const prismSites = [1080, 1860, 2700, 3500, 4260];
  const prisms = prismSites.flatMap((siteX, index) => [-1, 1].map((side, sideIndex) => {
    const x = siteX + (sideIndex ? 188 : -188);
    return {
      id: `prism-${index * 2 + sideIndex + 1}`,
      x,
      y: pathCenterY(x) + side * 188,
      radius: 22,
      hue: (index * 61 + sideIndex * 119 + 35) % 360,
      collected: false,
      collectedAt: 0
    };
  }));
  const vineGates = [1900, 3340, 3930].map((x, index) => ({
    id: `vine-gate-${index + 1}`,
    x,
    y: pathCenterY(x),
    safeOffset: index % 2 ? -170 : 170,
    safeHalfWidth: 68,
    halfWidth: 20,
    cycle: 9,
    openDuration: 3,
    phaseOffset: index * 2.7,
    crossingFrom: null,
    crossed: false
  }));
  const currentZones = [2250, 3690].map((x, index) => ({
    id: `reversing-current-${index + 1}`,
    x,
    y: pathCenterY(x),
    halfWidth: 135,
    safeOffset: index % 2 ? 170 : -170,
    safeHalfWidth: 86,
    period: 7.5,
    phaseOffset: index * 1.65,
    crossingFrom: null,
    crossed: false,
    direction: 1
  }));
  const diamonds = [];
  const diamondTrails = [];
  const treasureChests = [];
  const goldenButterflies = [];
  const temporaryBoosters = [];
  const completedTrails = new Set();
  const collectedChestIds = new Set();
  const collectedButterflyIds = new Set();
  const collectedBoosterIds = new Set();
  const checkpoints = [1450, 2450, 3450, 4550].map((x, index) => ({
    id: `checkpoint-${index + 1}`,
    x,
    y: pathCenterY(x),
    reached: false
  }));
  const moonGate = { x: 4700, y: pathCenterY(4700) };
  const sessionProgressKey = "chromatic-jungle-level-1-progress";
  const maxStamina = 100;
  const staminaDrainRate = 24;
  const staminaRecoveryRate = 16;
  let width = 0;
  let height = 0;
  let scene = "title";
  let lastFrame = 0;
  let elapsed = 0;
  let dpr = 1;
  let walking = false;
  let running = false;
  let movementMode = "walk";
  let stamina = maxStamina;
  let gateReached = false;
  let moonseedGiftAwarded = false;
  let actionTarget = null;
  let pendingBridgeTarget = null;
  let waterFall = null;
  let crystalJump = null;
  let crystalPlatformId = null;
  let crystalRespawn = { x: hero.x, y: hero.y };
  let crystalParticles = [];
  let fireflyGlowUntil = 0;
  let flashReadyAt = 0;
  let flashBurst = null;
  let flashStatusLabel = "";
  let flashMeterWidth = "";
  let message = "";
  let messageUntil = 0;
  let collectedPrismCount = 0;
  let score = 0;
  let bonusPoints = 0;
  let diamondPoints = 0;
  let collectedDiamondCount = 0;
  let flashBoostUntil = 0;
  let staminaBoostUntil = 0;
  let completionStartedAt = 0;
  let prismEffects = [];
  let rewardBurstUntil = 0;
  let lastObjectiveLabel = "";
  let lastCheckpointLabel = "";
  let lastNodeLabel = "";
  let lastNodeStatus = "";
  let lastBridgeProgress = "";
  let lastBridgeStatus = "";
  let lastPrismLabel = "";
  let lastStaminaLabel = "";
  let audioContext = null;
  let crystalAudio = null;
  let nextCrystalNoteAt = 0;
  let crystalNoteIndex = 0;
  let dragPointerId = null;
  let dragStartX = 0;
  let dragStartY = 0;
  let lastDragPlanAt = 0;
  let lastDragTarget = null;
  let dragStartWorld = null;
  let pointerDownAt = null;
  let pointerHoldEligible = false;
  let pointerHoldRunning = false;
  let dragCandidate = false;
  let dragMoved = false;
  let draggingHero = false;
  let dragOffsetX = 0;
  let dragOffsetY = 0;
  const guardianSpawn = { x: 420, y: pathCenterY(420) };
  const guardian = {
    x: guardianSpawn.x,
    y: guardianSpawn.y,
    radius: 26,
    facing: -1,
    speed: 0,
    stunnedUntil: 0,
    path: [],
    pathIndex: 0,
    nextPathAt: 0,
    lastTargetX: hero.x,
    lastTargetY: hero.y
  };

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = bounds.width;
    height = bounds.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
  }

  function roundedRect(x, y, w, h, radius) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
  }

  function glow(x, y, radius, color, strength) {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, color.replace("ALPHA", String(strength)));
    gradient.addColorStop(1, color.replace("ALPHA", "0"));
    ctx.fillStyle = gradient;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  function tree(x, y, scale, hue) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const bark = hue === 0 ? "#171e24" : hue === 1 ? "#19192a" : "#1d1a26";
    const branch = hue === 0 ? "#28332e" : hue === 1 ? "#29263a" : "#30262e";
    const trunk = ctx.createLinearGradient(-42, 0, 45, 0);
    trunk.addColorStop(0, "#090d15");
    trunk.addColorStop(.38, bark);
    trunk.addColorStop(.72, branch);
    trunk.addColorStop(1, "#10141d");
    ctx.fillStyle = trunk;
    ctx.beginPath();
    ctx.moveTo(-50, 900);
    ctx.bezierCurveTo(-31, 685, -57, 423, -27, 204);
    ctx.bezierCurveTo(-18, 110, -53, 12, -101, -68);
    ctx.quadraticCurveTo(-45, -41, 5, 104);
    ctx.bezierCurveTo(13, -3, 64, -86, 100, -123);
    ctx.quadraticCurveTo(69, -37, 46, 125);
    ctx.bezierCurveTo(78, 374, 35, 656, 61, 900);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "rgb(97 91 86 / 20%)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-19, 800);
    ctx.bezierCurveTo(-7, 582, -21, 365, -5, 170);
    ctx.moveTo(32, 739);
    ctx.bezierCurveTo(13, 554, 35, 343, 21, 193);
    ctx.stroke();
    ctx.restore();
  }

  function vine(x, y, scale, phase) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.strokeStyle = "rgb(72 112 72 / 55%)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(24, 97, -27, 148, 15, 235);
    ctx.bezierCurveTo(38, 282, -6, 318, 12, 365);
    ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const yy = 66 + i * 72 + Math.sin(elapsed * .4 + phase + i) * 3;
      ctx.fillStyle = i % 2 ? "#354f3e" : "#40543b";
      ctx.beginPath();
      ctx.ellipse(i % 2 ? 17 : -4, yy, 12, 5, i % 2 ? .4 : -.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawTrees() {
    const trees = [
      [-80, 460, 2.45, 1], [76, 424, 1.72, 0], [235, 398, 1.32, 2],
      [1253, 393, 1.45, 1], [1395, 435, 2.1, 0], [1510, 475, 2.3, 2]
    ];
    trees.forEach(item => tree(item[0], item[1], item[2], item[3]));
    vine(116, 35, 1, 1);
    vine(1320, 20, 1.2, 2);
    vine(255, 88, .6, 0);
    vine(1200, 90, .7, 3);

    const canopy = ctx.createLinearGradient(0, 0, 0, 340);
    canopy.addColorStop(0, "rgb(6 10 19 / 98%)");
    canopy.addColorStop(.48, "rgb(8 14 24 / 68%)");
    canopy.addColorStop(1, "rgb(10 18 27 / 0%)");
    ctx.fillStyle = canopy;
    ctx.fillRect(0, 0, 1440, 340);
    for (let i = 0; i < 26; i++) {
      const x = (i * 127 + 19) % 1440;
      const y = 16 + (i * 53) % 160;
      ctx.fillStyle = i % 3 === 0 ? "rgb(30 45 39 / 42%)" : "rgb(23 31 42 / 61%)";
      ctx.beginPath();
      ctx.ellipse(x, y, 34 + (i % 4) * 12, 22 + (i % 5) * 4, (i % 2) * .2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPath() {
    ctx.save();
    ctx.fillStyle = "#191b25";
    ctx.beginPath();
    ctx.moveTo(559, 322);
    ctx.bezierCurveTo(704, 356, 708, 456, 773, 514);
    ctx.bezierCurveTo(856, 586, 786, 703, 908, 900);
    ctx.lineTo(369, 900);
    ctx.bezierCurveTo(504, 768, 431, 675, 498, 574);
    ctx.bezierCurveTo(551, 494, 483, 405, 559, 322);
    ctx.fill();

    const glowPath = ctx.createLinearGradient(444, 410, 840, 790);
    glowPath.addColorStop(0, "rgb(90 81 93 / 20%)");
    glowPath.addColorStop(.55, "rgb(103 88 78 / 17%)");
    glowPath.addColorStop(1, "rgb(148 114 73 / 12%)");
    ctx.fillStyle = glowPath;
    ctx.fill();

    const stones = [
      [592, 391, 24, 10], [626, 431, 20, 12], [568, 454, 18, 10], [666, 475, 26, 12],
      [603, 509, 27, 13], [704, 536, 29, 13], [544, 553, 24, 12], [629, 579, 31, 14],
      [744, 606, 27, 13], [568, 620, 30, 13], [671, 650, 34, 15], [510, 682, 30, 15],
      [757, 703, 37, 16], [603, 731, 37, 16], [533, 783, 38, 18], [699, 798, 43, 19],
      [806, 834, 47, 21], [435, 848, 48, 21], [611, 878, 55, 20]
    ];
    stones.forEach(([x, y, rx, ry], i) => {
      ctx.fillStyle = i % 3 === 0 ? "#34323a" : i % 2 ? "#272a35" : "#302e37";
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, Math.sin(i * 5) * .12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgb(179 162 133 / 12%)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = "rgb(196 174 129 / 12%)";
      ctx.beginPath();
      ctx.ellipse(x - rx * .2, y - ry * .28, rx * .45, 1.2, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function drawMushroom(x, y, scale, variant, time, awakened) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const colors = variant === 0 ? ["#d9b95e", "#ffe4a0", "245, 190, 90"] :
      variant === 1 ? ["#9a77c8", "#dec1ff", "172, 119, 234"] :
        ["#c27086", "#ffc2ce", "237, 114, 147"];
    const pulse = .8 + Math.sin(time * 2.3 + x) * .13;
    glow(0, -21, 49, `rgba(${colors[2]}, ALPHA)`, (awakened ? .44 : .2) * pulse);
    ctx.fillStyle = "#d1b99a";
    ctx.beginPath();
    ctx.moveTo(-4, -4);
    ctx.quadraticCurveTo(-7, -15, -3, -27);
    ctx.quadraticCurveTo(0, -32, 4, -27);
    ctx.quadraticCurveTo(8, -15, 5, -4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = colors[0];
    ctx.beginPath();
    ctx.ellipse(0, -26, 15, 8, 0, Math.PI, Math.PI * 2);
    ctx.lineTo(14, -25);
    ctx.quadraticCurveTo(0, -17, -14, -25);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = colors[1];
    ctx.beginPath();
    ctx.arc(-5, -28, 1.8, 0, Math.PI * 2);
    ctx.arc(4, -30, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawLantern(x, y, time, lit, safeRadius) {
    ctx.save();
    if (safeRadius > 0) {
      ctx.fillStyle = lit ? "rgb(255 198 105 / 9%)" : "rgb(255 198 105 / 4%)";
      ctx.beginPath();
      ctx.arc(x, y, safeRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = lit ? "rgb(255 218 150 / 42%)" : "rgb(255 218 150 / 22%)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 9]);
      ctx.beginPath();
      ctx.arc(x, y, safeRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    glow(x, y - 10, 112, "rgba(255, 187, 83, ALPHA)", .2 + (lit ? .2 : 0) + Math.sin(time * 2) * .025);
    ctx.strokeStyle = "#313036";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, y + 34);
    ctx.lineTo(x, y - 10);
    ctx.stroke();
    ctx.strokeStyle = "#b39a69";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x - 9, y - 13);
    ctx.lineTo(x - 8, y + 7);
    ctx.quadraticCurveTo(x, y + 13, x + 8, y + 7);
    ctx.lineTo(x + 9, y - 13);
    ctx.moveTo(x - 9, y - 13);
    ctx.quadraticCurveTo(x, y - 23, x + 9, y - 13);
    ctx.stroke();
    ctx.fillStyle = "#ffda91";
    ctx.beginPath();
    ctx.ellipse(x, y - 5, 3, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawEnvironment(time) {
    const sky = ctx.createLinearGradient(0, 0, 0, 900);
    sky.addColorStop(0, "#0a1120");
    sky.addColorStop(.42, "#101a25");
    sky.addColorStop(.78, "#171b25");
    sky.addColorStop(1, "#0c101b");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 1440, 900);

    const moonlight = ctx.createRadialGradient(708, 175, 8, 708, 175, 470);
    moonlight.addColorStop(0, "rgb(90 114 148 / 25%)");
    moonlight.addColorStop(.45, "rgb(74 107 133 / 10%)");
    moonlight.addColorStop(1, "rgb(78 103 137 / 0%)");
    ctx.fillStyle = moonlight;
    ctx.fillRect(200, 0, 1000, 760);

    ctx.fillStyle = "rgb(211 215 214 / 74%)";
    for (let i = 0; i < 63; i++) {
      const x = (i * 241 + 39) % 1440;
      const y = (i * 107 + 31) % 285;
      ctx.globalAlpha = .25 + ((i * 13) % 60) / 100;
      ctx.beginPath();
      ctx.arc(x, y, i % 7 === 0 ? 1.4 : .8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    const horizon = ctx.createRadialGradient(715, 443, 40, 715, 443, 490);
    horizon.addColorStop(0, "rgb(86 118 94 / 20%)");
    horizon.addColorStop(.48, "rgb(66 99 79 / 10%)");
    horizon.addColorStop(1, "rgb(39 62 56 / 0%)");
    ctx.fillStyle = horizon;
    ctx.fillRect(230, 240, 980, 520);

    drawTrees();
    drawPath();
    drawLantern(457, 504, time);
    drawLantern(956, 427, time + 1);
    mushrooms.forEach(([x, y, scale, variant]) => drawMushroom(x, y, scale, variant, time));

    for (const light of lights) {
      const driftX = Math.sin(time * light.speed + light.phase) * 9;
      const driftY = Math.cos(time * light.speed * .72 + light.phase) * 13;
      const x = light.x + driftX;
      const y = light.y + driftY;
      const pulse = .68 + Math.sin(time * 2 + light.phase) * .28;
      if (light.radius > 1.8) {
        glow(x, y, 25 + light.radius * 5, `hsla(${light.hue}, 77%, 69%, ALPHA)`, .14 * pulse);
      }
      ctx.fillStyle = `hsla(${light.hue}, 82%, 83%, ${.36 + pulse * .53})`;
      ctx.beginPath();
      ctx.arc(x, y, light.radius * (.85 + pulse * .2), 0, Math.PI * 2);
      ctx.fill();
    }

    const groundFog = ctx.createLinearGradient(0, 690, 0, 900);
    groundFog.addColorStop(0, "rgb(132 131 133 / 0%)");
    groundFog.addColorStop(.48, "rgb(122 133 127 / 9%)");
    groundFog.addColorStop(1, "rgb(15 19 29 / 22%)");
    ctx.fillStyle = groundFog;
    ctx.fillRect(0, 670, 1440, 230);
  }

  function hash(x, y) {
    const value = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
    return value - Math.floor(value);
  }

  function isNearFeatures(x, y, radius) {
    return lanterns.some(item => Math.hypot(item.x - x, item.y - y) < radius) ||
      worldMushrooms.some(item => Math.hypot(item.x - x, item.y - y) < radius);
  }

  function buildWorld() {
    for (let gx = 0; gx < worldMap.width; gx += 190) {
      for (let gy = 90; gy < worldMap.height; gy += 205) {
        const seed = hash(gx, gy);
        const x = gx + 35 + hash(gx + 4, gy + 11) * 100;
        const y = gy + hash(gx + 19, gy + 7) * 80;
        const pathOffset = y - pathCenterY(x);
        if (isNearFeatures(x, y, 145)) continue;

        if (seed > .31) {
          const scale = .72 + hash(gx + 2, gy + 3) * .78;
          if (Math.abs(pathOffset) < walkableHalfWidth + 24 ||
              pathOffset > 0 && pathOffset < walkableHalfWidth + 315 * scale * 1.06 + 24) continue;
          forestTrees.push({ x, y, scale, hue: Math.floor(seed * 3), radius: 22 * scale });
          solidObstacles.push({ x, y: y - 10, radius: 22 * scale });
        } else if (seed < .1) {
          if (Math.abs(pathOffset) < 300) continue;
          const radius = 25 + hash(gx + 21, gy + 12) * 24;
          const rock = { x: x + 24, y: y - 12, radius };
          worldRocks.push(rock);
          solidObstacles.push(rock);
        }
      }
    }
    for (const mushroom of worldMushrooms) {
      solidObstacles.push({ x: mushroom.x, y: mushroom.y, radius: mushroom.radius });
    }
    for (const lantern of lanterns) {
      solidObstacles.push({ x: lantern.x, y: lantern.y + 12, radius: 13 });
    }
    for (const obstacle of solidObstacles) {
      const reach = obstacle.radius + maxActorRadius;
      const left = Math.floor((obstacle.x - reach) / 150);
      const right = Math.floor((obstacle.x + reach) / 150);
      const top = Math.floor((obstacle.y - reach) / 150);
      const bottom = Math.floor((obstacle.y + reach) / 150);
      for (let by = top; by <= bottom; by++) {
        for (let bx = left; bx <= right; bx++) {
          const key = `${bx}:${by}`;
          if (!obstacleBuckets.has(key)) obstacleBuckets.set(key, []);
          obstacleBuckets.get(key).push(obstacle);
        }
      }
    }
  }

  function isSafeRewardSite(x, y) {
    if (x < 100 || x > worldMap.width - 100 ||
        Math.abs(y - pathCenterY(x)) > walkableHalfWidth - 30) return false;
    if (gears.some(gear => Math.abs(x - gear.x) < gear.gateHalfWidth + 34)) return false;
    const nearby = obstacleBuckets.get(`${Math.floor(x / 150)}:${Math.floor(y / 150)}`) || [];
    return !nearby.some(obstacle =>
      Math.hypot(x - obstacle.x, y - obstacle.y) < obstacle.radius + 32
    );
  }

  function addDiamondTrail(id, positions) {
    const trail = { id, diamonds: [], color: "#77d9ff" };
    const values = [
      { color: "blue", points: 10, hue: 198 },
      { color: "violet", points: 20, hue: 278 },
      { color: "gold", points: 50, hue: 45 }
    ];
    for (const [index, position] of positions.entries()) {
      const [x, y] = position;
      if (!isSafeRewardSite(x, y)) continue;
      const value = index % 8 === 0 ? values[2] : index % 3 === 0 ? values[1] : values[0];
      const diamond = {
        id: `${id}-diamond-${index + 1}`,
        trailId: id,
        x,
        y,
        color: value.color,
        points: value.points,
        hue: value.hue,
        collected: false,
        collectedAt: 0
      };
      trail.diamonds.push(diamond);
      diamonds.push(diamond);
    }
    if (trail.diamonds.length) diamondTrails.push(trail);
  }

  function buildRewards() {
    const mainRoutes = [
      [360, 920], [1250, 1740], [2050, 2540], [2860, 3260],
      [3440, 3590], [3790, 4130], [4430, 4630]
    ];
    mainRoutes.forEach(([start, end], routeIndex) => {
      const positions = [];
      for (let x = start; x <= end; x += 112) {
        positions.push([x, pathCenterY(x) + Math.sin(x / 73) * 23]);
      }
      addDiamondTrail(`trail-main-${routeIndex + 1}`, positions);
    });

    gears.forEach((gear, index) => {
      [-1, 1].forEach((side, sideIndex) => {
        const positions = [];
        for (let step = 0; step < 6; step++) {
          const x = gear.x + side * (190 + step * 44);
          const curve = 96 + Math.sin((step / 5) * Math.PI) * 48;
          positions.push([x, pathCenterY(x) + side * curve]);
        }
        addDiamondTrail(`trail-gear-${index + 1}-${sideIndex + 1}`, positions);
      });
    });

    vineGates.forEach((gate, index) => {
      const positions = [];
      for (let step = 0; step < 5; step++) {
        const x = gate.x - 112 + step * 56;
        const side = Math.sign(gate.safeOffset);
        const curve = Math.abs(gate.safeOffset) - 25 + Math.sin(step * .85) * 17;
        positions.push([x, pathCenterY(x) + side * curve]);
      }
      addDiamondTrail(`trail-vine-${index + 1}`, positions);
    });

    const chestSites = [
      [1740, -218], [3160, 218], [4050, -220]
    ];
    chestSites.forEach(([x, offset], index) => {
      const y = pathCenterY(x) + offset;
      if (isSafeRewardSite(x, y)) {
        treasureChests.push({ id: `forest-chest-${index + 1}`, x, y, collected: false });
      }
    });

    const butterflySites = [[2380, 205], [3600, -205], [4480, 205]];
    butterflySites.forEach(([x, offset], index) => {
      const y = pathCenterY(x) + offset;
      if (isSafeRewardSite(x, y)) {
        goldenButterflies.push({
          id: `golden-butterfly-${index + 1}`,
          x, y, baseX: x, baseY: y, phase: index * 2.4, collected: false
        });
      }
    });

    const boosterSites = [
      { x: 2080, offset: -205, kind: "flash" },
      { x: 3570, offset: 205, kind: "stamina" },
      { x: 4070, offset: 195, kind: "flash" }
    ];
    boosterSites.forEach((site, index) => {
      const y = pathCenterY(site.x) + site.offset;
      if (isSafeRewardSite(site.x, y)) {
        temporaryBoosters.push({
          id: `forest-booster-${index + 1}`,
          x: site.x, y, kind: site.kind, collected: false
        });
      }
    });
  }

  function drawWorldGround() {
    const ground = ctx.createLinearGradient(0, 0, 0, worldMap.height);
    ground.addColorStop(0, "#111b24");
    ground.addColorStop(.5, "#19231f");
    ground.addColorStop(1, "#101820");
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, worldMap.width, worldMap.height);

    const moonGlow = ctx.createRadialGradient(2410, 990, 50, 2410, 990, 1350);
    moonGlow.addColorStop(0, "rgb(96 126 133 / 13%)");
    moonGlow.addColorStop(.48, "rgb(76 108 99 / 7%)");
    moonGlow.addColorStop(1, "rgb(56 84 80 / 0%)");
    ctx.fillStyle = moonGlow;
    ctx.fillRect(900, 0, 3000, 2600);

    for (let i = 0; i < 210; i++) {
      const x = (i * 593 + 163) % worldMap.width;
      const y = (i * 317 + 209) % worldMap.height;
      const shade = i % 2 ? "rgb(111 124 86 / 4%)" : "rgb(72 101 91 / 5%)";
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.ellipse(x, y, 24 + i % 5 * 9, 8 + i % 4 * 3, hash(i, y) * 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawWorldPath(time) {
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    for (let x = 0; x <= worldMap.width; x += 22) {
      const y = pathCenterY(x);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = "#10131a";
    ctx.lineWidth = 264;
    ctx.stroke();
    ctx.strokeStyle = "#25252b";
    ctx.lineWidth = 230;
    ctx.stroke();
    const pathLight = ctx.createLinearGradient(0, 0, worldMap.width, worldMap.height);
    pathLight.addColorStop(0, "rgb(106 94 87 / 18%)");
    pathLight.addColorStop(.5, "rgb(144 115 83 / 17%)");
    pathLight.addColorStop(1, "rgb(78 90 83 / 14%)");
    ctx.strokeStyle = pathLight;
    ctx.lineWidth = 208;
    ctx.stroke();

    for (let x = 55, i = 0; x < worldMap.width; x += 78, i++) {
      const side = i % 2 ? 1 : -1;
      const offset = side * (28 + hash(x, i) * 66);
      const y = pathCenterY(x) + offset;
      const rx = 24 + hash(i, x) * 20;
      const ry = 9 + hash(x + 7, i + 11) * 8;
      ctx.fillStyle = i % 3 ? "#35343a" : "#403b3b";
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, Math.sin(i * 3) * .15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgb(188 167 133 / 13%)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = "rgb(212 188 143 / 11%)";
      ctx.beginPath();
      ctx.ellipse(x - rx * .18, y - ry * .28, rx * .42, 1.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const gear of gears) drawWoodenBridge(gear, time);
  }

  function drawWoodenBridge(gear, time) {
    const { x } = gear;
    const y = pathCenterY(x);
    const tangent = Math.atan2(pathCenterY(x + 1) - pathCenterY(x - 1), 2);
    const deckWidth = 220;
    const open = isBridgePassable(gear);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tangent);
    const water = ctx.createLinearGradient(-28, 0, 28, 0);
    water.addColorStop(0, "#10212d");
    water.addColorStop(.5, "#286071");
    water.addColorStop(1, "#10212d");
    ctx.fillStyle = water;
    ctx.fillRect(-bridgeHalfLength - 28, -walkableHalfWidth, bridgeHalfLength * 2 + 56, walkableHalfWidth * 2);
    const waterGlow = ctx.createLinearGradient(0, -walkableHalfWidth, 0, walkableHalfWidth);
    waterGlow.addColorStop(0, "rgb(10 27 42 / 45%)");
    waterGlow.addColorStop(.5, "rgb(64 157 166 / 30%)");
    waterGlow.addColorStop(1, "rgb(10 27 42 / 45%)");
    ctx.fillStyle = waterGlow;
    ctx.fillRect(-bridgeHalfLength - 28, -walkableHalfWidth, bridgeHalfLength * 2 + 56, walkableHalfWidth * 2);
    ctx.strokeStyle = "rgb(145 223 218 / 35%)";
    ctx.lineWidth = 2;
    for (let ripple = -walkableHalfWidth + 26; ripple <= walkableHalfWidth - 26; ripple += 54) {
      ctx.beginPath();
      const drift = Math.sin(time * 1.4 + ripple * .05) * 24;
      ctx.moveTo(-bridgeHalfLength + drift, ripple);
      ctx.quadraticCurveTo(drift, ripple - 7, bridgeHalfLength + drift, ripple);
      ctx.stroke();
    }
    ctx.fillStyle = "rgb(0 0 0 / 42%)";
    ctx.fillRect(-bridgeHalfLength - 34, -walkableHalfWidth, 7, walkableHalfWidth * 2);
    ctx.fillRect(bridgeHalfLength + 27, -walkableHalfWidth, 7, walkableHalfWidth * 2);

    ctx.save();
    ctx.translate(-bridgeHalfLength, 0);
    ctx.rotate(gear.bridgeAngle);
    ctx.shadowColor = "rgb(0 0 0 / 62%)";
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 12;
    const wood = ctx.createLinearGradient(0, -deckWidth / 2, 0, deckWidth / 2);
    wood.addColorStop(0, "#b18a58");
    wood.addColorStop(.22, "#694936");
    wood.addColorStop(.52, "#916344");
    wood.addColorStop(.8, "#553c31");
    wood.addColorStop(1, "#bd9660");
    ctx.fillStyle = wood;
    ctx.fillRect(0, -deckWidth / 2, bridgeHalfLength * 2, deckWidth);
    ctx.shadowColor = "transparent";
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    for (let plank = 12; plank < bridgeHalfLength * 2; plank += 22) {
      ctx.fillStyle = ((plank + bridgeHalfLength) / 22) % 2
        ? "rgb(214 174 111 / 28%)" : "rgb(31 23 23 / 27%)";
      ctx.fillRect(plank, -deckWidth / 2 + 5, 3, deckWidth - 10);
      ctx.strokeStyle = "rgb(37 27 24 / 64%)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(plank + 9, -deckWidth / 2 + 13, 2, 0, Math.PI * 2);
      ctx.arc(plank + 9, deckWidth / 2 - 13, 2, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = "#392d29";
    ctx.lineWidth = 9;
    ctx.strokeRect(0, -deckWidth / 2, bridgeHalfLength * 2, deckWidth);
    ctx.strokeStyle = "rgb(235 202 142 / 72%)";
    ctx.lineWidth = 2;
    ctx.strokeRect(8, -deckWidth / 2 + 8,
      bridgeHalfLength * 2 - 16, deckWidth - 16);
    ctx.fillStyle = "#332a2a";
    for (const hingeX of [12, bridgeHalfLength * 2 - 12]) {
      for (const hingeY of [-deckWidth / 2 + 12, deckWidth / 2 - 12]) {
        ctx.beginPath();
        ctx.arc(hingeX, hingeY, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    for (const hingeSide of [-1, 1]) {
      ctx.fillStyle = "#60452e";
      ctx.beginPath();
      ctx.arc(-bridgeHalfLength, hingeSide * (deckWidth / 2 + 8), 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#d9b66f";
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    if (open) {
      ctx.strokeStyle = "rgb(139 255 185 / 78%)";
      ctx.lineWidth = 3;
      ctx.setLineDash([12, 12]);
      ctx.beginPath();
      ctx.moveTo(-bridgeHalfLength + 16, 0);
      ctx.lineTo(bridgeHalfLength - 16, 0);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  function drawAncientTree(item) {
    const { x, y, scale, hue } = item;
    const height = 315 * scale;
    const bark = hue === 0 ? "#1c2827" : hue === 1 ? "#211f30" : "#29232b";
    const trunk = ctx.createLinearGradient(x - 40 * scale, 0, x + 40 * scale, 0);
    trunk.addColorStop(0, "#0b1118");
    trunk.addColorStop(.46, bark);
    trunk.addColorStop(1, "#111720");

    ctx.fillStyle = "rgb(4 8 12 / 25%)";
    ctx.beginPath();
    ctx.ellipse(x, y, 67 * scale, 18 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = trunk;
    ctx.beginPath();
    ctx.moveTo(x - 26 * scale, y);
    ctx.quadraticCurveTo(x - 37 * scale, y - height * .38, x - 19 * scale, y - height);
    ctx.quadraticCurveTo(x + 2 * scale, y - height * 1.06, x + 17 * scale, y - height * .67);
    ctx.quadraticCurveTo(x + 34 * scale, y - height * .34, x + 28 * scale, y);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "rgb(126 112 92 / 20%)";
    ctx.lineWidth = 2 * scale;
    ctx.beginPath();
    ctx.moveTo(x - 5 * scale, y - 13 * scale);
    ctx.bezierCurveTo(x - 13 * scale, y - height * .37, x + 5 * scale, y - height * .64, x + 2 * scale, y - height * .9);
    ctx.stroke();

    ctx.strokeStyle = trunk;
    ctx.lineWidth = 11 * scale;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x - 3 * scale, y - height * .62);
    ctx.quadraticCurveTo(x - 78 * scale, y - height * .78, x - 100 * scale, y - height * .94);
    ctx.moveTo(x + 7 * scale, y - height * .7);
    ctx.quadraticCurveTo(x + 69 * scale, y - height * .79, x + 90 * scale, y - height);
    ctx.stroke();

    const canopy = ["#172a27", "#202336", "#2a2430"][hue];
    ctx.fillStyle = canopy;
    for (let i = 0; i < 7; i++) {
      const dx = (i - 3) * 36 * scale;
      const dy = -height + Math.abs(i - 3) * 18 * scale;
      ctx.beginPath();
      ctx.ellipse(x + dx, y + dy, (57 + i % 3 * 12) * scale, (39 + i % 2 * 10) * scale, dx * .001, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = "rgb(64 99 68 / 68%)";
    ctx.lineWidth = 2 * scale;
    ctx.beginPath();
    ctx.moveTo(x + 11 * scale, y - height * .84);
    ctx.bezierCurveTo(x + 26 * scale, y - height * .58, x - 15 * scale, y - height * .46, x + 9 * scale, y - height * .29);
    ctx.stroke();
    ctx.fillStyle = "#394e3d";
    ctx.beginPath();
    ctx.ellipse(x + 9 * scale, y - height * .45, 10 * scale, 4 * scale, .5, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawWorldRock(rock) {
    const { x, y, radius } = rock;
    ctx.fillStyle = "#20252a";
    ctx.beginPath();
    ctx.ellipse(x, y, radius * 1.2, radius * .75, -.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#36383a";
    ctx.beginPath();
    ctx.ellipse(x - radius * .2, y - radius * .25, radius * .7, radius * .5, -.18, Math.PI, Math.PI * 2);
    ctx.lineTo(x + radius * .75, y + radius * .1);
    ctx.quadraticCurveTo(x, y + radius * .45, x - radius * .85, y + radius * .05);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgb(183 170 142 / 16%)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - radius * .44, y - radius * .2);
    ctx.quadraticCurveTo(x - radius * .15, y - radius * .7, x + radius * .22, y - radius * .44);
    ctx.stroke();
  }

  function drawGear(gear, time) {
    const frozen = gear.frozenUntil > time || gear.safeUntilLeave;
    const { x, y, radius } = gear;
    const glowColor = frozen ? "rgba(161, 133, 226, ALPHA)" : "rgba(216, 167, 87, ALPHA)";
    glow(x, y, radius * 2.25, glowColor, frozen ? .28 : .13);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(gear.angle);

    const rootRadius = radius * .76;
    const traceTeeth = () => {
      ctx.beginPath();
      for (let point = 0; point < gear.teeth * 4; point++) {
        const step = point % 4;
        const r = step === 1 || step === 2 ? radius : rootRadius;
        const angle = point / (gear.teeth * 4) * Math.PI * 2;
        const px = Math.cos(angle) * r;
        const py = Math.sin(angle) * r;
        if (point === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    };
    ctx.save();
    ctx.translate(0, 8);
    traceTeeth();
    ctx.fillStyle = "#28232a";
    ctx.strokeStyle = "#171b24";
    ctx.lineWidth = 4;
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    traceTeeth();

    const metal = ctx.createLinearGradient(-radius, -radius, radius, radius);
    if (frozen) {
      metal.addColorStop(0, "#c8c0e8");
      metal.addColorStop(.42, "#68648e");
      metal.addColorStop(1, "#35384d");
      ctx.strokeStyle = "#d9d0ff";
    } else {
      metal.addColorStop(0, "#b88a4d");
      metal.addColorStop(.42, "#69533d");
      metal.addColorStop(1, "#302d32");
      ctx.strokeStyle = "#e0bd79";
    }
    ctx.fillStyle = metal;
    ctx.lineWidth = frozen ? 2.5 : 2;
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, radius * .68, 0, Math.PI * 2);
    ctx.strokeStyle = frozen ? "rgb(223 214 255 / 90%)" : "rgb(238 204 133 / 80%)";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = frozen ? "rgb(200 195 241 / 75%)" : "rgb(205 164 93 / 78%)";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    for (let spoke = 0; spoke < 6; spoke++) {
      const angle = spoke / 6 * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * radius * .24, Math.sin(angle) * radius * .24);
      ctx.lineTo(Math.cos(angle) * radius * .61, Math.sin(angle) * radius * .61);
      ctx.stroke();
    }
    ctx.fillStyle = "#171b24";
    ctx.beginPath();
    ctx.arc(0, 0, radius * .23, 0, Math.PI * 2);
    ctx.fill();
    const core = ctx.createRadialGradient(-4, -5, 1, 0, 0, radius * .22);
    core.addColorStop(0, frozen ? "#fff6ff" : "#fff3c1");
    core.addColorStop(.36, frozen ? "#b9a6ff" : "#f4ce79");
    core.addColorStop(1, frozen ? "#55497d" : "#745032");
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, radius * .19, 0, Math.PI * 2);
    ctx.fill();
    glow(x, y, radius * .72, glowColor, frozen ? .46 : .34);
    ctx.strokeStyle = frozen ? "#e5dcff" : "#f1d191";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, radius * .18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    if (frozen) {
      ctx.strokeStyle = "rgb(207 194 255 / 54%)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, radius + 9 + Math.sin(time * 3 + x) * 2, 0, Math.PI * 2);
      ctx.stroke();
      for (let shard = 0; shard < 4; shard++) {
        const angle = shard * Math.PI / 2 + Math.PI / 4;
        const sx = x + Math.cos(angle) * (radius + 8);
        const sy = y + Math.sin(angle) * (radius + 8);
        ctx.fillStyle = "#e7dfff";
        ctx.beginPath();
        ctx.moveTo(sx, sy - 5);
        ctx.lineTo(sx + 3, sy);
        ctx.lineTo(sx, sy + 5);
        ctx.lineTo(sx - 3, sy);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  function isBridgePassable(gear) {
    return (gear.frozenUntil > elapsed || gear.safeUntilLeave) && gear.bridgeAngle <= .06;
  }

  function isOnBridge(gear, x, y) {
    return Math.abs(x - gear.x) <= bridgeHalfLength + 18 &&
      Math.abs(y - pathCenterY(gear.x)) <= gear.gapHalfWidth - 18;
  }

  function isNodeWindowOpen(node, time) {
    const phase = ((time + node.phaseOffset) % node.cycle + node.cycle) % node.cycle;
    return phase < node.windowDuration;
  }

  function syncLevel2Geometry() {
    for (const gear of gears) gear.y = pathCenterY(gear.x);
    for (const node of pigmentNodes) {
      const gear = gears[node.gearIndex];
      if (activeLevel === 2) {
        const side = hero.x <= gear.x ? -1 : 1;
        node.x = gear.x + side * 270;
        node.y = pathCenterY(node.x) + node.side * 112;
      } else {
        node.x = gear.x - 220;
        node.y = pathCenterY(node.x) + node.side * 198;
      }
    }
  }

  function crystalPlatformPosition(platform, time) {
    const gear = gears[platform.gearIndex];
    if (platform.type === "wheel") {
      const angle = gear.angle + platform.phase;
      return {
        x: gear.x + Math.cos(angle) * platform.radius,
        y: pathCenterY(gear.x) + Math.sin(angle) * platform.radius,
        angle: angle + Math.PI / 2
      };
    }
    const phase = time * platform.speed + platform.phase;
    const vibration = Math.abs(Math.cos(phase)) < .16
      ? Math.sin(time * 78 + platform.phase) * 2.5 : 0;
    const moveX = platform.type === "horizontal" || platform.type === "diagonal"
      ? Math.sin(phase) * platform.moveX : 0;
    const moveY = platform.type === "vertical" || platform.type === "diagonal"
      ? Math.sin(phase) * platform.moveY : 0;
    return {
      x: platform.baseX + moveX + vibration,
      y: pathCenterY(platform.baseX + moveX) + platform.baseOffsetY + moveY,
      angle: platform.type === "horizontal" ? Math.sin(phase) * .055 : 0
    };
  }

  function updateCrystalPlatforms(time, delta) {
    for (const platform of crystalPlatforms) {
      platform.previousX = platform.x;
      platform.previousY = platform.y;
      const position = crystalPlatformPosition(platform, time);
      platform.x = position.x;
      platform.y = position.y;
      platform.angle = position.angle;
      if (!crystalJump && crystalPlatformId === platform.id) {
        hero.x += platform.x - platform.previousX;
        hero.y += platform.y - platform.previousY;
      }
      const speed = Math.hypot(platform.x - platform.previousX, platform.y - platform.previousY) /
        Math.max(delta, .001);
      if (platform.type !== "wheel" && speed > 8 && time - platform.lastParticleAt > .16) {
        platform.lastParticleAt = time;
        for (let particle = 0; particle < 2; particle++) {
          crystalParticles.push({
            x: platform.x + (particle ? -1 : 1) * (platform.width * .32),
            y: platform.y + (particle ? -1 : 1) * (platform.height * .25),
            vx: Math.sin(time * 3 + particle) * 15,
            vy: -16 - particle * 7,
            hue: platform.gearIndex % 2 ? 276 : 198,
            size: 2 + particle,
            life: .55,
            maxLife: .55
          });
        }
      }
    }
    if (crystalParticles.length > 180) crystalParticles.splice(0, crystalParticles.length - 180);
  }

  function updateCrystalParticles(delta) {
    for (const particle of crystalParticles) {
      particle.life -= delta;
      particle.x += particle.vx * delta;
      particle.y += particle.vy * delta;
      particle.vy += 18 * delta;
    }
    crystalParticles = crystalParticles.filter(particle => particle.life > 0);
  }

  function crystalPlatformContains(platform, x, y, radius) {
    const dx = x - platform.x;
    const dy = y - platform.y;
    const cosine = Math.cos(platform.angle);
    const sine = Math.sin(platform.angle);
    const localX = dx * cosine + dy * sine;
    const localY = -dx * sine + dy * cosine;
    return Math.abs(localX) <= platform.width / 2 + radius * .55 &&
      Math.abs(localY) <= platform.height / 2 + radius * .55;
  }

  function findCrystalPlatformAt(x, y, radius) {
    for (const platform of crystalPlatforms) {
      if (platform.type === "wheel" && !isBridgePassable(gears[platform.gearIndex])) continue;
      if (crystalPlatformContains(platform, x, y, radius)) return platform;
    }
    return null;
  }

  function isLevel2SurfaceAt(x, y, radius) {
    const challenge = crystalChallenges.find(item =>
      Math.abs(x - item.gear.x) <= item.gapHalfSpan
    );
    if (!challenge) return true;
    if (isBridgePassable(challenge.gear) && isOnBridge(challenge.gear, x, y, radius)) return true;
    return Boolean(findCrystalPlatformAt(x, y, radius));
  }

  function beginCrystalFall() {
    if (waterFall || activeLevel !== 2) return;
    waterFall = {
      x: hero.x,
      y: hero.y,
      startedAt: elapsed,
      respawnX: crystalRespawn.x,
      respawnY: crystalRespawn.y
    };
    crystalJump = null;
    crystalPlatformId = null;
    hero.path = [];
    hero.pathIndex = 0;
    updateMovementHud();
    showMessage("The crystal mist catches Elara · try the crossing again");
    playMagicalTone(300, 180, .42, "sine");
  }

  function updateCrystalSupport() {
    if (crystalJump || waterFall) return;
    const platform = findCrystalPlatformAt(hero.x, hero.y, 0);
    if (platform) {
      crystalPlatformId = platform.id;
      return;
    }
    if (isLevel2SurfaceAt(hero.x, hero.y, 0)) {
      crystalPlatformId = null;
      const insideChallengeGap = crystalChallenges.some(challenge =>
        Math.abs(hero.x - challenge.gear.x) <= challenge.gapHalfSpan
      );
      if (!insideChallengeGap) crystalRespawn = { x: hero.x, y: hero.y };
      return;
    }
    beginCrystalFall();
  }

  function jumpCrystalHero() {
    if (scene !== "game" || activeLevel !== 2 || crystalJump || waterFall) return;
    let targetX = hero.targetX;
    let targetY = hero.targetY;
    let dx = targetX - hero.x;
    let dy = targetY - hero.y;
    let distance = Math.hypot(dx, dy);
    const continueTarget = distance >= 24;
    if (distance < 24) {
      dx = hero.facing;
      dy = 0;
      distance = 1;
      targetX = hero.x + dx;
      targetY = hero.y;
    }
    const directionX = dx / distance;
    const directionY = dy / distance;
    const maxJumpDistance = 205;
    const duration = .76;
    let landing = null;
    let bestScore = Infinity;
    for (const platform of crystalPlatforms) {
      if (platform.type === "wheel") {
        const gear = gears[platform.gearIndex];
        if (!isBridgePassable(gear) ||
            (!gear.safeUntilLeave && gear.frozenUntil <= elapsed + duration + .4)) continue;
      }
      const position = crystalPlatformPosition(platform, elapsed + duration);
      const px = position.x;
      const py = position.y;
      const toX = px - hero.x;
      const toY = py - hero.y;
      const forward = toX * directionX + toY * directionY;
      const lateral = Math.abs(toX * directionY - toY * directionX);
      const range = Math.hypot(toX, toY);
      if (forward < 20 || range > maxJumpDistance || lateral > 112) continue;
      const score = Math.abs(px - targetX) + Math.abs(py - targetY) + lateral * .8;
      if (score < bestScore) {
        bestScore = score;
        landing = { x: px, y: py, platformId: platform.id };
      }
    }
    if (!landing) {
      const maxDistance = Math.min(maxJumpDistance, Math.max(28, distance));
      for (let step = maxDistance; step >= 24; step -= 8) {
        const x = hero.x + directionX * step;
        const y = hero.y + directionY * step;
        if (isLevel2SurfaceAt(x, y, 0)) {
          landing = { x, y, platformId: null };
          break;
        }
      }
    }
    if (!landing) {
      showMessage("No safe crystal landing in range · wait for the platform");
      return;
    }
    crystalJump = {
      startX: hero.x,
      startY: hero.y,
      endX: landing.x,
      endY: landing.y,
      platformId: landing.platformId,
      startedAt: elapsed,
      duration,
      height: 128,
      continueTarget
    };
    crystalPlatformId = null;
    hero.path = [];
    hero.pathIndex = 0;
    updateMovementHud();
    playMagicalTone(420, 690, .18, "sine", .35);
  }

  function drawCrossingGate(gear, time) {
    const frozen = isBridgePassable(gear);
    const centerY = pathCenterY(gear.x);
    const top = centerY - walkableHalfWidth + 12;
    const bottom = centerY + walkableHalfWidth - 12;
    ctx.save();
    for (const side of [-1, 1]) {
      const padX = gear.x + side * (bridgeHalfLength + 42);
      glow(padX, centerY, 52, "rgba(133, 225, 148, ALPHA)", .22);
      ctx.fillStyle = "rgb(64 113 76 / 75%)";
      ctx.beginPath();
      ctx.ellipse(padX, centerY, 42, 78, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgb(181 238 163 / 70%)";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.ellipse(padX, centerY, 34, 68, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.strokeStyle = frozen ? "rgb(115 255 176 / 84%)" : "rgb(242 103 104 / 82%)";
    ctx.lineWidth = frozen ? 3 : 6;
    ctx.shadowColor = frozen ? "#8affb1" : "#fc6a69";
    ctx.shadowBlur = frozen ? 18 : 13;
    ctx.beginPath();
    ctx.moveTo(gear.x, top);
    ctx.lineTo(gear.x, bottom);
    ctx.stroke();
    ctx.shadowBlur = 0;
    for (const y of [top, bottom]) {
      ctx.fillStyle = frozen ? "#b5ffd0" : "#f6ca7a";
      ctx.beginPath();
      ctx.arc(gear.x, y, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    if (frozen) {
      ctx.strokeStyle = "rgb(170 255 201 / 90%)";
      ctx.lineWidth = 3;
      for (const side of [-1, 1]) {
        const x = gear.x + side * (bridgeHalfLength - 26);
        for (let arrow = -1; arrow <= 1; arrow++) {
          ctx.beginPath();
          ctx.moveTo(x - side * 9, centerY + arrow * 30 - 8);
          ctx.lineTo(x, centerY + arrow * 30);
          ctx.lineTo(x - side * 9, centerY + arrow * 30 + 8);
          ctx.stroke();
        }
      }
    }
    glow(gear.x, centerY, frozen ? 58 : 34,
      frozen ? "rgba(110, 255, 182, ALPHA)" : "rgba(245, 102, 102, ALPHA)",
      frozen ? .28 : .13);
    ctx.restore();
  }

  function drawPigmentNode(node, time) {
    const gear = gears[node.gearIndex];
    const windowOpen = isNodeWindowOpen(node, time);
    const successful = node.successUntil > time || gear.frozenUntil > time || gear.safeUntilLeave;
    const error = node.errorUntil > time;
    const pulse = .76 + Math.sin(time * 4.2 + node.gearIndex) * .2;
    ctx.save();
    ctx.translate(node.x, node.y + Math.sin(time * 1.6 + node.gearIndex) * 3);
    ctx.strokeStyle = "rgb(80 139 83 / 78%)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-26, 13);
    ctx.bezierCurveTo(-8, -8, 8, 22, 28, -13);
    ctx.stroke();
    ctx.strokeStyle = "rgb(123 169 99 / 62%)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(-10, -5, 10, 4, -.48, 0, Math.PI * 2);
    ctx.ellipse(13, 7, 9, 3.5, .5, 0, Math.PI * 2);
    ctx.stroke();
    glow(0, 0, successful ? 74 : 52, error
      ? "rgba(255, 90, 104, ALPHA)"
      : successful ? "rgba(184, 255, 218, ALPHA)" : node.glow, (successful ? .48 : .25) * pulse);
    ctx.strokeStyle = successful ? "rgb(190 255 215 / 88%)" :
      error ? "rgb(255 122 131 / 88%)" : windowOpen ? node.accent : "rgb(203 199 214 / 46%)";
    ctx.lineWidth = windowOpen || successful ? 2.5 : 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, 20 + Math.sin(time * 2 + node.gearIndex) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.rotate(Math.PI / 4 + time * .24);
    const crystal = ctx.createLinearGradient(-9, -12, 9, 12);
    crystal.addColorStop(0, "#fff5d5");
    crystal.addColorStop(.38, error ? "#ff8c95" : node.accent);
    crystal.addColorStop(1, "#382d50");
    ctx.fillStyle = crystal;
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(9, -4);
    ctx.lineTo(7, 8);
    ctx.lineTo(0, 13);
    ctx.lineTo(-7, 8);
    ctx.lineTo(-9, -4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgb(255 247 224 / 78%)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  function drawStroboscopeNetwork(time) {
    ctx.save();
    ctx.lineCap = "round";
    for (let index = 0; index < pigmentNodes.length; index++) {
      const node = pigmentNodes[index];
      const gear = gears[node.gearIndex];
      ctx.strokeStyle = "rgb(49 99 68 / 52%)";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(node.x, node.y);
      ctx.bezierCurveTo(node.x + 38, node.y * .72 + gear.y * .28,
        gear.x - 72, node.y * .28 + gear.y * .72, gear.x, gear.y);
      ctx.stroke();
      ctx.strokeStyle = node.accent + "75";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(node.x, node.y);
      ctx.bezierCurveTo(node.x + 38, node.y * .72 + gear.y * .28,
        gear.x - 72, node.y * .28 + gear.y * .72, gear.x, gear.y);
      ctx.stroke();
      if (index < pigmentNodes.length - 1) {
        const next = pigmentNodes[index + 1];
        const middleX = (node.x + next.x) / 2;
        const middleY = (node.y + next.y) / 2;
        ctx.strokeStyle = "rgb(48 112 74 / 32%)";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(node.x, node.y);
        ctx.bezierCurveTo(middleX, node.y + 110, middleX, next.y - 110, next.x, next.y);
        ctx.stroke();
      }
      if (node.x > camera.x - 120 && node.x < camera.x + 1560 &&
          node.y > camera.y - 140 && node.y < camera.y + 1040) {
        drawPigmentNode(node, time);
      }
    }
    ctx.restore();
  }

  function drawPrism(prism, time) {
    if (prism.collected) {
      const progress = (time - prism.collectedAt) / .85;
      if (progress >= 0 && progress < 1) {
        ctx.save();
        ctx.globalAlpha = 1 - progress;
        glow(prism.x, prism.y - progress * 45, 50 * (1 - progress),
          `hsla(${prism.hue}, 90%, 72%, ALPHA)`, .34 * (1 - progress));
        ctx.strokeStyle = `hsla(${prism.hue}, 95%, 80%, ${.8 * (1 - progress)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(prism.x, prism.y - progress * 45, 10 + progress * 34, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      return;
    }
    const bob = Math.sin(time * 2.7 + prism.x) * 5;
    const color = `hsla(${prism.hue}, 88%, 70%, ALPHA)`;
    glow(prism.x, prism.y + bob, 42, color, .3);
    ctx.save();
    ctx.translate(prism.x, prism.y + bob);
    ctx.rotate(Math.sin(time * .8 + prism.x) * .13);
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(13, -5);
    ctx.lineTo(8, 16);
    ctx.lineTo(0, 21);
    ctx.lineTo(-8, 16);
    ctx.lineTo(-13, -5);
    ctx.closePath();
    const crystal = ctx.createLinearGradient(-13, -18, 12, 17);
    crystal.addColorStop(0, "#fff7da");
    crystal.addColorStop(.36, `hsl(${prism.hue}, 92%, 73%)`);
    crystal.addColorStop(.72, `hsl(${(prism.hue + 55) % 360}, 80%, 52%)`);
    crystal.addColorStop(1, "#392c5d");
    ctx.fillStyle = crystal;
    ctx.fill();
    ctx.strokeStyle = "rgb(255 249 228 / 85%)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = "rgb(255 255 255 / 54%)";
    ctx.beginPath();
    ctx.moveTo(-2, -13);
    ctx.lineTo(3, -5);
    ctx.lineTo(1, 8);
    ctx.lineTo(-5, -2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawTrialHazards(time) {
    for (const gate of vineGates) {
      const open = isVineGateOpen(gate, elapsed);
      const center = pathCenterY(gate.x);
      const laneY = center + gate.safeOffset;
      ctx.save();
      ctx.strokeStyle = open ? "rgb(123 216 160 / 48%)" : "rgb(95 145 87 / 75%)";
      ctx.lineWidth = open ? 5 : 8;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(gate.x, center - 225);
      ctx.bezierCurveTo(gate.x - 26, center - 100, gate.x + 24, center + 100, gate.x, center + 225);
      ctx.moveTo(gate.x - 8, center - 225);
      ctx.bezierCurveTo(gate.x + 33, center - 95, gate.x - 30, center + 100, gate.x + 7, center + 225);
      ctx.stroke();
      if (!open) {
        ctx.strokeStyle = "rgb(139 191 103 / 74%)";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(gate.x - 12, laneY - 94);
        ctx.bezierCurveTo(gate.x + 35, laneY - 38, gate.x - 30, laneY + 38, gate.x + 10, laneY + 94);
        ctx.stroke();
      }
      ctx.setLineDash([6, 8]);
      ctx.strokeStyle = "rgb(179 241 166 / 74%)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(gate.x - 98, laneY);
      ctx.lineTo(gate.x + 98, laneY);
      ctx.stroke();
      ctx.setLineDash([]);
      glow(gate.x, laneY, 42, "rgba(133, 225, 148, ALPHA)", .2 + Math.sin(time * 3 + gate.x) * .04);
      ctx.restore();
    }

    for (const current of currentZones) {
      const center = pathCenterY(current.x);
      const flow = Math.sin((elapsed + current.phaseOffset) * Math.PI * 2 / current.period);
      current.direction = flow >= 0 ? 1 : -1;
      const laneY = center + current.safeOffset;
      ctx.save();
      ctx.fillStyle = "rgba(60, 142, 167, .11)";
      ctx.fillRect(current.x - current.halfWidth, center - 236, current.halfWidth * 2, 472);
      ctx.strokeStyle = "rgba(103, 207, 220, .45)";
      ctx.lineWidth = 2;
      for (let row = -2; row <= 2; row++) {
        const y = center + row * 74 + Math.sin(time * 2 + row) * 5;
        ctx.beginPath();
        ctx.moveTo(current.x - current.halfWidth + 8, y);
        ctx.bezierCurveTo(current.x - 35, y - flow * 18, current.x + 35, y + flow * 18,
          current.x + current.halfWidth - 8, y);
        ctx.stroke();
      }
      const arrowX = current.x + Math.sin(time * 2.4) * 18;
      const arrowY = center + current.direction * (28 + Math.sin(time * 2) * 12);
      ctx.strokeStyle = "rgb(166 240 235 / 88%)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(arrowX, arrowY - current.direction * 17);
      ctx.lineTo(arrowX, arrowY + current.direction * 17);
      ctx.moveTo(arrowX - 7, arrowY + current.direction * 9);
      ctx.lineTo(arrowX, arrowY + current.direction * 17);
      ctx.lineTo(arrowX + 7, arrowY + current.direction * 9);
      ctx.stroke();
      ctx.setLineDash([5, 8]);
      ctx.strokeStyle = "rgb(175 237 176 / 76%)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(current.x - current.halfWidth + 12, laneY);
      ctx.lineTo(current.x + current.halfWidth - 12, laneY);
      ctx.stroke();
      ctx.setLineDash([]);
      glow(current.x, laneY, 36, "rgba(142, 226, 154, ALPHA)", .18);
      ctx.restore();
    }
  }

  function drawDiamondTrails() {
    ctx.save();
    for (const trail of diamondTrails) {
      ctx.strokeStyle = `hsla(${trail.diamonds[0].hue}, 88%, 70%, .23)`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      let drawing = false;
      for (let index = 0; index < trail.diamonds.length; index++) {
        const diamond = trail.diamonds[index];
        if (index && Math.hypot(
          diamond.x - trail.diamonds[index - 1].x,
          diamond.y - trail.diamonds[index - 1].y
        ) > 170) drawing = false;
        if (!drawing) {
          ctx.moveTo(diamond.x, diamond.y);
          drawing = true;
        } else {
          ctx.lineTo(diamond.x, diamond.y);
        }
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawDiamond(diamond, time) {
    if (diamond.collected) {
      const progress = (time - diamond.collectedAt) / .55;
      if (progress < 0 || progress >= 1) return;
      ctx.save();
      ctx.globalAlpha = 1 - progress;
      glow(diamond.x, diamond.y - progress * 26, 28 * (1 - progress),
        `hsla(${diamond.hue}, 95%, 72%, ALPHA)`, .32 * (1 - progress));
      ctx.restore();
      return;
    }
    const bob = Math.sin(time * 3.2 + diamond.x * .02) * 4;
    glow(diamond.x, diamond.y + bob, 27,
      `hsla(${diamond.hue}, 94%, 68%, ALPHA)`, .2);
    ctx.save();
    ctx.translate(diamond.x, diamond.y + bob);
    ctx.rotate(Math.PI / 4 + Math.sin(time * 1.5 + diamond.x) * .08);
    ctx.fillStyle = `hsl(${diamond.hue}, 94%, 74%)`;
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(7, -2);
    ctx.lineTo(5, 6);
    ctx.lineTo(0, 9);
    ctx.lineTo(-5, 6);
    ctx.lineTo(-7, -2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgb(255 255 255 / 84%)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  function drawTreasureChest(chest, time) {
    if (chest.collected) return;
    const bob = Math.sin(time * 2 + chest.x) * 2;
    glow(chest.x, chest.y - 5 + bob, 38, "rgba(255, 202, 91, ALPHA)", .24);
    ctx.save();
    ctx.translate(chest.x, chest.y + bob);
    ctx.fillStyle = "#513321";
    ctx.fillRect(-14, -3, 28, 16);
    ctx.fillStyle = "#a76b37";
    ctx.fillRect(-14, -5, 28, 7);
    ctx.fillStyle = "#e0b75f";
    ctx.fillRect(-3, -4, 6, 14);
    ctx.strokeStyle = "rgb(255 226 153 / 78%)";
    ctx.lineWidth = 1;
    ctx.strokeRect(-14, -5, 28, 18);
    ctx.restore();
  }

  function drawGoldenButterfly(butterfly, time) {
    if (butterfly.collected) return;
    const flutter = Math.sin(time * 13 + butterfly.phase) * 7;
    glow(butterfly.x, butterfly.y, 36, "rgba(255, 218, 111, ALPHA)", .25);
    ctx.save();
    ctx.translate(butterfly.x, butterfly.y);
    ctx.fillStyle = "#ffe69b";
    ctx.beginPath();
    ctx.ellipse(-5, -2, 6, 4 + flutter * .35, -.45, 0, Math.PI * 2);
    ctx.ellipse(5, -2, 6, 4 - flutter * .35, .45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBooster(booster, time) {
    if (booster.collected) return;
    const hue = booster.kind === "flash" ? 276 : 145;
    const bob = Math.sin(time * 2.8 + booster.x) * 4;
    glow(booster.x, booster.y + bob, 33, `hsla(${hue}, 90%, 70%, ALPHA)`, .27);
    ctx.fillStyle = `hsl(${hue}, 85%, 73%)`;
    ctx.beginPath();
    ctx.arc(booster.x, booster.y + bob, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#18202a";
    ctx.font = "700 9px 'DM Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(booster.kind === "flash" ? "F" : "+", booster.x, booster.y + bob);
  }

  function drawPrismEffects() {
    for (const particle of prismEffects) {
      if (particle.life <= 0) continue;
      const alpha = particle.life / particle.maxLife;
      ctx.fillStyle = `hsla(${particle.hue}, 95%, 78%, ${alpha})`;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size * alpha, 0, Math.PI * 2);
      ctx.fill();
      if (particle.size > 2.5) {
        glow(particle.x, particle.y, 13 * alpha,
          `hsla(${particle.hue}, 95%, 75%, ALPHA)`, .2 * alpha);
      }
    }
  }

  function drawCheckpoint(checkpoint, time) {
    const active = !checkpoint.reached;
    const pulse = .6 + Math.sin(time * 2.2 + checkpoint.x) * .2;
    glow(checkpoint.x, checkpoint.y, active ? 55 : 36,
      active ? "rgba(211, 176, 113, ALPHA)" : "rgba(117, 207, 165, ALPHA)",
      (active ? .12 : .18) * pulse);
    ctx.strokeStyle = active ? "rgb(223 191 132 / 50%)" : "rgb(151 235 191 / 65%)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(checkpoint.x, checkpoint.y, active ? 25 : 19, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = active ? "#b8945f" : "#7bd6a7";
    ctx.beginPath();
    ctx.arc(checkpoint.x, checkpoint.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawMoonGate(time) {
    const glowStrength = gateReached ? .34 : .16;
    glow(moonGate.x, moonGate.y - 54, 118, "rgba(227, 194, 128, ALPHA)", glowStrength);
    ctx.save();
    ctx.strokeStyle = gateReached ? "#e9d39b" : "#877452";
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(moonGate.x - 72, moonGate.y + 42);
    ctx.lineTo(moonGate.x - 72, moonGate.y - 35);
    ctx.quadraticCurveTo(moonGate.x, moonGate.y - 137, moonGate.x + 72, moonGate.y - 35);
    ctx.lineTo(moonGate.x + 72, moonGate.y + 42);
    ctx.stroke();
    ctx.strokeStyle = gateReached ? "rgb(255 235 180 / 78%)" : "rgb(189 157 100 / 42%)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(moonGate.x - 52, moonGate.y + 32);
    ctx.lineTo(moonGate.x - 52, moonGate.y - 31);
    ctx.quadraticCurveTo(moonGate.x, moonGate.y - 102, moonGate.x + 52, moonGate.y - 31);
    ctx.lineTo(moonGate.x + 52, moonGate.y + 32);
    ctx.stroke();
    for (let rune = 0; rune < 3; rune++) {
      const runeY = moonGate.y - 39 - rune * 21;
      ctx.fillStyle = `rgba(242, 216, 163, ${.42 + Math.sin(time * 2 + rune) * .18})`;
      ctx.beginPath();
      ctx.arc(moonGate.x, runeY, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawRewardBurst(time) {
    if (rewardBurstUntil <= time) return;
    const remaining = rewardBurstUntil - time;
    const progress = 1 - remaining / 2.8;
    const radius = 70 + progress * 230;
    ctx.save();
    ctx.globalAlpha = Math.min(1, remaining);
    ctx.strokeStyle = "rgb(214 174 255 / 76%)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(hero.x, hero.y, radius, 0, Math.PI * 2);
    ctx.stroke();
    for (let shard = 0; shard < 12; shard++) {
      const angle = shard * Math.PI / 6 + time * .7;
      const distance = radius * (.65 + (shard % 3) * .1);
      const x = hero.x + Math.cos(angle) * distance;
      const y = hero.y + Math.sin(angle) * distance;
      glow(x, y, 22, "rgba(203, 151, 255, ALPHA)", .3);
      ctx.fillStyle = shard % 2 ? "#e9c8ff" : "#fff0bc";
      ctx.beginPath();
      ctx.arc(x, y, 2.5 + shard % 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawFlashBurst(time) {
    if (!flashBurst) return;
    const progress = (time - flashBurst.startedAt) / 1.15;
    if (progress < 0 || progress >= 1) {
      if (progress >= 1) flashBurst = null;
      return;
    }
    const { x, y } = flashBurst;
    const fade = 1 - progress;
    const radius = 30 + progress * flashRange;
    glow(x, y, 135 * fade + 20, "rgba(255, 207, 123, ALPHA)", .38 * fade);
    glow(x, y, 100 * fade + 15, "rgba(172, 124, 238, ALPHA)", .31 * fade);

    for (let ring = 0; ring < 3; ring++) {
      const ringProgress = Math.max(0, progress - ring * .1);
      const ringRadius = 24 + ringProgress * flashRange;
      ctx.globalAlpha = Math.max(0, 1 - ringProgress);
      ctx.strokeStyle = ring % 2 ? "#c5a4f3" : "#f2cd84";
      ctx.lineWidth = ring === 0 ? 3 : 1.5;
      ctx.beginPath();
      ctx.arc(x, y, ringRadius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = fade;
    for (let spark = 0; spark < 24; spark++) {
      const angle = spark * 2.399 + progress * (spark % 2 ? -1 : 1);
      const distance = radius * (.42 + (spark % 5) * .1);
      const sx = x + Math.cos(angle) * distance;
      const sy = y + Math.sin(angle) * distance;
      const size = 2 + (spark % 3);
      ctx.fillStyle = spark % 2 ? "#ead7ff" : "#ffe5a0";
      ctx.beginPath();
      ctx.arc(sx, sy, size * fade, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawOwl(x, y, time) {
    ctx.save();
    ctx.translate(x, y + Math.sin(time * 1.1 + x) * 2);
    ctx.strokeStyle = "#493c34";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-42, 18);
    ctx.lineTo(42, 18);
    ctx.stroke();
    ctx.fillStyle = "#e7e1d3";
    ctx.beginPath();
    ctx.moveTo(-17, -8);
    ctx.lineTo(-24, -31);
    ctx.lineTo(-7, -21);
    ctx.quadraticCurveTo(0, -26, 7, -21);
    ctx.lineTo(24, -31);
    ctx.lineTo(17, -8);
    ctx.ellipse(0, 0, 22, 27, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#c6c2bb";
    ctx.beginPath();
    ctx.ellipse(-16, 7, 9, 18, -.35, 0, Math.PI * 2);
    ctx.ellipse(16, 7, 9, 18, .35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#d2aa57";
    ctx.beginPath();
    ctx.arc(-8, -5, 8, 0, Math.PI * 2);
    ctx.arc(8, -5, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#14151b";
    ctx.beginPath();
    ctx.arc(-8, -5, 3.4, 0, Math.PI * 2);
    ctx.arc(8, -5, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#c98e52";
    ctx.beginPath();
    ctx.moveTo(-3, 5);
    ctx.lineTo(3, 5);
    ctx.lineTo(0, 11);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#bd985d";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-7, 24);
    ctx.lineTo(-7, 29);
    ctx.moveTo(7, 24);
    ctx.lineTo(7, 29);
    ctx.stroke();
    ctx.restore();
  }

  function drawWorldFireflies(time) {
    for (const light of fireflies) {
      const x = light.x + Math.sin(time * light.speed + light.phase) * 11;
      const y = light.y + Math.cos(time * light.speed * .72 + light.phase) * 15;
      if (x < camera.x - 35 || x > camera.x + 1475 || y < camera.y - 35 || y > camera.y + 935) continue;
      const pulse = .68 + Math.sin(time * 2 + light.phase) * .28;
      const bonus = fireflyGlowUntil > time ? .16 : 0;
      if (light.radius > 1.7 || bonus) {
        glow(x, y, 24 + light.radius * 5, `hsla(${light.hue}, 77%, 69%, ALPHA)`, (.12 + bonus) * pulse);
      }
      ctx.fillStyle = `hsla(${light.hue}, 82%, 83%, ${.36 + pulse * .53})`;
      ctx.beginPath();
      ctx.arc(x, y, light.radius * (.85 + pulse * .2), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawCrystalKingdomBackdrop(time) {
    const parallaxX = camera.x * .16;
    const parallaxY = camera.y * .08;
    const cavern = ctx.createLinearGradient(0, 0, 0, 900);
    cavern.addColorStop(0, "#070b19");
    cavern.addColorStop(.48, "#11152a");
    cavern.addColorStop(1, "#101321");
    ctx.fillStyle = cavern;
    ctx.fillRect(0, 0, 1440, 900);

    ctx.save();
    ctx.translate(-parallaxX, -parallaxY);
    const visibleLeft = parallaxX;
    const visibleTop = parallaxY;
    const depthGlow = ctx.createRadialGradient(
      visibleLeft + 720, visibleTop + 590, 40,
      visibleLeft + 720, visibleTop + 590, 820
    );
    depthGlow.addColorStop(0, "rgb(65 79 150 / 20%)");
    depthGlow.addColorStop(.62, "rgb(50 42 110 / 10%)");
    depthGlow.addColorStop(1, "rgb(26 20 57 / 0%)");
    ctx.fillStyle = depthGlow;
    ctx.fillRect(visibleLeft, visibleTop, 1440, 900);

    for (let x = Math.floor(visibleLeft / 205) * 205 - 205; x < visibleLeft + 1645; x += 205) {
      const length = 75 + hash(x, 19) * 205;
      const tip = 12 + hash(x, 31) * 30;
      ctx.fillStyle = hash(x, 7) > .5 ? "rgb(30 34 65 / 82%)" : "rgb(38 32 73 / 76%)";
      ctx.beginPath();
      ctx.moveTo(x, visibleTop);
      ctx.lineTo(x + 24 + hash(x, 4) * 38, visibleTop + length - tip);
      ctx.lineTo(x + 38 + hash(x, 9) * 52, visibleTop + length);
      ctx.lineTo(x + 78 + hash(x, 15) * 36, visibleTop);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgb(123 128 199 / 15%)";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    for (let palaceX = 960; palaceX < worldMap.width; palaceX += 1880) {
      const baseY = visibleTop + 445;
      const scale = palaceX === 960 ? 1.08 : .78;
      ctx.save();
      ctx.translate(palaceX, baseY);
      ctx.scale(scale, scale);
      glow(0, -180, 320, "rgba(102, 117, 255, ALPHA)", .22);
      ctx.fillStyle = "rgb(39 46 86 / 96%)";
      ctx.beginPath();
      ctx.moveTo(-225, 0);
      ctx.lineTo(-205, -178);
      ctx.lineTo(-145, -135);
      ctx.lineTo(-110, -265);
      ctx.lineTo(-60, -192);
      ctx.lineTo(0, -335);
      ctx.lineTo(57, -196);
      ctx.lineTo(120, -270);
      ctx.lineTo(153, -143);
      ctx.lineTo(212, -190);
      ctx.lineTo(234, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgb(173 187 255 / 54%)";
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.fillStyle = "rgb(94 109 183 / 88%)";
      for (const towerX of [-166, -82, 0, 86, 169]) {
        ctx.fillRect(towerX - 18, -166, 36, 166);
        ctx.beginPath();
        ctx.moveTo(towerX - 31, -165);
        ctx.lineTo(towerX, -222 - hash(towerX, palaceX) * 48);
        ctx.lineTo(towerX + 31, -165);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = "rgb(153 231 255 / 80%)";
      for (const windowX of [-125, -55, 17, 91, 145]) {
        ctx.fillRect(windowX, -104, 7, 24);
      }
      ctx.restore();
    }

    for (let i = 0; i < 54; i++) {
      const x = visibleLeft + (i * 193 + 61) % 1440;
      const y = visibleTop + (i * 137 + 43) % 790;
      const pulse = .38 + (Math.sin(time * 1.4 + i * 1.7) + 1) * .22;
      ctx.fillStyle = `rgba(174, 193, 255, ${pulse})`;
      ctx.beginPath();
      ctx.arc(x, y, i % 7 === 0 ? 1.8 : 1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawCrystalFormation(x, y, height, width, hue, phase, side, time) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, side);
    const pulse = .82 + Math.sin(time * 1.25 + phase) * .12;
    glow(0, -height * .43, height * .8, hue === 0
      ? "rgba(68, 151, 255, ALPHA)" : "rgba(173, 92, 255, ALPHA)", .19 * pulse);
    for (let shard = 0; shard < 3; shard++) {
      const shardHeight = height * (shard === 1 ? 1 : .66 + hash(phase, shard) * .2);
      const shardWidth = width * (shard === 1 ? .48 : .34);
      const offsetX = (shard - 1) * width * .27;
      const lean = (shard - 1) * width * .12;
      const facet = ctx.createLinearGradient(offsetX - shardWidth, -shardHeight * .5,
        offsetX + shardWidth, 0);
      facet.addColorStop(0, hue === 0 ? "#122b6a" : "#35125f");
      facet.addColorStop(.28, hue === 0 ? "#3479d2" : "#8e42c8");
      facet.addColorStop(.52, hue === 0 ? "#a7eaff" : "#edc2ff");
      facet.addColorStop(.72, hue === 0 ? "#3154a0" : "#552483");
      facet.addColorStop(1, "#11152b");
      ctx.fillStyle = facet;
      ctx.beginPath();
      ctx.moveTo(offsetX - shardWidth, 0);
      ctx.lineTo(offsetX + lean * .35, -shardHeight * .78);
      ctx.lineTo(offsetX + lean, -shardHeight);
      ctx.lineTo(offsetX + shardWidth * .42 + lean, -shardHeight * .68);
      ctx.lineTo(offsetX + shardWidth, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgb(207 231 255 / 53%)";
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.strokeStyle = hue === 0 ? "rgb(189 234 255 / 62%)" : "rgb(240 197 255 / 58%)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(offsetX + lean, -shardHeight * .94);
      ctx.lineTo(offsetX + lean * .25, -shardHeight * .12);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawCrystalRuin(x, y, side, time) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, side);
    const stone = ctx.createLinearGradient(-94, -180, 98, 0);
    stone.addColorStop(0, "#30344c");
    stone.addColorStop(.5, "#55526d");
    stone.addColorStop(1, "#22283c");
    ctx.fillStyle = stone;
    ctx.fillRect(-94, -24, 42, 206);
    ctx.fillRect(52, -24, 42, 206);
    ctx.fillRect(-118, -44, 190, 25);
    ctx.fillRect(-106, 49, 166, 16);
    ctx.fillRect(-94, 139, 188, 19);
    ctx.fillStyle = "rgb(166 179 221 / 20%)";
    for (const blockY of [-1, 70, 159]) {
      ctx.fillRect(-94, blockY, 42, 4);
      ctx.fillRect(52, blockY, 42, 4);
    }
    ctx.strokeStyle = "rgb(158 148 218 / 62%)";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(-1, -24, 72, Math.PI, 0);
    ctx.stroke();
    ctx.strokeStyle = `rgba(120, 209, 255, ${.28 + Math.sin(time * 1.2 + x) * .12})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-75, 96);
    ctx.lineTo(-61, 76);
    ctx.lineTo(-68, 56);
    ctx.moveTo(67, 117);
    ctx.lineTo(58, 90);
    ctx.lineTo(72, 76);
    ctx.stroke();
    ctx.restore();
  }

  function drawCrystalWaterfall(x, y, direction, time) {
    const drift = Math.sin(time * 1.3 + x) * 4;
    ctx.save();
    ctx.translate(x, y);
    glow(0, direction * 115, 145, "rgba(74, 184, 255, ALPHA)", .25);
    const water = ctx.createLinearGradient(-38, 0, 40, 0);
    water.addColorStop(0, "rgba(66, 131, 233, .04)");
    water.addColorStop(.45, "rgba(139, 218, 255, .76)");
    water.addColorStop(1, "rgba(119, 111, 255, .08)");
    ctx.fillStyle = water;
    ctx.beginPath();
    ctx.moveTo(-45, 0);
    ctx.bezierCurveTo(-28, direction * 92, -54 + drift, direction * 192, -23, direction * 262);
    ctx.lineTo(35, direction * 262);
    ctx.bezierCurveTo(48 + drift, direction * 173, 20, direction * 80, 46, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(197, 237, 255, .58)";
    ctx.lineWidth = 2;
    for (let stream = -22; stream <= 22; stream += 11) {
      const offset = (time * (36 + Math.abs(stream)) + x + stream * 8) % 68;
      ctx.beginPath();
      ctx.moveTo(stream, direction * offset);
      ctx.lineTo(stream + Math.sin(time * 2 + stream) * 3, direction * Math.min(262, offset + 43));
      ctx.stroke();
    }
    ctx.fillStyle = "rgb(112 171 237 / 31%)";
    ctx.beginPath();
    ctx.ellipse(0, direction * 267, 100, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawCrystalPlant(x, y, time, variant) {
    ctx.save();
    ctx.translate(x, y);
    const hue = variant % 2 ? 145 : 276;
    glow(0, -18, 54, variant % 2
      ? "rgba(54, 247, 171, ALPHA)" : "rgba(192, 97, 255, ALPHA)", .18);
    for (let leaf = 0; leaf < 5; leaf++) {
      const angle = -Math.PI * .83 + leaf * .42;
      const length = 22 + (leaf % 3) * 7;
      ctx.fillStyle = `hsla(${hue + leaf * 9}, 72%, ${46 + leaf * 3}%, .86)`;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(Math.cos(angle) * length * .35 - 8,
        -length * .6, Math.cos(angle) * length, -length);
      ctx.quadraticCurveTo(Math.cos(angle) * length * .55 + 7,
        -length * .35, 0, 0);
      ctx.fill();
    }
    ctx.fillStyle = variant % 2 ? "#b9ffe1" : "#f2d5ff";
    ctx.beginPath();
    ctx.arc(Math.sin(time * 2 + x) * 2, -24, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawCrystalLantern(x, y, time) {
    const pulse = .72 + Math.sin(time * 2 + x) * .2;
    glow(x, y - 54, 64, "rgba(123, 194, 255, ALPHA)", .25 * pulse);
    ctx.strokeStyle = "rgb(110 126 165 / 88%)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, y + 3);
    ctx.lineTo(x, y - 49);
    ctx.stroke();
    ctx.fillStyle = "#525978";
    ctx.fillRect(x - 11, y - 53, 22, 7);
    ctx.fillStyle = `rgba(165, 230, 255, ${.68 + pulse * .25})`;
    ctx.beginPath();
    ctx.moveTo(x, y - 76);
    ctx.lineTo(x + 10, y - 61);
    ctx.lineTo(x, y - 49);
    ctx.lineTo(x - 10, y - 61);
    ctx.closePath();
    ctx.fill();
  }

  function drawCrystalPath(time) {
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    for (let x = 0; x <= worldMap.width; x += 20) {
      const y = pathCenterY(x);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = "rgb(10 13 27 / 95%)";
    ctx.lineWidth = 208;
    ctx.stroke();
    ctx.strokeStyle = "#292b43";
    ctx.lineWidth = 180;
    ctx.stroke();
    const stone = ctx.createLinearGradient(0, 0, worldMap.width, worldMap.height);
    stone.addColorStop(0, "#354365");
    stone.addColorStop(.48, "#596786");
    stone.addColorStop(1, "#34415f");
    ctx.strokeStyle = stone;
    ctx.lineWidth = 156;
    ctx.stroke();
    ctx.strokeStyle = "rgb(145 184 230 / 24%)";
    ctx.lineWidth = 3;
    ctx.stroke();
    for (let x = 28, index = 0; x < worldMap.width; x += 64, index++) {
      const centerY = pathCenterY(x);
      const side = index % 2 ? -1 : 1;
      const y = centerY + side * (64 + hash(x, 4) * 72);
      const width = 24 + hash(x, 10) * 28;
      ctx.fillStyle = index % 3 ? "rgb(118 132 174 / 26%)" : "rgb(181 197 237 / 30%)";
      ctx.beginPath();
      ctx.moveTo(x - width, y - 9);
      ctx.lineTo(x - width * .68, y - 19);
      ctx.lineTo(x + width * .72, y - 16);
      ctx.lineTo(x + width, y - 2);
      ctx.lineTo(x + width * .55, y + 12);
      ctx.lineTo(x - width * .72, y + 10);
      ctx.closePath();
      ctx.fill();
    }
    for (let x = 0; x < worldMap.width; x += 180) {
      const y = pathCenterY(x);
      glow(x, y, 150, "rgba(76, 158, 255, ALPHA)", .025);
    }
  }

  function drawCrystalGap(challenge) {
    const gear = challenge.gear;
    const centerY = pathCenterY(gear.x);
    const voidFill = ctx.createLinearGradient(0, centerY - 175, 0, centerY + 175);
    voidFill.addColorStop(0, "rgba(8, 12, 31, .96)");
    voidFill.addColorStop(.46, "rgba(18, 19, 47, .98)");
    voidFill.addColorStop(1, "rgba(6, 10, 25, .98)");
    ctx.fillStyle = voidFill;
    ctx.fillRect(gear.x - challenge.gapHalfSpan, centerY - 175,
      challenge.gapHalfSpan * 2, 350);
    ctx.strokeStyle = "rgba(128, 120, 209, .7)";
    ctx.lineWidth = 3;
    for (const edge of [-1, 1]) {
      const x = gear.x + edge * challenge.gapHalfSpan;
      ctx.beginPath();
      ctx.moveTo(x, centerY - 132);
      ctx.lineTo(x, centerY + 132);
      ctx.stroke();
      for (let shard = -1; shard <= 1; shard++) {
        ctx.fillStyle = "rgba(124, 174, 255, .76)";
        ctx.beginPath();
        ctx.moveTo(x, centerY + shard * 54 - 11);
        ctx.lineTo(x + edge * 13, centerY + shard * 54);
        ctx.lineTo(x, centerY + shard * 54 + 11);
        ctx.closePath();
        ctx.fill();
      }
    }
    glow(gear.x, centerY, 190, "rgba(99, 85, 206, ALPHA)", .12);
  }

  function drawCrystalWheelBridge(gear, time) {
    const passable = isBridgePassable(gear);
    ctx.save();
    ctx.translate(gear.x, pathCenterY(gear.x));
    ctx.rotate(gear.bridgeAngle);
    const plate = ctx.createLinearGradient(0, -42, 0, 42);
    plate.addColorStop(0, passable ? "#e5f7ff" : "#4c4a78");
    plate.addColorStop(.25, passable ? "#81dbff" : "#282e55");
    plate.addColorStop(.6, passable ? "#7379df" : "#1c2445");
    plate.addColorStop(1, passable ? "#d4c2ff" : "#44406f");
    ctx.globalAlpha = passable ? 1 : .68;
    ctx.shadowColor = passable ? "#93e7ff" : "#7f76db";
    ctx.shadowBlur = passable ? 24 : 10;
    ctx.fillStyle = plate;
    ctx.beginPath();
    ctx.moveTo(-bridgeHalfLength - 18, -38);
    ctx.lineTo(bridgeHalfLength + 18, -38);
    ctx.lineTo(bridgeHalfLength + 32, -20);
    ctx.lineTo(bridgeHalfLength + 32, 20);
    ctx.lineTo(bridgeHalfLength + 18, 38);
    ctx.lineTo(-bridgeHalfLength - 18, 38);
    ctx.lineTo(-bridgeHalfLength - 32, 20);
    ctx.lineTo(-bridgeHalfLength - 32, -20);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = passable ? "rgba(224, 249, 255, .98)" : "rgba(155, 151, 221, .72)";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = passable ? "rgba(227, 250, 255, .8)" : "rgba(131, 147, 214, .42)";
    ctx.lineWidth = 2;
    for (let seam = -2; seam <= 2; seam++) {
      ctx.beginPath();
      ctx.moveTo(seam * 48, -30);
      ctx.lineTo(seam * 48, 30);
      ctx.stroke();
    }
    ctx.restore();
    if (passable) {
      glow(gear.x, pathCenterY(gear.x), 175,
        "rgba(98, 216, 255, ALPHA)", .17 + Math.sin(time * 4) * .035);
    }
  }

  function drawCrystalWheel(gear, time) {
    const held = gear.frozenUntil > time || gear.safeUntilLeave;
    const centerY = pathCenterY(gear.x);
    const radius = 145;
    ctx.save();
    ctx.translate(gear.x, centerY);
    ctx.rotate(gear.angle);
    glow(0, 0, radius * 1.7, held
      ? "rgba(127, 222, 255, ALPHA)" : "rgba(151, 104, 255, ALPHA)",
    held ? .28 : .18);
    for (const ring of [radius, radius - 18]) {
      ctx.strokeStyle = held ? "rgba(199, 245, 255, .9)" : "rgba(172, 142, 255, .7)";
      ctx.lineWidth = ring === radius ? 4 : 2;
      ctx.beginPath();
      ctx.arc(0, 0, ring + Math.sin(time * 2 + gear.x) * (ring === radius ? 2 : 0), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = held ? "rgba(133, 234, 255, .9)" : "rgba(164, 125, 255, .75)";
    ctx.lineWidth = 5;
    for (let spoke = 0; spoke < 8; spoke++) {
      const angle = spoke * Math.PI / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * 55, Math.sin(angle) * 55);
      ctx.lineTo(Math.cos(angle) * (radius - 8), Math.sin(angle) * (radius - 8));
      ctx.stroke();
      ctx.fillStyle = spoke % 2 ? "#b1a2ff" : "#b4f1ff";
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * (radius - 13), Math.sin(angle) * (radius - 13));
      ctx.lineTo(Math.cos(angle + .08) * (radius + 8), Math.sin(angle + .08) * (radius + 8));
      ctx.lineTo(Math.cos(angle + .17) * (radius - 13), Math.sin(angle + .17) * (radius - 13));
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    drawCrystalWheelBridge(gear, time);
    drawGear(gear, time);
  }

  function drawCrystalPlatform(platform, time) {
    const gear = gears[platform.gearIndex];
    const available = platform.type !== "wheel" || isBridgePassable(gear);
    const playerOnPlatform = crystalPlatformId === platform.id;
    const pulse = .76 + Math.sin(time * 3 + platform.phase) * .12;
    const color = platform.type === "wheel"
      ? available ? "#b5f2ff" : "#a48dff"
      : playerOnPlatform ? "#c8f5ff" : "#9ed5ff";
    ctx.save();
    ctx.translate(platform.x, platform.y);
    ctx.rotate(platform.angle);
    ctx.globalAlpha = platform.type === "wheel" && !available ? .34 : .9;
    glow(0, 0, Math.max(platform.width, platform.height) * 1.45,
      platform.type === "wheel" && !available
        ? "rgba(177, 115, 255, ALPHA)" : "rgba(105, 204, 255, ALPHA)",
      (available ? .27 : .11) * pulse);
    const surface = ctx.createLinearGradient(-platform.width / 2, -platform.height / 2,
      platform.width / 2, platform.height / 2);
    surface.addColorStop(0, available ? "#e6faff" : "#8a74bd");
    surface.addColorStop(.28, available ? "#82d8ff" : "#564c8d");
    surface.addColorStop(.72, available ? "#5d73cc" : "#302b60");
    surface.addColorStop(1, "#171b37");
    ctx.fillStyle = surface;
    ctx.beginPath();
    ctx.moveTo(-platform.width / 2 + 12, -platform.height / 2);
    ctx.lineTo(platform.width / 2 - 12, -platform.height / 2);
    ctx.lineTo(platform.width / 2, -platform.height / 2 + 12);
    ctx.lineTo(platform.width / 2, platform.height / 2 - 12);
    ctx.lineTo(platform.width / 2 - 12, platform.height / 2);
    ctx.lineTo(-platform.width / 2 + 12, platform.height / 2);
    ctx.lineTo(-platform.width / 2, platform.height / 2 - 12);
    ctx.lineTo(-platform.width / 2, -platform.height / 2 + 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = playerOnPlatform ? 4 : 2.5;
    ctx.shadowColor = color;
    ctx.shadowBlur = available ? 14 : 4;
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(238, 250, 255, .58)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-platform.width * .28, 0);
    ctx.lineTo(0, -platform.height * .24);
    ctx.lineTo(platform.width * .28, 0);
    ctx.lineTo(0, platform.height * .24);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  function drawCrystalChallenges(time) {
    for (const challenge of crystalChallenges) drawCrystalGap(challenge);
    for (const gear of gears) {
      if (gear.x < camera.x - 250 || gear.x > camera.x + 1690) continue;
      drawCrystalWheel(gear, time);
    }
    for (const platform of crystalPlatforms) {
      if (platform.x < camera.x - 220 || platform.x > camera.x + 1660) continue;
      drawCrystalPlatform(platform, time);
    }
  }

  function drawCrystalKingdom(time) {
    drawCrystalKingdomBackdrop(time);
    ctx.save();
    ctx.translate(-camera.x, -camera.y);
    for (let i = 0; i < 155; i++) {
      const x = (i * 431 + 137) % worldMap.width;
      const y = (i * 263 + 89) % worldMap.height;
      const color = i % 2 ? "rgb(89 115 191 / 7%)" : "rgb(151 96 188 / 7%)";
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(x, y, 19 + i % 6 * 8, 8 + i % 4 * 3, hash(i, y) * 2, 0, Math.PI * 2);
      ctx.fill();
    }

    drawCrystalPath(time);
    drawCrystalChallenges(time);
    for (let x = 330, index = 0; x < worldMap.width; x += 570, index++) {
      const side = index % 2 ? -1 : 1;
      const y = pathCenterY(x) + side * (370 + hash(x, 5) * 35);
      drawCrystalRuin(x, y, side, time);
    }
    for (let x = 95, index = 0; x < worldMap.width; x += 230, index++) {
      const side = index % 2 ? -1 : 1;
      const y = pathCenterY(x) + side * (520 + hash(x, 19) * 55);
      const height = 165 + hash(x, 37) * 85;
      drawCrystalFormation(x, y, height, 73 + hash(x, 28) * 65,
        index % 3 ? 0 : 1, index, side, time);
    }
    const waterfallSites = [440, 1320, 2290, 3260, 4240];
    waterfallSites.forEach((x, index) => {
      const direction = index % 2 ? 1 : -1;
      drawCrystalWaterfall(x, pathCenterY(x) - direction * 500, direction, time);
    });
    for (let x = 210, index = 0; x < worldMap.width; x += 430, index++) {
      const side = index % 2 ? -1 : 1;
      const y = pathCenterY(x) + side * (295 + hash(x, 8) * 54);
      drawCrystalPlant(x, y, time, index);
      if (index % 2 === 0) drawCrystalLantern(x + 94, y + side * 40, time);
    }
    for (let index = 0; index < 49; index++) {
      const x = (index * 101 + 143) % worldMap.width;
      const side = index % 2 ? -1 : 1;
      const y = pathCenterY(x) + side * (330 + hash(index, 18) * 95);
      const bob = Math.sin(time * 1.3 + index * 1.7) * 8;
      ctx.save();
      ctx.translate(x, y + bob);
      ctx.rotate(Math.sin(time + index) * .22);
      ctx.fillStyle = index % 2 ? "rgba(182, 138, 255, .72)" : "rgba(129, 210, 255, .78)";
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.lineTo(7, -2);
      ctx.lineTo(4, 10);
      ctx.lineTo(0, 14);
      ctx.lineTo(-5, 6);
      ctx.lineTo(-7, -4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(230, 239, 255, .82)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    }
    for (let i = 0; i < 112; i++) {
      const baseX = (i * 379 + 71) % worldMap.width;
      const x = baseX + Math.sin(time * .35 + i) * 13;
      const y = (i * 211 + 143 + Math.sin(time * .6 + i * 1.4) * 17) % worldMap.height;
      if (x < camera.x - 25 || x > camera.x + 1465 ||
          y < camera.y - 25 || y > camera.y + 925) continue;
      const pulse = .48 + (Math.sin(time * 2 + i) + 1) * .22;
      if (i % 3 === 0) glow(x, y, 18, "rgba(148, 193, 255, ALPHA)", .12 * pulse);
      ctx.fillStyle = `rgba(210, 226, 255, ${pulse})`;
      ctx.beginPath();
      ctx.arc(x, y, i % 9 === 0 ? 2 : 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    drawStroboscopeNetwork(time);
    drawCrystalParticles();
    drawFlashBurst(time);
    if (waterFall) drawWaterFall(time);
    else {
      if (crystalJump) {
        const progress = Math.max(0, Math.min(1, (time - crystalJump.startedAt) / crystalJump.duration));
        drawHero(hero.x, hero.y - Math.sin(progress * Math.PI) * crystalJump.height,
          time, hero.facing, true, true, running);
      } else {
        drawHero(hero.x, hero.y, time, hero.facing, walking, true, running);
      }
    }
    ctx.restore();
    drawGameMessage(time);
  }

  function drawGameMessage(time) {
    if (!message || time >= messageUntil) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1, (messageUntil - time) * 1.8);
    roundedRect(1440 / 2 - 190, 766, 380, 43, 8);
    ctx.fillStyle = "rgb(10 13 24 / 82%)";
    ctx.fill();
    ctx.strokeStyle = activeLevel === 2
      ? "rgb(151 178 246 / 44%)" : "rgb(221 190 122 / 30%)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = "#e8d7af";
    ctx.font = "500 12px 'DM Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(message, 720, 788);
    ctx.restore();
  }

  function drawCrystalParticles() {
    for (const particle of crystalParticles) {
      if (particle.life <= 0) continue;
      const alpha = particle.life / particle.maxLife;
      ctx.fillStyle = `hsla(${particle.hue}, 94%, 78%, ${alpha})`;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size * alpha, 0, Math.PI * 2);
      ctx.fill();
      glow(particle.x, particle.y, 13 * alpha,
        `hsla(${particle.hue}, 94%, 76%, ALPHA)`, .2 * alpha);
    }
  }

  function drawWaterFall(time) {
    if (!waterFall) return;
    const progress = Math.min(1, (time - waterFall.startedAt) / .75);
    ctx.save();
    ctx.globalAlpha = 1 - progress;
    glow(waterFall.x, waterFall.y, 84 * (1 - progress) + 10, "rgba(102, 222, 220, ALPHA)", .42);
    ctx.strokeStyle = `rgba(154, 244, 230, ${.82 * (1 - progress)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(waterFall.x, waterFall.y + progress * 12, 14 + progress * 50,
      7 + progress * 18, 0, 0, Math.PI * 2);
    ctx.stroke();
    drawHero(waterFall.x, waterFall.y + progress * 28, time, hero.facing, false, true, false);
    ctx.restore();
  }

  function drawGameWorld(time) {
    if (activeLevel === 2) {
      drawCrystalKingdom(time);
      return;
    }
    ctx.fillStyle = "#0a1018";
    ctx.fillRect(0, 0, 1440, 900);
    ctx.save();
    ctx.translate(-camera.x, -camera.y);
    drawWorldGround();
    drawWorldPath(time);
    drawDiamondTrails();
    drawTrialHazards(time);
    drawStroboscopeNetwork(time);
    for (const gear of gears) {
      if (gear.x > camera.x - 100 && gear.x < camera.x + 1540 &&
          gear.y > camera.y - 100 && gear.y < camera.y + 1000) {
        drawCrossingGate(gear, time);
        drawGear(gear, time);
      }
    }
    for (const checkpoint of checkpoints) {
      if (checkpoint.x > camera.x - 80 && checkpoint.x < camera.x + 1520 &&
          checkpoint.y > camera.y - 80 && checkpoint.y < camera.y + 980) {
        drawCheckpoint(checkpoint, time);
      }
    }
    if (moonGate.x > camera.x - 160 && moonGate.x < camera.x + 1600 &&
        moonGate.y > camera.y - 180 && moonGate.y < camera.y + 1000) {
      drawMoonGate(time);
    }
    if (guardian.x > camera.x - 180 && guardian.x < camera.x + 1620 &&
        guardian.y > camera.y - 180 && guardian.y < camera.y + 1080) {
      drawGuardian(guardian.x, guardian.y, time, guardian.stunnedUntil > time, guardian.facing);
    }
    for (const treeItem of forestTrees) {
      if (treeItem.x > camera.x - 180 && treeItem.x < camera.x + 1620 &&
          treeItem.y > camera.y - 600 && treeItem.y < camera.y + 980) {
        drawAncientTree(treeItem);
      }
    }
    for (const rock of worldRocks) {
      if (rock.x > camera.x - 80 && rock.x < camera.x + 1520 &&
          rock.y > camera.y - 80 && rock.y < camera.y + 980) drawWorldRock(rock);
    }
    for (const lantern of lanterns) {
      if (lantern.x > camera.x - 150 && lantern.x < camera.x + 1590 &&
          lantern.y > camera.y - 150 && lantern.y < camera.y + 1050) {
        drawLantern(lantern.x, lantern.y, time, lantern.lit, lantern.safeRadius);
      }
    }
    for (const mushroom of worldMushrooms) {
      if (mushroom.x > camera.x - 80 && mushroom.x < camera.x + 1520 &&
          mushroom.y > camera.y - 80 && mushroom.y < camera.y + 980) {
        drawMushroom(mushroom.x, mushroom.y, mushroom.scale, mushroom.variant, time, mushroom.awakened);
      }
    }
    for (const prism of prisms) {
      if (prism.x > camera.x - 80 && prism.x < camera.x + 1520 &&
          prism.y > camera.y - 80 && prism.y < camera.y + 980) {
        drawPrism(prism, time);
      }
    }
    for (const diamond of diamonds) {
      if (diamond.x > camera.x - 50 && diamond.x < camera.x + 1490 &&
          diamond.y > camera.y - 50 && diamond.y < camera.y + 950) drawDiamond(diamond, time);
    }
    for (const chest of treasureChests) {
      if (chest.x > camera.x - 50 && chest.x < camera.x + 1490 &&
          chest.y > camera.y - 50 && chest.y < camera.y + 950) drawTreasureChest(chest, time);
    }
    for (const butterfly of goldenButterflies) {
      if (butterfly.x > camera.x - 60 && butterfly.x < camera.x + 1500 &&
          butterfly.y > camera.y - 60 && butterfly.y < camera.y + 960) drawGoldenButterfly(butterfly, time);
    }
    for (const booster of temporaryBoosters) {
      if (booster.x > camera.x - 50 && booster.x < camera.x + 1490 &&
          booster.y > camera.y - 50 && booster.y < camera.y + 950) drawBooster(booster, time);
    }
    for (const owl of owls) {
      if (owl.x > camera.x - 80 && owl.x < camera.x + 1520 &&
          owl.y > camera.y - 100 && owl.y < camera.y + 980) drawOwl(owl.x, owl.y, time);
    }
    drawWorldFireflies(time);
    drawPrismEffects();
    drawFlashBurst(time);
    drawRewardBurst(time);
    if (waterFall) drawWaterFall(time);
    else drawHero(hero.x, hero.y, time, hero.facing, walking, true, running);
    ctx.restore();

    if (message && time < messageUntil) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, (messageUntil - time) * 1.8);
      roundedRect(1440 / 2 - 150, 766, 300, 43, 8);
      ctx.fillStyle = "rgb(10 13 24 / 78%)";
      ctx.fill();
      ctx.strokeStyle = "rgb(221 190 122 / 30%)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = "#e8d7af";
      ctx.font = "500 12px 'DM Sans', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(message, 720, 788);
      ctx.restore();
    }
  }

  const navCellSize = 75;
  const navColumns = Math.ceil(worldMap.width / navCellSize);
  const navRows = Math.ceil(worldMap.height / navCellSize);

  function isInsideCrossing(gear, x, y, radius) {
    radius = radius || 0;
    return Math.abs(x - gear.x) <= gear.gateHalfWidth + radius &&
      Math.abs(y - pathCenterY(gear.x)) <= walkableHalfWidth - radius;
  }

  function isVineGateOpen(gate, time) {
    const phase = ((time + gate.phaseOffset) % gate.cycle + gate.cycle) % gate.cycle;
    return phase < gate.openDuration;
  }

  function isBlockedAt(x, y, radius, actor) {
    radius = radius === undefined ? 18 : radius;
    actor = actor === "guardian" ? actor : "hero";
    if (x < radius || y < radius || x > worldMap.width - radius || y > worldMap.height - radius ||
        Math.abs(y - pathCenterY(x)) + radius > walkableHalfWidth) return true;
    if (activeLevel === 2) return !isLevel2SurfaceAt(x, y, radius);
    const nearby = obstacleBuckets.get(`${Math.floor(x / 150)}:${Math.floor(y / 150)}`) || [];
    for (const obstacle of nearby) {
      const combinedRadius = obstacle.radius + radius;
      const dx = x - obstacle.x;
      const dy = y - obstacle.y;
      if (dx * dx + dy * dy < combinedRadius * combinedRadius) return true;
    }
    for (const gate of vineGates) {
      if (isVineGateOpen(gate, elapsed) ||
          Math.abs(x - gate.x) > gate.halfWidth + radius) continue;
      const safeLaneY = pathCenterY(gate.x) + gate.safeOffset;
      if (Math.abs(y - safeLaneY) > gate.safeHalfWidth - radius) return true;
    }
    for (const current of currentZones) {
      if (Math.abs(x - current.x) > current.halfWidth + radius) continue;
      const flow = Math.abs(Math.sin(
        (elapsed + current.phaseOffset) * Math.PI * 2 / current.period
      ));
      const safeLaneY = pathCenterY(current.x) + current.safeOffset;
      if (flow > .82 && Math.abs(y - safeLaneY) > current.safeHalfWidth - radius) return true;
    }
    if (actor === "guardian") {
      for (const lantern of lanterns) {
        const safeRadius = lantern.safeRadius + radius;
        const dx = x - lantern.x;
        const dy = y - lantern.y;
        if (dx * dx + dy * dy < safeRadius * safeRadius) return true;
      }
    }
    for (const gear of gears) {
      const passable = isBridgePassable(gear);
      if (isInsideCrossing(gear, x, y, radius)) {
        if (!passable) return true;
        if (Math.abs(y - pathCenterY(gear.x)) > gear.gapHalfWidth - radius) return true;
      }
      const combinedRadius = gear.radius + radius;
      const dx = x - gear.x;
      const dy = y - gear.y;
      if (dx * dx + dy * dy < combinedRadius * combinedRadius &&
          !(passable && isInsideCrossing(gear, x, y, radius))) return true;
    }
    return false;
  }

  function lineIsClear(x1, y1, x2, y2, radius, actor) {
    const distance = Math.hypot(x2 - x1, y2 - y1);
    const steps = Math.max(1, Math.ceil(distance / 18));
    for (let step = 1; step <= steps; step++) {
      const progress = step / steps;
      if (isBlockedAt(
        x1 + (x2 - x1) * progress,
        y1 + (y2 - y1) * progress,
        radius,
        actor
      )) return false;
    }
    return true;
  }

  function cellCenter(index) {
    const x = index % navColumns;
    const y = Math.floor(index / navColumns);
    return { x: x * navCellSize + navCellSize / 2, y: y * navCellSize + navCellSize / 2 };
  }

  function findOpenCell(x, y, actorRadius, actor) {
    const originX = Math.max(0, Math.min(navColumns - 1, Math.floor(x / navCellSize)));
    const originY = Math.max(0, Math.min(navRows - 1, Math.floor(y / navCellSize)));
    let best = -1;
    let bestDistance = Infinity;
    for (let ring = 0; ring <= 4; ring++) {
      for (let oy = -ring; oy <= ring; oy++) {
        for (let ox = -ring; ox <= ring; ox++) {
          if (ring && Math.abs(ox) !== ring && Math.abs(oy) !== ring) continue;
          const cx = originX + ox;
          const cy = originY + oy;
          if (cx < 0 || cy < 0 || cx >= navColumns || cy >= navRows) continue;
          const index = cy * navColumns + cx;
          const center = cellCenter(index);
          if (isBlockedAt(center.x, center.y, actorRadius, actor)) continue;
          const distance = (center.x - x) ** 2 + (center.y - y) ** 2;
          if (distance < bestDistance) {
            best = index;
            bestDistance = distance;
          }
        }
      }
      if (best !== -1) return best;
    }
    for (let index = 0; index < navColumns * navRows; index++) {
      const center = cellCenter(index);
      if (isBlockedAt(center.x, center.y, actorRadius, actor)) continue;
      const distance = (center.x - x) ** 2 + (center.y - y) ** 2;
      if (distance < bestDistance) {
        best = index;
        bestDistance = distance;
      }
    }
    return -1;
  }

  function pushHeap(heap, item) {
    heap.push(item);
    let index = heap.length - 1;
    while (index > 0) {
      const parent = Math.floor((index - 1) / 2);
      if (heap[parent].priority <= item.priority) break;
      heap[index] = heap[parent];
      index = parent;
    }
    heap[index] = item;
  }

  function popHeap(heap) {
    const first = heap[0];
    const last = heap.pop();
    if (heap.length) {
      let index = 0;
      while (true) {
        const left = index * 2 + 1;
        const right = left + 1;
        if (left >= heap.length) break;
        const child = right < heap.length && heap[right].priority < heap[left].priority ? right : left;
        if (heap[child].priority >= last.priority) break;
        heap[index] = heap[child];
        index = child;
      }
      heap[index] = last;
    }
    return first;
  }

  function planPath(targetX, targetY, startX, startY, radius, actor) {
    startX = startX === undefined ? hero.x : startX;
    startY = startY === undefined ? hero.y : startY;
    radius = radius === undefined ? 18 : radius;
    actor = actor === "guardian" ? actor : "hero";
    if (lineIsClear(startX, startY, targetX, targetY, radius, actor)) {
      return { waypoints: [{ x: targetX, y: targetY }], reached: true };
    }
    const start = findOpenCell(startX, startY, radius, actor);
    const goal = findOpenCell(targetX, targetY, radius, actor);
    if (start < 0 || goal < 0) return { waypoints: [], reached: false };
    if (start === goal) {
      const center = cellCenter(goal);
      const reached = lineIsClear(startX, startY, targetX, targetY, radius, actor);
      return { waypoints: reached ? [{ x: targetX, y: targetY }] : [center], reached };
    }

    const total = navColumns * navRows;
    const scores = new Float64Array(total);
    scores.fill(Infinity);
    scores[start] = 0;
    const previous = new Int32Array(total);
    previous.fill(-1);
    const closed = new Uint8Array(total);
    const startPoint = cellCenter(start);
    const goalPoint = cellCenter(goal);
    const heuristic = (x, y) => {
      const dx = Math.abs(x - goalPoint.x) / navCellSize;
      const dy = Math.abs(y - goalPoint.y) / navCellSize;
      return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy);
    };
    const heap = [];
    pushHeap(heap, { index: start, priority: heuristic(startPoint.x, startPoint.y) });
    let bestIndex = start;
    let bestDistance = (startPoint.x - targetX) ** 2 + (startPoint.y - targetY) ** 2;
    const directions = [
      [-1, -1], [0, -1], [1, -1], [-1, 0],
      [1, 0], [-1, 1], [0, 1], [1, 1]
    ];

    while (heap.length) {
      const current = popHeap(heap).index;
      if (closed[current]) continue;
      const currentPoint = cellCenter(current);
      const distanceToTarget = (currentPoint.x - targetX) ** 2 + (currentPoint.y - targetY) ** 2;
      if (distanceToTarget < bestDistance) {
        bestIndex = current;
        bestDistance = distanceToTarget;
      }
      if (current === goal) {
        bestIndex = goal;
        break;
      }
      closed[current] = 1;
      const cx = current % navColumns;
      const cy = Math.floor(current / navColumns);

      for (const [dx, dy] of directions) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= navColumns || ny >= navRows) continue;
        const next = ny * navColumns + nx;
        if (closed[next]) continue;
        const to = cellCenter(next);
        if (isBlockedAt(to.x, to.y, radius, actor)) continue;
        if (dx && dy) {
          const sideA = cellCenter(cy * navColumns + nx);
          const sideB = cellCenter(ny * navColumns + cx);
          if (isBlockedAt(sideA.x, sideA.y, radius, actor) ||
              isBlockedAt(sideB.x, sideB.y, radius, actor)) continue;
        }
        const cost = dx && dy ? Math.SQRT2 : 1;
        const score = scores[current] + cost;
        if (score >= scores[next]) continue;
        scores[next] = score;
        previous[next] = current;
        pushHeap(heap, { index: next, priority: score + heuristic(to.x, to.y) });
      }
    }

    if (bestIndex === start) return { waypoints: [], reached: false };
    const reached = bestIndex === goal &&
      lineIsClear(goalPoint.x, goalPoint.y, targetX, targetY, radius, actor);
    const route = [];
    for (let current = bestIndex; current !== start; current = previous[current]) {
      if (current === -1) return { waypoints: [], reached: false };
      route.push(current);
    }
    route.reverse();

    const smooth = [];
    let anchor = { x: startX, y: startY };
    let index = 0;
    while (index < route.length) {
      let furthest = index;
      for (let candidate = route.length - 1; candidate > index; candidate--) {
        const point = cellCenter(route[candidate]);
        if (lineIsClear(anchor.x, anchor.y, point.x, point.y, radius, actor)) {
          furthest = candidate;
          break;
        }
      }
      const point = cellCenter(route[furthest]);
      smooth.push(point);
      anchor = point;
      index = furthest + 1;
    }
    const last = smooth[smooth.length - 1];
    if (reached && last && lineIsClear(last.x, last.y, targetX, targetY, radius, actor)) {
      smooth.push({ x: targetX, y: targetY });
    }
    return { waypoints: smooth, reached };
  }

  function chooseAction(x, y) {
    let nearest = null;
    const consider = (item, kind, range, threshold) => {
      const distance = Math.hypot(item.x - x, item.y - y);
      if (distance <= threshold && (!nearest || distance < nearest.distance)) {
        nearest = { item, kind, range, distance };
      }
    };
    lanterns.forEach(item => consider(item, "lantern", 72, 42));
    worldMushrooms.forEach(item => consider(item, "mushroom", 46, 34));
    fireflies.forEach(item => consider(item, "firefly", 74, 34));
    return nearest;
  }

  function showMessage(text) {
    message = text;
    messageUntil = elapsed + 2.8;
  }

  function fallIntoMoonwater(gear) {
    const side = hero.x <= gear.x ? -1 : 1;
    waterFall = {
      x: hero.x,
      y: hero.y,
      startedAt: elapsed,
      respawnX: gear.x + side * (bridgeHalfLength + 58),
      respawnY: pathCenterY(gear.x + side * (bridgeHalfLength + 58))
    };
    hero.path = [];
    hero.pathIndex = 0;
    actionTarget = null;
    pendingBridgeTarget = null;
    showMessage("Moonwater catches Elara and returns her to the safe bank");
    playMagicalTone(300, 180, .42, "sine");
  }

  function setDestination(x, y) {
    hero.targetX = Math.max(24, Math.min(worldMap.width - 24, x));
    hero.targetY = Math.max(24, Math.min(worldMap.height - 24, y));
    pendingBridgeTarget = null;
    if (activeLevel === 2) {
      const blockedChallenge = crystalChallenges.find(challenge =>
        !isBridgePassable(challenge.gear) &&
        ((hero.x < challenge.gear.x && hero.targetX > challenge.gear.x) ||
          (hero.x > challenge.gear.x && hero.targetX < challenge.gear.x))
      );
      if (blockedChallenge) {
        const node = pigmentNodes[blockedChallenge.gearIndex];
        pendingBridgeTarget = {
          gearIndex: blockedChallenge.gearIndex,
          x: hero.targetX,
          y: hero.targetY
        };
        hero.targetX = node.x;
        hero.targetY = node.y;
        hero.path = [{ x: node.x, y: node.y }];
        hero.pathIndex = 0;
        showMessage(`Reach the ${node.name} stroboscope · FLASH on its pulse`);
        return;
      }
      hero.path = [{ x: hero.targetX, y: hero.targetY }];
      hero.pathIndex = 0;
      if (!isLevel2SurfaceAt(hero.targetX, hero.targetY, 0)) {
        showMessage("Aim for a floating crystal · press JUMP or SPACE");
      }
      return;
    }
    const waterGear = gears.find(gear =>
      Math.abs(hero.targetX - gear.x) <= bridgeHalfLength + 28 &&
      Math.abs(hero.targetY - pathCenterY(gear.x)) <= walkableHalfWidth &&
      (!isBridgePassable(gear) ||
        Math.abs(hero.targetY - pathCenterY(gear.x)) > gear.gapHalfWidth - 18)
    );
    if (waterGear) {
      fallIntoMoonwater(waterGear);
      return;
    }
    const blockedGearIndex = gears.findIndex(gear =>
      !isBridgePassable(gear) &&
      ((hero.x < gear.x && hero.targetX >= gear.x) ||
        (hero.x > gear.x && hero.targetX <= gear.x))
    );
    if (blockedGearIndex >= 0) {
      const gear = gears[blockedGearIndex];
      const node = pigmentNodes[blockedGearIndex];
      pendingBridgeTarget = {
        gearIndex: blockedGearIndex,
        x: hero.targetX,
        y: hero.targetY
      };
      hero.targetX = hero.x < gear.x ? node.x : gear.x + 220;
      hero.targetY = node.y;
      const approach = planPath(hero.targetX, hero.targetY, hero.x, hero.y, 18, "hero");
      hero.path = approach.waypoints;
      hero.pathIndex = 0;
      showMessage(`Bridge raised · follow the ${node.name} vine, then FLASH on the pulse`);
      return;
    }
    const route = planPath(hero.targetX, hero.targetY, hero.x, hero.y, 18, "hero");
    hero.path = route.waypoints;
    hero.pathIndex = 0;
    if (!route.reached) showMessage("The way is blocked; stopping at the nearest path");
  }

  function pointerWorldPosition(event) {
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return null;
    return {
      x: camera.x + (event.clientX - bounds.left) / bounds.width * 1440,
      y: camera.y + (event.clientY - bounds.top) / bounds.height * 900
    };
  }

  function guideToPointer(event, allowInteraction) {
    const point = pointerWorldPosition(event);
    if (!point) return null;
    const selected = allowInteraction && activeLevel === 1 ? chooseAction(point.x, point.y) : null;
    actionTarget = selected ? { item: selected.item, kind: selected.kind, range: selected.range } : null;
    if (selected) {
      const dx = selected.item.x - hero.x;
      const dy = selected.item.y - hero.y;
      const distance = Math.hypot(dx, dy) || 1;
      const approach = Math.max(0, selected.range - 8);
      setDestination(selected.item.x - dx / distance * approach, selected.item.y - dy / distance * approach);
      if (!hero.path.length) actionTarget = null;
    } else {
      setDestination(point.x, point.y);
    }
    return point;
  }

  function activateAction() {
    if (!actionTarget) return;
    if (actionTarget.kind === "lantern") {
      actionTarget.item.lit = true;
      showMessage("A lantern answers your touch");
    } else if (actionTarget.kind === "mushroom") {
      actionTarget.item.awakened = true;
      showMessage("The mooncap blooms brighter");
    } else {
      fireflyGlowUntil = elapsed + 5;
      showMessage("The fireflies gather around Elara");
    }
    actionTarget = null;
  }

  function updateGears(delta) {
    for (const gear of gears) {
      if (gear.frozenUntil && gear.frozenUntil <= elapsed) {
        gear.frozenUntil = 0;
        gear.safeUntilLeave = isOnBridge(gear, hero.x, hero.y);
      }
      if (gear.safeUntilLeave && !isOnBridge(gear, hero.x, hero.y)) {
        gear.safeUntilLeave = false;
      }
      const heldOpen = gear.frozenUntil > elapsed || gear.safeUntilLeave;
      const targetAngle = heldOpen ? 0 : Math.PI / 2;
      const angularStep = Math.PI / 2 / bridgeLoweringDuration * delta;
      if (gear.bridgeAngle < targetAngle) {
        gear.bridgeAngle = Math.min(targetAngle, gear.bridgeAngle + angularStep);
      } else if (gear.bridgeAngle > targetAngle) {
        gear.bridgeAngle = Math.max(targetAngle, gear.bridgeAngle - angularStep);
      }
      if (!heldOpen && gear.bridgeAngle >= Math.PI / 2) {
        gear.angle = (gear.angle + gear.speed * delta) % (Math.PI * 2);
      }
    }
  }

  function updateFlashHud() {
    const remaining = Math.max(0, flashReadyAt - elapsed);
    const activeCooldown = flashBoostUntil > elapsed ? 4 : flashCooldown;
    const roundedRemaining = Math.ceil(remaining * 10) / 10;
    const label = roundedRemaining > 0 ? `${roundedRemaining.toFixed(1)}s` : "READY";
    const progress = `${Math.round((1 - remaining / activeCooldown) * 100)}%`;
    flashButton.disabled = remaining > 0;
    if (label !== flashStatusLabel) {
      flashStatus.textContent = label;
      flashStatusLabel = label;
    }
    if (progress !== flashMeterWidth) {
      flashMeterFill.style.width = progress;
      flashMeterWidth = progress;
    }
    flashButton.setAttribute(
      "aria-label",
      remaining > 0 ? `Magical flash recharging, ${label} remaining` : "Use magical flash"
    );
  }

  function updateMovementHud() {
    const holdingRun = pointerHoldRunning;
    walkButton.setAttribute("aria-pressed", String(movementMode === "walk" && !holdingRun));
    runButton.setAttribute("aria-pressed", String(movementMode === "run" || holdingRun));
    runButton.classList.toggle("is-holding", holdingRun);
    jumpButton.disabled = activeLevel !== 2 || Boolean(crystalJump) || Boolean(waterFall);
  }

  function setMovementMode(mode) {
    movementMode = mode;
    updateMovementHud();
  }

  function getNearestPigmentNode(maxRange) {
    let nearest = null;
    let nearestDistance = maxRange;
    for (const node of pigmentNodes) {
      const distance = Math.hypot(node.x - hero.x, node.y - hero.y);
      if (distance < nearestDistance) {
        nearest = node;
        nearestDistance = distance;
      }
    }
    return nearest ? { node: nearest, distance: nearestDistance } : null;
  }

  function updateStroboscopeHud() {
    const nearest = getNearestPigmentNode(620);
    if (!nearest) {
      if (lastNodeLabel !== "No node in range") activeNodeName.textContent = "No node in range";
      if (lastNodeStatus !== "Follow the vine lights") activeNodeStatus.textContent = "Follow the vine lights";
      nodeStatusPip.style.color = "#9879bd";
      nodeStatusPip.style.backgroundColor = "#9879bd";
      lastNodeLabel = "No node in range";
      lastNodeStatus = "Follow the vine lights";
      return;
    }
    const { node, distance } = nearest;
    const gear = gears[node.gearIndex];
    const name = `${node.name.toUpperCase()} NODE → GEAR ${gear.label}`;
    const frozenRemaining = Math.max(0, gear.frozenUntil - elapsed);
    let status;
    if (gear.safeUntilLeave) status = "CROSS SAFELY · BRIDGE HELD";
    else if (frozenRemaining > 0) {
      status = isBridgePassable(gear)
        ? `CROSS NOW · ${frozenRemaining.toFixed(1)}s`
        : `BRIDGE LOWERING · ${frozenRemaining.toFixed(1)}s`;
    }
    else if (node.errorUntil > elapsed) status = "TIMING MISSED · WAIT FOR PULSE";
    else if (distance > flashRange) status = "MOVE CLOSER TO ACTIVATE";
    else if (isNodeWindowOpen(node, elapsed)) status = "PULSE OPEN · FLASH NOW";
    else status = "WAIT FOR THE PULSE";
    if (name !== lastNodeLabel) activeNodeName.textContent = name;
    if (status !== lastNodeStatus) activeNodeStatus.textContent = status;
    nodeStatusPip.style.color = node.accent;
    nodeStatusPip.style.backgroundColor = node.accent;
    nodeStatusPip.style.boxShadow = `0 0 11px ${node.accent}`;
    lastNodeLabel = name;
    lastNodeStatus = status;
  }

  function updateCrossingProgress() {
    for (const gear of gears) {
      const onBridge = isOnBridge(gear, hero.x, hero.y);
      if (gear.crossingFrom === null && onBridge) {
        gear.crossingFrom = hero.x < gear.x ? -1 : 1;
      } else if (gear.crossingFrom !== null && !onBridge) {
        const crossedToOtherSide = gear.crossingFrom < 0
          ? hero.x > gear.x + bridgeHalfLength - 18
          : hero.x < gear.x - bridgeHalfLength + 18;
        if (crossedToOtherSide && !gear.crossed) {
          gear.crossed = true;
          showMessage(`Bridge ${gear.label} crossed safely`);
          playMagicalTone(430, 760, .3, "triangle");
          awardPoints(100, true);
          saveSessionProgress();
          if (gears.every(item => item.crossed)) awardMoonseedGift();
        }
        gear.crossingFrom = null;
      }
    }
    for (const obstacle of [...vineGates, ...currentZones]) {
      const halfWidth = obstacle.halfWidth;
      if (obstacle.crossingFrom === null && Math.abs(hero.x - obstacle.x) <= halfWidth) {
        obstacle.crossingFrom = hero.x < obstacle.x ? -1 : 1;
      } else if (obstacle.crossingFrom !== null && Math.abs(hero.x - obstacle.x) > halfWidth + 18) {
        const passed = obstacle.crossingFrom < 0
          ? hero.x > obstacle.x + halfWidth + 18
          : hero.x < obstacle.x - halfWidth - 18;
        if (passed && !obstacle.crossed) {
          obstacle.crossed = true;
          showMessage(obstacle.id.startsWith("vine")
            ? "Vine gate passed · the forest path remembers"
            : "Reversing current crossed safely");
          playMagicalTone(obstacle.id.startsWith("vine") ? 480 : 390,
            obstacle.id.startsWith("vine") ? 790 : 670, .28, "triangle");
          saveSessionProgress();
        }
        obstacle.crossingFrom = null;
      }
    }
  }

  function awardMoonseedGift() {
    if (moonseedGiftAwarded) return;
    moonseedGiftAwarded = true;
    giftStatusRow.hidden = false;
    stamina = maxStamina;
    flashReadyAt = elapsed;
    rewardBurstUntil = elapsed + 2.8;
    showMessage("The Moonseed charm restores Elara · full stamina and FLASH");
    updateFlashHud();
    updateStaminaHud();
    playMagicalTone(510, 1180, .65, "triangle");
  }

  function updateBridgeHud() {
    const crossed = gears.reduce((count, gear) => count + (gear.crossed ? 1 : 0), 0);
    const progress = `${crossed} / ${gears.length}`;
    if (progress !== lastBridgeProgress) bridgeProgress.textContent = progress;
    lastBridgeProgress = progress;

    let nearestIndex = 0;
    let nearestDistance = Infinity;
    for (let index = 0; index < gears.length; index++) {
      const distance = Math.hypot(hero.x - gears[index].x, hero.y - gears[index].y);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestIndex = index;
      }
    }
    const gear = gears[nearestIndex];
    const node = pigmentNodes[nearestIndex];
    let status;
    if (gear.crossed) status = `CROSSED · ${gear.label}`;
    else if (gear.safeUntilLeave) status = `CLEAR THE DECK · ${gear.label}`;
    else if (gear.frozenUntil > elapsed) {
      status = isBridgePassable(gear) ? `LOWERED · ${gear.label}` : `LOWERING · ${gear.label}`;
    } else {
      status = `RAISED · ${node.name.toUpperCase()} NODE`;
    }
    if (status !== lastBridgeStatus) bridgeStatus.textContent = status;
    lastBridgeStatus = status;
  }

  function updateProgressHud() {
    const reached = checkpoints.reduce((count, checkpoint) => count + (checkpoint.reached ? 1 : 0), 0);
    const label = `${reached} / ${checkpoints.length}`;
    const trialCount = vineGates.filter(gate => gate.crossed).length +
      currentZones.filter(current => current.crossed).length;
    trialProgressLabel.textContent = `${trialCount} / ${vineGates.length + currentZones.length}`;
    const nextTask = [
      ...gears.filter(gear => !gear.crossed).map((gear, index) => ({
        x: gear.x, type: "gear", gear, index: gears.indexOf(gear)
      })),
      ...vineGates.filter(gate => !gate.crossed).map(gate => ({ x: gate.x, type: "vine", gate })),
      ...currentZones.filter(current => !current.crossed).map(current => ({
        x: current.x, type: "current", current
      }))
    ].filter(task => task.x >= hero.x - 30).sort((a, b) => a.x - b.x)[0];
    let objective;
    if (gateReached) objective = "Moonlit Gate open · Level 1 complete";
    else if (nextTask && nextTask.type === "gear") {
      const node = pigmentNodes[nextTask.index];
      objective = `Cross bridge ${nextTask.index + 1} · follow the ${node.name} node`;
    } else if (nextTask && nextTask.type === "vine") {
      objective = isVineGateOpen(nextTask.gate, elapsed)
        ? "Vine gate open · cross before it closes"
        : "Vine gate closed · use the glowing safe lane";
    } else if (nextTask && nextTask.type === "current") {
      objective = `Reversing current ahead · safe lane or calm flow`;
    } else if (reached < checkpoints.length) {
      objective = `Reach checkpoint ${reached + 1}`;
    } else objective = "Open the Moonlit Gate";
    if (objective !== lastObjectiveLabel) objectiveText.textContent = objective;
    if (label !== lastCheckpointLabel) checkpointProgress.textContent = label;
    lastObjectiveLabel = objective;
    lastCheckpointLabel = label;
  }

  function awardPoints(points, isBonus) {
    score += points;
    if (isBonus) bonusPoints += points;
    scoreCountLabel.textContent = String(score);
  }

  function updateScoreHud() {
    scoreCountLabel.textContent = String(score);
    diamondCountLabel.textContent = `${collectedDiamondCount} / ${diamonds.length}`;
  }

  function updateBoosterHud() {
    const flashRemaining = Math.max(0, flashBoostUntil - elapsed);
    const staminaRemaining = Math.max(0, staminaBoostUntil - elapsed);
    if (!flashRemaining && !staminaRemaining) {
      boosterStatus.hidden = true;
      return;
    }
    boosterStatus.hidden = false;
    const active = [];
    if (flashRemaining) active.push(`FLASH ${Math.ceil(flashRemaining)}s`);
    if (staminaRemaining) active.push(`STAMINA ${Math.ceil(staminaRemaining)}s`);
    boosterLabel.textContent = active.join(" · ");
  }

  function updatePrismHud() {
    const label = `${collectedPrismCount} / ${prisms.length}`;
    if (label !== lastPrismLabel) prismCountLabel.textContent = label;
    lastPrismLabel = label;
  }

  function updateStaminaHud() {
    const percent = Math.round(stamina);
    const label = `${percent}%`;
    staminaFill.style.width = `${percent}%`;
    staminaFill.style.background = stamina < 25
      ? "linear-gradient(90deg, #bd6470, #df9b75)"
      : "linear-gradient(90deg, #70bd8b, #d9c477)";
    staminaTrack.setAttribute("aria-valuenow", String(percent));
    if (label !== lastStaminaLabel) staminaLabel.textContent = label;
    lastStaminaLabel = label;
  }

  function saveSessionProgress() {
    const progress = {
      collectedPrismIds: prisms.filter(prism => prism.collected).map(prism => prism.id),
      reachedCheckpointIds: checkpoints.filter(checkpoint => checkpoint.reached).map(checkpoint => checkpoint.id),
      crossedGearIds: gears.filter(gear => gear.crossed).map(gear => gear.label),
      crossedVineGateIds: vineGates.filter(gate => gate.crossed).map(gate => gate.id),
      crossedCurrentIds: currentZones.filter(current => current.crossed).map(current => current.id),
      collectedDiamondIds: diamonds.filter(diamond => diamond.collected).map(diamond => diamond.id),
      completedTrailIds: [...completedTrails],
      collectedChestIds: [...collectedChestIds],
      collectedButterflyIds: [...collectedButterflyIds],
      collectedBoosterIds: [...collectedBoosterIds],
      score,
      bonusPoints,
      gateReached
    };
    try {
      sessionStorage.setItem(sessionProgressKey, JSON.stringify(progress));
    } catch (error) {
      console.warn("Could not save this session's forest progress.", error);
    }
  }

  function restoreSessionProgress() {
    let savedValue;
    try {
      savedValue = sessionStorage.getItem(sessionProgressKey);
    } catch (error) {
      console.warn("Could not read this session's forest progress.", error);
      return;
    }
    if (!savedValue) return;

    let progress;
    try {
      progress = JSON.parse(savedValue);
    } catch (error) {
      console.warn("Saved forest progress is not valid JSON.", error);
      return;
    }
    if (!progress || !Array.isArray(progress.collectedPrismIds) ||
        !Array.isArray(progress.reachedCheckpointIds)) {
      console.warn("Saved forest progress has an unexpected format.");
      return;
    }
    const asStringSet = value => new Set(
      Array.isArray(value) ? value.filter(id => typeof id === "string") : []
    );
    const collectedIds = asStringSet(progress.collectedPrismIds);
    const checkpointIds = asStringSet(progress.reachedCheckpointIds);
    prisms.forEach(prism => { prism.collected = collectedIds.has(prism.id); });
    checkpoints.forEach(checkpoint => { checkpoint.reached = checkpointIds.has(checkpoint.id); });
    gears.forEach(gear => { gear.crossed = asStringSet(progress.crossedGearIds).has(gear.label); });
    vineGates.forEach(gate => { gate.crossed = asStringSet(progress.crossedVineGateIds).has(gate.id); });
    currentZones.forEach(current => { current.crossed = asStringSet(progress.crossedCurrentIds).has(current.id); });
    const diamondIds = asStringSet(progress.collectedDiamondIds);
    diamonds.forEach(diamond => { diamond.collected = diamondIds.has(diamond.id); });
    asStringSet(progress.completedTrailIds).forEach(id => completedTrails.add(id));
    asStringSet(progress.collectedChestIds).forEach(id => collectedChestIds.add(id));
    asStringSet(progress.collectedButterflyIds).forEach(id => collectedButterflyIds.add(id));
    asStringSet(progress.collectedBoosterIds).forEach(id => collectedBoosterIds.add(id));
    treasureChests.forEach(chest => { chest.collected = collectedChestIds.has(chest.id); });
    goldenButterflies.forEach(butterfly => { butterfly.collected = collectedButterflyIds.has(butterfly.id); });
    temporaryBoosters.forEach(booster => { booster.collected = collectedBoosterIds.has(booster.id); });
    collectedPrismCount = prisms.filter(prism => prism.collected).length;
    collectedDiamondCount = diamonds.filter(diamond => diamond.collected).length;
    diamondPoints = diamonds.filter(diamond => diamond.collected)
      .reduce((total, diamond) => total + diamond.points, 0);
    score = Number.isFinite(progress.score) ? Math.max(0, progress.score) : diamondPoints;
    bonusPoints = Number.isFinite(progress.bonusPoints) ? Math.max(0, progress.bonusPoints) : 0;
    const trialStatePresent = Array.isArray(progress.crossedGearIds) &&
      Array.isArray(progress.crossedVineGateIds) && Array.isArray(progress.crossedCurrentIds);
    gateReached = progress.gateReached === true && trialStatePresent &&
      gears.every(gear => gear.crossed) && vineGates.every(gate => gate.crossed) &&
      currentZones.every(current => current.crossed);
  }

  function ensureAudioContext() {
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) return null;
    if (!audioContext) audioContext = new AudioContextConstructor();
    if (audioContext.state === "suspended") {
      audioContext.resume().catch(error => console.warn("Magical audio could not start.", error));
    }
    return audioContext;
  }

  function playMagicalTone(startFrequency, endFrequency, duration, type, volume) {
    const context = ensureAudioContext();
    if (!context) return;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const now = context.currentTime;
    oscillator.type = type || "sine";
    oscillator.frequency.setValueAtTime(startFrequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(endFrequency, now + duration);
    gain.gain.setValueAtTime(.0001, now);
    gain.gain.linearRampToValueAtTime(.07 * (volume === undefined ? 1 : volume), now + .025);
    gain.gain.exponentialRampToValueAtTime(.0001, now + duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(now);
    oscillator.stop(now + duration);
  }

  function startCrystalAmbience() {
    const context = ensureAudioContext();
    if (!context || crystalAudio) return;
    const master = context.createGain();
    master.gain.setValueAtTime(.0001, context.currentTime);
    master.gain.linearRampToValueAtTime(.18, context.currentTime + 1.4);
    master.connect(context.destination);
    const oscillators = [];
    for (const [frequency, volume, type] of [
      [110, .11, "sine"], [164.81, .075, "triangle"], [220, .035, "sine"]
    ]) {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, context.currentTime);
      gain.gain.setValueAtTime(volume, context.currentTime);
      oscillator.connect(gain);
      gain.connect(master);
      oscillator.start();
      oscillators.push(oscillator);
    }
    crystalAudio = { master, oscillators };
    crystalNoteIndex = 0;
    nextCrystalNoteAt = elapsed + .6;
  }

  function stopCrystalAmbience() {
    if (!crystalAudio || !audioContext) return;
    const { master, oscillators } = crystalAudio;
    const stopAt = audioContext.currentTime + .3;
    master.gain.cancelScheduledValues(audioContext.currentTime);
    master.gain.setValueAtTime(master.gain.value, audioContext.currentTime);
    master.gain.linearRampToValueAtTime(.0001, stopAt);
    oscillators.forEach(oscillator => oscillator.stop(stopAt));
    crystalAudio = null;
  }

  function updateCrystalAmbience() {
    if (!crystalAudio || elapsed < nextCrystalNoteAt) return;
    const notes = [392, 523.25, 440, 587.33, 349.23, 523.25, 440, 659.25];
    const note = notes[crystalNoteIndex % notes.length];
    playMagicalTone(note, note * .997, 1.9, "sine", .2);
    crystalNoteIndex++;
    nextCrystalNoteAt = elapsed + 2.8;
  }

  function updatePrisms(delta) {
    for (const prism of prisms) {
      if (!prism.collected && Math.hypot(hero.x - prism.x, hero.y - prism.y) <= prism.radius + 22) {
        prism.collected = true;
        prism.collectedAt = elapsed;
        collectedPrismCount++;
        stamina = Math.min(maxStamina, stamina + 30);
        for (let particleIndex = 0; particleIndex < 14; particleIndex++) {
          const angle = particleIndex * 2.399;
          prismEffects.push({
            x: prism.x,
            y: prism.y,
            vx: Math.cos(angle) * (28 + particleIndex % 4 * 9),
            vy: Math.sin(angle) * (28 + particleIndex % 4 * 9) - 18,
            hue: (prism.hue + particleIndex * 13) % 360,
            size: 2 + particleIndex % 3,
            life: .9,
            maxLife: .9
          });
        }
        updatePrismHud();
        saveSessionProgress();
        playMagicalTone(620, 1040, .24, "sine");
        if (collectedPrismCount === prisms.length) {
          rewardBurstUntil = elapsed + 2.8;
          showMessage("Every prism sings · +30 stamina; the jungle answers your light");
          playMagicalTone(510, 1180, .65, "triangle");
        } else {
          showMessage(`Prism fragment · +30 stamina · ${collectedPrismCount}/${prisms.length}`);
        }
      }
    }
    for (const particle of prismEffects) {
      particle.life -= delta;
      particle.x += particle.vx * delta;
      particle.y += particle.vy * delta;
      particle.vy += 22 * delta;
    }
    prismEffects = prismEffects.filter(particle => particle.life > 0);
  }

  function burstAt(x, y, hue) {
    for (let index = 0; index < 12; index++) {
      const angle = index * 2.399;
      const speed = 26 + index % 4 * 10;
      prismEffects.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 16,
        hue: (hue + index * 11) % 360,
        size: 2 + index % 3,
        life: .8,
        maxLife: .8
      });
    }
  }

  function updateRewards() {
    for (const diamond of diamonds) {
      if (diamond.collected || Math.hypot(hero.x - diamond.x, hero.y - diamond.y) > 25) continue;
      diamond.collected = true;
      diamond.collectedAt = elapsed;
      collectedDiamondCount++;
      diamondPoints += diamond.points;
      score += diamond.points;
      scoreCountLabel.textContent = String(score);
      diamondCountLabel.textContent = `${collectedDiamondCount} / ${diamonds.length}`;
      burstAt(diamond.x, diamond.y, diamond.hue);
      const trail = diamondTrails.find(item => item.id === diamond.trailId);
      if (trail && trail.diamonds.every(item => item.collected) && !completedTrails.has(trail.id)) {
        completedTrails.add(trail.id);
        awardPoints(50, true);
        showMessage(`Diamond trail complete · +50 bonus`);
      } else {
        showMessage(`${diamond.color[0].toUpperCase()}${diamond.color.slice(1)} diamond · +${diamond.points}`);
      }
      playMagicalTone(670, 1080, .2, "sine");
      saveSessionProgress();
    }

    for (const chest of treasureChests) {
      if (chest.collected || Math.hypot(hero.x - chest.x, hero.y - chest.y) > 34) continue;
      chest.collected = true;
      collectedChestIds.add(chest.id);
      awardPoints(75, true);
      burstAt(chest.x, chest.y, 45);
      showMessage("Hidden forest treasure · +75 bonus");
      playMagicalTone(520, 1160, .4, "triangle");
      saveSessionProgress();
    }

    for (const butterfly of goldenButterflies) {
      butterfly.x = butterfly.baseX + Math.sin(elapsed * 1.2 + butterfly.phase) * 17;
      butterfly.y = butterfly.baseY + Math.cos(elapsed * 1.7 + butterfly.phase) * 9;
      if (butterfly.collected ||
          Math.hypot(hero.x - butterfly.x, hero.y - butterfly.y) > 30) continue;
      butterfly.collected = true;
      collectedButterflyIds.add(butterfly.id);
      awardPoints(100, true);
      burstAt(butterfly.x, butterfly.y, 48);
      showMessage("Golden butterfly found · +100 bonus");
      playMagicalTone(760, 1440, .4, "sine");
      saveSessionProgress();
    }

    for (const booster of temporaryBoosters) {
      if (booster.collected || Math.hypot(hero.x - booster.x, hero.y - booster.y) > 28) continue;
      booster.collected = true;
      collectedBoosterIds.add(booster.id);
      if (booster.kind === "flash") {
        flashBoostUntil = elapsed + 12;
        flashReadyAt = Math.min(flashReadyAt, elapsed);
        showMessage("Flashflower collected · faster FLASH for 12 seconds");
      } else {
        staminaBoostUntil = elapsed + 15;
        stamina = maxStamina;
        showMessage("Wildheart collected · full stamina and lighter running for 15 seconds");
      }
      burstAt(booster.x, booster.y, booster.kind === "flash" ? 276 : 145);
      updateFlashHud();
      updateStaminaHud();
      updateBoosterHud();
      playMagicalTone(540, 980, .35, "triangle");
      saveSessionProgress();
    }
  }

  function updateCheckpoints() {
    for (const checkpoint of checkpoints) {
      if (checkpoint.reached || Math.hypot(hero.x - checkpoint.x, hero.y - checkpoint.y) > 76) continue;
      checkpoint.reached = true;
      saveSessionProgress();
      updateProgressHud();
      showMessage(checkpoint.id === "checkpoint-3"
        ? "Final trial checkpoint reached · score and rewards saved"
        : "Forest checkpoint reached · score and rewards saved");
      playMagicalTone(430, 720, .36, "triangle");
    }
    if (Math.hypot(hero.x - moonGate.x, hero.y - moonGate.y) > 82 || gateReached) return;
    const trialComplete = gears.every(gear => gear.crossed) &&
      vineGates.every(gate => gate.crossed) && currentZones.every(current => current.crossed);
    if (!trialComplete) {
      if (elapsed >= (moonGate.warningUntil || 0)) {
        moonGate.warningUntil = elapsed + 3;
        showMessage("The Moonlit Gate is sealed · finish every bridge, vine and current");
      }
      return;
    }
    completeLevel();
  }

  function completeLevel() {
    if (gateReached) return;
    gateReached = true;
    awardPoints(250, true);
    completionStartedAt = elapsed;
    finalScoreLabel.textContent = String(score);
    finalDiamondsLabel.textContent = `${collectedDiamondCount} / ${diamonds.length}`;
    finalBonusesLabel.textContent = String(bonusPoints);
    saveSessionProgress();
    updateLevelSelectState();
    scene = "complete";
    gameScreen.hidden = true;
    completionScreen.hidden = false;
    completionReturnButton.focus();
    playMagicalTone(460, 880, .55, "sine");
    showMessage("The Moonlit Gate opens · Level 1 complete");
  }

  function updateLevelSelectState() {
    const levelTwoUnlocked = gateReached;
    levelOneStatus.textContent = gateReached ? "COMPLETED" : "IN PROGRESS";
    levelTwoStatus.textContent = levelTwoUnlocked ? "UNLOCKED" : "LOCKED · COMPLETE LEVEL 1";
    levelTwoButton.disabled = !levelTwoUnlocked;
  }

  function showLevelSelection() {
    stopCrystalAmbience();
    scene = "levels";
    titleScreen.hidden = true;
    gameScreen.hidden = true;
    gameOverScreen.hidden = true;
    completionScreen.hidden = true;
    levelSelectScreen.hidden = false;
    updateLevelSelectState();
    (gateReached ? levelTwoButton : levelOneButton).focus();
  }

  function enterLevel(level) {
    if (level === 2 && !gateReached) return;
    activeLevel = level;
    stopCrystalAmbience();
    titleScreen.hidden = true;
    levelSelectScreen.hidden = true;
    gameOverScreen.hidden = true;
    completionScreen.hidden = true;
    gameScreen.hidden = false;
    gameScreen.classList.toggle("level-two", level === 2);
    scene = "game";
    if (level === 2) {
      levelLabel.textContent = "LEVEL 2";
      locationName.textContent = "THE FORBIDDEN CRYSTAL KINGDOM";
      sceneRealm.textContent = "THE CRYSTAL DEPTHS";
      sceneTime.textContent = "ANCIENT MAGIC";
      gameHintText.textContent = "Click to move · JUMP / SPACE onto crystals · FLASH the wheel pulse";
      objectiveText.textContent = "Reach each wheel · FLASH on its pulse";
      hero.x = 800;
      hero.y = pathCenterY(hero.x);
      hero.targetX = hero.x;
      hero.targetY = hero.y;
      hero.path = [];
      hero.pathIndex = 0;
      hero.facing = 1;
      crystalJump = null;
      crystalPlatformId = null;
      crystalParticles = [];
      crystalRespawn = { x: hero.x, y: hero.y };
      camera.x = Math.max(0, hero.x - 720);
      camera.y = Math.max(0, hero.y - 450);
      stamina = maxStamina;
      walking = false;
      running = false;
      actionTarget = null;
      pendingBridgeTarget = null;
      waterFall = null;
      message = "";
      flashReadyAt = elapsed;
      gears.forEach((gear, index) => {
        gear.angle = index * .31;
        gear.frozenUntil = 0;
        gear.safeUntilLeave = false;
        gear.bridgeAngle = Math.PI / 2;
        gear.crossingFrom = null;
      });
      pigmentNodes.forEach(node => {
        node.successUntil = 0;
        node.errorUntil = 0;
      });
      syncLevel2Geometry();
      updateCrystalPlatforms(elapsed, .016);
      dangerIndicator.hidden = true;
      updateStaminaHud();
      updateStroboscopeHud();
      updateCrystalChallengeHud();
      startCrystalAmbience();
    } else {
      levelLabel.textContent = "LEVEL 1";
      locationName.textContent = "THE FORGOTTEN GLADE";
      sceneRealm.textContent = "THE WILDERNESS";
      sceneTime.textContent = "AFTER DUSK";
      gameHintText.textContent = "FLASH on the pulse · Follow lit lanes and current arrows · Hold to run";
      crystalJump = null;
      crystalPlatformId = null;
      crystalParticles = [];
      syncLevel2Geometry();
      lastObjectiveLabel = "";
      resetRun();
      updateProgressHud();
    }
    updateMovementHud();
    updateFlashHud();
  }

  function activateFlash() {
    if (scene !== "game" || elapsed < flashReadyAt) return;
    flashReadyAt = elapsed + (flashBoostUntil > elapsed ? 4 : flashCooldown);
    flashBurst = { x: hero.x, y: hero.y, startedAt: elapsed };
    ensureAudioContext();
    const guardianDistance = Math.hypot(guardian.x - hero.x, guardian.y - hero.y);
    const stunnedGuardian = guardianDistance <= flashRange;
    if (stunnedGuardian) {
      guardian.stunnedUntil = elapsed + 3;
      guardian.path = [];
      guardian.pathIndex = 0;
    }
    const nearest = getNearestPigmentNode(flashRange);
    if (!nearest) {
      showMessage("No vine node in range; move closer to a stroboscope");
      playMagicalTone(300, 190, .18, "triangle");
      updateFlashHud();
      return;
    }
    const { node } = nearest;
    const gear = gears[node.gearIndex];
    if (!isNodeWindowOpen(node, elapsed)) {
      node.errorUntil = elapsed + 1.6;
      showMessage(`Timing missed at the ${node.name} node; wait for its pulse`);
      playMagicalTone(310, 185, .3, "sawtooth");
    } else {
      node.errorUntil = 0;
      gear.frozenUntil = elapsed + (activeLevel === 2 ? 6.6 : flashDuration) + bridgeLoweringDuration;
      node.successUntil = gear.frozenUntil;
      gear.safeUntilLeave = isOnBridge(gear, hero.x, hero.y);
      if (pendingBridgeTarget && pendingBridgeTarget.gearIndex === node.gearIndex) {
        hero.targetX = pendingBridgeTarget.x;
        hero.targetY = pendingBridgeTarget.y;
        pendingBridgeTarget = null;
      }
      if (activeLevel === 2) {
        hero.path = [{ x: hero.targetX, y: hero.targetY }];
      } else {
        const route = planPath(hero.targetX, hero.targetY, hero.x, hero.y, 18, "hero");
        hero.path = route.waypoints;
      }
      hero.pathIndex = 0;
      showMessage(`Perfect pulse! ${node.name} gear lowers the bridge`);
      playMagicalTone(560, 980, .42, "sine");
    }
    updateStroboscopeHud();
    updateFlashHud();
  }

  function updateGame(delta) {
    if (activeLevel === 2) {
      updateCrystalGame(delta);
      return;
    }
    updateGears(delta);
    updateFlashHud();
    if (waterFall) {
      if (elapsed - waterFall.startedAt >= .75) {
        hero.x = waterFall.respawnX;
        hero.y = waterFall.respawnY;
        hero.targetX = hero.x;
        hero.targetY = hero.y;
        hero.path = [];
        hero.pathIndex = 0;
        waterFall = null;
      } else {
        walking = false;
        running = false;
        return;
      }
    }
    if (!hero.path.length) {
      for (const gear of gears) {
        const headingAcross = hero.x < gear.x
          ? hero.targetX > gear.x + bridgeHalfLength
          : hero.targetX < gear.x - bridgeHalfLength;
        if (!headingAcross || !isBridgePassable(gear)) continue;
        const route = planPath(hero.targetX, hero.targetY, hero.x, hero.y, 18, "hero");
        hero.path = route.waypoints;
        hero.pathIndex = 0;
        break;
      }
    }
    if (pointerHoldEligible && !dragMoved && !pointerHoldRunning &&
        pointerDownAt !== null && elapsed - pointerDownAt >= .35) {
      pointerHoldRunning = true;
      updateMovementHud();
    }
    walking = false;
    running = (movementMode === "run" || pointerHoldRunning) && stamina > 0;
    const waypoint = hero.path[hero.pathIndex];
    if (waypoint) {
      let dx = waypoint.x - hero.x;
      let dy = waypoint.y - hero.y;
      let distance = Math.hypot(dx, dy);
      const step = Math.min(distance, (running ? heroRunSpeed : heroSpeed) * delta);
      if (distance > 1) {
        dx = dx / distance * step;
        dy = dy / distance * step;
        let nextX = hero.x + dx;
        let nextY = hero.y + dy;
        if (!isBlockedAt(nextX, nextY, 18, "hero")) {
          hero.x = nextX;
          hero.y = nextY;
        } else {
          let moved = false;
          nextX = hero.x + dx;
          if (!isBlockedAt(nextX, hero.y, 18, "hero")) {
            hero.x = nextX;
            moved = true;
          }
          nextY = hero.y + dy;
          if (!isBlockedAt(hero.x, nextY, 18, "hero")) {
            hero.y = nextY;
            moved = true;
          }
          if (!moved) {
            hero.path = [];
            actionTarget = null;
          }
        }
        if (Math.abs(dx) > .05) hero.facing = Math.sign(dx);
        walking = true;
      }
      distance = Math.hypot(waypoint.x - hero.x, waypoint.y - hero.y);
      if (distance < 4) {
        if (!isBlockedAt(waypoint.x, waypoint.y, 18, "hero")) {
          hero.x = waypoint.x;
          hero.y = waypoint.y;
          hero.pathIndex++;
          if (hero.pathIndex >= hero.path.length) {
            hero.path = [];
            hero.pathIndex = 0;
          }
        } else {
          const route = planPath(hero.targetX, hero.targetY, hero.x, hero.y, 18, "hero");
          hero.path = route.waypoints;
          hero.pathIndex = 0;
          if (!hero.path.length) actionTarget = null;
        }
      }
    }

    if (actionTarget && Math.hypot(actionTarget.item.x - hero.x, actionTarget.item.y - hero.y) <= actionTarget.range) {
      activateAction();
    }
    applyCurrentFlow(delta);
    if (walking && running) {
      const drainRate = staminaBoostUntil > elapsed ? staminaDrainRate * .5 : staminaDrainRate;
      stamina = Math.max(0, stamina - drainRate * delta);
    }
    else stamina = Math.min(maxStamina, stamina + staminaRecoveryRate * delta);
    updateStaminaHud();
    updateBoosterHud();
    updatePrisms(delta);
    updateRewards();
    updateCrossingProgress();
    updateCheckpoints();
    updateStroboscopeHud();
    updateBridgeHud();
    updateProgressHud();
    updateGuardian(delta);

    const cameraX = Math.max(0, Math.min(worldMap.width - 1440, hero.x - 720));
    const cameraY = Math.max(0, Math.min(worldMap.height - 900, hero.y - 450));
    const smoothing = 1 - Math.exp(-7 * delta);
    camera.x += (cameraX - camera.x) * smoothing;
    camera.y += (cameraY - camera.y) * smoothing;
  }

  function updateCrystalGame(delta) {
    updateGears(delta);
    syncLevel2Geometry();
    updateCrystalPlatforms(elapsed, delta);
    updateCrystalParticles(delta);

    if (waterFall) {
      if (elapsed - waterFall.startedAt >= .75) {
        hero.x = waterFall.respawnX;
        hero.y = waterFall.respawnY;
        hero.targetX = hero.x;
        hero.targetY = hero.y;
        hero.path = [];
        hero.pathIndex = 0;
        waterFall = null;
        crystalPlatformId = null;
        updateMovementHud();
        showMessage("Elara lands safely · time the next jump");
      } else {
        walking = false;
        running = false;
        updateCrystalCamera(delta);
        updateCrystalAmbience();
        return;
      }
    }

    if (pointerHoldEligible && !dragMoved && !pointerHoldRunning &&
        pointerDownAt !== null && elapsed - pointerDownAt >= .35) {
      pointerHoldRunning = true;
      updateMovementHud();
    }
    walking = false;
    running = (movementMode === "run" || pointerHoldRunning) && stamina > 0;
    if (crystalJump) {
      const progress = Math.min(1, (elapsed - crystalJump.startedAt) / crystalJump.duration);
      const eased = progress * progress * (3 - 2 * progress);
      hero.x = crystalJump.startX + (crystalJump.endX - crystalJump.startX) * eased;
      hero.y = crystalJump.startY + (crystalJump.endY - crystalJump.startY) * eased;
      if (Math.abs(crystalJump.endX - crystalJump.startX) > 1) {
        hero.facing = Math.sign(crystalJump.endX - crystalJump.startX);
      }
      walking = true;
      if (progress >= 1) {
        const landingPlatform = crystalPlatforms.find(platform =>
          platform.id === crystalJump.platformId
        );
        const continueTarget = crystalJump.continueTarget;
        const landingX = landingPlatform ? landingPlatform.x : crystalJump.endX;
        const landingY = landingPlatform ? landingPlatform.y : crystalJump.endY;
        crystalJump = null;
        hero.x = landingX;
        hero.y = landingY;
        updateMovementHud();
        if (isLevel2SurfaceAt(hero.x, hero.y, 0)) {
          updateCrystalSupport();
          burstAt(hero.x, hero.y, 198);
          if (continueTarget &&
              Math.hypot(hero.targetX - hero.x, hero.targetY - hero.y) > 24) {
            hero.path = [{ x: hero.targetX, y: hero.targetY }];
            hero.pathIndex = 0;
          } else {
            hero.targetX = hero.x;
            hero.targetY = hero.y;
          }
        } else {
          beginCrystalFall();
        }
      }
    } else {
      const waypoint = hero.path[hero.pathIndex];
      if (waypoint) {
        const dx = waypoint.x - hero.x;
        const dy = waypoint.y - hero.y;
        const distance = Math.hypot(dx, dy);
        if (distance > 1) {
          const step = Math.min(distance, (running ? heroRunSpeed : heroSpeed) * delta);
          const nextX = hero.x + dx / distance * step;
          const nextY = hero.y + dy / distance * step;
          if (!isBlockedAt(nextX, nextY, 18, "hero")) {
            hero.x = nextX;
            hero.y = nextY;
            if (Math.abs(dx) > .05) hero.facing = Math.sign(dx);
            walking = true;
          } else {
            hero.path = [];
            hero.pathIndex = 0;
            showMessage("Gap ahead · jump onto the moving crystal");
          }
        }
        if (Math.hypot(waypoint.x - hero.x, waypoint.y - hero.y) < 4) {
          hero.x = waypoint.x;
          hero.y = waypoint.y;
          hero.pathIndex++;
          if (hero.pathIndex >= hero.path.length) {
            hero.path = [];
            hero.pathIndex = 0;
          }
        }
      }
      updateCrystalSupport();
    }
    if (walking && running) {
      stamina = Math.max(0, stamina - staminaDrainRate * delta);
    } else {
      stamina = Math.min(maxStamina, stamina + staminaRecoveryRate * delta);
    }
    updateStaminaHud();
    updateFlashHud();
    dangerIndicator.hidden = true;
    updateStroboscopeHud();
    updateCrystalChallengeHud();
    updateCrystalAmbience();

    updateCrystalCamera(delta);
  }

  function updateCrystalChallengeHud() {
    let nearest = crystalChallenges[0];
    for (const challenge of crystalChallenges) {
      if (Math.abs(challenge.gear.x - hero.x) < Math.abs(nearest.gear.x - hero.x)) {
        nearest = challenge;
      }
    }
    const gear = nearest.gear;
    if (isBridgePassable(gear)) {
      bridgeStatus.textContent = `STABLE · WHEEL ${gear.label}`;
    } else if (gear.frozenUntil > elapsed) {
      bridgeStatus.textContent = `LOWERING · WHEEL ${gear.label}`;
    } else {
      bridgeStatus.textContent = `ROTATING · WHEEL ${gear.label}`;
    }
  }

  function updateCrystalCamera(delta) {
    const cameraX = Math.max(0, Math.min(worldMap.width - 1440, hero.x - 720));
    const cameraY = Math.max(0, Math.min(worldMap.height - 900, hero.y - 450));
    const smoothing = 1 - Math.exp(-7 * delta);
    camera.x += (cameraX - camera.x) * smoothing;
    camera.y += (cameraY - camera.y) * smoothing;
  }

  function applyCurrentFlow(delta) {
    for (const current of currentZones) {
      if (Math.abs(hero.x - current.x) > current.halfWidth) continue;
      const flow = Math.sin((elapsed + current.phaseOffset) * Math.PI * 2 / current.period);
      current.direction = flow >= 0 ? 1 : -1;
      const offsetFromLane = hero.y - (current.y + current.safeOffset);
      if (Math.abs(offsetFromLane) < current.safeHalfWidth) continue;
      const drift = current.direction * Math.abs(flow) * 48 * delta;
      const nextY = hero.y + drift;
      if (Math.abs(nextY - pathCenterY(hero.x)) + 18 <= walkableHalfWidth &&
          !isBlockedAt(hero.x, nextY, 18, "hero")) {
        hero.y = nextY;
      }
    }
  }

  function updateGuardian(delta) {
    if (scene !== "game") return;
    const currentDistance = Math.hypot(hero.x - guardian.x, hero.y - guardian.y);
    const approach = Math.max(0, Math.min(1, (1100 - currentDistance) / 1100));
    guardian.speed = 96 + approach * 44;

    if (guardian.stunnedUntil > elapsed) {
      guardian.path = [];
    } else {
      const safeFollowDistance = 270;
      const targetFollowDistance = 320;
      if (currentDistance <= safeFollowDistance) guardian.path = [];
      if (currentDistance > targetFollowDistance &&
          (elapsed >= guardian.nextPathAt ||
            Math.hypot(hero.x - guardian.lastTargetX, hero.y - guardian.lastTargetY) > 70)) {
        const towardHeroX = (hero.x - guardian.x) / currentDistance;
        const towardHeroY = (hero.y - guardian.y) / currentDistance;
        const targetX = hero.x - towardHeroX * targetFollowDistance;
        const targetY = hero.y - towardHeroY * targetFollowDistance;
        const route = planPath(targetX, targetY, guardian.x, guardian.y, guardian.radius, "guardian");
        guardian.path = route.waypoints;
        guardian.pathIndex = 0;
        guardian.nextPathAt = elapsed + .34;
        guardian.lastTargetX = hero.x;
        guardian.lastTargetY = hero.y;
      }

      const waypoint = guardian.path[guardian.pathIndex];
      if (waypoint) {
        const dx = waypoint.x - guardian.x;
        const dy = waypoint.y - guardian.y;
        const distance = Math.hypot(dx, dy);
        const safeStep = Math.max(0, currentDistance - safeFollowDistance);
        const step = Math.min(distance, guardian.speed * delta, safeStep);
        if (distance > 1) {
          const moveX = dx / distance * step;
          const moveY = dy / distance * step;
          if (!isBlockedAt(guardian.x + moveX, guardian.y + moveY, guardian.radius, "guardian")) {
            guardian.x += moveX;
            guardian.y += moveY;
          } else if (!isBlockedAt(guardian.x + moveX, guardian.y, guardian.radius, "guardian")) {
            guardian.x += moveX;
          } else if (!isBlockedAt(guardian.x, guardian.y + moveY, guardian.radius, "guardian")) {
            guardian.y += moveY;
          } else {
            guardian.path = [];
            guardian.nextPathAt = elapsed;
          }
        }
        if (Math.abs(dx) > .05) guardian.facing = Math.sign(dx);
        if (Math.hypot(waypoint.x - guardian.x, waypoint.y - guardian.y) < 4) {
          if (!isBlockedAt(waypoint.x, waypoint.y, guardian.radius, "guardian") &&
              Math.hypot(hero.x - waypoint.x, hero.y - waypoint.y) >= safeFollowDistance) {
            guardian.x = waypoint.x;
            guardian.y = waypoint.y;
            guardian.pathIndex++;
            if (guardian.pathIndex >= guardian.path.length) {
              guardian.path = [];
              guardian.pathIndex = 0;
            }
          } else {
            guardian.path = [];
            guardian.nextPathAt = elapsed;
          }
        }
      }
    }

    const distance = Math.hypot(hero.x - guardian.x, hero.y - guardian.y);
    const warning = distance < 850;
    dangerIndicator.hidden = !warning;
    if (warning) {
      dangerIndicator.classList.remove("is-close");
      dangerText.textContent = "SOMETHING WATCHES FROM THE VINES";
    }
  }

  function drawGuardian(x, y, time, stunned, facing) {
    const concealment = (Math.sin(time * .57 + x * .006) + 1) / 2;
    if (concealment < .2 && !stunned) return;
    ctx.save();
    ctx.translate(x, y - 10 + Math.sin(time * 1.8 + x) * 1.2);
    if (facing === -1) ctx.scale(-1, 1);
    ctx.globalAlpha = stunned ? .22 : .05 + concealment * .08;
    ctx.fillStyle = "rgb(4 8 13 / 92%)";
    ctx.beginPath();
    ctx.ellipse(0, 7, 45, 8, Math.sin(time + x) * .04, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = .08 + concealment * .1;
    ctx.fillStyle = "rgb(14 25 21 / 76%)";
    ctx.beginPath();
    ctx.ellipse(-22 + Math.sin(time * 1.4 + x) * 3, 0, 27, 9, -.12, 0, Math.PI * 2);
    ctx.ellipse(20 - Math.sin(time * 1.4 + x) * 3, -1, 25, 8, .12, 0, Math.PI * 2);
    ctx.fill();

    const eyesVisible = stunned || concealment > .64 || Math.sin(time * .83 + x) > .91;
    if (eyesVisible) {
      const eyePulse = .68 + Math.sin(time * 4 + x) * .24;
      ctx.globalAlpha = stunned ? .92 : .24 + concealment * .43;
      const eyeColor = stunned ? "rgba(255, 223, 164, ALPHA)" : "rgba(190, 119, 255, ALPHA)";
      glow(-11, -11, 22, eyeColor, .38 * eyePulse);
      glow(11, -11, 22, eyeColor, .38 * eyePulse);
      ctx.fillStyle = stunned ? `rgba(255, 228, 176, ${eyePulse})` : `rgba(213, 168, 255, ${eyePulse})`;
      ctx.beginPath();
      ctx.ellipse(-11, -11, 3.3, 1.25, -.06, 0, Math.PI * 2);
      ctx.ellipse(11, -11, 3.3, 1.25, .06, 0, Math.PI * 2);
      ctx.fill();
    }
    if (concealment > .72) {
      ctx.globalAlpha = .12 + concealment * .12;
      for (let mote = 0; mote < 3; mote++) {
        const px = Math.sin(time * .75 + mote * 2 + x) * (22 + mote * 8);
        const py = Math.cos(time * 1.1 + mote * 1.7) * 5;
        glow(px, py, 9, "rgba(172, 119, 232, ALPHA)", .18);
        ctx.fillStyle = "rgb(188 148 225 / 55%)";
        ctx.beginPath();
        ctx.arc(px, py, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawHero(x, y, time, facing, isWalking, animated, isRunning) {
    ctx.save();
    const gaitSpeed = isRunning ? 15 : 10;
    const bob = animated
      ? isWalking ? Math.abs(Math.sin(time * gaitSpeed)) * (isRunning ? 3 : 2.1) : Math.sin(time * 1.6) * 1.2
      : Math.sin(time * 2.6) * 2;
    const stride = animated && isWalking ? Math.sin(time * gaitSpeed) * (isRunning ? 7.5 : 5) : 0;
    const capeSway = animated
      ? Math.sin(time * (isWalking ? gaitSpeed : 1.4)) * (isWalking ? (isRunning ? 8 : 4) : 1.5)
      : 0;
    ctx.translate(x, y + bob);
    ctx.scale(facing, 1);
    ctx.fillStyle = "rgb(5 7 11 / 36%)";
    ctx.beginPath();
    ctx.ellipse(0, 43, 34, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // The handheld light and cloak provide a clear, repeatable silhouette.
    ctx.fillStyle = "#641f3c";
    ctx.beginPath();
    ctx.moveTo(-10, -8);
    ctx.quadraticCurveTo(-36, 1, -39, 43);
    ctx.quadraticCurveTo(-15, 37, 1 + capeSway * .35, 43);
    ctx.quadraticCurveTo(18, 35, 35 + capeSway, 42);
    ctx.quadraticCurveTo(27, 7, 10, -10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#a04c60";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-12, -4);
    ctx.quadraticCurveTo(-22, 19, -22, 38);
    ctx.stroke();

    if (!animated) {
      ctx.fillStyle = "#c5a178";
      ctx.beginPath();
      ctx.moveTo(-10, 30);
      ctx.lineTo(-8, 45);
      ctx.lineTo(-1, 45);
      ctx.lineTo(0, 30);
      ctx.moveTo(7, 30);
      ctx.lineTo(9, 45);
      ctx.lineTo(16, 45);
      ctx.lineTo(16, 30);
      ctx.fill();
      ctx.fillStyle = "#252438";
      ctx.fillRect(-10, 42, 11, 5);
      ctx.fillRect(8, 42, 11, 5);
    } else {
      ctx.strokeStyle = "#c5a178";
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-6, 28);
      ctx.lineTo(-7 + stride, 42);
      ctx.moveTo(10, 28);
      ctx.lineTo(10 - stride, 42);
      ctx.stroke();
      ctx.fillStyle = "#252438";
      ctx.fillRect(-12 + stride, 41, 12, 5);
      ctx.fillRect(5 - stride, 41, 12, 5);
    }

    ctx.fillStyle = "#e7d5b8";
    ctx.beginPath();
    ctx.moveTo(-13, -12);
    ctx.lineTo(-17, 26);
    ctx.quadraticCurveTo(0, 34, 18, 25);
    ctx.lineTo(12, -11);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#53654d";
    ctx.beginPath();
    ctx.moveTo(-9, -11);
    ctx.lineTo(0, 22);
    ctx.lineTo(10, -10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#c8a05a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 19);
    ctx.stroke();

    ctx.fillStyle = "#e3b99a";
    ctx.beginPath();
    ctx.ellipse(0, -24, 12, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#392534";
    ctx.beginPath();
    ctx.moveTo(-12, -24);
    ctx.bezierCurveTo(-17, -47, -3, -55, 8, -43);
    ctx.quadraticCurveTo(24, -36, 14, -14);
    ctx.quadraticCurveTo(8, -24, 8, -34);
    ctx.quadraticCurveTo(-1, -24, -12, -24);
    ctx.fill();
    ctx.fillStyle = "#f0e3c9";
    ctx.beginPath();
    ctx.arc(4, -25, 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgb(133 75 78 / 80%)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(2, -18);
    ctx.quadraticCurveTo(5, -16, 8, -18);
    ctx.stroke();

    ctx.strokeStyle = "#d9b997";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-14, -1);
    ctx.lineTo(-22, 11);
    ctx.moveTo(12, -2);
    ctx.lineTo(22, 7 + (animated && isWalking ? Math.sin(time * gaitSpeed + Math.PI) * 2 : 0));
    ctx.stroke();
    const flashX = 25;
    const flashY = 3 + Math.sin(time * 3) * 2;
    glow(flashX, flashY, 48, "rgba(255, 220, 137, ALPHA)", .34);
    ctx.fillStyle = "#f4d38b";
    ctx.beginPath();
    ctx.arc(flashX, flashY, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff4d6";
    ctx.beginPath();
    ctx.arc(flashX, flashY, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function render(timestamp) {
    const delta = Math.min((timestamp - lastFrame) / 1000 || 0, .04);
    lastFrame = timestamp;
    elapsed += delta;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.scale(width / 1440, height / 900);
    if (scene === "title" || scene === "levels") {
      drawEnvironment(elapsed);
      if (scene === "title") {
        drawGuardian(1010, 516, elapsed);
        drawHero(692 + Math.sin(elapsed * .7) * 5, 610, elapsed, 1);
      }
    } else {
      if (scene === "game") updateGame(delta);
      else if (activeLevel === 1) updateGears(delta);
      drawGameWorld(elapsed);
    }
    ctx.restore();
    window.requestAnimationFrame(render);
  }

  function resetRun() {
    const savedCheckpoint = [...checkpoints].reverse().find(checkpoint => checkpoint.reached);
    hero.x = savedCheckpoint ? Math.min(worldMap.width - 100, savedCheckpoint.x + 30) : 800;
    hero.y = pathCenterY(hero.x);
    hero.targetX = hero.x;
    hero.targetY = hero.y;
    hero.path = [];
    hero.pathIndex = 0;
    hero.facing = 1;
    camera.x = Math.max(0, hero.x - 720);
    camera.y = Math.max(0, hero.y - 450);
    guardian.x = guardianSpawn.x;
    guardian.y = guardianSpawn.y;
    guardian.facing = -1;
    guardian.speed = 0;
    guardian.stunnedUntil = 0;
    guardian.path = [];
    guardian.pathIndex = 0;
    guardian.nextPathAt = elapsed + .5;
    guardian.lastTargetX = hero.x;
    guardian.lastTargetY = hero.y;
    gears.forEach((gear, index) => {
      gear.angle = index * .31;
      gear.frozenUntil = 0;
      gear.safeUntilLeave = false;
      gear.bridgeAngle = Math.PI / 2;
      gear.crossingFrom = null;
    });
    vineGates.forEach(gate => { gate.crossingFrom = null; });
    currentZones.forEach(current => { current.crossingFrom = null; });
    pigmentNodes.forEach(node => {
      node.successUntil = 0;
      node.errorUntil = 0;
    });
    lanterns.forEach(lantern => { lantern.lit = false; });
    worldMushrooms.forEach(mushroom => { mushroom.awakened = false; });
    actionTarget = null;
    fireflyGlowUntil = 0;
    rewardBurstUntil = 0;
    pendingBridgeTarget = null;
    waterFall = null;
    moonseedGiftAwarded = gears.every(gear => gear.crossed);
    giftStatusRow.hidden = !moonseedGiftAwarded;
    flashBoostUntil = 0;
    staminaBoostUntil = 0;
    flashReadyAt = elapsed;
    flashBurst = null;
    message = "";
    messageUntil = 0;
    walking = false;
    running = false;
    stamina = maxStamina;
    pointerDownAt = null;
    pointerHoldEligible = false;
    pointerHoldRunning = false;
    setMovementMode("walk");
    dangerIndicator.hidden = true;
    dangerIndicator.classList.remove("is-close");
    dragPointerId = null;
    dragStartWorld = null;
    dragCandidate = false;
    dragMoved = false;
    draggingHero = false;
    updateFlashHud();
    updateStaminaHud();
    updatePrismHud();
    updateProgressHud();
    updateStroboscopeHud();
    updateBridgeHud();
  }

  function enterGame() {
    activeLevel = 1;
    syncLevel2Geometry();
    stopCrystalAmbience();
    gameScreen.classList.remove("level-two");
    levelSelectScreen.hidden = true;
    levelLabel.textContent = "LEVEL 1";
    locationName.textContent = "THE FORGOTTEN GLADE";
    sceneRealm.textContent = "THE WILDERNESS";
    sceneTime.textContent = "AFTER DUSK";
    gameHintText.textContent = "FLASH on the pulse · Follow lit lanes and current arrows · Hold to run";
    lastObjectiveLabel = "";
    titleScreen.hidden = true;
    modal.hidden = true;
    gameOverScreen.hidden = true;
    if (gateReached) {
      scene = "complete";
      gameScreen.hidden = true;
      completionScreen.hidden = false;
      finalScoreLabel.textContent = String(score);
      finalDiamondsLabel.textContent = `${collectedDiamondCount} / ${diamonds.length}`;
      finalBonusesLabel.textContent = String(bonusPoints);
      return;
    }
    scene = "game";
    completionScreen.hidden = true;
    gameScreen.hidden = false;
    resetRun();
  }

  function restartGame() {
    activeLevel = 1;
    syncLevel2Geometry();
    stopCrystalAmbience();
    gameScreen.classList.remove("level-two");
    scene = "game";
    gameOverScreen.hidden = true;
    completionScreen.hidden = true;
    gameScreen.hidden = false;
    resetRun();
  }

  function returnToTitle() {
    stopCrystalAmbience();
    scene = "title";
    gameScreen.hidden = true;
    gameOverScreen.hidden = true;
    completionScreen.hidden = true;
    levelSelectScreen.hidden = true;
    titleScreen.hidden = false;
  } 

  document.getElementById("play-button").addEventListener("click", enterGame);
  document.getElementById("modal-play-button").addEventListener("click", enterGame);
  document.getElementById("title-level-select").addEventListener("click", showLevelSelection);
  document.getElementById("completion-level-select").addEventListener("click", showLevelSelection);
  document.getElementById("level-select-back").addEventListener("click", returnToTitle);
  levelOneButton.addEventListener("click", () => enterLevel(1));
  levelTwoButton.addEventListener("click", () => enterLevel(2));
  document.getElementById("back-button").addEventListener("click", returnToTitle);
  restartButton.addEventListener("click", restartGame);
  completionReturnButton.addEventListener("click", () => {
    activeLevel = 1;
    gameScreen.classList.remove("level-two");
    completionScreen.hidden = true;
    gameScreen.hidden = false;
    scene = "game";
    showMessage("Level 1 complete · explore the glade or return to the title");
  });
  document.getElementById("instructions-button").addEventListener("click", () => {
    modal.hidden = false;
    document.getElementById("close-instructions").focus();
  });
  document.getElementById("close-instructions").addEventListener("click", () => {
    modal.hidden = true;
    document.getElementById("instructions-button").focus();
  });
  modal.addEventListener("click", event => {
    if (event.target === modal) modal.hidden = true;
  });
  document.addEventListener("keydown", event => {
    if (scene === "game" && activeLevel === 2 && event.code === "Space" && !event.repeat) {
      event.preventDefault();
      jumpCrystalHero();
      return;
    }
    if (scene === "game" && !event.repeat && event.key.toLowerCase() === "f") {
      event.preventDefault();
      activateFlash();
      return;
    }
    if (event.key === "Escape" && !modal.hidden) {
      modal.hidden = true;
      document.getElementById("instructions-button").focus();
    }
  });
  flashButton.addEventListener("click", activateFlash);
  walkButton.addEventListener("click", () => setMovementMode("walk"));
  runButton.addEventListener("click", () => setMovementMode("run"));
  jumpButton.addEventListener("click", jumpCrystalHero);
  document.addEventListener("pointerdown", event => {
    const target = event.target instanceof Element ? event.target : null;
    if (scene !== "game" || event.button !== 0 || !target ||
        target.closest("button, .game-hint, .game-location, .game-topbar")) return;
    const worldPoint = pointerWorldPosition(event);
    if (!worldPoint) return;
    ensureAudioContext();
    dragPointerId = event.pointerId;
    dragStartX = event.clientX;
    dragStartY = event.clientY;
    lastDragPlanAt = elapsed;
    dragStartWorld = worldPoint;
    dragCandidate = Math.abs(hero.x - worldPoint.x) < 48 && Math.abs(hero.y - worldPoint.y) < 66;
    dragMoved = false;
    draggingHero = false;
    pointerDownAt = elapsed;
    pointerHoldEligible = false;
    pointerHoldRunning = false;
    actionTarget = null;
    if (dragCandidate) {
      dragOffsetX = hero.x - worldPoint.x;
      dragOffsetY = hero.y - worldPoint.y;
      lastDragTarget = { x: hero.x, y: hero.y };
    } else {
      lastDragTarget = guideToPointer(event, true);
      pointerHoldEligible = !isBlockedAt(worldPoint.x, worldPoint.y, 18, "hero") &&
        hero.path.length > 0 && !actionTarget;
    }
    updateMovementHud();
  });
  window.addEventListener("pointermove", event => {
    if (dragPointerId === null || event.pointerId !== dragPointerId ||
        Math.hypot(event.clientX - dragStartX, event.clientY - dragStartY) < 7) return;
    dragMoved = true;
    pointerHoldEligible = false;
    pointerHoldRunning = false;
    updateMovementHud();
    if (dragCandidate) draggingHero = true;
    const point = pointerWorldPosition(event);
    if (!point || elapsed - lastDragPlanAt < .12) return;
    const destination = dragCandidate
      ? { x: point.x + dragOffsetX, y: point.y + dragOffsetY }
      : point;
    if (lastDragTarget && Math.hypot(destination.x - lastDragTarget.x, destination.y - lastDragTarget.y) < 42) return;
    actionTarget = null;
    setDestination(destination.x, destination.y);
    lastDragTarget = destination;
    lastDragPlanAt = elapsed;
  });
  function stopPointerGuide(event) {
    if (dragPointerId === null || event.pointerId !== dragPointerId) return;
    if (dragMoved) {
      const point = pointerWorldPosition(event);
      if (point) {
        actionTarget = null;
        setDestination(
          point.x + (dragCandidate ? dragOffsetX : 0),
          point.y + (dragCandidate ? dragOffsetY : 0)
        );
      }
    } else if (dragCandidate) {
      const releasePoint = dragStartWorld;
      if (releasePoint) {
        const selected = activeLevel === 1 ? chooseAction(releasePoint.x, releasePoint.y) : null;
        if (selected) {
          actionTarget = { item: selected.item, kind: selected.kind, range: selected.range };
          const dx = selected.item.x - hero.x;
          const dy = selected.item.y - hero.y;
          const distance = Math.hypot(dx, dy) || 1;
          const approach = Math.max(0, selected.range - 8);
          setDestination(selected.item.x - dx / distance * approach, selected.item.y - dy / distance * approach);
        } else {
          setDestination(releasePoint.x, releasePoint.y);
        }
      }
    }
    dragPointerId = null;
    pointerDownAt = null;
    pointerHoldEligible = false;
    pointerHoldRunning = false;
    lastDragTarget = null;
    dragStartWorld = null;
    dragCandidate = false;
    dragMoved = false;
    draggingHero = false;
    updateMovementHud();
  }
  window.addEventListener("pointerup", stopPointerGuide);
  window.addEventListener("pointercancel", stopPointerGuide);
  buildWorld();
  buildRewards();
  restoreSessionProgress();
  updateFlashHud();
  updateMovementHud();
  updateProgressHud();
  updatePrismHud();
  updateScoreHud();
  updateBoosterHud();
  updateStaminaHud();
  updateStroboscopeHud();
  window.addEventListener("resize", resize);
  resize();
  window.requestAnimationFrame(render);
})();
