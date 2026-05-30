/**
 * dragon.js — Рисование Беззубика (2D, canvas)
 * Беззубик нарисован чисто через Canvas API, без изображений
 */

const DragonArt = (() => {

  /**
   * Рисует Беззубика смотрящего вправо
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} x   — центр дракончика по X
   * @param {number} y   — центр дракончика по Y
   * @param {number} scale — масштаб (1 = нормальный, ~80px высота)
   * @param {number} wingPhase — фаза взмаха крыла (0..1)
   * @param {boolean} hurt — мигает красным при уроне
   * @param {number} alpha — прозрачность
   */
  function draw(ctx, x, y, scale, wingPhase, hurt = false, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    const wingAngle = Math.sin(wingPhase * Math.PI * 2) * 0.45;

    // --- ХВОСТ ---
    ctx.save();
    ctx.beginPath();
    // Хвост изгибается назад-влево
    const tailWag = Math.sin(wingPhase * Math.PI * 2 + 1) * 8;
    ctx.moveTo(-28, 8);
    ctx.bezierCurveTo(-55, 10 + tailWag, -70, -5 + tailWag, -80, -15 + tailWag * 0.5);
    ctx.lineWidth = 7;
    ctx.strokeStyle = hurt ? '#cc2200' : '#1a1a1a';
    ctx.lineCap = 'round';
    ctx.stroke();

    // Лопасть хвоста
    ctx.beginPath();
    ctx.ellipse(-82 + tailWag * 0.3, -18 + tailWag * 0.4, 14, 8, -0.6 + tailWag * 0.02, 0, Math.PI * 2);
    ctx.fillStyle = hurt ? '#cc2200' : '#1e1e1e';
    ctx.fill();
    // Красная деталь на хвосте
    ctx.beginPath();
    ctx.ellipse(-82 + tailWag * 0.3, -18 + tailWag * 0.4, 7, 4, -0.6 + tailWag * 0.02, 0, Math.PI * 2);
    ctx.fillStyle = hurt ? '#ff6644' : '#cc2200';
    ctx.fill();
    ctx.restore();

    // --- КРЫЛЬЯ (рисуем ДО тела чтобы тело перекрыло) ---
    // Нижнее крыло (позади)
    ctx.save();
    ctx.rotate(wingAngle * 0.6);
    drawWing(ctx, true, hurt);
    ctx.restore();

    // Верхнее крыло
    ctx.save();
    ctx.rotate(-wingAngle);
    drawWing(ctx, false, hurt);
    ctx.restore();

    // --- ТЕЛО ---
    ctx.beginPath();
    ctx.ellipse(0, 5, 32, 20, 0.1, 0, Math.PI * 2);
    ctx.fillStyle = hurt ? '#552200' : '#1c1c1c';
    ctx.fill();

    // Брюшко (светлее)
    ctx.beginPath();
    ctx.ellipse(6, 10, 18, 13, 0.2, 0, Math.PI * 2);
    ctx.fillStyle = hurt ? '#884422' : '#2e2a28';
    ctx.fill();

    // Чешуйки на спине
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      const sx = -15 + i * 10;
      ctx.ellipse(sx, -12, 4, 6, 0.2, 0, Math.PI);
      ctx.fillStyle = hurt ? '#771100' : '#111111';
      ctx.fill();
    }

    // --- ШЕЯ ---
    ctx.beginPath();
    ctx.moveTo(20, -2);
    ctx.bezierCurveTo(35, -10, 42, -15, 44, -22);
    ctx.lineWidth = 14;
    ctx.strokeStyle = hurt ? '#552200' : '#1c1c1c';
    ctx.lineCap = 'round';
    ctx.stroke();

    // --- ГОЛОВА ---
    ctx.save();
    ctx.translate(46, -28);

    // Основа головы
    ctx.beginPath();
    ctx.ellipse(0, 0, 18, 13, -0.2, 0, Math.PI * 2);
    ctx.fillStyle = hurt ? '#552200' : '#1c1c1c';
    ctx.fill();

    // Морда (чуть вытянута вправо)
    ctx.beginPath();
    ctx.ellipse(10, 3, 13, 9, 0.1, 0, Math.PI * 2);
    ctx.fillStyle = hurt ? '#552200' : '#1e1e1e';
    ctx.fill();

    // Ноздри
    ctx.beginPath();
    ctx.arc(20, 4, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = hurt ? '#ff4422' : '#090909';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(20, -1, 2, 0, Math.PI * 2);
    ctx.fillStyle = hurt ? '#ff4422' : '#090909';
    ctx.fill();

    // Рот (улыбка)
    ctx.beginPath();
    ctx.arc(16, 6, 8, 0.2, Math.PI - 0.2);
    ctx.strokeStyle = hurt ? '#ff6644' : '#333';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Глаз — зелёный (фишка Беззубика!)
    // Белок
    ctx.beginPath();
    ctx.ellipse(-2, -5, 8, 7, -0.15, 0, Math.PI * 2);
    ctx.fillStyle = '#e8f5e8';
    ctx.fill();
    // Радужка
    ctx.beginPath();
    ctx.ellipse(-2, -5, 5.5, 5.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#00cc44';
    ctx.fill();
    // Зрачок (вертикальный — как у кошки/дракона)
    ctx.beginPath();
    ctx.ellipse(-2, -5, 2, 4.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#000';
    ctx.fill();
    // Блик
    ctx.beginPath();
    ctx.arc(0, -7, 1.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fill();

    // Рожки/уши Беззубика (плоские назад)
    drawEar(ctx, -8, -10, hurt);
    drawEar(ctx, -14, -6, hurt);

    ctx.restore();

    // --- ЛАПКИ ---
    // Передняя лапа
    ctx.beginPath();
    ctx.moveTo(18, 18);
    ctx.bezierCurveTo(22, 28, 20, 36, 16, 40);
    ctx.lineWidth = 5;
    ctx.strokeStyle = hurt ? '#552200' : '#1c1c1c';
    ctx.lineCap = 'round';
    ctx.stroke();
    drawClaw(ctx, 16, 40, hurt);

    // Задняя лапа
    ctx.beginPath();
    ctx.moveTo(-12, 20);
    ctx.bezierCurveTo(-10, 30, -8, 36, -14, 40);
    ctx.lineWidth = 5;
    ctx.strokeStyle = hurt ? '#552200' : '#1c1c1c';
    ctx.stroke();
    drawClaw(ctx, -14, 40, hurt);

    ctx.restore();
  }

  function drawWing(ctx, isBottom, hurt) {
    const color = hurt ? '#661100' : (isBottom ? '#181818' : '#222');
    const membraneColor = hurt ? '#882200' : (isBottom ? '#151515' : '#1a1a1a');
    const accentColor = hurt ? '#cc3300' : '#2a0000';

    const yOff = isBottom ? 8 : 0;

    ctx.beginPath();
    // Основная кость крыла
    ctx.moveTo(5, yOff);
    // Верхняя точка
    ctx.lineTo(-5, -45 + yOff);
    // Средняя "пальцевая" точка
    ctx.lineTo(15, -55 + yOff);
    // Нижняя точка крыла
    ctx.lineTo(20, -10 + yOff);
    ctx.closePath();
    ctx.fillStyle = membraneColor;
    ctx.fill();

    // Перепонка крыла (немного другой цвет)
    ctx.beginPath();
    ctx.moveTo(5, yOff);
    ctx.quadraticCurveTo(20, -30 + yOff, 15, -55 + yOff);
    ctx.quadraticCurveTo(0, -40 + yOff, -5, -45 + yOff);
    ctx.fillStyle = accentColor;
    ctx.globalAlpha *= 0.4;
    ctx.fill();
    ctx.globalAlpha /= 0.4;

    // Кости крыла
    ctx.beginPath();
    ctx.moveTo(5, yOff);
    ctx.lineTo(-5, -45 + yOff);
    ctx.moveTo(5, yOff);
    ctx.lineTo(15, -55 + yOff);
    ctx.moveTo(5, yOff);
    ctx.lineTo(20, -10 + yOff);
    ctx.lineWidth = 2;
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  function drawEar(ctx, ex, ey, hurt) {
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.lineTo(ex - 10, ey - 8);
    ctx.lineTo(ex - 5, ey + 4);
    ctx.closePath();
    ctx.fillStyle = hurt ? '#882200' : '#151515';
    ctx.fill();
  }

  function drawClaw(ctx, cx, cy, hurt) {
    const clawColor = hurt ? '#cc4400' : '#333';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(cx + i * 3, cy);
      ctx.lineTo(cx + i * 5, cy + 7);
      ctx.lineWidth = 2;
      ctx.strokeStyle = clawColor;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }

  /**
   * Рисует простую частицу огня/искры
   */
  function drawFireParticle(ctx, x, y, radius, color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, '#ffffff');
    gradient.addColorStop(0.3, color);
    gradient.addColorStop(1, 'transparent');
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.restore();
  }

  return { draw, drawFireParticle };
})();
