// GOBBLE DASH — all art is drawn here with canvas vector shapes.
// No image files, no network: the game is fully self-contained.
'use strict';

const Draw = (() => {
  // Autumn dusk palette.
  const SKY_TOP = '#2b1a4d';
  const SKY_MID = '#b34a2e';
  const SKY_LOW = '#f2a541';
  const HILL_FAR = '#5c2e4a';
  const HILL_NEAR = '#3d2337';
  const GROUND = '#6b4423';
  const GROUND_DARK = '#54341a';
  const FURROW = '#4a2c12';

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function ellipse(ctx, x, y, rx, ry) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  }

  // --- Background -------------------------------------------------------
  // scroll: pixels scrolled (world moves left). t: seconds for clouds/leaves.
  function background(ctx, W, H, scroll, t, seed) {
    // Sky.
    const sky = ctx.createLinearGradient(0, 0, 0, H * 0.62);
    sky.addColorStop(0, SKY_TOP);
    sky.addColorStop(0.55, SKY_MID);
    sky.addColorStop(1, SKY_LOW);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H * 0.62);

    // Low sun.
    const sunX = W * 0.78;
    const sunY = H * 0.42;
    const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 150);
    glow.addColorStop(0, 'rgba(255, 236, 170, 0.95)');
    glow.addColorStop(0.35, 'rgba(255, 190, 90, 0.55)');
    glow.addColorStop(1, 'rgba(255, 190, 90, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
    ctx.fillStyle = '#ffe9a8';
    ellipse(ctx, sunX, sunY, 34, 34);
    ctx.fill();

    // Clouds (drift slowly).
    ctx.fillStyle = 'rgba(255, 214, 170, 0.35)';
    for (let i = 0; i < 4; i++) {
      const cx = ((i * 397 + 120 - t * 12) % (W + 320) + (W + 320)) % (W + 320) - 160;
      const cy = 70 + i * 38;
      ellipse(ctx, cx, cy, 70, 18);
      ctx.fill();
      ellipse(ctx, cx + 44, cy + 6, 52, 14);
      ctx.fill();
      ellipse(ctx, cx - 48, cy + 8, 44, 12);
      ctx.fill();
    }

    // Far hills.
    ctx.fillStyle = HILL_FAR;
    ctx.beginPath();
    ctx.moveTo(0, H * 0.55);
    for (let x = 0; x <= W; x += 40) {
      ctx.lineTo(x, H * 0.55 - Math.sin((x + scroll * 0.15) * 0.004) * 34 - 18);
    }
    ctx.lineTo(W, H * 0.62);
    ctx.lineTo(0, H * 0.62);
    ctx.closePath();
    ctx.fill();

    // Barn on the far hill (fixed in world space, scrolls slowly).
    const barnX = W * 0.2 - ((scroll * 0.15) % (W + 400));
    const barnY = H * 0.5 - Math.sin((barnX + scroll * 0.15) * 0.004) * 34 - 18;
    drawBarn(ctx, barnX, barnY, 1);

    // Near hills.
    ctx.fillStyle = HILL_NEAR;
    ctx.beginPath();
    ctx.moveTo(0, H * 0.62);
    for (let x = 0; x <= W; x += 40) {
      ctx.lineTo(x, H * 0.62 - Math.sin((x + scroll * 0.3) * 0.006 + 2) * 22 - 8);
    }
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    // Ground.
    ctx.fillStyle = GROUND;
    ctx.fillRect(0, H * 0.66, W, H * 0.34);
    // Three furrow lanes.
    const lanes = [470, 560, 650];
    ctx.fillStyle = FURROW;
    lanes.forEach((y) => {
      ctx.fillRect(0, y - 26, W, 52);
    });
    // Furrow dashes scrolling with the world.
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    const dashOff = scroll % 90;
    lanes.forEach((y) => {
      for (let x = -dashOff; x < W; x += 90) {
        ctx.fillRect(x, y - 4, 44, 8);
      }
    });
    // Grass tufts at the top edge of the ground.
    ctx.strokeStyle = '#7d9b3a';
    ctx.lineWidth = 3;
    for (let i = 0; i < 26; i++) {
      const gx = ((i * 173 - scroll * 0.9) % (W + 80) + (W + 80)) % (W + 80) - 40;
      const gy = H * 0.66 + 6 + (i % 3) * 4;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx - 5, gy - 12);
      ctx.moveTo(gx + 4, gy);
      ctx.lineTo(gx + 8, gy - 14);
      ctx.moveTo(gx + 9, gy);
      ctx.lineTo(gx + 13, gy - 10);
      ctx.stroke();
    }
    // Falling leaves.
    ctx.fillStyle = 'rgba(242, 165, 65, 0.85)';
    const rng = mulberry32(seed + 7);
    for (let i = 0; i < 14; i++) {
      const lx = (rng() * (W + 100) + t * 30 * (0.5 + rng() * 0.5)) % (W + 100) - 50;
      const ly = (rng() * H * 0.6 + t * 46 * (0.6 + rng() * 0.6)) % (H * 0.7);
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(Math.sin(t * 2 + i) * 0.7);
      ellipse(ctx, 0, 0, 7, 4);
      ctx.fill();
      ctx.restore();
    }
    // Fence line along the back of the field.
    ctx.strokeStyle = '#8a6b45';
    ctx.lineWidth = 5;
    for (let i = 0; i < 9; i++) {
      const fx = ((i * 190 - scroll * 0.5) % (W + 200) + (W + 200)) % (W + 200) - 100;
      ctx.beginPath();
      ctx.moveTo(fx, H * 0.66 - 26);
      ctx.lineTo(fx, H * 0.66 + 2);
      ctx.stroke();
    }
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, H * 0.66 - 18);
    ctx.lineTo(W, H * 0.66 - 18);
    ctx.moveTo(0, H * 0.66 - 6);
    ctx.lineTo(W, H * 0.66 - 6);
    ctx.stroke();
  }

  function drawBarn(ctx, x, baseY, s) {
    ctx.save();
    ctx.translate(x, baseY);
    ctx.scale(s, s);
    ctx.fillStyle = '#a33327';
    ctx.fillRect(-52, -64, 104, 64);
    ctx.fillStyle = '#7c241b';
    ctx.beginPath();
    ctx.moveTo(-60, -64);
    ctx.lineTo(0, -96);
    ctx.lineTo(60, -64);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f5e6c8';
    ctx.fillRect(-14, -34, 28, 34);
    ctx.strokeStyle = '#f5e6c8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-14, -34);
    ctx.lineTo(14, 0);
    ctx.moveTo(14, -34);
    ctx.lineTo(-14, 0);
    ctx.stroke();
    ctx.restore();
  }

  // --- Characters & props (drawn at x, y = feet/baseline, facing right) --
  function turkey(ctx, x, y, s, runPhase, jumping) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    const legSwing = jumping ? 0.5 : Math.sin(runPhase) * 0.7;
    // Tail fan.
    ctx.fillStyle = '#8a5a2b';
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.rotate(-0.5 - i * 0.32);
      ellipse(ctx, -34, -26, 10, 26);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#c98a3f';
    for (let i = -1; i <= 1; i++) {
      ctx.save();
      ctx.rotate(-0.5 - i * 0.36);
      ellipse(ctx, -34, -26, 6, 20);
      ctx.fill();
      ctx.restore();
    }
    // Legs.
    ctx.strokeStyle = '#e8862e';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-6, -8);
    ctx.lineTo(-6 + legSwing * 10, 0);
    ctx.moveTo(6, -8);
    ctx.lineTo(6 - legSwing * 10, 0);
    ctx.stroke();
    // Body.
    ctx.fillStyle = '#6e4423';
    ellipse(ctx, 0, -28, 30, 24);
    ctx.fill();
    ctx.fillStyle = '#8a5a2b';
    ellipse(ctx, -4, -30, 22, 18);
    ctx.fill();
    // Wing (flaps when jumping).
    const wingLift = jumping ? -14 : Math.sin(runPhase * 2) * 3;
    ctx.fillStyle = '#54341a';
    ctx.save();
    ctx.translate(-2, -30 + wingLift);
    ctx.rotate(jumping ? -0.5 : 0.15);
    ellipse(ctx, 0, 0, 18, 10);
    ctx.fill();
    ctx.restore();
    // Head.
    ctx.fillStyle = '#7a4a26';
    ellipse(ctx, 24, -52, 13, 12);
    ctx.fill();
    // Wattle + beak.
    ctx.fillStyle = '#d9382b';
    ellipse(ctx, 30, -44, 4, 8);
    ctx.fill();
    ctx.fillStyle = '#f2a541';
    ctx.beginPath();
    ctx.moveTo(34, -54);
    ctx.lineTo(46, -50);
    ctx.lineTo(34, -47);
    ctx.closePath();
    ctx.fill();
    // Eye.
    ctx.fillStyle = '#fff';
    ellipse(ctx, 27, -55, 4, 4);
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ellipse(ctx, 28, -55, 2, 2);
    ctx.fill();
    ctx.restore();
  }

  function farmer(ctx, x, y, s, runPhase) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    const legSwing = Math.sin(runPhase) * 0.8;
    const armSwing = Math.sin(runPhase) * 0.6;
    // Legs (overalls).
    ctx.strokeStyle = '#2e4a7a';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(-4, -34);
    ctx.lineTo(-4 + legSwing * 12, 0);
    ctx.moveTo(4, -34);
    ctx.lineTo(4 - legSwing * 12, 0);
    ctx.stroke();
    // Body: red shirt + overalls.
    ctx.fillStyle = '#b03a2e';
    roundRect(ctx, -16, -62, 32, 32, 8);
    ctx.fill();
    ctx.fillStyle = '#2e4a7a';
    ctx.fillRect(-14, -44, 28, 12);
    // Arms reaching forward (chasing!).
    ctx.strokeStyle = '#b03a2e';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(12, -56);
    ctx.lineTo(30 + armSwing * 6, -48);
    ctx.moveTo(10, -50);
    ctx.lineTo(28 - armSwing * 6, -40);
    ctx.stroke();
    // Pitchfork in the front hand.
    ctx.strokeStyle = '#8a6b45';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(30, -48);
    ctx.lineTo(44, -78);
    ctx.stroke();
    ctx.strokeStyle = '#c8c8c8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(44, -78);
    ctx.lineTo(38, -90);
    ctx.moveTo(44, -78);
    ctx.lineTo(46, -90);
    ctx.moveTo(44, -78);
    ctx.lineTo(52, -88);
    ctx.stroke();
    // Head + beard.
    ctx.fillStyle = '#f0c08a';
    ellipse(ctx, 0, -74, 13, 13);
    ctx.fill();
    ctx.fillStyle = '#e8e8e8';
    ellipse(ctx, 2, -64, 11, 8);
    ctx.fill();
    // Straw hat.
    ctx.fillStyle = '#e8c95a';
    ellipse(ctx, 0, -84, 20, 6);
    ctx.fill();
    ctx.fillRect(-11, -96, 22, 12);
    ctx.fill();
    ctx.restore();
  }

  function oven(ctx, x, y, s, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    // Fire glow behind.
    const flick = 0.75 + Math.sin(t * 9) * 0.12 + Math.sin(t * 23) * 0.06;
    const glow = ctx.createRadialGradient(0, -70, 6, 0, -70, 90);
    glow.addColorStop(0, `rgba(255, 150, 40, ${0.5 * flick})`);
    glow.addColorStop(1, 'rgba(255, 150, 40, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-95, -165, 190, 190);
    // Body.
    ctx.fillStyle = '#3a3a3f';
    roundRect(ctx, -34, -118, 68, 118, 8);
    ctx.fill();
    ctx.fillStyle = '#55555c';
    roundRect(ctx, -34, -118, 68, 16, 8);
    ctx.fill();
    // Door window with fire.
    ctx.fillStyle = '#1c1c20';
    roundRect(ctx, -24, -96, 48, 52, 6);
    ctx.fill();
    ctx.fillStyle = `rgba(255, ${Math.floor(120 + 60 * flick)}, 30, 0.95)`;
    ctx.beginPath();
    ctx.moveTo(-18, -52);
    ctx.quadraticCurveTo(-22, -72, -10, -82);
    ctx.quadraticCurveTo(-4, -66, 2, -84);
    ctx.quadraticCurveTo(10, -68, 18, -52);
    ctx.closePath();
    ctx.fill();
    // Chimney + smoke.
    ctx.fillStyle = '#2c2c31';
    ctx.fillRect(14, -140, 16, 24);
    ctx.fillStyle = 'rgba(220, 220, 220, 0.5)';
    ellipse(ctx, 22 + Math.sin(t * 2) * 6, -152 - Math.sin(t * 1.3) * 6, 9, 6);
    ctx.fill();
    ellipse(ctx, 26 + Math.sin(t * 2 + 1) * 8, -168, 11, 7);
    ctx.fill();
    // Knobs + warning.
    ctx.fillStyle = '#f2a541';
    ellipse(ctx, -18, -110, 4, 4);
    ctx.fill();
    ellipse(ctx, 0, -110, 4, 4);
    ctx.fill();
    ellipse(ctx, 18, -110, 4, 4);
    ctx.fill();
    ctx.restore();
  }

  function knife(ctx, x, y, s, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.rotate(Math.sin(t * 3.2) * 0.22 - 0.12);
    // Blade.
    ctx.fillStyle = '#d7dde6';
    ctx.beginPath();
    ctx.moveTo(0, -118);
    ctx.lineTo(10, -104);
    ctx.lineTo(8, -30);
    ctx.lineTo(-8, -30);
    ctx.lineTo(-10, -104);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#aab2c0';
    ctx.beginPath();
    ctx.moveTo(0, -118);
    ctx.lineTo(10, -104);
    ctx.lineTo(8, -30);
    ctx.lineTo(0, -30);
    ctx.closePath();
    ctx.fill();
    // Handle.
    ctx.fillStyle = '#5b2d16';
    roundRect(ctx, -9, -30, 18, 30, 6);
    ctx.fill();
    ctx.fillStyle = '#7a3f1e';
    ctx.fillRect(-9, -22, 18, 4);
    ctx.fillRect(-9, -12, 18, 4);
    ctx.restore();
  }

  function hayBale(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = '#d9a441';
    ellipse(ctx, 0, -26, 30, 26);
    ctx.fill();
    ctx.strokeStyle = '#a87c22';
    ctx.lineWidth = 3;
    ellipse(ctx, 0, -26, 22, 18);
    ctx.stroke();
    ellipse(ctx, 0, -26, 13, 10);
    ctx.stroke();
    ctx.strokeStyle = '#e8c95a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-26, -40);
    ctx.lineTo(-18, -48);
    ctx.moveTo(20, -44);
    ctx.lineTo(28, -52);
    ctx.moveTo(24, -12);
    ctx.lineTo(32, -6);
    ctx.stroke();
    ctx.restore();
  }

  function fence(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = '#8a6b45';
    ctx.fillRect(-34, -34, 8, 34);
    ctx.fillRect(26, -34, 8, 34);
    ctx.fillStyle = '#a3804f';
    ctx.fillRect(-38, -34, 76, 8);
    ctx.fillRect(-38, -18, 76, 8);
    ctx.restore();
  }

  function pumpkin(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = '#e8862e';
    ellipse(ctx, 0, -16, 24, 17);
    ctx.fill();
    ctx.strokeStyle = '#c96a1a';
    ctx.lineWidth = 2;
    ellipse(ctx, 0, -16, 14, 17);
    ctx.stroke();
    ellipse(ctx, 0, -16, 6, 17);
    ctx.stroke();
    ctx.fillStyle = '#4a7a2e';
    ctx.fillRect(-3, -38, 6, 8);
    ctx.restore();
  }

  function corn(ctx, x, y, s, t) {
    ctx.save();
    ctx.translate(x, y + Math.sin(t * 4 + x) * 4);
    ctx.scale(s, s);
    ctx.fillStyle = '#f2c531';
    ellipse(ctx, 0, 0, 10, 16);
    ctx.fill();
    ctx.fillStyle = '#d9a41f';
    for (let i = -1; i <= 1; i++) {
      ctx.fillRect(i * 6 - 1, -12, 2, 24);
    }
    ctx.fillStyle = '#4a7a2e';
    ctx.beginPath();
    ctx.moveTo(-8, 8);
    ctx.lineTo(-14, 20);
    ctx.lineTo(-4, 14);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(8, 8);
    ctx.lineTo(14, 20);
    ctx.lineTo(4, 14);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function goldenFeather(ctx, x, y, s, t) {
    ctx.save();
    ctx.translate(x, y + Math.sin(t * 3 + x) * 5);
    ctx.scale(s, s);
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 34);
    glow.addColorStop(0, 'rgba(255, 220, 100, 0.7)');
    glow.addColorStop(1, 'rgba(255, 220, 100, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-34, -34, 68, 68);
    ctx.fillStyle = '#f2c531';
    ctx.save();
    ctx.rotate(-0.5);
    ellipse(ctx, 0, 0, 8, 20);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#a87c22';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8, 16);
    ctx.lineTo(8, -16);
    ctx.stroke();
    ctx.restore();
  }

  return {
    background,
    turkey,
    farmer,
    oven,
    knife,
    hayBale,
    fence,
    pumpkin,
    corn,
    goldenFeather,
  };
})();
