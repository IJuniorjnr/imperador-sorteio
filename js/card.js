/* Card PNG do vencedor (1080×1080) para postar na Comunidade */
(function () {
  "use strict";
  const Imp = window.Imp;
  const S = 1080;
  const CROWN = "M7 21l13 11 12-19 12 19 13-11-5.5 28h-39z";
  const DISPLAY = '"Saira Condensed", "Arial Narrow", sans-serif';
  const UI = '"Chakra Petch", system-ui, sans-serif';

  let avatarPromise = null;
  function loadAvatar() {
    if (!avatarPromise) {
      avatarPromise = new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = "assets/avatar.jpg";
      });
    }
    return avatarPromise;
  }

  function fire(c, x0, y0, x1, y1) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, "#ffe27a");
    g.addColorStop(0.45, "#ffab1f");
    g.addColorStop(1, "#ff5a0a");
    return g;
  }

  function cutRect(c, x, y, w, h, cut) {
    c.beginPath();
    c.moveTo(x + cut, y);
    c.lineTo(x + w, y);
    c.lineTo(x + w, y + h - cut);
    c.lineTo(x + w - cut, y + h);
    c.lineTo(x, y + h);
    c.lineTo(x, y + cut);
    c.closePath();
  }

  function skewPill(c, cx, y, w, h, color) {
    const k = h * 0.35;
    c.beginPath();
    c.moveTo(cx - w / 2 + k, y);
    c.lineTo(cx + w / 2, y);
    c.lineTo(cx + w / 2 - k, y + h);
    c.lineTo(cx - w / 2, y + h);
    c.closePath();
    c.fillStyle = color;
    c.fill();
  }

  function spaced(c, text, x, y, spacing) {
    if ("letterSpacing" in c) {
      c.letterSpacing = spacing + "px";
      c.fillText(text, x + spacing / 2, y);
      c.letterSpacing = "0px";
    } else {
      c.fillText(text, x, y);
    }
  }

  function measureSpaced(c, text, spacing) {
    if (!("letterSpacing" in c)) return c.measureText(text).width;
    c.letterSpacing = spacing + "px";
    const w = c.measureText(text).width;
    c.letterSpacing = "0px";
    return w;
  }

  async function build(info, withAvatar) {
    try {
      await Promise.all([
        document.fonts.load(`italic 900 100px ${DISPLAY}`),
        document.fonts.load(`italic 800 40px ${DISPLAY}`),
        document.fonts.load(`700 30px ${UI}`),
        document.fonts.load(`500 30px ${UI}`),
      ]);
    } catch {
      /* segue com fonte reserva */
    }
    const avatar = withAvatar ? await loadAvatar() : null;

    const cv = document.createElement("canvas");
    cv.width = S;
    cv.height = S;
    const c = cv.getContext("2d");

    /* fundo */
    c.fillStyle = "#06080c";
    c.fillRect(0, 0, S, S);
    let g = c.createRadialGradient(0, S, 0, 0, S, 760);
    g.addColorStop(0, "rgba(255,107,26,0.38)");
    g.addColorStop(1, "rgba(255,107,26,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, S, S);
    g = c.createRadialGradient(S, 0, 0, S, 0, 760);
    g.addColorStop(0, "rgba(30,167,255,0.34)");
    g.addColorStop(1, "rgba(30,167,255,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, S, S);
    g = c.createRadialGradient(S, S, 0, S, S, 520);
    g.addColorStop(0, "rgba(255,46,136,0.18)");
    g.addColorStop(1, "rgba(255,46,136,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, S, S);

    // linhas diagonais de velocidade
    c.save();
    c.strokeStyle = "rgba(255,255,255,0.035)";
    c.lineWidth = 2;
    for (let x = -S; x < S * 2; x += 70) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x - S * 0.47, S);
      c.stroke();
    }
    c.restore();

    // piso da arena
    c.save();
    c.beginPath();
    c.rect(0, S * 0.72, S, S * 0.28);
    c.clip();
    c.strokeStyle = "rgba(30,167,255,0.16)";
    c.lineWidth = 1.5;
    const horizon = S * 0.72;
    for (let i = -12; i <= 12; i++) {
      c.beginPath();
      c.moveTo(S / 2 + i * 22, horizon);
      c.lineTo(S / 2 + i * 150, S);
      c.stroke();
    }
    for (let k = 1; k < 9; k++) {
      const y = horizon + Math.pow(k / 8, 2) * (S - horizon);
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(S, y);
      c.stroke();
    }
    c.restore();

    // scanlines
    c.fillStyle = "rgba(0,0,0,0.18)";
    for (let y = 0; y < S; y += 4) c.fillRect(0, y, S, 1);

    /* moldura HUD */
    c.lineWidth = 2;
    c.strokeStyle = "rgba(160,190,230,0.22)";
    cutRect(c, 40, 40, S - 80, S - 80, 44);
    c.stroke();
    c.lineWidth = 5;
    c.strokeStyle = "#ff6b1a";
    c.beginPath();
    c.moveTo(S - 150, 40);
    c.lineTo(S - 40, 40);
    c.lineTo(S - 40, 150);
    c.stroke();
    c.strokeStyle = "#1ea7ff";
    c.beginPath();
    c.moveTo(40, S - 150);
    c.lineTo(40, S - 40);
    c.lineTo(150, S - 40);
    c.stroke();

    /* avatar do canal (ou coroa) */
    const cx = S / 2;
    const cy = 225;
    const R = 112;
    // brilho
    g = c.createRadialGradient(cx, cy, R * 0.6, cx, cy, R * 2.2);
    g.addColorStop(0, "rgba(255,120,30,0.35)");
    g.addColorStop(1, "rgba(255,120,30,0)");
    c.fillStyle = g;
    c.fillRect(cx - R * 2.3, cy - R * 2.3, R * 4.6, R * 4.6);
    if (avatar) {
      // anel conic
      if (c.createConicGradient) {
        const cg = c.createConicGradient(0, cx, cy);
        ["#ff6b1a", "#ffd23f", "#ff2e88", "#1ea7ff", "#ff6b1a"].forEach((col, i, a) => cg.addColorStop(i / (a.length - 1), col));
        c.fillStyle = cg;
      } else {
        c.fillStyle = "#ff6b1a";
      }
      c.beginPath();
      c.arc(cx, cy, R + 10, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#06080c";
      c.beginPath();
      c.arc(cx, cy, R + 3, 0, Math.PI * 2);
      c.fill();
      c.save();
      c.beginPath();
      c.arc(cx, cy, R, 0, Math.PI * 2);
      c.clip();
      c.drawImage(avatar, cx - R, cy - R, R * 2, R * 2);
      c.restore();
    }
    // coroa (em cima do avatar, ou sozinha)
    c.save();
    const cs = avatar ? 1.25 : 3;
    c.translate(cx - 32 * cs, avatar ? cy - R - 58 : cy - 100);
    if (avatar) {
      c.translate(32 * cs, 32 * cs);
      c.rotate(-0.14);
      c.translate(-32 * cs, -32 * cs);
    }
    c.scale(cs, cs);
    c.shadowColor = "rgba(0,0,0,0.6)";
    c.shadowBlur = 8;
    c.fillStyle = fire(c, 0, 8, 0, 58);
    c.fill(new Path2D(CROWN));
    c.fillRect(12, 51, 40, 7);
    [[7, 20, 4.2], [32, 11, 4.6], [57, 20, 4.2]].forEach(([x, y, r]) => {
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
    });
    c.shadowBlur = 0;
    c.fillStyle = "#1ea7ff";
    c.beginPath();
    c.arc(32, 40, 3.8, 0, Math.PI * 2);
    c.fill();
    c.restore();

    c.textAlign = "center";
    c.textBaseline = "alphabetic";

    /* título */
    c.fillStyle = "rgba(238,242,247,0.7)";
    c.font = `700 26px ${UI}`;
    spaced(c, "SORTEIO DOS IMPERADORES", cx, 410, 8);

    /* kicker (VENCEDOR / 2º GANHADOR / SUPLENTE) */
    c.font = `italic 800 40px ${DISPLAY}`;
    const kicker = info.kicker.toUpperCase();
    const kw = measureSpaced(c, kicker, 10) + 70;
    skewPill(c, cx, 438, kw, 56, "#1ea7ff");
    c.fillStyle = "#04121f";
    spaced(c, kicker, cx, 480, 10);

    /* nome */
    const hasAt = info.name.startsWith("@");
    let body = info.name.replace(/^@/, "").toUpperCase();
    const maxW = S - 190;
    let size = info.isNumber ? 210 : 160;
    const atFont = () => `700 ${Math.round(size * 0.55)}px ${UI}`;
    const nameFont = () => `italic 900 ${size}px ${DISPLAY}`;
    const measure = () => {
      c.font = nameFont();
      let w = c.measureText(body).width;
      if (hasAt) {
        c.font = atFont();
        w += c.measureText("@").width + size * 0.04;
      }
      return w;
    };
    while (size > 56 && measure() > maxW) size -= 2;
    while (body.length > 1 && measure() > maxW) body = body.slice(0, -2) + "…";
    const total = measure();
    let x = cx - total / 2;
    const baseY = info.isNumber ? 678 : 650;
    c.save();
    c.textAlign = "left";
    c.shadowColor = "rgba(255,107,26,0.7)";
    c.shadowBlur = 44;
    if (hasAt) {
      c.font = atFont();
      c.fillStyle = "#ffb36b";
      c.fillText("@", x, baseY);
      x += c.measureText("@").width + size * 0.04;
    }
    c.font = nameFont();
    c.fillStyle = fire(c, 0, baseY - size * 0.8, 0, baseY);
    c.fillText(body, x, baseY);
    c.restore();

    /* divisória */
    c.fillStyle = "#ff6b1a";
    c.fillRect(cx - 220, 700, 180, 4);
    c.fillStyle = "#1ea7ff";
    c.fillRect(cx + 40, 700, 180, 4);
    c.save();
    c.translate(cx, 702);
    c.rotate(Math.PI / 4);
    c.fillStyle = "#ffd23f";
    c.fillRect(-9, -9, 18, 18);
    c.restore();

    /* prêmio */
    c.fillStyle = "#ffffff";
    c.font = `italic 800 60px ${DISPLAY}`;
    let prize = info.prize.toUpperCase();
    while (prize.length > 1 && c.measureText(prize).width > S - 220) prize = prize.slice(0, -2) + "…";
    c.fillText(prize, cx, 790);

    if (info.platform) {
      c.font = `700 24px ${UI}`;
      const label = info.platform.toUpperCase();
      const w = measureSpaced(c, label, 4) + 56;
      skewPill(c, cx, 815, w, 44, "#ff6b1a");
      c.fillStyle = "#1a0a00";
      spaced(c, label, cx, 845, 4);
    }

    /* rodapé */
    c.fillStyle = "rgba(141,152,171,0.95)";
    c.font = `500 26px ${UI}`;
    c.fillText(info.meta, cx, 930);
    c.fillStyle = "#ff9a3c";
    c.font = `700 26px ${UI}`;
    c.fillText("youtube.com/@imperador-gamer007", cx, 980);

    return cv;
  }

  Imp.buildCard = build;

  // Gera o PNG; se a foto não puder entrar no canvas (ex.: aberto via file://), gera sem ela.
  async function toDataURL(info) {
    try {
      return (await build(info, true)).toDataURL("image/png");
    } catch {
      return (await build(info, false)).toDataURL("image/png");
    }
  }

  Imp.downloadCard = async function (info) {
    const url = await toDataURL(info);
    const slug = Imp.nameKey(info.name).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "vencedor";
    const a = document.createElement("a");
    a.download = `sorteio-${slug}.png`;
    a.href = url;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };
})();
