/* ============ SoundSmith — демо-магазин Talking ============ */
"use strict";

const Shop = {
  overlay: null,
  pending: null, // {tokens, price, bonus}

  init() {
    this.overlay = document.getElementById("payOverlay");
    document.querySelectorAll(".pack-buy").forEach(btn => {
      btn.addEventListener("click", () => this.open(btn));
    });
    document.getElementById("payCancel").addEventListener("click", () => this.close());
    document.getElementById("payGo").addEventListener("click", () => this.pay());
    document.getElementById("payDone").addEventListener("click", () => this.close());
    this.overlay.addEventListener("click", (e) => {
      if (e.target === this.overlay) this.close();
    });
    this.bindCardMasks();
    Accounts.onChange(() => this.renderHistory());
    this.renderHistory();
  },

  open(btn) {
    if (!Accounts.current) {
      this.renderHistory("Чтобы покупать, сначала зайди в аккаунт — вкладка 👤 Аккаунт. Это бесплатно 🎁");
      document.querySelector('.tab[data-tab="account"]').click();
      return;
    }
    this.pending = {
      tokens: +btn.dataset.n,
      price: +btn.dataset.price,
      bonus: +(btn.dataset.bonus || 0)
    };
    document.getElementById("payTitle").textContent =
      `💳 Демо-оплата — ${this.pending.tokens}${this.pending.bonus ? " + " + this.pending.bonus : ""} Talking за ${this.pending.price} ₽`;
    document.getElementById("payGo").textContent = `Оплатить ${this.pending.price} ₽`;
    document.getElementById("payMsg").textContent = "";
    document.getElementById("payForm").hidden = false;
    document.getElementById("paySuccess").hidden = true;
    ["payCard", "payExp", "payCvc", "payName"].forEach(id => { document.getElementById(id).value = ""; });
    this.overlay.hidden = false;
    setTimeout(() => document.getElementById("payCard").focus(), 50);
  },

  close() {
    this.overlay.hidden = true;
    this.pending = null;
  },

  bindCardMasks() {
    const card = document.getElementById("payCard");
    card.addEventListener("input", () => {
      const d = card.value.replace(/\D/g, "").slice(0, 16);
      card.value = d.replace(/(.{4})/g, "$1 ").trim();
    });
    const exp = document.getElementById("payExp");
    exp.addEventListener("input", () => {
      let d = exp.value.replace(/\D/g, "").slice(0, 4);
      if (d.length >= 3) d = d.slice(0, 2) + "/" + d.slice(2);
      exp.value = d;
    });
    const cvc = document.getElementById("payCvc");
    cvc.addEventListener("input", () => {
      cvc.value = cvc.value.replace(/\D/g, "").slice(0, 3);
    });
  },

  luhn(num) {
    let sum = 0, alt = false;
    for (let i = num.length - 1; i >= 0; i--) {
      let d = +num[i];
      if (alt) { d *= 2; if (d > 9) d -= 9; }
      sum += d;
      alt = !alt;
    }
    return num.length >= 13 && sum % 10 === 0;
  },

  validate() {
    const num = document.getElementById("payCard").value.replace(/\D/g, "");
    const exp = document.getElementById("payExp").value;
    const cvc = document.getElementById("payCvc").value;
    const name = document.getElementById("payName").value.trim();

    if (!this.luhn(num)) return "Номер карты не проходит проверку. Для демо используй 4242 4242 4242 4242";
    const m = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(exp);
    if (!m) return "Срок карты в формате ММ/ГГ, например 12/28";
    const now = new Date();
    const expDate = new Date(2000 + +m[2], +m[1], 1);
    if (expDate <= now) return "Срок действия карты уже истёк";
    if (!/^\d{3}$/.test(cvc)) return "CVC — 3 цифры";
    if (name.length < 2) return "Укажи имя на карте";
    return null;
  },

  pay() {
    const msg = document.getElementById("payMsg");
    const go = document.getElementById("payGo");
    const err = this.validate();
    if (err) { msg.textContent = err; return; }

    msg.textContent = "";
    go.disabled = true;
    go.textContent = "Обработка…";

    // имитация обращения к платёжному шлюзу (демо)
    setTimeout(() => {
      go.disabled = false;
      go.textContent = `Оплатить ${this.pending.price} ₽`;
      try {
        const p = this.pending;
        const total = p.tokens + p.bonus;
        Accounts.buyDemo(total, p.price);
        document.getElementById("payForm").hidden = true;
        document.getElementById("paySuccess").hidden = false;
        document.getElementById("paySuccessText").innerHTML =
          `Оплата прошла (демо)!<br>Зачислено <b>${total}</b> Talking${p.bonus ? ` (включая бонус ${p.bonus})` : ""}.<br>Всего: <b>${Accounts.tokens()}</b> Talking 🪙`;
        this.renderHistory();
      } catch (e) {
        msg.textContent = e.message;
      }
    }, 1400);
  },

  renderHistory(extraMsg) {
    const ul = document.getElementById("purchaseList");
    if (!ul) return;
    const a = Accounts.acc();
    if (!a || !a.purchases || !a.purchases.length) {
      ul.innerHTML = `<li class="hint">${extraMsg || "Покупок пока нет — это демо, так что трать Talking смело 😉"}</li>`;
      return;
    }
    ul.innerHTML = a.purchases.map(p => `
      <li>
        <span>🪙 +${p.tokens} Talking</span>
        <span class="hint">${new Date(p.at).toLocaleString("ru-RU")}</span>
        <span class="price">${p.price} ₽</span>
      </li>`).join("");
  }
};

document.addEventListener("DOMContentLoaded", () => Shop.init());
