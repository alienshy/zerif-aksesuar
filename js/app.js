(function () {
  "use strict";

  let STORE = window.STORE || {};
  let PRODUCTS = [];
  let CATEGORIES = [{ id: "all", name: "Hamısı" }];
  const CART_KEY = "zerif-cart";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const money = (n) => `${Number(n).toLocaleString("az-AZ")} ${STORE.currency}`;
  const byId = (id) => PRODUCTS.find((p) => p.id === id);
  const categoryName = (id) => (CATEGORIES.find((c) => c.id === id) || {}).name || "";
  const escapeHtml = (s) =>
    String(s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));

  function loadCart() {
    try {
      const raw = localStorage.getItem(CART_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return Object.fromEntries(Object.entries(parsed).filter(([id, q]) => byId(id) && q > 0));
    } catch (e) {
      return {};
    }
  }
  function saveCart() {
    try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (e) { }
  }
  let cart = {};

  const cartCount = () => Object.values(cart).reduce((a, b) => a + b, 0);
  const subtotal = () => Object.entries(cart).reduce((sum, [id, q]) => sum + byId(id).price * q, 0);
  const deliveryCost = (sub) => {
    if (sub === 0) return 0;
    if (STORE.freeDeliveryFrom > 0 && sub >= STORE.freeDeliveryFrom) return 0;
    return STORE.deliveryFee;
  };

  function applyStoreInfo() {
    $$("[data-store]").forEach((el) => { el.textContent = STORE[el.dataset.store] ?? el.textContent; });
    document.title = `${STORE.name} aksesuar mağazası`;
    $("[data-year]").textContent = new Date().getFullYear();

    $("[data-info]").innerHTML = STORE.info
      .map((i) => `<div class="info-item"><dt>${escapeHtml(i.title)}</dt><dd>${escapeHtml(i.text)}</dd></div>`)
      .join("");

    const contacts = [];
    if (STORE.phone) contacts.push(`<li><span>Telefon</span><a href="tel:${STORE.phone.replace(/[^\d+]/g, "")}">${escapeHtml(STORE.phone)}</a></li>`);
    const waFloat = document.querySelector("[data-wa-float]");
    if (waFloat) {
      if (STORE.whatsapp) {
        waFloat.href = `https://wa.me/${STORE.whatsapp}`;
        waFloat.hidden = false;
      } else waFloat.hidden = true;
    }
    if (STORE.whatsapp) contacts.push(`<li><span>WhatsApp</span><a href="https://wa.me/${STORE.whatsapp}" target="_blank" rel="noopener">Mesaj yaz</a></li>`);
    if (STORE.instagram) contacts.push(`<li><span>Instagram</span><a href="https://instagram.com/${STORE.instagram}" target="_blank" rel="noopener">@${escapeHtml(STORE.instagram)}</a></li>`);
    if (STORE.address) contacts.push(`<li><span>Ünvan</span><span>${escapeHtml(STORE.address)}</span></li>`);
    $("[data-contacts]").innerHTML = contacts.join("");
  }

  function renderTray() {
    const items = [
      ["watch", "#5B3A29"], ["earrings", "#EFE8DC"], ["aviator", "#3D5A4C"],
      ["necklace", "#C9CCD4"], ["bracelet", "#C59A45"], ["chainbag", "#1E1A21"]
    ];
    $("[data-tray]").innerHTML = items
      .map(([icon, color], i) => `<div class="slot" style="--i:${i}">${window.productIcon(icon, color, { line: "#1B0D1C" })}</div>`)
      .join("");
  }

  const state = { category: "all", query: "", sort: "default" };

  function renderChips() {
    const used = CATEGORIES.filter((c) => c.id === "all" || PRODUCTS.some((p) => p.category === c.id));
    if (!used.some((c) => c.id === state.category)) state.category = "all";
    $("[data-chips]").innerHTML = used.map(
      (c) => `<button type="button" class="chip" data-category="${c.id}" aria-pressed="${c.id === state.category}">${escapeHtml(c.name)}</button>`
    ).join("");
  }

  function normalize(s) {
    return s.toLocaleLowerCase("az").normalize("NFD").replace(/[̀-ͯ]/g, "")
      .replace(/ə/g, "e").replace(/ı/g, "i");
  }

  function visibleProducts() {
    const q = normalize(state.query.trim());
    let list = PRODUCTS.filter((p) =>
      (state.category === "all" || p.category === state.category) &&
      (!q || normalize(p.name + " " + categoryName(p.category)).includes(q))
    );
    if (state.sort === "price-asc") list = [...list].sort((a, b) => a.price - b.price);
    if (state.sort === "price-desc") list = [...list].sort((a, b) => b.price - a.price);
    return list;
  }

  function art(p) {
    if (p.image) return `<img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" loading="lazy">`;
    return window.productIcon(p.icon, p.color);
  }

  const addLabel = (n) => (n ? `Daha birini at (səbətdə ${n})` : "Səbətə at");

  function cardHtml(p) {
    const inCart = cart[p.id] || 0;
    return `
      <li class="card" data-id="${p.id}">
        <div class="card-art" style="--tile:${p.color}">
          ${art(p)}
          ${p.isNew ? '<span class="badge">Yeni</span>' : ""}
          <div class="tag" aria-hidden="true">
            <span class="tag-price">${money(p.price)}</span>
            ${p.oldPrice ? `<s class="tag-old">${money(p.oldPrice)}</s>` : ""}
          </div>
        </div>
        <div class="card-body">
          <h3 class="card-name">${escapeHtml(p.name)}</h3>
          <p class="card-meta">${escapeHtml(categoryName(p.category))}<span class="visually-hidden">, qiyməti ${money(p.price)}</span></p>
          ${p.description ? `<p class="card-desc">${escapeHtml(p.description)}</p>` : ""}
          <button type="button" class="button button-outline button-block" data-add="${p.id}">
            ${addLabel(inCart)}
          </button>
        </div>
      </li>`;
  }

  function renderGrid() {
    const list = visibleProducts();
    $("[data-grid]").innerHTML = list.map(cardHtml).join("");
    $("[data-empty]").hidden = list.length > 0;
    $("[data-result-count]").textContent = `${list.length} məhsul`;
  }

  function updateCardButton(id) {
    const btn = $(`[data-add="${id}"]`);
    if (!btn) return;
    const inCart = cart[id] || 0;
    btn.textContent = addLabel(inCart);
  }

  function renderCart() {
    const entries = Object.entries(cart);
    const count = cartCount();
    $$("[data-cart-count]").forEach((el) => { el.textContent = count; el.dataset.empty = count === 0; });

    $("[data-cart-items]").innerHTML = entries.map(([id, q]) => {
      const p = byId(id);
      return `
        <li class="cart-item">
          <div class="cart-thumb" style="--tile:${p.color}">${art(p)}</div>
          <div class="cart-info">
            <p class="cart-name">${escapeHtml(p.name)}</p>
            <p class="cart-price">${money(p.price)}</p>
            <div class="qty" role="group" aria-label="${escapeHtml(p.name)} sayı">
              <button type="button" data-dec="${id}" aria-label="Bir dənə azalt">−</button>
              <span aria-live="polite">${q}</span>
              <button type="button" data-inc="${id}" aria-label="Bir dənə artır">+</button>
            </div>
          </div>
          <button type="button" class="remove" data-remove="${id}">Sil</button>
        </li>`;
    }).join("");

    const sub = subtotal();
    const del = deliveryCost(sub);
    $("[data-cart-empty]").hidden = entries.length > 0;
    $("[data-cart-summary]").hidden = entries.length === 0;
    $("[data-subtotal]").textContent = money(sub);
    $("[data-delivery]").textContent = del === 0 ? "Pulsuz" : money(del);
    $("[data-total]").textContent = money(sub + del);

    const hint = $("[data-free-hint]");
    if (STORE.freeDeliveryFrom > 0 && sub > 0 && sub < STORE.freeDeliveryFrom) {
      hint.textContent = `Pulsuz çatdırılma üçün daha ${money(STORE.freeDeliveryFrom - sub)} məbləğində məhsul əlavə et.`;
      hint.hidden = false;
    } else {
      hint.hidden = true;
    }
  }

  function setQty(id, q) {
    if (q <= 0) delete cart[id];
    else cart[id] = q;
    saveCart();
    renderCart();
    updateCardButton(id);
  }

  function addToCart(id) {
    setQty(id, (cart[id] || 0) + 1);
    const tag = $(`.card[data-id="${id}"] .tag`);
    if (tag) {
      tag.classList.remove("swing");
      void tag.offsetWidth;
      tag.classList.add("swing");
    }
    const badge = $(".cart-count");
    badge.classList.remove("bump");
    void badge.offsetWidth;
    badge.classList.add("bump");
    toast(`“${byId(id).name}” səbətə əlavə olundu`);
  }

  const drawer = $("#cart");
  const backdrop = $("[data-backdrop]");
  let lastFocus = null;

  function openCart() {
    lastFocus = document.activeElement;
    backdrop.hidden = false;
    drawer.setAttribute("aria-hidden", "false");
    requestAnimationFrame(() => { drawer.classList.add("open"); backdrop.classList.add("open"); });
    document.body.classList.add("no-scroll");
    drawer.focus();
  }
  function closeCart() {
    drawer.classList.remove("open");
    backdrop.classList.remove("open");
    drawer.setAttribute("aria-hidden", "true");
    document.body.classList.remove("no-scroll");
    setTimeout(() => { backdrop.hidden = true; }, 250);
    if (lastFocus) lastFocus.focus();
  }

  const dialog = $("[data-checkout-dialog]");
  const form = $("[data-checkout-form]");

  function openCheckout() {
    const sub = subtotal();
    $("[data-checkout-total]").textContent = money(sub + deliveryCost(sub));
    $("[data-form-error]").hidden = true;
    closeCart();
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
    const first = form.querySelector("input");
    if (first) first.focus();
  }
  function closeCheckout() {
    if (typeof dialog.close === "function") dialog.close();
    else dialog.removeAttribute("open");
  }

  function validate(data) {
    const errors = {};
    if (data.name.trim().length < 3) errors.name = true;
    if (data.phone.replace(/\D/g, "").length < 9) errors.phone = true;
    if (data.address.trim().length < 5) errors.address = true;
    $$("[data-error]", form).forEach((el) => {
      const bad = !!errors[el.dataset.error];
      el.classList.toggle("show", bad);
      const input = form.elements[el.dataset.error];
      input.setAttribute("aria-invalid", bad);
    });
    return Object.keys(errors);
  }

  function orderMessage(data) {
    const sub = subtotal();
    const del = deliveryCost(sub);
    const lines = Object.entries(cart).map(([id, q]) => {
      const p = byId(id);
      return `• ${p.name} × ${q} = ${money(p.price * q)}`;
    });
    return [
      `Salam! ${STORE.name} saytından sifariş:`,
      "",
      ...lines,
      "",
      `Məhsullar: ${money(sub)}`,
      `Çatdırılma: ${del === 0 ? "pulsuz" : money(del)}`,
      `Cəmi: ${money(sub + del)}`,
      "",
      `Ad: ${data.name.trim()}`,
      `Telefon: ${data.phone.trim()}`,
      `Ünvan: ${data.address.trim()}`,
      data.note.trim() ? `Qeyd: ${data.note.trim()}` : ""
    ].filter((l, i, arr) => !(l === "" && arr[i - 1] === "")).join("\n").trim();
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());
    const bad = validate(data);
    if (bad.length) {
      form.elements[bad[0]].focus();
      return;
    }
    const errorBox = $("[data-form-error]");
    if (!STORE.whatsapp) {
      errorBox.textContent = "Mağazanın WhatsApp nömrəsi hələ qeyd olunmayıb, ona görə sifariş göndərilə bilmir. Sahibi js/config.js faylında “whatsapp” sahəsini doldurmalıdır.";
      errorBox.hidden = false;
      return;
    }
    const url = `https://wa.me/${STORE.whatsapp}?text=${encodeURIComponent(orderMessage(data))}`;
    window.open(url, "_blank", "noopener");
    cart = {};
    saveCart();
    renderCart();
    renderGrid();
    form.reset();
    closeCheckout();
    toast("Sifariş WhatsApp-da açıldı. Mesajı göndərməyi unutma.");
  });

  let toastTimer = null;
  function toast(text) {
    const el = $("[data-toast]");
    el.textContent = text;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  document.addEventListener("click", (e) => {
    const t = e.target.closest("button, [data-backdrop]");
    if (!t) return;
    if (t.dataset.category) {
      state.category = t.dataset.category;
      $$(".chip").forEach((c) => c.setAttribute("aria-pressed", c === t));
      renderGrid();
    } else if (t.dataset.add) addToCart(t.dataset.add);
    else if (t.dataset.inc) setQty(t.dataset.inc, cart[t.dataset.inc] + 1);
    else if (t.dataset.dec) setQty(t.dataset.dec, cart[t.dataset.dec] - 1);
    else if (t.dataset.remove) setQty(t.dataset.remove, 0);
    else if (t.matches(".cart-button")) openCart();
    else if (t.matches("[data-close-cart], [data-backdrop]")) closeCart();
    else if (t.matches("[data-checkout]")) openCheckout();
    else if (t.matches("[data-close-checkout]")) closeCheckout();
    else if (t.matches("[data-reset]")) {
      state.category = "all"; state.query = ""; state.sort = "default";
      $("[data-search]").value = ""; $("[data-sort]").value = "default";
      renderChips(); renderGrid();
    }
  });

  $("[data-search]").addEventListener("input", (e) => { state.query = e.target.value; renderGrid(); });
  $("[data-sort]").addEventListener("change", (e) => { state.sort = e.target.value; renderGrid(); });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && drawer.classList.contains("open")) closeCart();
  });

  function showLoading() {
    $("[data-load-error]").hidden = true;
    $("[data-empty]").hidden = true;
    $("[data-result-count]").textContent = "Yüklənir…";
    $("[data-grid]").innerHTML = Array.from({ length: 4 }, () =>
      '<li class="card skeleton" aria-hidden="true"><div class="card-art"></div><div class="card-body"><span></span><span></span></div></li>'
    ).join("");
  }

  async function init() {
    applyStoreInfo();
    renderTray();
    showLoading();
    try {
      const data = await window.loadStoreData();
      STORE = data.store;
      PRODUCTS = data.products;
      CATEGORIES = data.categories;
      cart = loadCart();
      applyStoreInfo();
      renderChips();
      renderGrid();
      renderCart();
    } catch (err) {
      console.error("Məlumat yüklənmədi:", err);
      $("[data-grid]").innerHTML = "";
      $("[data-result-count]").textContent = "";
      $("[data-load-error]").hidden = false;
    }
  }

  $("[data-retry]").addEventListener("click", init);
  renderCart();
  init();
})();
