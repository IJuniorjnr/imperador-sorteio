/* Battle Royale — eliminação até sobrar um */
(function () {
  "use strict";
  const Imp = window.Imp;

  const SIZES = [
    { max: 12, min: "220px", font: "1.15rem", pad: "18px 16px" },
    { max: 40, min: "160px", font: "1rem", pad: "14px 14px" },
    { max: 120, min: "122px", font: "0.86rem", pad: "10px 10px" },
    { max: 300, min: "94px", font: "0.74rem", pad: "7px 8px" },
    { max: Infinity, min: "74px", font: "0.64rem", pad: "5px 6px" },
  ];

  class Royale {
    constructor(container, statusEl) {
      this.el = container;
      this.status = statusEl;
      this.tiles = [];
      this.names = [];
    }

    setNames(names) {
      this.names = names.slice();
      const n = names.length;
      const size = SIZES.find((s) => n <= s.max);
      this.el.style.setProperty("--tile-min", size.min);
      this.el.style.setProperty("--tile-font", size.font);
      this.el.style.setProperty("--tile-pad", size.pad);
      this.el.classList.remove("is-final");
      this.el.scrollTop = 0;

      const frag = document.createDocumentFragment();
      this.tiles = names.map((name) => {
        const t = document.createElement("div");
        t.className = "tile";
        t.textContent = name;
        t.title = name;
        frag.appendChild(t);
        return t;
      });
      this.el.replaceChildren(frag);
      this.setStatus(`<em>${n.toLocaleString("pt-BR")}</em> ${n === 1 ? "imperador pronto" : "imperadores prontos"} para a batalha`);
    }

    setStatus(html) {
      this.status.innerHTML = html;
    }

    eliminate(i, strong, withSound = true) {
      const t = this.tiles[i];
      t.classList.remove("is-finalist");
      t.classList.add("is-hit");
      setTimeout(() => {
        t.classList.remove("is-hit");
        t.classList.add("is-out");
      }, strong ? 260 : 120);
      if (withSound) Imp.sound.hit(strong);
    }

    async run(winnerIndex) {
      const n = this.names.length;
      const reduced = Imp.reducedMotion();
      const others = Imp.shuffle([...Array(n).keys()].filter((i) => i !== winnerIndex));
      const finalCount = Math.min(4, others.length);
      const fast = others.slice(0, others.length - finalCount);
      const finals = others.slice(others.length - finalCount);
      let alive = n;

      const remainText = () =>
        `Restam <em>${alive.toLocaleString("pt-BR")}</em> ${alive === 1 ? "imperador" : "imperadores"}`;

      // Queda no mapa
      this.setStatus("Lobby caindo no mapa…");
      Imp.sound.drop();
      await Imp.sleep(reduced ? 150 : 1150);

      // Fase 1: eliminação em ondas
      if (fast.length) {
        const steps = Math.min(fast.length, 36);
        const per = Math.ceil(fast.length / steps);
        const interval = reduced ? 30 : Math.max(110, Math.min(420, 5200 / steps));
        for (let s = 0; s < fast.length; s += per) {
          const wave = fast.slice(s, s + per);
          wave.forEach((i) => this.eliminate(i, false, false));
          Imp.sound.hit(false);
          alive -= wave.length;
          this.setStatus(remainText());
          await Imp.sleep(interval);
        }
        await Imp.sleep(reduced ? 100 : 500);
      }

      // Fase 2: finalistas em destaque
      const finalists = [...finals, winnerIndex];
      this.el.classList.add("is-final");
      finalists.forEach((i) => this.tiles[i].classList.add("is-finalist"));
      this.el.scrollTop = 0;
      if (finalists.length > 1) {
        this.setStatus(`Só restam <em>${alive}</em>! Quem leva a coroa?`);
        Imp.sound.heartbeat();
        await Imp.sleep(reduced ? 300 : 1600);
      }

      for (let k = 0; k < finals.length; k++) {
        Imp.sound.heartbeat();
        await Imp.sleep(reduced ? 200 : 900 + k * 250);
        this.eliminate(finals[k], true);
        alive--;
        this.setStatus(alive === 2 ? "Duelo final!" : remainText());
        await Imp.sleep(reduced ? 150 : 500);
      }

      const champ = this.tiles[winnerIndex];
      champ.classList.remove("is-finalist");
      champ.classList.add("is-champion");
      this.setStatus(`O último de pé!`);
      await Imp.sleep(reduced ? 200 : 900);
    }
  }

  Imp.Royale = Royale;
})();
