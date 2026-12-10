/* Sorteio dos Imperadores — lógica principal */
(function () {
  "use strict";
  const Imp = window.Imp;
  const $ = (id) => document.getElementById(id);
  const CHANNEL_HANDLE = "@imperador-gamer007";
  const MAX_WINNERS = 20;
  const MODE_LABEL = { wheel: "Roleta", royale: "Battle Royale" };

  /* ---------- Elementos ---------- */
  const el = {
    viewSetup: $("viewSetup"),
    viewStage: $("viewStage"),
    names: $("inputNames"),
    statValid: $("statValid"),
    statDupes: $("statDupes"),
    statPrev: $("statPrev"),
    prize: $("inputPrize"),
    winCount: $("winCount"),
    optDupes: $("optDupes"),
    optPrev: $("optPrev"),
    stagePrize: $("stagePrize"),
    stagePlatform: $("stagePlatform"),
    stageCount: $("stageCount"),
    wheelArea: $("wheelArea"),
    wheelWrap: document.querySelector(".wheel-wrap"),
    readout: $("wheelReadout"),
    royaleArea: $("royaleArea"),
    winnersStrip: $("winnersStrip"),
    btnDraw: $("btnDraw"),
    btnDrawLabel: $("btnDrawLabel"),
    modal: $("modalWinner"),
    winnerKicker: $("winnerKicker"),
    winnerName: $("winnerName"),
    winnerPrize: $("winnerPrize"),
    winnerMeta: $("winnerMeta"),
    btnNext: $("btnNext"),
    drawer: $("drawerHistory"),
    historyList: $("historyList"),
    btnSound: $("btnSound"),
  };

  const wheel = new Imp.Wheel($("wheel"));
  const royale = new Imp.Royale($("royale"), $("royaleStatus"));

  /* ---------- Estado ---------- */
  const config = Object.assign(
    { prize: "", platform: "PlayStation", mode: "wheel", winners: 1, dupes: true, prev: false },
    Imp.store.get("config", {})
  );

  const session = {
    pool: [],
    total: 0,
    winners: [], // { name, sub, pos, of }
    record: null,
    busy: false,
    last: null,
  };

  /* ---------- Configuração ---------- */
  function saveConfig() {
    Imp.store.set("config", config);
  }

  function readConfigFromUI() {
    config.prize = el.prize.value.trim();
    config.platform = document.querySelector('input[name="platform"]:checked')?.value ?? "";
    config.mode = document.querySelector('input[name="mode"]:checked')?.value || "wheel";
    config.dupes = el.optDupes.checked;
    config.prev = el.optPrev.checked;
    saveConfig();
  }

  function applyConfigToUI() {
    el.prize.value = config.prize;
    const p = document.querySelector(`input[name="platform"][value="${CSS.escape(config.platform)}"]`);
    if (p) p.checked = true;
    const m = document.querySelector(`input[name="mode"][value="${CSS.escape(config.mode)}"]`);
    if (m) m.checked = true;
    el.optDupes.checked = config.dupes;
    el.optPrev.checked = config.prev;
    el.winCount.value = config.winners;
    el.winCount.textContent = config.winners;
  }

  function setWinners(n) {
    config.winners = Math.max(1, Math.min(MAX_WINNERS, n));
    el.winCount.textContent = config.winners;
    saveConfig();
  }

  /* ---------- Participantes ---------- */
  function previousWinnerKeys() {
    const keys = new Set();
    for (const rec of getHistory()) for (const w of rec.winners) if (!w.sub) keys.add(Imp.nameKey(w.name));
    return keys;
  }

  function computePool() {
    const raw = Imp.parseNames(el.names.value);
    let list = raw;
    let dupes = 0;
    let prev = 0;
    if (config.dupes) {
      const seen = new Set();
      list = list.filter((n) => {
        const k = Imp.nameKey(n);
        if (seen.has(k)) {
          dupes++;
          return false;
        }
        seen.add(k);
        return true;
      });
    }
    if (config.prev) {
      const keys = previousWinnerKeys();
      list = list.filter((n) => {
        if (keys.has(Imp.nameKey(n))) {
          prev++;
          return false;
        }
        return true;
      });
    }
    return { pool: list, dupes, prev };
  }

  function updateStats() {
    const { pool, dupes, prev } = computePool();
    el.statValid.textContent = pool.length.toLocaleString("pt-BR");
    el.statDupes.hidden = !dupes;
    el.statDupes.textContent = `${Imp.plural(dupes, "repetido", "repetidos")}`;
    el.statPrev.hidden = !prev;
    el.statPrev.textContent = `${Imp.plural(prev, "já ganhou", "já ganharam")}`;
  }

  let saveNamesTimer;
  function onNamesInput() {
    updateStats();
    clearTimeout(saveNamesTimer);
    saveNamesTimer = setTimeout(() => Imp.store.set("names", el.names.value), 300);
  }

  function extractHandles() {
    const text = el.names.value;
    if (!text.trim()) {
      Imp.toast("Cole primeiro o texto dos comentários ou do chat");
      el.names.focus();
      return;
    }
    const handles = Imp.extractHandles(text, [CHANNEL_HANDLE]);
    if (!handles.length) {
      Imp.toast("Nenhum @ encontrado no texto");
      return;
    }
    el.names.value = handles.join("\n");
    onNamesInput();
    Imp.toast(`${Imp.plural(handles.length, "participante encontrado", "participantes encontrados")} ✨`);
  }

  function clearNames() {
    if (!el.names.value.trim()) return;
    if (!confirm("Limpar a lista de participantes?")) return;
    el.names.value = "";
    onNamesInput();
    el.names.focus();
  }

  /* ---------- Navegação ---------- */
  function showView(view) {
    const stage = view === "stage";
    el.viewSetup.classList.toggle("is-active", !stage);
    el.viewStage.classList.toggle("is-active", stage);
    document.body.classList.toggle("on-stage", stage);
    wheel.setActive(stage && config.mode === "wheel");
    window.scrollTo({ top: 0 });
  }

  function startSession() {
    readConfigFromUI();
    const { pool } = computePool();
    if (pool.length < 2) {
      Imp.toast("Adicione pelo menos 2 participantes");
      el.names.focus();
      return;
    }
    if (config.winners > pool.length) {
      Imp.toast(`São ${config.winners} ganhadores para só ${pool.length} participantes`);
      return;
    }
    Imp.sound.confirm();
    session.pool = pool;
    session.total = pool.length;
    session.winners = [];
    session.record = null;
    session.last = null;

    el.stagePrize.textContent = config.prize || "Prêmio surpresa";
    el.stagePlatform.textContent = config.platform;
    el.winnersStrip.replaceChildren();
    el.wheelArea.hidden = config.mode !== "wheel";
    el.royaleArea.hidden = config.mode !== "royale";

    showView("stage");
    refreshStage();
    el.readout.textContent = "Boa sorte, Imperadores!";
  }

  function refreshStage() {
    el.stageCount.textContent = session.pool.length.toLocaleString("pt-BR");
    if (config.mode === "wheel") wheel.setNames(session.pool);
    else royale.setNames(session.pool);
    updateDrawButton();
  }

  function mainWinners() {
    return session.winners.filter((w) => !w.sub).length;
  }

  function nextLabel() {
    if (!session.pool.length) return null;
    const done = mainWinners();
    if (done < config.winners) return config.winners > 1 ? `Sortear ${done + 1}º ganhador` : "Sortear";
    return "Sortear suplente";
  }

  function updateDrawButton() {
    const label = nextLabel();
    el.btnDraw.disabled = session.busy || !label;
    el.btnDrawLabel.textContent = label || "Todos sorteados";
  }

  function backToSetup() {
    if (session.busy) return;
    closeWinner(false);
    showView("setup");
    updateStats();
  }

  /* ---------- Sorteio ---------- */
  async function draw() {
    if (session.busy || !session.pool.length || !el.modal.hidden) return;
    session.busy = true;
    updateDrawButton();
    Imp.sound.unlock();

    const pool = session.pool;
    const index = Imp.randInt(pool.length);
    const name = pool[index];
    const of = pool.length;

    try {
      if (config.mode === "wheel") {
        el.wheelWrap.classList.add("is-spinning");
        await wheel.spin(
          index,
          (i) => {
            Imp.setName(el.readout, pool[i] ?? "");
            Imp.sound.tick();
          },
          (seconds) => Imp.sound.spinStart(seconds)
        );
        Imp.sound.stopRiser();
        Imp.setName(el.readout, name);
        el.wheelWrap.classList.remove("is-spinning");
        await Imp.sleep(350);
      } else {
        await royale.run(index);
      }
    } finally {
      el.wheelWrap.classList.remove("is-spinning");
    }

    const sub = mainWinners() >= config.winners;
    const pos = sub ? session.winners.filter((w) => w.sub).length + 1 : mainWinners() + 1;
    const entry = { name, sub, pos, of, date: Date.now() };
    session.winners.push(entry);
    session.pool = pool.filter((_, i) => i !== index);
    session.last = entry;
    saveToHistory();
    addWinnerPill(entry);

    session.busy = false;
    showWinner(entry);
  }

  function kickerFor(w) {
    if (w.sub) return `${w.pos}º suplente`;
    return config.winners > 1 ? `${w.pos}º ganhador` : "Temos um vencedor";
  }

  function addWinnerPill(w) {
    const pill = document.createElement("span");
    pill.className = "winner-pill" + (w.sub ? " is-sub" : "");
    const pos = document.createElement("span");
    pos.className = "pos";
    pos.textContent = w.sub ? `S${w.pos}` : `${w.pos}º`;
    pill.append(pos, document.createTextNode(w.name));
    el.winnersStrip.appendChild(pill);
  }

  function showWinner(w) {
    el.winnerKicker.textContent = kickerFor(w);
    Imp.setName(el.winnerName, w.name);
    const prize = config.prize || "Prêmio surpresa";
    el.winnerPrize.textContent = `🎁 ${prize}${config.platform ? " · " + config.platform : ""}`;
    el.winnerMeta.textContent = `Sorteado entre ${Imp.plural(w.of, "participante", "participantes")} · ${Imp.formatDate(w.date)}`;

    const label = nextLabel();
    el.btnNext.hidden = !label;
    if (label) el.btnNext.textContent = label === "Sortear" ? "Sortear de novo" : label;

    // reinicia as animações do cartão
    el.modal.hidden = false;
    const card = el.modal.querySelector(".winner-card");
    card.style.animation = "none";
    card.offsetHeight; // reflow
    card.style.animation = "";
    el.modal.querySelectorAll(".winner-crown, .winner-name").forEach((n) => {
      n.style.animation = "none";
      n.offsetHeight;
      n.style.animation = "";
    });

    Imp.sound.win();
    Imp.confetti.burst();
    (label ? el.btnNext : $("btnCard")).focus({ preventScroll: true });
  }

  function closeWinner(refresh = true) {
    if (el.modal.hidden) return;
    el.modal.hidden = true;
    if (refresh) refreshStage();
  }

  function nextDraw() {
    closeWinner(true);
    setTimeout(draw, 250);
  }

  function resultText(w) {
    const prize = config.prize || "Prêmio surpresa";
    return [
      `👑 Resultado do Sorteio dos Imperadores`,
      `🎁 Prêmio: ${prize}${config.platform ? " (" + config.platform + ")" : ""}`,
      `🏆 ${w.sub ? w.pos + "º suplente" : config.winners > 1 ? w.pos + "º ganhador" : "Vencedor"}: ${w.name}`,
      `👥 Sorteado entre ${Imp.plural(w.of, "participante", "participantes")}`,
      `📅 ${Imp.formatDate(w.date)}`,
      ``,
      `#sorteio ${CHANNEL_HANDLE}`,
    ].join("\n");
  }

  async function copyResult() {
    if (!session.last) return;
    try {
      await navigator.clipboard.writeText(resultText(session.last));
      Imp.toast("Resultado copiado 📋");
    } catch {
      Imp.toast("Não foi possível copiar");
    }
  }

  async function downloadCard() {
    const w = session.last;
    if (!w) return;
    Imp.toast("Gerando card…", 1500);
    try {
      await Imp.downloadCard({
        name: w.name,
        kicker: w.sub ? `${w.pos}º suplente` : config.winners > 1 ? `${w.pos}º ganhador` : "Vencedor",
        prize: config.prize || "Prêmio surpresa",
        platform: config.platform,
        meta: `Sorteado entre ${Imp.plural(w.of, "participante", "participantes")} · ${Imp.formatDate(w.date)}`,
      });
      Imp.toast("Card baixado 🖼️");
    } catch (e) {
      console.error(e);
      Imp.toast("Não foi possível gerar o card");
    }
  }

  /* ---------- Histórico ---------- */
  function getHistory() {
    return Imp.store.get("history", []);
  }

  function saveToHistory() {
    const history = getHistory();
    if (!session.record) {
      session.record = {
        id: Date.now().toString(36) + Imp.randInt(1e6).toString(36),
        date: Date.now(),
        prize: config.prize || "Prêmio surpresa",
        platform: config.platform,
        mode: config.mode,
        total: session.total,
        winners: [],
      };
      history.unshift(session.record);
    }
    session.record.winners = session.winners.map((w) => ({ name: w.name, sub: w.sub, pos: w.pos }));
    const i = history.findIndex((r) => r.id === session.record.id);
    if (i >= 0) history[i] = session.record;
    Imp.store.set("history", history.slice(0, 200));
  }

  function renderHistory() {
    const history = getHistory();
    if (!history.length) {
      el.historyList.innerHTML = `<div class="h-empty"><svg><use href="#i-crown"/></svg>Nenhum sorteio ainda.<br>O primeiro vencedor aparece aqui.</div>`;
      return;
    }
    const esc = Imp.escapeHtml;
    el.historyList.innerHTML = history
      .map((r) => {
        const winners = r.winners
          .map((w) => `<span class="${w.sub ? "is-sub" : ""}">${w.sub ? "Suplente: " : ""}${esc(w.name)}</span>`)
          .join("");
        const meta = [r.platform, MODE_LABEL[r.mode], Imp.plural(r.total, "participante", "participantes")].filter(Boolean).join(" · ");
        return `<div class="h-item">
          <div class="h-top"><span class="h-prize">${esc(r.prize)}</span><span class="h-date">${Imp.formatDate(r.date)}</span></div>
          <div class="h-meta">${esc(meta)}</div>
          <div class="h-winners">${winners}</div>
        </div>`;
      })
      .join("");
  }

  function openHistory() {
    renderHistory();
    el.drawer.hidden = false;
  }

  function closeHistory() {
    el.drawer.hidden = true;
  }

  function clearHistory() {
    if (!getHistory().length) return;
    if (!confirm("Apagar todo o histórico de sorteios deste navegador? Isso não pode ser desfeito.")) return;
    Imp.store.set("history", []);
    renderHistory();
    updateStats();
    Imp.toast("Histórico apagado");
  }

  /* ---------- Som e tela cheia ---------- */
  function renderSoundButton() {
    const on = Imp.sound.enabled;
    el.btnSound.classList.toggle("is-off", !on);
    el.btnSound.querySelector("use").setAttribute("href", on ? "#i-sound" : "#i-mute");
    el.btnSound.title = on ? "Som ligado" : "Som desligado";
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else document.documentElement.requestFullscreen?.().catch(() => {});
  }

  /* ---------- Eventos ---------- */
  function bind() {
    el.names.addEventListener("input", onNamesInput);
    $("btnExtract").addEventListener("click", extractHandles);
    $("btnClear").addEventListener("click", clearNames);
    el.prize.addEventListener("input", readConfigFromUI);
    document.querySelectorAll('input[name="platform"], input[name="mode"]').forEach((i) => i.addEventListener("change", readConfigFromUI));
    [el.optDupes, el.optPrev].forEach((i) =>
      i.addEventListener("change", () => {
        readConfigFromUI();
        updateStats();
      })
    );
    $("winMinus").addEventListener("click", () => setWinners(config.winners - 1));
    $("winPlus").addEventListener("click", () => setWinners(config.winners + 1));
    $("btnStart").addEventListener("click", startSession);

    $("btnBack").addEventListener("click", backToSetup);
    el.btnDraw.addEventListener("click", draw);
    el.btnNext.addEventListener("click", nextDraw);
    $("btnCloseWinner").addEventListener("click", () => closeWinner(true));
    el.modal.querySelector(".modal-backdrop").addEventListener("click", () => closeWinner(true));
    $("btnCard").addEventListener("click", downloadCard);
    $("btnCopy").addEventListener("click", copyResult);

    $("btnHistory").addEventListener("click", openHistory);
    el.drawer.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", closeHistory));
    $("btnClearHistory").addEventListener("click", clearHistory);

    el.btnSound.addEventListener("click", () => {
      const on = Imp.sound.toggle();
      renderSoundButton();
      Imp.toast(on ? "Som ligado 🔊" : "Som desligado 🔇", 1400);
    });
    $("btnFullscreen").addEventListener("click", toggleFullscreen);

    document.addEventListener("keydown", (e) => {
      const tag = e.target.tagName;
      const typing = tag === "INPUT" || tag === "TEXTAREA" || e.target.isContentEditable;
      if (e.key === "Escape") {
        if (!el.drawer.hidden) closeHistory();
        else if (!el.modal.hidden) closeWinner(true);
        return;
      }
      if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.key === "f" || e.key === "F") && el.drawer.hidden) {
        toggleFullscreen();
        return;
      }
      if (e.code === "Space" && tag !== "BUTTON" && el.viewStage.classList.contains("is-active") && el.drawer.hidden) {
        e.preventDefault();
        if (!el.modal.hidden) {
          if (!el.btnNext.hidden) nextDraw();
        } else {
          draw();
        }
      }
    });
  }

  /* ---------- Início ---------- */
  function init() {
    applyConfigToUI();
    el.names.value = Imp.store.get("names", "");
    updateStats();
    renderSoundButton();
    bind();
    // redesenha a roleta quando as fontes chegarem
    document.fonts?.load('italic 800 20px "Saira Condensed"').then(() => {
      wheel.renderFace();
      wheel.draw();
    });
  }

  init();
})();
