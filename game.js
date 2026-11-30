"use strict";

(() => {
  const canvas = document.getElementById("forest");
  const ctx = canvas.getContext("2d");
  const titleScreen = document.getElementById("title-screen");
  const gameScreen = document.getElementById("game-screen");
  const modal = document.getElementById("instructions-modal");
  const hero = { x: 620, y: 565, targetX: 620, targetY: 565, facing: 1 };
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
  let width = 0;
  let height = 0;
  let scene = "title";
  let lastFrame = 0;
  let elapsed = 0;
  let dpr = 1;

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

  function drawMushroom(x, y, scale, variant, time) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const colors = variant === 0 ? ["#d9b95e", "#ffe4a0", "245, 190, 90"] :
      variant === 1 ? ["#9a77c8", "#dec1ff", "172, 119, 234"] :
        ["#c27086", "#ffc2ce", "237, 114, 147"];
    const pulse = .8 + Math.sin(time * 2.3 + x) * .13;
    glow(0, -21, 49, `rgba(${colors[2]}, ALPHA)`, .2 * pulse);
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

  function drawLantern(x, y, time) {
    glow(x, y - 10, 112, "rgba(255, 187, 83, ALPHA)", .2 + Math.sin(time * 2) * .025);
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

  function drawGuardian(x, y, time) {
    ctx.save();
    ctx.translate(x, y + Math.sin(time * 1.2) * 6);
    const aura = ctx.createRadialGradient(0, 1, 4, 0, 1, 135);
    aura.addColorStop(0, "rgb(111 66 155 / 25%)");
    aura.addColorStop(1, "rgb(98 57 143 / 0%)");
    ctx.fillStyle = aura;
    ctx.fillRect(-145, -160, 290, 300);
    ctx.fillStyle = "rgb(9 9 19 / 82%)";
    ctx.beginPath();
    ctx.moveTo(-55, 106);
    ctx.bezierCurveTo(-103, 55, -66, 10, -63, -32);
    ctx.bezierCurveTo(-83, -101, -39, -132, 0, -137);
    ctx.bezierCurveTo(45, -130, 77, -93, 62, -37);
    ctx.bezierCurveTo(78, 1, 109, 46, 60, 106);
    ctx.quadraticCurveTo(16, 81, -7, 122);
    ctx.quadraticCurveTo(-28, 82, -55, 106);
    ctx.fill();
    ctx.strokeStyle = "rgb(111 74 144 / 30%)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-55, 51);
    ctx.quadraticCurveTo(-111, 21, -99, -14);
    ctx.moveTo(55, 47);
    ctx.quadraticCurveTo(104, 22, 97, -18);
    ctx.stroke();

    const eyePulse = .72 + Math.sin(time * 3) * .2;
    glow(-20, -69, 34, "rgba(190, 105, 255, ALPHA)", .4 * eyePulse);
    glow(20, -69, 34, "rgba(190, 105, 255, ALPHA)", .4 * eyePulse);
    ctx.fillStyle = `rgba(211, 147, 255, ${eyePulse})`;
    ctx.beginPath();
    ctx.ellipse(-20, -69, 5, 2.4, -.1, 0, Math.PI * 2);
    ctx.ellipse(20, -69, 5, 2.4, .1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawHero(x, y, time, facing) {
    ctx.save();
    ctx.translate(x, y + Math.sin(time * 2.6) * 2);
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
    ctx.quadraticCurveTo(-15, 37, 1, 43);
    ctx.quadraticCurveTo(18, 35, 35, 42);
    ctx.quadraticCurveTo(27, 7, 10, -10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#a04c60";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-12, -4);
    ctx.quadraticCurveTo(-22, 19, -22, 38);
    ctx.stroke();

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
    ctx.lineTo(22, 7);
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
    if (scene === "game") {
      const dx = hero.targetX - hero.x;
      const dy = hero.targetY - hero.y;
      const distance = Math.hypot(dx, dy);
      if (distance > 2) {
        const step = Math.min(distance, delta * 185);
        hero.x += dx / distance * step;
        hero.y += dy / distance * step;
        if (Math.abs(dx) > 2) hero.facing = Math.sign(dx);
      }
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.scale(width / 1440, height / 900);
    drawEnvironment(elapsed);
    drawGuardian(1010, 516, elapsed);
    if (scene === "title") {
      drawHero(692 + Math.sin(elapsed * .7) * 5, 610, elapsed, 1);
    } else {
      drawHero(hero.x, hero.y, elapsed, hero.facing);
    }
    ctx.restore();
    window.requestAnimationFrame(render);
  }

  function enterGame() {
    scene = "game";
    titleScreen.hidden = true;
    modal.hidden = true;
    gameScreen.hidden = false;
    hero.x = 620;
    hero.y = 565;
    hero.targetX = 620;
    hero.targetY = 565;
  }

  function returnToTitle() {
    scene = "title";
    gameScreen.hidden = true;
    titleScreen.hidden = false;
  }

  document.getElementById("play-button").addEventListener("click", enterGame);
  document.getElementById("modal-play-button").addEventListener("click", enterGame);
  document.getElementById("back-button").addEventListener("click", returnToTitle);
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
    if (event.key === "Escape" && !modal.hidden) {
      modal.hidden = true;
      document.getElementById("instructions-button").focus();
    }
  });
  canvas.addEventListener("click", event => {
    if (scene !== "game") return;
    const bounds = canvas.getBoundingClientRect();
    hero.targetX = (event.clientX - bounds.left) / bounds.width * 1440;
    hero.targetY = (event.clientY - bounds.top) / bounds.height * 900;
    hero.targetX = Math.max(100, Math.min(1340, hero.targetX));
    hero.targetY = Math.max(225, Math.min(825, hero.targetY));
  });
  window.addEventListener("resize", resize);
  resize();
  window.requestAnimationFrame(render);
})();