/* Efeitos sonoros sintetizados (Web Audio) — sem arquivos externos.
   Cadeia: fontes → (seco + envio de reverb) → compressor → saída. */
(function () {
  "use strict";
  const Imp = window.Imp;

  let ctx = null;
  let bus = null; // entrada seca
  let verb = null; // envio de reverb
  let noiseBuf = null;
  let riser = null;
  let enabled = Imp.store.get("sound", true);
  let lastTick = 0;

  /* ---------- Infra ---------- */
  function makeImpulse(c, seconds, decay) {
    const len = Math.floor(c.sampleRate * seconds);
    const ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return ir;
  }

  function ensure() {
    if (!enabled) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 10;
      comp.ratio.value = 4;
      comp.attack.value = 0.003;
      comp.release.value = 0.2;
      const master = ctx.createGain();
      master.gain.value = 0.85;
      comp.connect(master).connect(ctx.destination);

      bus = ctx.createGain();
      bus.connect(comp);

      const conv = ctx.createConvolver();
      conv.buffer = makeImpulse(ctx, 2.4, 3.2);
      verb = ctx.createGain();
      verb.gain.value = 0.32;
      verb.connect(conv).connect(comp);

      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  // Liga um nó à saída seca e, opcionalmente, ao reverb.
  function out(node, wet = 0) {
    node.connect(bus);
    if (wet > 0) {
      const s = ctx.createGain();
      s.gain.value = wet;
      node.connect(s).connect(verb);
    }
  }

  // Envelope percussivo: ataque linear, queda exponencial.
  function env(param, t, peak, attack, decay) {
    param.cancelScheduledValues(t);
    param.setValueAtTime(0.0001, t);
    param.linearRampToValueAtTime(peak, t + attack);
    param.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }

  function osc(type, freq, t, dur) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.start(t);
    o.stop(t + dur + 0.05);
    return o;
  }

  function noise(t, dur) {
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    s.start(t, Math.random() * 1.5);
    s.stop(t + dur + 0.05);
    return s;
  }

  function filter(type, freq, q = 1) {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    return f;
  }

  /* ---------- Peças sonoras ---------- */

  // Bumbo grave (impacto)
  function kick(t, { from = 150, to = 38, vol = 0.9, dur = 0.45, wet = 0.15 } = {}) {
    const o = osc("sine", from, t, dur);
    o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.6);
    const g = ctx.createGain();
    env(g.gain, t, vol, 0.004, dur);
    o.connect(g);
    out(g, wet);
  }

  // Estalo de ruído filtrado
  function crack(t, { type = "lowpass", from = 4000, to = 400, vol = 0.5, dur = 0.22, q = 0.8, wet = 0.3 } = {}) {
    const n = noise(t, dur);
    const f = filter(type, from, q);
    f.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = ctx.createGain();
    env(g.gain, t, vol, 0.002, dur);
    n.connect(f).connect(g);
    out(g, wet);
  }

  // Sintetizador "brass" (3 serras desafinadas + filtro que abre)
  function brass(freq, t, dur, vol = 0.12, wet = 0.35) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.03);
    g.gain.setValueAtTime(vol, t + Math.max(0.04, dur - 0.12));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.25);
    const f = filter("lowpass", 500, 2);
    f.frequency.setValueAtTime(500, t);
    f.frequency.linearRampToValueAtTime(3800, t + 0.06);
    f.frequency.exponentialRampToValueAtTime(1400, t + dur + 0.2);
    [-9, 0, 8].forEach((det) => {
      const o = osc("sawtooth", freq, t, dur + 0.3);
      o.detune.value = det;
      o.connect(f);
    });
    f.connect(g);
    out(g, wet);
  }

  function bell(freq, t, vol = 0.08, dur = 0.9, wet = 0.5) {
    [1, 2.01, 3.98].forEach((m, i) => {
      const o = osc(i ? "sine" : "triangle", freq * m, t, dur);
      const g = ctx.createGain();
      env(g.gain, t, vol / (i + 1), 0.003, dur / (i + 1));
      o.connect(g);
      out(g, wet);
    });
  }

  const N = (semis) => 261.63 * Math.pow(2, semis / 12); // relativo ao C4

  /* ---------- API ---------- */
  Imp.sound = {
    get enabled() {
      return enabled;
    },
    toggle() {
      enabled = !enabled;
      Imp.store.set("sound", enabled);
      if (enabled) ensure();
      else this.stopRiser();
      return enabled;
    },
    unlock() {
      ensure();
    },

    // Confirmação de interface (entrar no palco)
    confirm() {
      if (!ensure()) return;
      const t = ctx.currentTime;
      bell(N(19), t, 0.07, 0.35, 0.25);
      bell(N(26), t + 0.07, 0.07, 0.5, 0.3);
    },

    // Catraca da roleta: clique seco + corpo metálico
    tick() {
      if (!ensure()) return;
      const now = performance.now();
      if (now - lastTick < 26) return;
      lastTick = now;
      const t = ctx.currentTime;
      const n = noise(t, 0.03);
      const f = filter("bandpass", 3800 + Math.random() * 600, 3);
      const g = ctx.createGain();
      env(g.gain, t, 0.55, 0.001, 0.022);
      n.connect(f).connect(g);
      out(g, 0.04);
      const o = osc("triangle", 1900 + Math.random() * 200, t, 0.04);
      o.frequency.exponentialRampToValueAtTime(800, t + 0.03);
      const g2 = ctx.createGain();
      env(g2.gain, t, 0.08, 0.001, 0.03);
      o.connect(g2);
      out(g2, 0);
    },

    // Arrancada do giro (boost) + riser de tensão até a roleta parar
    spinStart(duration = 8) {
      if (!ensure()) return;
      const t = ctx.currentTime;
      // whoosh
      const n = noise(t, 0.9);
      const f = filter("bandpass", 300, 1.4);
      f.frequency.exponentialRampToValueAtTime(3200, t + 0.35);
      f.frequency.exponentialRampToValueAtTime(600, t + 0.9);
      const g = ctx.createGain();
      env(g.gain, t, 0.45, 0.08, 0.8);
      n.connect(f).connect(g);
      out(g, 0.25);
      // ronco de motor subindo
      const lp = filter("lowpass", 300, 6);
      lp.frequency.exponentialRampToValueAtTime(2600, t + 0.45);
      lp.frequency.exponentialRampToValueAtTime(500, t + 1.1);
      const gg = ctx.createGain();
      env(gg.gain, t, 0.16, 0.05, 1.05);
      [0, 7].forEach((det) => {
        const o = osc("sawtooth", 70, t, 1.2);
        o.detune.value = det;
        o.frequency.exponentialRampToValueAtTime(240, t + 0.5);
        o.frequency.exponentialRampToValueAtTime(140, t + 1.1);
        o.connect(lp);
      });
      lp.connect(gg);
      out(gg, 0.15);
      kick(t, { from: 110, to: 40, vol: 0.55, dur: 0.35 });
      this.startRiser(duration);
    },

    startRiser(duration) {
      if (!ensure()) return;
      this.stopRiser();
      const t = ctx.currentTime + 0.6;
      const end = t + Math.max(1, duration - 0.6);
      const n = noise(t, end - t + 0.2);
      const f = filter("bandpass", 350, 4);
      f.frequency.setValueAtTime(350, t);
      f.frequency.exponentialRampToValueAtTime(4200, end);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.03, t + (end - t) * 0.5);
      g.gain.exponentialRampToValueAtTime(0.16, end);
      n.connect(f).connect(g);
      out(g, 0.3);
      // tom subindo, bem baixinho
      const o = osc("sine", 110, t, end - t + 0.2);
      o.frequency.exponentialRampToValueAtTime(440, end);
      const go = ctx.createGain();
      go.gain.setValueAtTime(0.0001, t);
      go.gain.exponentialRampToValueAtTime(0.05, end);
      o.connect(go);
      out(go, 0.2);
      riser = { gains: [g, go], nodes: [n, o] };
    },

    stopRiser() {
      if (!riser || !ctx) return;
      const t = ctx.currentTime;
      riser.gains.forEach((g) => {
        g.gain.cancelScheduledValues(t);
        g.gain.setValueAtTime(g.gain.value, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
      });
      riser.nodes.forEach((n) => {
        try {
          n.stop(t + 0.1);
        } catch {
          /* já parou */
        }
      });
      riser = null;
    },

    // Rolo do caça-níquel travando (o último bate mais forte)
    reelStop(last = false) {
      if (!ensure()) return;
      const t = ctx.currentTime;
      kick(t, { from: last ? 150 : 120, to: 45, vol: last ? 0.9 : 0.6, dur: 0.25, wet: 0.12 });
      crack(t, { type: "bandpass", from: 2600, to: 1800, vol: 0.4, dur: 0.07, q: 2, wet: 0.1 });
      bell(last ? N(19) : N(12), t + 0.01, 0.05, 0.4, 0.25);
    },

    // Início do Battle Royale: queda no mapa
    drop() {
      if (!ensure()) return;
      const t = ctx.currentTime;
      const n = noise(t, 1.2);
      const f = filter("lowpass", 3000, 1);
      f.frequency.exponentialRampToValueAtTime(250, t + 1.1);
      const g = ctx.createGain();
      env(g.gain, t, 0.35, 0.15, 1.0);
      n.connect(f).connect(g);
      out(g, 0.3);
      kick(t + 0.95, { from: 90, to: 30, vol: 0.8, dur: 0.6, wet: 0.3 });
    },

    // Eliminação: onda = hitmarker; forte = disparo com impacto
    hit(strong = false) {
      if (!ensure()) return;
      const t = ctx.currentTime;
      if (!strong) {
        [2900, 4350].forEach((fr) => {
          const o = osc("sine", fr * (0.97 + Math.random() * 0.06), t, 0.08);
          const g = ctx.createGain();
          env(g.gain, t, 0.09, 0.001, 0.07);
          o.connect(g);
          out(g, 0.08);
        });
        const n = noise(t, 0.02);
        const g = ctx.createGain();
        env(g.gain, t, 0.25, 0.001, 0.015);
        n.connect(filter("highpass", 5000)).connect(g);
        out(g, 0);
        return;
      }
      crack(t, { from: 6000, to: 300, vol: 0.6, dur: 0.28, wet: 0.45 });
      kick(t, { from: 160, to: 35, vol: 1, dur: 0.5, wet: 0.25 });
      crack(t + 0.02, { type: "highpass", from: 3000, to: 3000, vol: 0.12, dur: 0.6, wet: 0.6 });
    },

    // Batida de tensão (lub-dub)
    heartbeat() {
      if (!ensure()) return;
      const t = ctx.currentTime;
      kick(t, { from: 75, to: 38, vol: 0.85, dur: 0.22, wet: 0.08 });
      kick(t + 0.2, { from: 65, to: 34, vol: 0.6, dur: 0.24, wet: 0.08 });
    },

    // Fanfarra de vitória: impacto + "ta-ta-ta-TAAA" + brilho
    win() {
      if (!ensure()) return;
      this.stopRiser();
      const t = ctx.currentTime + 0.02;
      // impacto
      kick(t, { from: 140, to: 28, vol: 1, dur: 0.9, wet: 0.3 });
      crack(t, { type: "highpass", from: 5500, to: 7000, vol: 0.18, dur: 1.8, q: 0.5, wet: 0.5 });
      // ta-ta-ta
      [0, 0.14, 0.28].forEach((dt) => {
        brass(N(7), t + 0.12 + dt, 0.1, 0.1);
        brass(N(-5), t + 0.12 + dt, 0.1, 0.06);
      });
      // TAAA (acorde maior aberto)
      const T = t + 0.56;
      [N(0), N(4), N(7), N(12), N(16)].forEach((f) => brass(f, T, 1.5, 0.085));
      brass(N(-24), T, 1.5, 0.12, 0.2); // baixo
      kick(T, { from: 120, to: 35, vol: 0.8, dur: 0.6, wet: 0.35 });
      crack(T, { type: "highpass", from: 7000, to: 9000, vol: 0.12, dur: 1.6, q: 0.5, wet: 0.6 });
      // brilho
      [24, 28, 31, 36, 40, 43].forEach((s, i) => bell(N(s), T + 0.1 + i * 0.06, 0.05, 1.2, 0.6));
    },
  };
})();
