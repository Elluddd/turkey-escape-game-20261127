// GOBBLE DASH — game logic: state machine, loop, spawning, collisions,
// HUD, input, and deterministic screenshot modes (?shot=title|play|caught|escaped).
'use strict';

const Game = (() => {
  const W = 1280;
  const H = 720;
  const LANES = [470, 560, 650];
  const TURKEY_X = 210;
  const GOAL_M = 1200;
  const START_GAP = 300;

  let canvas = null;
  let ctx = null;
  let state = 'title'; // title | play | caught | escaped | paused
  let prevState = 'title';
  let rng = mulberry32(20261127);
  let seed = 20261127;

  // Run state.
  let lane = 1;
  let turkeyY = LANES[1];
  let jumpH = 0;
  let jumpV = 0;
  let jumping = false;
  let lives = 3;
  let score = 0;
  let distanceM = 0;
  let scroll = 0;
  let speed = 280;
  let gap = START_GAP;
  let runPhase = 0;
  let t = 0;
  let spawnTimer = 1.0;
  let invuln = 0;
  let stumble = 0;
  let obstacles = [];
  let corns = [];
  let feathers = [];
  let best = 0;
  let muted = false;
  let cause = ''; // 'farmer' | 'lives'
  let frame = 0;

  function loadBest() {
    try {
      best = Number(window.localStorage.getItem('gobble-dash-best') || 0) || 0;
    } catch (e) {
      best = 0;
    }
  }

  function saveBest() {
    try {
      if (score > best) {
        best = score;
        window.localStorage.setItem('gobble-dash-best', String(best));
      }
    } catch (e) {}
  }

  function reset() {
    lane = 1;
    turkeyY = LANES[1];
    jumpH = 0;
    jumpV = 0;
    jumping = false;
    lives = 3;
    score = 0;
    distanceM = 0;
    scroll = 0;
    speed = 280;
    gap = START_GAP;
    runPhase = 0;
    spawnTimer = 1.0;
    invuln = 0;
    stumble = 0;
    obstacles = [];
    corns = [];
    feathers = [];
    cause = '';
    rng = mulberry32(seed);
  }

  function start() {
    reset();
    state = 'play';
    AudioFX.unlock();
    AudioFX.gobble();
  }

  function endRun(caught, why) {
    state = caught ? 'caught' : 'escaped';
    cause = why || '';
    saveBest();
    if (caught) AudioFX.caught();
    else AudioFX.fanfare();
  }

  // --- Spawning ----------------------------------------------------------
  function spawnPattern() {
    const diff = clamp(distanceM / GOAL_M, 0, 1);
    const tallChance = 0.25 + diff * 0.3;
    const laneA = randInt(rng, 0, 2);
    const typeA = rng() < tallChance ? pick(rng, ['oven', 'knife']) : pick(rng, ['fence', 'hay', 'pumpkin']);
    obstacles.push(makeObstacle(typeA, laneA, W + 60));
    // Second obstacle in another lane, only low, so one lane stays open.
    if (rng() < 0.45 + diff * 0.25) {
      const laneB = (laneA + randInt(rng, 1, 2)) % 3;
      const typeB = pick(rng, ['fence', 'hay', 'pumpkin']);
      obstacles.push(makeObstacle(typeB, laneB, W + 60 + rand(rng, 40, 140)));
    }
    // Corn run in a free lane (often the lane without an obstacle).
    if (rng() < 0.7) {
      const cornLane = randInt(rng, 0, 2);
      const n = randInt(rng, 3, 5);
      for (let i = 0; i < n; i++) {
        corns.push({ lane: cornLane, x: W + 80 + i * 56, taken: false });
      }
    }
    // Rare golden feather.
    if (rng() < 0.12) {
      feathers.push({ lane: randInt(rng, 0, 2), x: W + 120, taken: false });
    }
    spawnTimer = rand(rng, 1.5, 2.2) - diff * 0.6;
  }

  function makeObstacle(type, laneIdx, x) {
    const tall = type === 'oven' || type === 'knife';
    return { type, lane: laneIdx, x, tall, hit: false };
  }

  // --- Update ------------------------------------------------------------
  function update(dt) {
    t += dt;
    frame++;
    const diff = clamp(distanceM / GOAL_M, 0, 1);
    const targetSpeed = 280 + diff * 260;
    speed = lerp(speed, targetSpeed, dt * 0.5);
    const effSpeed = stumble > 0 ? speed * 0.55 : speed;
    scroll += effSpeed * dt;
    distanceM += (effSpeed * dt) / 50;
    score = Math.floor(distanceM) + corns.filter((c) => c.taken).length * 10;
    runPhase += dt * (6 + effSpeed / 60);
    if (invuln > 0) invuln -= dt;
    if (stumble > 0) stumble -= dt;

    // Lane movement (smooth).
    const targetY = LANES[lane] - jumpH;
    turkeyY = lerp(turkeyY, targetY, Math.min(1, dt * 14));

    // Jump physics.
    if (jumping) {
      jumpV -= 1500 * dt;
      jumpH += jumpV * dt;
      if (jumpH <= 0) {
        jumpH = 0;
        jumping = false;
      }
    }

    // Farmer gap: recovers slowly, shrinks on hits.
    gap = clamp(gap + 4 * dt, 0, START_GAP);

    // Spawn.
    spawnTimer -= dt;
    if (spawnTimer <= 0) spawnPattern();

    // Move obstacles.
    obstacles.forEach((o) => {
      o.x -= effSpeed * dt;
    });
    obstacles = obstacles.filter((o) => o.x > -160);
    corns.forEach((c) => {
      c.x -= effSpeed * dt;
    });
    corns = corns.filter((c) => c.x > -60 && !c.taken);
    feathers.forEach((f) => {
      f.x -= effSpeed * dt;
    });
    feathers = feathers.filter((f) => f.x > -60 && !f.taken);

    // Collisions.
    if (invuln <= 0) {
      for (const o of obstacles) {
        if (o.hit) continue;
        if (o.lane !== lane) continue;
        if (Math.abs(o.x - TURKEY_X) > 46) continue;
        if (!o.tall && jumpH > 42) continue; // cleared a low obstacle
        o.hit = true;
        lives -= 1;
        gap = clamp(gap - 90, 0, START_GAP);
        invuln = 1.2;
        stumble = 0.8;
        AudioFX.hit();
        if (lives <= 0) {
          endRun(true, 'lives');
          return;
        }
        break;
      }
    }
    for (const c of corns) {
      if (!c.taken && c.lane === lane && Math.abs(c.x - TURKEY_X) < 42 && jumpH < 60) {
        c.taken = true;
        gap = clamp(gap + 6, 0, START_GAP);
        AudioFX.coin();
      }
    }
    for (const f of feathers) {
      if (!f.taken && f.lane === lane && Math.abs(f.x - TURKEY_X) < 46) {
        f.taken = true;
        lives = Math.min(3, lives + 1);
        AudioFX.feather();
      }
    }

    // Farmer catches up?
    if (gap <= 30) {
      endRun(true, 'farmer');
      return;
    }
    // Reached the forest?
    if (distanceM >= GOAL_M) {
      distanceM = GOAL_M;
      endRun(false, '');
    }
  }

  // --- Drawing -----------------------------------------------------------
  function draw() {
    Draw.background(ctx, W, H, scroll, t, seed);
    if (state === 'title') {
      drawTitle();
      return;
    }
    drawWorld();
    drawHUD();
    if (state === 'caught') drawCaught();
    if (state === 'escaped') drawEscaped();
    if (state === 'paused') drawPaused();
  }

  function drawWorld() {
    // Farmer (behind, left). Gap in px maps to his x.
    const farmerX = TURKEY_X - gap;
    const farmerY = lerp(LANES[lane], LANES[1], 0.35);
    if (farmerX > -80) {
      Draw.farmer(ctx, farmerX, farmerY, 1.05, runPhase);
    }
    // Obstacles.
    for (const o of obstacles) {
      const y = LANES[o.lane];
      if (o.type === 'oven') Draw.oven(ctx, o.x, y, 1, t);
      else if (o.type === 'knife') Draw.knife(ctx, o.x, y, 1, t);
      else if (o.type === 'hay') Draw.hayBale(ctx, o.x, y, 1);
      else if (o.type === 'fence') Draw.fence(ctx, o.x, y, 1);
      else if (o.type === 'pumpkin') Draw.pumpkin(ctx, o.x, y, 1);
    }
    // Corn + feathers.
    for (const c of corns) {
      if (!c.taken) Draw.corn(ctx, c.x, LANES[c.lane] - 30, 1, t);
    }
    for (const f of feathers) {
      if (!f.taken) Draw.goldenFeather(ctx, f.x, LANES[f.lane] - 40, 1, t);
    }
    // Turkey shadow + turkey (blinks while invulnerable).
    if (!(invuln > 0 && Math.floor(t * 12) % 2 === 0)) {
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.ellipse(TURKEY_X, LANES[lane] + 2, 30 - jumpH * 0.12, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      Draw.turkey(ctx, TURKEY_X, turkeyY, 1, runPhase, jumping);
    }
    // Forest goal marker at the far right when close.
    if (distanceM > GOAL_M - 220) {
      const fx = Math.min(W - 80, W - 40 - (GOAL_M - distanceM) * 2.2);
      ctx.fillStyle = '#2e5d33';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🌲 FOREST', fx, 120);
      ctx.textAlign = 'left';
    }
  }

  function panel(ctx, x, y, w, h) {
    ctx.fillStyle = 'rgba(20, 12, 8, 0.72)';
    ctx.strokeStyle = '#f2a541';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 18);
    ctx.fill();
    ctx.stroke();
  }

  function drawTitle() {
    // Hero turkey + farmer on the field.
    Draw.turkey(ctx, W * 0.32, LANES[1], 1.6, 1.2, false);
    Draw.farmer(ctx, W * 0.16, LANES[1], 1.5, 1.2);
    panel(ctx, W / 2 - 330, 92, 660, 300);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f2a541';
    ctx.font = 'bold 84px sans-serif';
    ctx.fillText('GOBBLE DASH', W / 2, 178);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('A Turkey Thanksgiving Escape', W / 2, 224);
    ctx.fillStyle = '#ffffff';
    ctx.font = '22px sans-serif';
    ctx.fillText('The farmer wants you for dinner. Run for the forest!', W / 2, 268);
    ctx.fillText('Dodge the oven and the carving knife. Grab the corn.', W / 2, 300);
    ctx.fillStyle = '#f2a541';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('↑ ↓ switch lane   •   SPACE / CLICK jump   •   P pause', W / 2, 348);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('Press ENTER or CLICK to start', W / 2, 452);
    if (best > 0) {
      ctx.fillStyle = '#ffe9a8';
      ctx.font = '22px sans-serif';
      ctx.fillText('Best score: ' + best, W / 2, 492);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '18px sans-serif';
    ctx.fillText('Reach 1200 m to escape. 3 lives. The farmer never stops.', W / 2, 640);
  }

  function drawHUD() {
    // Top bar.
    ctx.fillStyle = 'rgba(20, 12, 8, 0.55)';
    ctx.fillRect(0, 0, W, 64);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('SCORE ' + score, 20, 42);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('DIST ' + Math.floor(distanceM) + ' m', 260, 42);
    // Progress to the forest.
    const px = 480;
    const pw = 320;
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(px, 26, pw, 14);
    ctx.fillStyle = '#7d9b3a';
    ctx.fillRect(px, 26, pw * clamp(distanceM / GOAL_M, 0, 1), 14);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FOREST', px + pw / 2, 18);
    // Lives (feathers).
    ctx.textAlign = 'left';
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i < lives ? '#f2c531' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.ellipse(880 + i * 34, 34, 9, 16, -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Farmer gap bar.
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('FARMER', 1000, 24);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(1000, 30, 180, 12);
    ctx.fillStyle = gap < 90 ? '#d9382b' : '#f2a541';
    ctx.fillRect(1000, 30, 180 * (gap / START_GAP), 12);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(Math.round(speed) + ' km/h', 1262, 42);
    ctx.textAlign = 'left';
  }

  function drawCaught() {
    panel(ctx, W / 2 - 320, 180, 640, 300);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff6b5e';
    ctx.font = 'bold 72px sans-serif';
    ctx.fillText('CAUGHT!', W / 2, 268);
    ctx.fillStyle = '#ffffff';
    ctx.font = '26px sans-serif';
    ctx.fillText(
      cause === 'farmer' ? 'The farmer grabbed you by the tail!' : 'Out of lives — dinner is served.',
      W / 2,
      318,
    );
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('Score ' + score + '   •   Distance ' + Math.floor(distanceM) + ' m', W / 2, 372);
    ctx.fillStyle = '#ffffff';
    ctx.font = '26px sans-serif';
    ctx.fillText('Press R or CLICK to try again', W / 2, 428);
    if (score >= best && score > 0) {
      ctx.fillStyle = '#f2c531';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText('★ New best score! ★', W / 2, 462);
    }
  }

  function drawEscaped() {
    panel(ctx, W / 2 - 320, 180, 640, 300);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#7ddc7d';
    ctx.font = 'bold 72px sans-serif';
    ctx.fillText('ESCAPED!', W / 2, 268);
    ctx.fillStyle = '#ffffff';
    ctx.font = '26px sans-serif';
    ctx.fillText('You made it to the forest. No turkey dinner this year!', W / 2, 318);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('Score ' + score + '   •   Distance 1200 m', W / 2, 372);
    ctx.fillStyle = '#ffffff';
    ctx.font = '26px sans-serif';
    ctx.fillText('Press R or CLICK to play again', W / 2, 428);
    if (score >= best && score > 0) {
      ctx.fillStyle = '#f2c531';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText('★ New best score! ★', W / 2, 462);
    }
  }

  function drawPaused() {
    panel(ctx, W / 2 - 200, 280, 400, 120);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText('PAUSED', W / 2, 332);
    ctx.font = '22px sans-serif';
    ctx.fillText('Press P to resume', W / 2, 370);
  }

  // --- Screenshot scenes (deterministic, single frame) -------------------
  function applyShot(shot, seedParam) {
    seed = seedParam || 20261127;
    rng = mulberry32(seed);
    t = 2.5;
    if (shot === 'title') {
      state = 'title';
      scroll = 300;
      loadBest();
      return;
    }
    if (shot === 'play') {
      state = 'play';
      lane = 1;
      turkeyY = LANES[1];
      distanceM = 452;
      score = 620;
      lives = 3;
      speed = 340;
      gap = 140;
      scroll = 452 * 50;
      runPhase = 3.1;
      obstacles = [
        makeObstacle('fence', 1, 520),
        makeObstacle('oven', 0, 760),
        makeObstacle('knife', 2, 980),
        makeObstacle('hay', 1, 1150),
      ];
      corns = [
        { lane: 2, x: 420, taken: false },
        { lane: 2, x: 476, taken: false },
        { lane: 0, x: 880, taken: false },
        { lane: 0, x: 936, taken: false },
      ];
      feathers = [{ lane: 1, x: 1080, taken: false }];
      return;
    }
    if (shot === 'caught') {
      state = 'caught';
      cause = 'farmer';
      lane = 1;
      turkeyY = LANES[1];
      distanceM = 618;
      score = 740;
      lives = 0;
      speed = 300;
      gap = 28;
      scroll = 618 * 50;
      runPhase = 2.2;
      obstacles = [makeObstacle('fence', 0, 900)];
      corns = [];
      feathers = [];
      return;
    }
    if (shot === 'escaped') {
      state = 'escaped';
      lane = 1;
      turkeyY = LANES[1];
      distanceM = GOAL_M;
      score = 1420;
      lives = 2;
      speed = 300;
      gap = 260;
      scroll = GOAL_M * 50;
      runPhase = 1.4;
      obstacles = [];
      corns = [];
      feathers = [];
      return;
    }
  }

  // --- Input ---------------------------------------------------------------
  function onKey(e) {
    const k = e.key;
    if (k === 'm' || k === 'M') {
      muted = !muted;
      AudioFX.setEnabled(!muted);
      return;
    }
    if (state === 'title') {
      if (k === 'Enter' || k === ' ') {
        e.preventDefault();
        start();
      }
      return;
    }
    if (state === 'caught' || state === 'escaped') {
      if (k === 'r' || k === 'R' || k === 'Enter' || k === ' ') {
        e.preventDefault();
        start();
      }
      return;
    }
    if (k === 'p' || k === 'P') {
      if (state === 'play') {
        prevState = 'play';
        state = 'paused';
      } else if (state === 'paused') {
        state = 'play';
      }
      return;
    }
    if (state !== 'play') return;
    if (k === 'ArrowUp' || k === 'w' || k === 'W') {
      e.preventDefault();
      if (lane > 0) {
        lane -= 1;
        AudioFX.click();
      }
    } else if (k === 'ArrowDown' || k === 's' || k === 'S') {
      e.preventDefault();
      if (lane < 2) {
        lane += 1;
        AudioFX.click();
      }
    } else if (k === ' ') {
      e.preventDefault();
      doJump();
    }
  }

  function doJump() {
    if (!jumping) {
      jumping = true;
      jumpV = 560;
      AudioFX.jump();
    }
  }

  function onPointer() {
    AudioFX.unlock();
    if (state === 'title') {
      start();
      return;
    }
    if (state === 'caught' || state === 'escaped') {
      start();
      return;
    }
    if (state === 'play') doJump();
  }

  // --- Boot / loop -----------------------------------------------------------
  let lastTs = 0;
  function loop(ts) {
    if (state === 'play') {
      const dt = clamp((ts - lastTs) / 1000, 0, 0.05);
      lastTs = ts;
      update(dt);
    } else {
      lastTs = ts;
      t += 0.016;
    }
    draw();
    window.requestAnimationFrame(loop);
  }

  function boot(canvasEl, params) {
    canvas = canvasEl;
    ctx = canvas.getContext('2d');
    loadBest();
    const shot = params.get('shot');
    const seedParam = Number(params.get('seed') || 20261127);
    if (shot) {
      applyShot(shot, seedParam);
      draw();
      return;
    }
    state = 'title';
    window.addEventListener('keydown', onKey);
    canvas.addEventListener('pointerdown', onPointer);
    window.requestAnimationFrame((ts) => {
      lastTs = ts;
      window.requestAnimationFrame(loop);
    });
  }

  return { boot };
})();
