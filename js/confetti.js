/* Confete dourado/neon em canvas */
(function () {
  "use strict";
  const Imp = window.Imp;

  const COLORS = ["#ff6b1a", "#ff9a3c", "#ffd23f", "#1ea7ff", "#66c9ff", "#ff2e88", "#ffffff"];
  let canvas, ctx, w, h, dpr;
  let parts = [];
  let raf = null;

  function setup() {
    canvas = document.getElementById("confetti");
    ctx = canvas.getContext("2d");
    resize();
    window.addEventListener("resize", resize);
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function spawn(x, y, angle, spread, count, power) {
    for (let i = 0; i < count; i++) {
      const a = angle + (Math.random() - 0.5) * spread;
      const v = power * (0.55 + Math.random() * 0.6);
      parts.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        size: 6 + Math.random() * 8,
        ratio: 0.4 + Math.random() * 0.5,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.35,
        flip: Math.random() * Math.PI * 2,
        vf: 0.08 + Math.random() * 0.12,
        color: COLORS[(Math.random() * COLORS.length) | 0],
        shape: Math.random() < 0.18 ? "circle" : "rect",
        life: 0,
        maxLife: 260 + Math.random() * 140,
      });
    }
    if (!raf) raf = requestAnimationFrame(loop);
  }

  function loop() {
    ctx.clearRect(0, 0, w, h);
    for (const p of parts) {
      p.life++;
      p.vx *= 0.985;
      p.vy = p.vy * 0.985 + 0.28;
      p.x += p.vx + Math.sin(p.life * 0.05) * 0.6;
      p.y += p.vy;
      p.rot += p.vr;
      p.flip += p.vf;
      const fade = p.life > p.maxLife - 60 ? Math.max(0, (p.maxLife - p.life) / 60) : 1;
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, Math.cos(p.flip));
      ctx.fillStyle = p.color;
      if (p.shape === "circle") {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.35, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-p.size / 2, (-p.size * p.ratio) / 2, p.size, p.size * p.ratio);
      }
      ctx.restore();
    }
    parts = parts.filter((p) => p.life < p.maxLife && p.y < h + 40);
    if (parts.length) {
      raf = requestAnimationFrame(loop);
    } else {
      raf = null;
      ctx.clearRect(0, 0, w, h);
    }
  }

  Imp.confetti = {
    burst() {
      if (!ctx) setup();
      if (Imp.reducedMotion()) return;
      const power = Math.max(14, Math.min(24, w / 70));
      // canhões laterais
      spawn(0, h * 0.75, -Math.PI / 3, 0.7, 110, power);
      spawn(w, h * 0.75, (-2 * Math.PI) / 3, 0.7, 110, power);
      // explosão central
      setTimeout(() => spawn(w / 2, h * 0.38, -Math.PI / 2, Math.PI * 1.6, 120, power * 0.7), 250);
      // segunda leva
      setTimeout(() => {
        spawn(w * 0.2, h, -Math.PI / 2.4, 0.5, 60, power * 1.05);
        spawn(w * 0.8, h, -Math.PI / 1.7, 0.5, 60, power * 1.05);
      }, 700);
    },
    clear() {
      parts = [];
    },
  };

  document.addEventListener("DOMContentLoaded", setup);
})();
