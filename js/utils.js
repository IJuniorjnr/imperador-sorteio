/* Utilidades compartilhadas — namespace global Imp */
(function () {
  "use strict";
  const Imp = (window.Imp = window.Imp || {});

  /* ---------- Aleatoriedade criptográfica ---------- */
  // Inteiro uniforme em [0, max) sem viés de módulo.
  Imp.randInt = function (max) {
    if (max <= 0) throw new Error("max deve ser > 0");
    const buf = new Uint32Array(1);
    const limit = Math.floor(0x100000000 / max) * max;
    let x;
    do {
      crypto.getRandomValues(buf);
      x = buf[0];
    } while (x >= limit);
    return x % max;
  };

  Imp.randFloat = function () {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0] / 0x100000000;
  };

  // Fisher–Yates com crypto
  Imp.shuffle = function (arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Imp.randInt(i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  /* ---------- Nomes ---------- */
  // Chave para comparar participantes: ignora @, maiúsculas e acentos.
  Imp.nameKey = function (name) {
    return name
      .replace(/^@+/, "")
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .trim();
  };

  Imp.cleanLine = function (line) {
    return line
      .replace(/^\s*(?:\d{1,4}\s*[.)\-:]|[-*•·▪►>])\s*/, "") // "1. ", "- ", "• "
      .replace(/\s+/g, " ")
      .trim();
  };

  Imp.parseNames = function (text) {
    let lines = text.split(/\r?\n/);
    // Uma linha só com vírgulas/ponto e vírgula? Trata como lista separada.
    if (lines.filter((l) => l.trim()).length === 1 && /[,;]/.test(text)) {
      lines = text.split(/[,;]/);
    }
    return lines.map(Imp.cleanLine).filter((l) => l.length > 0);
  };

  // Acha todos os @handles num texto colado (comentários/chat do YouTube).
  Imp.extractHandles = function (text, ignore = []) {
    const ignoreKeys = new Set(ignore.map(Imp.nameKey));
    const found = text.match(/@[\p{L}\p{N}._\-]{3,30}/gu) || [];
    const seen = new Set();
    const out = [];
    for (let h of found) {
      h = h.replace(/[.\-_]+$/, "");
      const k = Imp.nameKey(h);
      if (k.length < 3 || seen.has(k) || ignoreKeys.has(k)) continue;
      seen.add(k);
      out.push(h);
    }
    return out;
  };

  /* ---------- Armazenamento ---------- */
  Imp.store = {
    get(key, fallback) {
      try {
        const v = localStorage.getItem("imp." + key);
        return v === null ? fallback : JSON.parse(v);
      } catch {
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem("imp." + key, JSON.stringify(value));
      } catch {
        /* armazenamento cheio ou bloqueado: segue sem salvar */
      }
    },
  };

  /* ---------- Diversos ---------- */
  Imp.sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  Imp.reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  Imp.formatDate = (ts) =>
    new Date(ts).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

  Imp.plural = (n, one, many) => `${n.toLocaleString("pt-BR")} ${n === 1 ? one : many}`;

  let toastTimer;
  Imp.toast = function (msg, ms = 2600) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-show"), ms);
  };

  // Escreve um nome num elemento, com o "@" inicial em fonte separada.
  Imp.setName = function (el, name) {
    const m = /^@/.test(name);
    if (!m) {
      el.textContent = name;
      return;
    }
    const at = document.createElement("span");
    at.className = "at";
    at.textContent = "@";
    el.replaceChildren(at, document.createTextNode(name.slice(1)));
  };

  Imp.escapeHtml = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
})();
