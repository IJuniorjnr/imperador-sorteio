/* Caça-níquel de números — um rolo por dígito, travando da esquerda pra direita */
(function () {
  "use strict";
  const Imp = window.Imp;

  class Slot {
    constructor(container) {
      this.el = container;
      this.reels = [];
      this.digits = 1;
    }

    // Monta os rolos para comportar o maior número da faixa.
    setup(maxValue) {
      this.digits = String(Math.max(0, maxValue)).length;
      this.el.replaceChildren();
      this.reels = [];
      for (let i = 0; i < this.digits; i++) {
        const reel = document.createElement("div");
        reel.className = "reel";
        const strip = document.createElement("div");
        strip.className = "reel-strip";
        reel.appendChild(strip);
        this.el.appendChild(reel);
        this.reels.push({ reel, strip });
      }
      this.el.style.setProperty("--digits", this.digits);
      this.show(null);
    }

    // Mostra um número parado (null = traços).
    show(value) {
      const text = value === null ? "-".repeat(this.digits) : String(value).padStart(this.digits, "0");
      const lead = value === null ? 0 : this.digits - String(value).length;
      this.reels.forEach(({ reel, strip }, i) => {
        strip.getAnimations().forEach((a) => a.cancel());
        strip.style.transform = "";
        strip.replaceChildren(this.cell(text[i]));
        reel.classList.toggle("is-lead", i < lead);
        reel.classList.remove("is-rolling", "is-stopped");
      });
    }

    cell(ch) {
      const d = document.createElement("span");
      d.className = "reel-cell";
      d.textContent = ch;
      return d;
    }

    // Duração total da rolagem (para o som de tensão).
    duration() {
      if (Imp.reducedMotion()) return 0.6;
      return (1900 + (this.digits - 1) * 850) / 1000;
    }

    async roll(value, { onStop } = {}) {
      const target = String(value).padStart(this.digits, "0");
      const lead = this.digits - String(value).length;
      const reduced = Imp.reducedMotion();
      const jobs = this.reels.map(({ reel, strip }, i) => {
        const from = strip.textContent.slice(-1) || "0";
        const spins = reduced ? 4 : 26 + i * 12;
        const cells = [from];
        for (let k = 0; k < spins; k++) cells.push(String(Imp.randInt(10)));
        cells.push(target[i]);
        strip.replaceChildren(...cells.map((c) => this.cell(c)));
        reel.classList.remove("is-lead", "is-stopped");
        reel.classList.add("is-rolling");

        const h = reel.clientHeight;
        const dur = reduced ? 400 : 1900 + i * 850;
        const anim = strip.animate(
          [{ transform: "translateY(0)" }, { transform: `translateY(${-(cells.length - 1) * h}px)` }],
          { duration: dur, easing: "cubic-bezier(.12,.62,.2,1)", fill: "forwards" }
        );
        return anim.finished.then(() => {
          anim.cancel();
          strip.replaceChildren(this.cell(target[i]));
          reel.classList.remove("is-rolling");
          reel.classList.add("is-stopped");
          if (i < lead) reel.classList.add("is-lead");
          if (onStop) onStop(i, i === this.reels.length - 1);
        });
      });
      await Promise.all(jobs);
    }
  }

  Imp.Slot = Slot;
})();
