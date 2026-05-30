/**
 * game.js — Основная логика игры «Беззубик: Полёт над островом Олух»
 */

(() => {
  // ===================== КОНСТАНТЫ =====================
  const LANES = 3;
  const BASE_SPEED = 4;
  const OBSTACLE_MIN_GAP = 260;   // минимальное расстояние между препятствиями
  const OBSTACLE_SPAWN_RATE = 120; // тиков между спауном (уменьшается со временем)
  const INVINCIBLE_FRAMES = 90;    // кадров неуязвимости после урона

  // ===================== СОСТОЯНИЕ =====================
  let canvas, ctx;
  let W, H;
  let laneY = [];          // Y-координаты центров полос
  let laneH = 0;           // высота одной полосы

  let gameState = 'start'; // 'start' | 'playing' | 'paused' | 'gameover'

  const dragon = {
    lane: 1,        // текущая полоса (0=верх, 1=середина, 2=низ)
    targetLane: 1,
    x: 0,
    y: 0,
    targetY: 0,
    wingPhase: 0,
    scale: 1,
    hurtTimer: 0,   // кадры мигания при уроне
    invincible: 0,  // кадры неуязвимости
    alive: true,
  };

  let obstacles = [];
  let particles = [];
  let clouds = [];
  let stars = [];
  let mountains = [];

  let score = 0;
  let lives = 3;
  let highScore = 0;
  let frameCount = 0;
  let spawnTimer = 0;
  let gameSpeed = BASE_SPEED;
  let scrollOffset = 0;

  // ===================== ИНИЦИАЛИЗАЦИЯ =====================
  function init() {
    canvas = document.getElementById('gameCanvas');
    ctx = canvas.getContext('2d');
    resize();
    window.addEventListener('resize', resize);

    highScore = parseInt(localStorage.getItem('toothless_hs') || '0');
    document.getElementById('high-score-val').textContent = highScore;

    bindControls();
    generateWorld();
    loop();
  }

  function resize() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;

    laneH = H / LANES;
    laneY = [];
    for (let i = 0; i < LANES; i++) {
      laneY.push(laneH * i + laneH / 2);
    }

    dragon.x = W * 0.2;
    if (gameState !== 'playing') {
      dragon.y = laneY[dragon.lane];
      dragon.targetY = dragon.y;
    }

    dragon.scale = Math.min(W, H) / 700;
    if (dragon.scale < 0.55) dragon.scale = 0.55;
    if (dragon.scale > 1.3) dragon.scale = 1.3;

    if (mountains.length === 0) generateWorld();
  }

  function generateWorld() {
    // Звёзды
    stars = [];
    for (let i = 0; i < 80; i++) {
      stars.push({
        x: Math.random() * W,
        y: Math.random() * H * 0.6,
        r: Math.random() * 1.5 + 0.4,
        alpha: Math.random() * 0.6 + 0.3,
      });
    }

    // Горы на фоне
    mountains = [];
    for (let i = 0; i < 12; i++) {
      mountains.push({
        x: i * (W / 6) + Math.random() * 80,
        h: H * (0.15 + Math.random() * 0.25),
        w: 80 + Math.random() * 120,
        color: `rgba(${20 + Math.floor(Math.random()*15)}, ${25 + Math.floor(Math.random()*15)}, ${60 + Math.floor(Math.random()*30)}, 1)`,
      });
    }

    // Облака
    clouds = [];
    for (let i = 0; i < 7; i++) {
      spawnCloud(Math.random() * W);
    }
  }

  function spawnCloud(x) {
    clouds.push({
      x: x !== undefined ? x : W + 200,
      y: Math.random() * H * 0.7,
      r: 30 + Math.random() * 50,
      speed: 0.3 + Math.random() * 0.5,
      alpha: 0.07 + Math.random() * 0.1,
    });
  }

  // ===================== УПРАВЛЕНИЕ =====================
  function bindControls() {
    // Клавиатура
    window.addEventListener('keydown', (e) => {
      if (gameState !== 'playing') return;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') moveLane(-1);
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') moveLane(1);
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') togglePause();
    });

    // Тач (верхняя / нижняя половина экрана)
    let touchStartY = null;
    canvas.addEventListener('touchstart', (e) => {
      touchStartY = e.touches[0].clientY;
    }, { passive: true });

    canvas.addEventListener('touchend', (e) => {
      if (gameState !== 'playing') return;
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dy) < 10) {
        // Tap: верхняя / нижняя половина
        if (e.changedTouches[0].clientY < H / 2) moveLane(-1);
        else moveLane(1);
      } else {
        if (dy < 0) moveLane(-1);
        else moveLane(1);
      }
    }, { passive: true });

    // Кнопки UI
    document.getElementById('start-btn').addEventListener('click', startGame);
    document.getElementById('restart-btn').addEventListener('click', startGame);
    document.getElementById('menu-btn').addEventListener('click', goToMenu);
    document.getElementById('resume-btn').addEventListener('click', togglePause);
    document.getElementById('quit-btn').addEventListener('click', goToMenu);
    document.getElementById('pause-btn').addEventListener('click', togglePause);
  }

  function moveLane(dir) {
    const next = dragon.lane + dir;
    if (next < 0 || next >= LANES) return;
    dragon.lane = next;
    dragon.targetY = laneY[dragon.lane];
    updateLaneIndicators();

    // Лёгкие частицы при смене полосы
    for (let i = 0; i < 5; i++) {
      particles.push({
        x: dragon.x - 30 * dragon.scale,
        y: dragon.y,
        vx: (-2 - Math.random() * 2),
        vy: (Math.random() - 0.5) * 3,
        r: 3 + Math.random() * 4,
        alpha: 0.7,
        color: '#00d4ff',
        life: 25,
      });
    }
  }

  function updateLaneIndicators() {
    for (let i = 0; i < LANES; i++) {
      const dot = document.getElementById(`dot-${i}`);
      dot.classList.toggle('active', i === dragon.lane);
    }
  }

  // ===================== УПРАВЛЕНИЕ ЭКРАНАМИ =====================
  function showScreen(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(id).classList.add('active');
  }

  function startGame() {
    score = 0;
    lives = 3;
    frameCount = 0;
    spawnTimer = 0;
    gameSpeed = BASE_SPEED;
    obstacles = [];
    particles = [];
    scrollOffset = 0;

    dragon.lane = 1;
    dragon.targetLane = 1;
    dragon.y = laneY[1];
    dragon.targetY = laneY[1];
    dragon.hurtTimer = 0;
    dragon.invincible = 0;
    dragon.alive = true;

    updateHUD();
    updateLaneIndicators();
    generateWorld();

    showScreen('game-screen');
    document.getElementById('pause-btn').classList.remove('hidden');
    gameState = 'playing';
  }

  function goToMenu() {
    gameState = 'start';
    document.getElementById('pause-btn').classList.add('hidden');
    showScreen('start-screen');
    document.getElementById('high-score-val').textContent = highScore;
  }

  function togglePause() {
    if (gameState === 'playing') {
      gameState = 'paused';
      showScreen('pause-screen');
      document.getElementById('game-screen').classList.add('active');
    } else if (gameState === 'paused') {
      gameState = 'playing';
      showScreen('game-screen');
    }
  }

  function triggerGameOver() {
    gameState = 'gameover';
    document.getElementById('pause-btn').classList.add('hidden');

    document.getElementById('final-score').textContent = score;
    const isNew = score > highScore;
    if (isNew) {
      highScore = score;
      localStorage.setItem('toothless_hs', highScore);
    }
    document.getElementById('best-score').textContent = highScore;
    document.getElementById('new-record-badge').classList.toggle('hidden', !isNew);

    showScreen('game-screen');
    showScreen('gameover-screen');
  }

  function updateHUD() {
    document.getElementById('score').textContent = score;
    document.getElementById('speed-val').textContent = gameSpeed.toFixed(1) + 'x';

    const heartStr = '❤️'.repeat(Math.max(0, lives)) + '🖤'.repeat(Math.max(0, 3 - lives));
    document.getElementById('lives').textContent = heartStr;
  }

  // ===================== ПРЕПЯТСТВИЯ =====================
  const OBSTACLE_TYPES = [
    { name: 'rock',    color: '#5a5a7a', accent: '#3a3a5a', w: 55, h: 70 },
    { name: 'viking',  color: '#8b4513', accent: '#654321', w: 45, h: 80 },
    { name: 'tower',   color: '#6a6a4a', accent: '#4a4a2a', w: 40, h: 100 },
    { name: 'cloud',   color: '#b0b8d0', accent: '#9098b0', w: 80, h: 40 },
    { name: 'arrow',   color: '#cc4400', accent: '#994400', w: 60, h: 20 },
  ];

  function spawnObstacle() {
    const type = OBSTACLE_TYPES[Math.floor(Math.random() * OBSTACLE_TYPES.length)];
    // Какие полосы будут заблокированы (1 или 2)
    const blockCount = Math.random() < 0.3 ? 2 : 1;
    const blockedLanes = new Set();
    while (blockedLanes.size < blockCount) {
      blockedLanes.add(Math.floor(Math.random() * LANES));
    }

    blockedLanes.forEach(lane => {
      obstacles.push({
        x: W + 60,
        y: laneY[lane],
        lane,
        type,
        w: type.w,
        h: type.h,
        passed: false,
      });
    });
  }

  function drawObstacle(ob) {
    const { x, y, type, w, h } = ob;
    ctx.save();
    ctx.translate(x, y);

    if (type.name === 'rock') {
      // Скала
      ctx.beginPath();
      ctx.moveTo(-w / 2, h / 2);
      ctx.lineTo(-w / 2 + 8, -h / 2 + 10);
      ctx.lineTo(-w / 4, -h / 2);
      ctx.lineTo(w / 4, -h / 2 + 5);
      ctx.lineTo(w / 2 - 5, -h / 2 + 15);
      ctx.lineTo(w / 2, h / 2);
      ctx.closePath();
      ctx.fillStyle = type.color;
      ctx.fill();
      ctx.strokeStyle = type.accent;
      ctx.lineWidth = 2;
      ctx.stroke();
      // Блик
      ctx.beginPath();
      ctx.moveTo(-w / 4, -h / 2 + 15);
      ctx.lineTo(0, -h / 2 + 8);
      ctx.lineTo(w / 6, -h / 2 + 25);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fill();

    } else if (type.name === 'viking') {
      // Викинг с топором
      // Тело
      ctx.fillStyle = type.color;
      ctx.fillRect(-w / 3, -h / 3, w * 0.6, h * 0.6);
      // Голова
      ctx.beginPath();
      ctx.arc(0, -h / 3 - 12, 16, 0, Math.PI * 2);
      ctx.fillStyle = '#deb887';
      ctx.fill();
      // Шлем
      ctx.beginPath();
      ctx.ellipse(0, -h / 3 - 20, 18, 12, 0, Math.PI, 0);
      ctx.fillStyle = '#999';
      ctx.fill();
      // Рога
      ctx.beginPath();
      ctx.moveTo(-18, -h / 3 - 22);
      ctx.lineTo(-28, -h / 3 - 35);
      ctx.moveTo(18, -h / 3 - 22);
      ctx.lineTo(28, -h / 3 - 35);
      ctx.strokeStyle = '#e8d5a0';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.stroke();
      // Топор
      ctx.beginPath();
      ctx.moveTo(w / 3, -h / 2);
      ctx.lineTo(w / 3, h / 3);
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#888';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(w / 3, -h / 2, 14, -0.8, 0.8);
      ctx.fillStyle = '#aaa';
      ctx.fill();

    } else if (type.name === 'tower') {
      // Башня
      ctx.fillStyle = type.color;
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.fillStyle = type.accent;
      // Зубцы
      for (let i = 0; i < 3; i++) {
        ctx.fillRect(-w / 2 + i * (w / 2.5), -h / 2 - 12, w / 4, 12);
      }
      // Окно
      ctx.beginPath();
      ctx.arc(0, -h / 6, 8, 0, Math.PI * 2);
      ctx.fillStyle = '#ffcc44';
      ctx.fill();
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 1.5;
      ctx.stroke();

    } else if (type.name === 'cloud') {
      // Грозовая туча
      ctx.fillStyle = type.color;
      ctx.beginPath();
      ctx.arc(-w / 4, 0, h / 2, 0, Math.PI * 2);
      ctx.arc(w / 4, -h / 6, h / 2.2, 0, Math.PI * 2);
      ctx.arc(w / 2 - 10, h / 6, h / 3, 0, Math.PI * 2);
      ctx.fill();
      // Молния
      ctx.beginPath();
      ctx.moveTo(0, h / 3);
      ctx.lineTo(-8, h / 2 + 12);
      ctx.lineTo(2, h / 2 + 8);
      ctx.lineTo(-6, h / 2 + 25);
      ctx.strokeStyle = '#ffe44d';
      ctx.lineWidth = 3;
      ctx.stroke();

    } else if (type.name === 'arrow') {
      // Стрела / копьё
      ctx.beginPath();
      ctx.moveTo(-w / 2, 0);
      ctx.lineTo(w / 2 - 15, 0);
      ctx.lineWidth = 5;
      ctx.strokeStyle = type.color;
      ctx.lineCap = 'round';
      ctx.stroke();
      // Наконечник
      ctx.beginPath();
      ctx.moveTo(w / 2 - 15, -h / 2);
      ctx.lineTo(w / 2, 0);
      ctx.lineTo(w / 2 - 15, h / 2);
      ctx.closePath();
      ctx.fillStyle = '#888';
      ctx.fill();
      // Оперение
      ctx.beginPath();
      ctx.moveTo(-w / 2, -10);
      ctx.lineTo(-w / 2 - 15, -20);
      ctx.lineTo(-w / 2, 0);
      ctx.lineTo(-w / 2 - 15, 10);
      ctx.lineTo(-w / 2, 10);
      ctx.fillStyle = '#cc6600';
      ctx.fill();
    }

    // Красный контур когда рядом с Беззубиком
    const dist = Math.abs(x - dragon.x);
    if (dist < 150) {
      ctx.strokeStyle = `rgba(255,80,80,${0.5 - dist / 300})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(-w / 2 - 3, -h / 2 - 3, w + 6, h + 6);
    }

    ctx.restore();
  }

  // ===================== КОЛЛИЗИИ =====================
  function checkCollisions() {
    if (dragon.invincible > 0) return;
    const dragonR = 22 * dragon.scale;

    for (const ob of obstacles) {
      if (ob.lane !== dragon.lane) continue;
      const dx = Math.abs(dragon.x - ob.x);
      const dy = Math.abs(dragon.y - ob.y);
      if (dx < ob.w / 2 + dragonR * 0.6 && dy < ob.h / 2 + dragonR * 0.4) {
        onHit();
        return;
      }
    }
  }

  function onHit() {
    lives--;
    dragon.hurtTimer = 20;
    dragon.invincible = INVINCIBLE_FRAMES;

    // Частицы удара
    for (let i = 0; i < 18; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2 + Math.random() * 5;
      particles.push({
        x: dragon.x,
        y: dragon.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r: 3 + Math.random() * 6,
        alpha: 1,
        color: Math.random() < 0.5 ? '#ff4444' : '#ff9900',
        life: 35,
      });
    }

    updateHUD();

    if (lives <= 0) {
      dragon.alive = false;
      setTimeout(triggerGameOver, 800);
    }
  }

  // ===================== ФОНОВАЯ ОТРИСОВКА =====================
  function drawBackground() {
    // Градиент неба
    const skyGrad = ctx.createLinearGradient(0, 0, 0, H);
    skyGrad.addColorStop(0, '#050520');
    skyGrad.addColorStop(0.4, '#0d1545');
    skyGrad.addColorStop(0.7, '#1a2060');
    skyGrad.addColorStop(1, '#252a50');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, H);

    // Звёзды
    stars.forEach(s => {
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${s.alpha})`;
      ctx.fill();
    });

    // Луна
    const moonX = W * 0.85;
    const moonY = H * 0.12;
    const moonGrad = ctx.createRadialGradient(moonX - 6, moonY - 6, 2, moonX, moonY, 36);
    moonGrad.addColorStop(0, '#fff9e0');
    moonGrad.addColorStop(0.5, '#ffe066');
    moonGrad.addColorStop(1, 'rgba(255,220,80,0)');
    ctx.beginPath();
    ctx.arc(moonX, moonY, 28, 0, Math.PI * 2);
    ctx.fillStyle = '#fff5c0';
    ctx.fill();
    // Тень на луне
    ctx.beginPath();
    ctx.arc(moonX + 10, moonY - 5, 22, 0, Math.PI * 2);
    ctx.fillStyle = '#0d1545';
    ctx.fill();
    // Свечение луны
    const moonGlow = ctx.createRadialGradient(moonX, moonY, 20, moonX, moonY, 80);
    moonGlow.addColorStop(0, 'rgba(255,240,100,0.15)');
    moonGlow.addColorStop(1, 'transparent');
    ctx.beginPath();
    ctx.arc(moonX, moonY, 80, 0, Math.PI * 2);
    ctx.fillStyle = moonGlow;
    ctx.fill();

    // Горы (параллакс)
    const mOffset = scrollOffset * 0.08;
    mountains.forEach(m => {
      const mx = ((m.x - mOffset) % (W + 200) + W + 200) % (W + 200) - 100;
      ctx.beginPath();
      ctx.moveTo(mx - m.w / 2, H);
      ctx.lineTo(mx, H - m.h);
      ctx.lineTo(mx + m.w / 2, H);
      ctx.closePath();
      ctx.fillStyle = m.color;
      ctx.fill();
    });

    // Острова / земля внизу
    const groundGrad = ctx.createLinearGradient(0, H - 60, 0, H);
    groundGrad.addColorStop(0, '#1a3a1a');
    groundGrad.addColorStop(1, '#0a200a');
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, H - 35, W, 35);

    // Деревья (прокрутка)
    const treeOffset = scrollOffset * 0.5;
    for (let i = 0; i < 15; i++) {
      const tx = ((i * 120 - treeOffset) % (W + 120) + W + 120) % (W + 120) - 60;
      const th = 30 + (i * 7) % 25;
      ctx.beginPath();
      ctx.moveTo(tx, H - 35);
      ctx.lineTo(tx - 12, H - 35 - th * 0.4);
      ctx.lineTo(tx - 6, H - 35 - th * 0.4);
      ctx.lineTo(tx - 10, H - 35 - th * 0.7);
      ctx.lineTo(tx - 4, H - 35 - th * 0.7);
      ctx.lineTo(tx, H - 35 - th);
      ctx.lineTo(tx + 4, H - 35 - th * 0.7);
      ctx.lineTo(tx + 10, H - 35 - th * 0.7);
      ctx.lineTo(tx + 6, H - 35 - th * 0.4);
      ctx.lineTo(tx + 12, H - 35 - th * 0.4);
      ctx.closePath();
      ctx.fillStyle = '#1e4a1e';
      ctx.fill();
    }

    // Облака
    clouds.forEach(c => {
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
      ctx.arc(c.x + c.r * 0.7, c.y - c.r * 0.3, c.r * 0.7, 0, Math.PI * 2);
      ctx.arc(c.x - c.r * 0.5, c.y - c.r * 0.2, c.r * 0.6, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(180,200,230,${c.alpha})`;
      ctx.fill();
    });
  }

  function drawLaneLines() {
    ctx.save();
    ctx.setLineDash([15, 20]);
    for (let i = 1; i < LANES; i++) {
      const y = laneY[i - 1] + laneH / 2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.strokeStyle = 'rgba(100,150,255,0.12)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  // ===================== ЧАСТИЦЫ =====================
  function updateParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.1; // гравитация
      p.life--;
      p.alpha = Math.max(0, p.life / 35);
      if (p.life <= 0) particles.splice(i, 1);
    }
  }

  function drawParticles() {
    particles.forEach(p => {
      DragonArt.drawFireParticle(ctx, p.x, p.y, p.r, p.color, p.alpha);
    });
  }

  // ===================== ШЛЕЙФ ЗА ДРАКОНИКОМ =====================
  let trail = [];
  function updateTrail() {
    trail.push({ x: dragon.x - 30 * dragon.scale, y: dragon.y, alpha: 0.6 });
    if (trail.length > 18) trail.shift();
  }

  function drawTrail() {
    trail.forEach((t, i) => {
      const a = (i / trail.length) * t.alpha * 0.35;
      ctx.beginPath();
      ctx.arc(t.x, t.y, 8 * dragon.scale * (i / trail.length), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(0, 200, 255, ${a})`;
      ctx.fill();
    });
  }

  // ===================== ГЛАВНЫЙ ЦИКЛ =====================
  function update() {
    if (gameState !== 'playing') return;

    frameCount++;
    scrollOffset += gameSpeed;

    // Скорость растёт
    if (frameCount % 300 === 0) {
      gameSpeed = Math.min(BASE_SPEED * 3.5, gameSpeed + 0.4);
    }

    // Счёт
    if (frameCount % 6 === 0) {
      score += Math.floor(gameSpeed);
      document.getElementById('score').textContent = score;
      document.getElementById('speed-val').textContent = gameSpeed.toFixed(1) + 'x';
    }

    // Плавное движение дракончика
    dragon.y += (dragon.targetY - dragon.y) * 0.16;
    dragon.wingPhase += 0.04;
    if (dragon.hurtTimer > 0) dragon.hurtTimer--;
    if (dragon.invincible > 0) dragon.invincible--;

    updateTrail();

    // Препятствия
    spawnTimer++;
    const spawnInterval = Math.max(55, OBSTACLE_SPAWN_RATE - frameCount * 0.08);
    if (spawnTimer >= spawnInterval) {
      spawnObstacle();
      spawnTimer = 0;
    }

    for (let i = obstacles.length - 1; i >= 0; i--) {
      const ob = obstacles[i];
      ob.x -= gameSpeed;

      // Очки за пройденное препятствие
      if (!ob.passed && ob.x < dragon.x - 50) {
        ob.passed = true;
      }

      if (ob.x < -100) obstacles.splice(i, 1);
    }

    checkCollisions();
    updateParticles();

    // Облака
    clouds.forEach(c => {
      c.x -= c.speed * (gameSpeed / BASE_SPEED);
      if (c.x < -c.r * 2) {
        c.x = W + c.r * 2;
        c.y = Math.random() * H * 0.7;
      }
    });
  }

  function render() {
    ctx.clearRect(0, 0, W, H);
    drawBackground();
    drawLaneLines();
    drawTrail();
    drawParticles();

    // Препятствия
    obstacles.forEach(ob => drawObstacle(ob));

    // Беззубик
    if (dragon.alive) {
      const isHurt = dragon.hurtTimer > 0;
      // Мигание при неуязвимости
      const visible = dragon.invincible === 0 || Math.floor(dragon.invincible / 6) % 2 === 0;
      if (visible) {
        DragonArt.draw(ctx, dragon.x, dragon.y, dragon.scale, dragon.wingPhase, isHurt);
      }
    }

    // На стартовом экране рисуем дракончика в центре
    if (gameState === 'start') {
      // ничего, дракончик в HTML (эмодзи)
    }
  }

  function loop() {
    update();
    render();
    requestAnimationFrame(loop);
  }

  // ===================== СТАРТ =====================
  window.addEventListener('load', init);

  // Сразу отображаем стартовый экран
  document.getElementById('start-screen').classList.add('active');

})();
