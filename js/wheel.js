/* Roleta Imperial — canvas com face pré-renderizada */
(function () {
  "use strict";
  const Imp = window.Imp;
  const TAU = Math.PI * 2;
  const POINTER = -Math.PI / 2; // ponteiro no topo

  const SEGMENTS = [
    { fill: "#ff6b1a", text: "#1a0a00" },
    { fill: "#111823", text: "#eef2f7" },
    { fill: "#1ea7ff", text: "#04121f" },
    { fill: "#0b1018", text: "#ff9a3c" },
    { fill: "#ffc93a", text: "#1a0a00" },
    { fill: "#182231", text: "#66c9ff" },
    { fill: "#ff2e88", text: "#ffffff" },
    { fill: "#0d141e", text: "#ffd23f" },
  ];

  const mod = (a, n) => ((a % n) + n) % n;

  function fitText(ctx, text, maxWidth) {
    if (ctx.measureText(text).width <= maxWidth) return text;
    let t = text;
    while (t.length > 1 && ctx.measureText(t + "…").width > maxWidth) t = t.slice(0, -1);
    return t + "…";
  }

  class Wheel {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.face = document.createElement("canvas");
      this.names = [];
      this.rotation = 0;
      this.dpr = 1;
      this.px = 0;
      this.active = false;
      this.spinning = false;
      this.raf = null;
      this.lastIndex = -1;
      this.onIndex = null;
      new ResizeObserver(() => this.resize()).observe(canvas);
    }

    setNames(names) {
      this.names = names.slice();
      this.renderFace();
      this.draw();
    }

    setActive(on) {
      this.active = on;
      if (on && !this.raf) this.loop();
    }

    resize() {
      const w = this.canvas.clientWidth;
      if (!w) return;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.px = Math.round(w * this.dpr);
      this.canvas.width = this.px;
      this.canvas.height = this.px;
      this.renderFace();
      this.draw();
    }

    indexAtPointer(rotation = this.rotation) {
      const n = this.names.length;
      if (!n) return -1;
      return Math.floor(mod(POINTER - rotation, TAU) / (TAU / n)) % n;
    }

    renderFace() {
      const S = this.px;
      if (!S) return;
      const f = this.face;
      f.width = S;
      f.height = S;
      const c = f.getContext("2d");
      const r = S / 2;
      const rim = S * 0.05;
      const R = r - rim;
      const n = this.names.length;

      c.save();
      c.translate(r, r);

      if (n === 0) {
        c.fillStyle = "#130e1b";
        c.beginPath();
        c.arc(0, 0, R, 0, TAU);
        c.fill();
      } else {
        const seg = TAU / n;
        const L = SEGMENTS.length;
        for (let i = 0; i < n; i++) {
          let ci = i % L;
          if (n > 1 && i === n - 1 && ci === 0) ci = 2 % L; // evita cor igual na emenda
          c.beginPath();
          c.moveTo(0, 0);
          c.arc(0, 0, R, i * seg, (i + 1) * seg);
          c.closePath();
          c.fillStyle = SEGMENTS[ci].fill;
          c.fill();
        }

        // profundidade: vinheta radial
        const shade = c.createRadialGradient(0, 0, R * 0.15, 0, 0, R);
        shade.addColorStop(0, "rgba(0,0,0,0.45)");
        shade.addColorStop(0.55, "rgba(0,0,0,0.05)");
        shade.addColorStop(0.92, "rgba(255,255,255,0.06)");
        shade.addColorStop(1, "rgba(0,0,0,0.35)");
        c.fillStyle = shade;
        c.beginPath();
        c.arc(0, 0, R, 0, TAU);
        c.fill();

        // divisórias douradas
        if (n > 1 && n <= 240) {
          c.strokeStyle = "rgba(0, 0, 0, 0.55)";
          c.lineWidth = Math.max(1, S * (n > 80 ? 0.0012 : 0.0025));
          for (let i = 0; i < n; i++) {
            const a = i * seg;
            c.beginPath();
            c.moveTo(0, 0);
            c.lineTo(Math.cos(a) * R, Math.sin(a) * R);
            c.stroke();
          }
        }

        // nomes
        if (n <= 100) {
          const arcLen = R * seg;
          const fontPx = Math.max(9 * this.dpr, Math.min(S * 0.042, arcLen * 0.55));
          c.font = `italic 800 ${fontPx * 1.15}px "Saira Condensed", "Arial Narrow", sans-serif`;
          c.textAlign = "right";
          c.textBaseline = "middle";
          for (let i = 0; i < n; i++) {
            let ci = i % L;
            if (n > 1 && i === n - 1 && ci === 0) ci = 2 % L;
            c.save();
            c.rotate((i + 0.5) * seg);
            c.fillStyle = SEGMENTS[ci].text;
            c.shadowColor = "rgba(0,0,0,0.35)";
            c.shadowBlur = 4 * this.dpr;
            c.fillText(fitText(c, this.names[i], R * 0.66), R * 0.92, 0);
            c.restore();
          }
        }
      }

      // aro dourado
      const ringGrad = c.createLinearGradient(0, -r, 0, r);
      ringGrad.addColorStop(0, "#5b6a80");
      ringGrad.addColorStop(0.25, "#1b2330");
      ringGrad.addColorStop(0.5, "#3a4658");
      ringGrad.addColorStop(0.75, "#11161f");
      ringGrad.addColorStop(1, "#5b6a80");
      c.lineWidth = rim;
      c.strokeStyle = ringGrad;
      c.beginPath();
      c.arc(0, 0, r - rim / 2, 0, TAU);
      c.stroke();
      c.lineWidth = Math.max(2, S * 0.006);
      c.strokeStyle = "#ff6b1a";
      c.beginPath();
      c.arc(0, 0, R, 0, TAU);
      c.stroke();
      c.restore();
    }

    draw(time = performance.now()) {
      const S = this.px;
      if (!S) return;
      const c = this.ctx;
      c.clearRect(0, 0, S, S);
      c.save();
      c.translate(S / 2, S / 2);
      c.rotate(this.rotation);
      c.drawImage(this.face, -S / 2, -S / 2);
      c.restore();

      // lâmpadas do aro (fixas, piscam durante o giro)
      const bulbs = 28;
      const rim = S * 0.05;
      const rr = S / 2 - rim / 2;
      const phase = Math.floor(time / (this.spinning ? 90 : 600)) % 2;
      for (let i = 0; i < bulbs; i++) {
        const a = (i / bulbs) * TAU;
        const x = S / 2 + Math.cos(a) * rr;
        const y = S / 2 + Math.sin(a) * rr;
        const on = (i + phase) % 2 === 0;
        c.beginPath();
        c.arc(x, y, rim * 0.2, 0, TAU);
        const blue = i % 4 === 0;
        c.fillStyle = on ? (blue ? "#bfe8ff" : "#fff1dc") : "rgba(40, 50, 64, 0.95)";
        if (on) {
          c.shadowColor = blue ? "#1ea7ff" : "#ff6b1a";
          c.shadowBlur = rim * 0.6;
        }
        c.fill();
        c.shadowBlur = 0;
      }
    }

    loop() {
      this.raf = requestAnimationFrame((t) => {
        this.raf = null;
        if (!this.active) return;
        if (!this.spinning && !Imp.reducedMotion()) this.rotation += 0.0016;
        this.draw(t);
        this.loop();
      });
    }

    spin(winnerIndex, onIndex, onStart) {
      const n = this.names.length;
      const seg = TAU / n;
      const jitter = (Imp.randFloat() - 0.5) * 0.6; // não para sempre no meio da fatia
      const targetFace = (winnerIndex + 0.5 + jitter) * seg;
      const start = this.rotation;
      const finalBase = POINTER - targetFace;
      const spins = 6 + Imp.randInt(3);
      const end = start + mod(finalBase - start, TAU) + spins * TAU;
      const duration = Imp.reducedMotion() ? 1200 : 7600 + Imp.randInt(1200);
      const ease = (t) => 1 - Math.pow(1 - t, 4);

      this.spinning = true;
      this.lastIndex = this.indexAtPointer();
      if (onStart) onStart(duration / 1000);
      const t0 = performance.now();

      return new Promise((resolve) => {
        const step = (now) => {
          const t = Math.min(1, (now - t0) / duration);
          this.rotation = start + (end - start) * ease(t);
          const idx = this.indexAtPointer();
          if (idx !== this.lastIndex) {
            this.lastIndex = idx;
            if (onIndex) onIndex(idx);
          }
          if (!this.active) this.draw(now);
          if (t < 1) {
            requestAnimationFrame(step);
          } else {
            this.rotation = mod(end, TAU);
            this.spinning = false;
            this.draw(now);
            resolve();
          }
        };
        requestAnimationFrame(step);
      });
    }
  }

  Imp.Wheel = Wheel;
})();
