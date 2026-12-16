(function () {
  "use strict";

  const BUCKET = "product-images";
  const MAX_IMAGE_SIDE = 1400;
  const MAX_UPLOAD_MB = 15;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const escapeHtml = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  const money = (n) => `${Number(n).toLocaleString("az-AZ")} ₼`;
  const uid = () => (window.crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));

  function show(view) {
    $$("[data-view]").forEach((el) => { el.hidden = el.dataset.view !== view; });
  }

  let toastTimer = null;
  function toast(text) {
    const el = $("[data-toast]");
    el.textContent = text;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2800);
  }

  function friendlyError(err) {
    const msg = (err && (err.message || err.error_description || String(err))) || "";
    if (/Invalid login credentials/i.test(msg)) return "Email və ya parol yanlışdır.";
    if (/Email not confirmed/i.test(msg)) return "Bu email hələ təsdiqlənməyib. Supabase-də istifadəçini təsdiqlə.";
    if (/row-level security|permission denied|not authorized|Unauthorized/i.test(msg)) return "Bu əməliyyat üçün icazən yoxdur. Admin hesabı ilə daxil olduğundan əmin ol.";
    if (/Failed to fetch|NetworkError|network/i.test(msg)) return "İnternet bağlantısı alınmadı. Bağlantını yoxla və yenidən cəhd et.";
    if (/foreign key/i.test(msg)) return "Bu kateqoriyada məhsul var. Əvvəlcə məhsulları başqa kateqoriyaya keçir.";
    if (/duplicate key/i.test(msg)) return "Bu adda kateqoriya artıq var.";
    if (/Payload too large|exceeded the maximum/i.test(msg)) return "Şəkil çox böyükdür. Daha kiçik şəkil seç.";
    return "Xəta baş verdi: " + msg;
  }

  if (!window.isSupabaseConfigured() || !window.supabase) {
    show("setup");
    return;
  }

  const sb = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true }
  });

  const state = {
    products: [],
    categories: [],
    settings: null,
    search: "",
    editing: null
  };

  const loginForm = $("[data-login-form]");
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errorBox = $("[data-login-error]");
    const button = $("[data-login-button]");
    const email = loginForm.elements.email.value.trim();
    const password = loginForm.elements.password.value;
    if (!email || !password) {
      errorBox.textContent = "Email və parolu yaz.";
      errorBox.hidden = false;
      return;
    }
    errorBox.hidden = true;
    button.disabled = true;
    button.textContent = "Yoxlanılır…";
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    button.disabled = false;
    button.textContent = "Daxil ol";
    if (error) {
      errorBox.textContent = friendlyError(error);
      errorBox.hidden = false;
      return;
    }
    loginForm.reset();
    await enter(data.session);
  });

  $$("[data-signout]").forEach((b) => b.addEventListener("click", async () => {
    await sb.auth.signOut();
    show("login");
  }));

  async function enter(session) {
    const email = session.user.email;
    const { data, error } = await sb.from("admins").select("email").limit(1);
    if (error || !data || data.length === 0) {
      $("[data-noaccess-email]").textContent = email;
      show("noaccess");
      return;
    }
    show("app");
    await Promise.all([loadCategories(), loadSettings()]);
    await loadProducts();
  }

  $$("[data-tab]").forEach((tab) => tab.addEventListener("click", () => {
    $$("[data-tab]").forEach((t) => t.setAttribute("aria-selected", t === tab));
    $$("[data-panel]").forEach((p) => { p.hidden = p.dataset.panel !== tab.dataset.tab; });
  }));

  async function loadProducts() {
    const { data, error } = await sb.from("products").select("*").order("sort", { ascending: true }).order("created_at", { ascending: false });
    if (error) { toast(friendlyError(error)); return; }
    state.products = data;
    renderProducts();
    renderCategories();
  }

  const categoryName = (id) => (state.categories.find((c) => c.id === id) || {}).name || "Kateqoriyasız";

  function thumb(p) {
    if (p.image_url) return `<img src="${escapeHtml(p.image_url)}" alt="" loading="lazy">`;
    return window.productIcon(p.icon, p.color);
  }

  function renderProducts() {
    const q = state.search.trim().toLocaleLowerCase("az");
    const list = state.products.filter((p) => !q || p.name.toLocaleLowerCase("az").includes(q));
    const active = state.products.filter((p) => p.is_active).length;
    $("[data-product-count]").textContent = `${state.products.length} məhsul, ${active} saytda görünür`;
    $("[data-product-empty]").hidden = state.products.length > 0;
    $("[data-product-rows]").innerHTML = list.map((p) => `
      <li class="row product-row${p.is_active ? "" : " is-hidden"}">
        <div class="row-thumb" style="--tile:${escapeHtml(p.color)}">${thumb(p)}</div>
        <div class="row-main">
          <p class="row-title">${escapeHtml(p.name)}${p.is_new ? ' <span class="pill">Yeni</span>' : ""}</p>
          <p class="muted">${escapeHtml(categoryName(p.category_id))}</p>
        </div>
        <div class="row-price">
          <strong>${money(p.price)}</strong>
          ${p.old_price ? `<s class="muted">${money(p.old_price)}</s>` : ""}
        </div>
        <button type="button" class="status" data-toggle="${p.id}" aria-pressed="${p.is_active}">
          ${p.is_active ? "Saytda" : "Gizli"}
        </button>
        <div class="row-actions">
          <button type="button" class="button button-outline small" data-edit="${p.id}">Redaktə et</button>
          <button type="button" class="link-danger" data-delete="${p.id}">Sil</button>
        </div>
      </li>`).join("");
  }

  $("[data-product-search]").addEventListener("input", (e) => { state.search = e.target.value; renderProducts(); });

  $("[data-product-rows]").addEventListener("click", async (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    if (btn.dataset.edit) openProduct(state.products.find((p) => p.id === btn.dataset.edit));
    if (btn.dataset.delete) deleteProduct(state.products.find((p) => p.id === btn.dataset.delete));
    if (btn.dataset.toggle) {
      const p = state.products.find((x) => x.id === btn.dataset.toggle);
      btn.disabled = true;
      const { error } = await sb.from("products").update({ is_active: !p.is_active }).eq("id", p.id);
      if (error) { toast(friendlyError(error)); btn.disabled = false; return; }
      p.is_active = !p.is_active;
      renderProducts();
      toast(p.is_active ? `“${p.name}” saytda göstərilir` : `“${p.name}” saytdan gizlədildi`);
    }
  });

  const productDialog = $("[data-product-dialog]");
  const productForm = $("[data-product-form]");

  function fillCategorySelect(selected) {
    $("[data-category-select]").innerHTML =
      '<option value="">Kateqoriyasız</option>' +
      state.categories.map((c) => `<option value="${escapeHtml(c.id)}"${c.id === selected ? " selected" : ""}>${escapeHtml(c.name)}</option>`).join("");
  }

  function renderImagePreview() {
    const ed = state.editing;
    const box = $("[data-image-preview]");
    const color = productForm.elements.color.value || "#8A4B2E";
    box.style.setProperty("--tile", color);
    let hasImage = false;
    if (ed.newImage) { box.innerHTML = `<img src="${ed.newImage.url}" alt="Seçilmiş şəkil">`; hasImage = true; }
    else if (ed.row && ed.row.image_url && !ed.removeImage) { box.innerHTML = `<img src="${escapeHtml(ed.row.image_url)}" alt="Hazırkı şəkil">`; hasImage = true; }
    else box.innerHTML = window.productIcon(productForm.elements.icon.value, color);
    $("[data-remove-image]").hidden = !hasImage;
    $("[data-image-button-label]").textContent = hasImage ? "Şəkli dəyiş" : "Şəkil seç";
  }

  function openProduct(row) {
    state.editing = { row: row || null, newImage: null, removeImage: false };
    productForm.reset();
    $$(".field-error", productForm).forEach((el) => el.classList.remove("show"));
    $("[data-product-error]").hidden = true;
    $("[data-image-error]").classList.remove("show");
    $("[data-product-dialog-title]").textContent = row ? "Məhsulu redaktə et" : "Yeni məhsul";
    const f = productForm.elements;
    const maxSort = state.products.reduce((m, p) => Math.max(m, p.sort || 0), 0);
    f.name.value = row ? row.name : "";
    f.price.value = row ? row.price : "";
    f.old_price.value = row && row.old_price != null ? row.old_price : "";
    f.sort.value = row ? row.sort : maxSort + 1;
    f.description.value = row ? row.description : "";
    f.is_active.checked = row ? row.is_active : true;
    f.is_new.checked = row ? row.is_new : true;
    f.icon.value = row ? row.icon : "bag";
    f.color.value = row ? row.color : "#8A4B2E";
    fillCategorySelect(row ? row.category_id : (state.categories[0] || {}).id);
    renderImagePreview();
    productDialog.showModal();
    f.name.focus();
  }

  function closeProduct() {
    if (state.editing && state.editing.newImage) URL.revokeObjectURL(state.editing.newImage.url);
    state.editing = null;
    productDialog.close();
  }

  $("[data-new-product]").addEventListener("click", () => openProduct(null));
  $$("[data-close-dialog]").forEach((b) => b.addEventListener("click", closeProduct));
  productDialog.addEventListener("cancel", (e) => { e.preventDefault(); closeProduct(); });
  productForm.addEventListener("input", (e) => {
    const err = e.target.name && productForm.querySelector(`[data-error="${e.target.name}"]`);
    if (err) err.classList.remove("show");
  });
  productForm.elements.icon.addEventListener("change", renderImagePreview);
  productForm.elements.color.addEventListener("input", renderImagePreview);

  function loadImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Şəkil oxunmadı")); };
      img.src = url;
    });
  }

  async function prepareImage(file) {
    const img = await loadImage(file);
    const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * scale);
    const h = Math.round(img.naturalHeight * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const webp = canvas.toDataURL("image/webp").startsWith("data:image/webp");
    const type = webp ? "image/webp" : "image/jpeg";
    const blob = await new Promise((r) => canvas.toBlob(r, type, 0.85));
    if (!blob) throw new Error("Şəkil çevrilmədi");
    return { blob, type, ext: webp ? "webp" : "jpg", url: URL.createObjectURL(blob) };
  }

  $("[data-image-input]").addEventListener("change", async (e) => {
    const file = e.target.files && e.target.files[0];
    const err = $("[data-image-error]");
    err.classList.remove("show");
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      err.textContent = "Bu şəkil formatı dəstəklənmir. JPG, PNG və ya WEBP seç.";
      err.classList.add("show");
      e.target.value = "";
      return;
    }
    if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
      err.textContent = `Şəkil ${MAX_UPLOAD_MB} MB-dan böyükdür. Daha kiçik şəkil seç.`;
      err.classList.add("show");
      e.target.value = "";
      return;
    }
    try {
      const prepared = await prepareImage(file);
      if (state.editing.newImage) URL.revokeObjectURL(state.editing.newImage.url);
      state.editing.newImage = prepared;
      state.editing.removeImage = false;
      renderImagePreview();
    } catch (ex) {
      err.textContent = "Şəkli açmaq alınmadı. Başqa şəkil seç.";
      err.classList.add("show");
    }
    e.target.value = "";
  });

  $("[data-remove-image]").addEventListener("click", () => {
    const ed = state.editing;
    if (ed.newImage) { URL.revokeObjectURL(ed.newImage.url); ed.newImage = null; }
    if (ed.row && ed.row.image_url) ed.removeImage = true;
    renderImagePreview();
  });

  productForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = productForm.elements;
    const errors = { name: !f.name.value.trim(), price: f.price.value === "" || Number(f.price.value) < 0 };
    $$("[data-error]", productForm).forEach((el) => el.classList.toggle("show", !!errors[el.dataset.error]));
    if (errors.name) return f.name.focus();
    if (errors.price) return f.price.focus();

    const ed = state.editing;
    const saveBtn = $("[data-save-product]");
    const errorBox = $("[data-product-error]");
    errorBox.hidden = true;
    saveBtn.disabled = true;
    saveBtn.textContent = ed.newImage ? "Şəkil yüklənir…" : "Saxlanılır…";

    let imageUrl = ed.row ? ed.row.image_url : "";
    let imagePath = ed.row ? ed.row.image_path : "";
    let oldPath = null;
    let uploadedPath = null;

    try {
      if (ed.newImage) {
        const path = `products/${uid()}.${ed.newImage.ext}`;
        const { error } = await sb.storage.from(BUCKET).upload(path, ed.newImage.blob, {
          contentType: ed.newImage.type, cacheControl: "31536000", upsert: false
        });
        if (error) throw error;
        uploadedPath = path;
        oldPath = imagePath || null;
        imagePath = path;
        imageUrl = sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
      } else if (ed.removeImage) {
        oldPath = imagePath || null;
        imagePath = "";
        imageUrl = "";
      }

      const payload = {
        name: f.name.value.trim(),
        price: Number(f.price.value),
        old_price: f.old_price.value === "" ? null : Number(f.old_price.value),
        category_id: f.category_id.value || null,
        sort: f.sort.value === "" ? 0 : parseInt(f.sort.value, 10),
        description: f.description.value.trim(),
        is_active: f.is_active.checked,
        is_new: f.is_new.checked,
        icon: f.icon.value,
        color: f.color.value,
        image_url: imageUrl,
        image_path: imagePath
      };

      const query = ed.row
        ? sb.from("products").update(payload).eq("id", ed.row.id)
        : sb.from("products").insert(payload);
      const { error } = await query;
      if (error) throw error;

      if (oldPath) await sb.storage.from(BUCKET).remove([oldPath]);
      const wasNew = !ed.row;
      closeProduct();
      await loadProducts();
      toast(wasNew ? `“${payload.name}” əlavə olundu` : `“${payload.name}” yadda saxlandı`);
    } catch (err) {
      if (uploadedPath) await sb.storage.from(BUCKET).remove([uploadedPath]);
      errorBox.textContent = friendlyError(err);
      errorBox.hidden = false;
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = "Yadda saxla";
    }
  });

  const confirmDialog = $("[data-confirm-dialog]");
  function confirmAction(title, text, okLabel = "Sil") {
    $("[data-confirm-title]").textContent = title;
    $("[data-confirm-text]").textContent = text;
    $("[data-confirm-ok]").textContent = okLabel;
    confirmDialog.showModal();
    return new Promise((resolve) => {
      const done = (val) => {
        confirmDialog.close();
        $("[data-confirm-ok]").removeEventListener("click", ok);
        $("[data-confirm-cancel]").removeEventListener("click", cancel);
        confirmDialog.removeEventListener("cancel", cancel);
        resolve(val);
      };
      const ok = () => done(true);
      const cancel = (e) => { if (e) e.preventDefault(); done(false); };
      $("[data-confirm-ok]").addEventListener("click", ok);
      $("[data-confirm-cancel]").addEventListener("click", cancel);
      confirmDialog.addEventListener("cancel", cancel);
    });
  }

  async function deleteProduct(p) {
    const yes = await confirmAction(`“${p.name}” silinsin?`, "Məhsul və onun şəkli birdəfəlik silinəcək. Bunu geri qaytarmaq olmur. Yalnız gizlətmək istəyirsənsə, “Saytda” düyməsinə bas.");
    if (!yes) return;
    const { error } = await sb.from("products").delete().eq("id", p.id);
    if (error) { toast(friendlyError(error)); return; }
    if (p.image_path) await sb.storage.from(BUCKET).remove([p.image_path]);
    await loadProducts();
    toast(`“${p.name}” silindi`);
  }

  async function loadCategories() {
    const { data, error } = await sb.from("categories").select("*").order("sort").order("name");
    if (error) { toast(friendlyError(error)); return; }
    state.categories = data;
    renderCategories();
  }

  function slugify(name) {
    const map = { ə: "e", ı: "i", ş: "s", ç: "c", ğ: "g", ö: "o", ü: "u", İ: "i" };
    const base = name.trim().toLocaleLowerCase("az").replace(/[əışçğöüİ]/g, (c) => map[c] || c)
      .normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "kateqoriya";
    let slug = base, n = 2;
    while (state.categories.some((c) => c.id === slug)) slug = `${base}-${n++}`;
    return slug;
  }

  function renderCategories() {
    const counts = {};
    state.products.forEach((p) => { counts[p.category_id] = (counts[p.category_id] || 0) + 1; });
    $("[data-category-rows]").innerHTML = state.categories.map((c) => `
      <li class="row category-row">
        <label class="field"><span class="visually-hidden">Ad</span><input type="text" value="${escapeHtml(c.name)}" data-cat-name="${escapeHtml(c.id)}" maxlength="40"></label>
        <label class="field sort-field"><span>Sıra</span><input type="number" value="${c.sort}" data-cat-sort="${escapeHtml(c.id)}" step="1"></label>
        <p class="muted">${counts[c.id] || 0} məhsul</p>
        <div class="row-actions">
          <button type="button" class="button button-outline small" data-cat-save="${escapeHtml(c.id)}">Yadda saxla</button>
          <button type="button" class="link-danger" data-cat-delete="${escapeHtml(c.id)}">Sil</button>
        </div>
      </li>`).join("") || '<li class="empty-note">Hələ kateqoriya yoxdur.</li>';
  }

  $("[data-add-category]").addEventListener("submit", async (e) => {
    e.preventDefault();
    const input = e.target.elements.name;
    const name = input.value.trim();
    if (!name) return input.focus();
    const sort = state.categories.reduce((m, c) => Math.max(m, c.sort || 0), 0) + 1;
    const { error } = await sb.from("categories").insert({ id: slugify(name), name, sort });
    if (error) { toast(friendlyError(error)); return; }
    input.value = "";
    await loadCategories();
    toast(`“${name}” kateqoriyası əlavə olundu`);
  });

  $("[data-category-rows]").addEventListener("click", async (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    if (btn.dataset.catSave) {
      const id = btn.dataset.catSave;
      const name = $(`[data-cat-name="${CSS.escape(id)}"]`).value.trim();
      const sort = parseInt($(`[data-cat-sort="${CSS.escape(id)}"]`).value, 10) || 0;
      if (!name) { toast("Kateqoriyanın adı boş ola bilməz."); return; }
      const { error } = await sb.from("categories").update({ name, sort }).eq("id", id);
      if (error) { toast(friendlyError(error)); return; }
      await loadCategories();
      renderProducts();
      toast("Kateqoriya yadda saxlandı");
    }
    if (btn.dataset.catDelete) {
      const c = state.categories.find((x) => x.id === btn.dataset.catDelete);
      const count = state.products.filter((p) => p.category_id === c.id).length;
      const text = count
        ? `Bu kateqoriyada ${count} məhsul var. Silsən, onlar “Kateqoriyasız” qalacaq, amma saytda görünməyə davam edəcək.`
        : "Kateqoriya birdəfəlik silinəcək.";
      if (!(await confirmAction(`“${c.name}” silinsin?`, text))) return;
      const { error } = await sb.from("categories").delete().eq("id", c.id);
      if (error) { toast(friendlyError(error)); return; }
      await loadCategories();
      await loadProducts();
      toast(`“${c.name}” silindi`);
    }
  });

  const settingsForm = $("[data-settings-form]");

  function infoRow(item = { title: "", text: "" }) {
    return `
      <div class="info-row">
        <label class="field"><span>Başlıq</span><input type="text" data-info-title value="${escapeHtml(item.title)}" maxlength="40"></label>
        <label class="field"><span>Mətn</span><textarea data-info-text rows="2" maxlength="200">${escapeHtml(item.text)}</textarea></label>
        <button type="button" class="link-danger" data-remove-info>Sil</button>
      </div>`;
  }

  async function loadSettings() {
    const { data, error } = await sb.from("settings").select("*").eq("id", 1).maybeSingle();
    if (error) { toast(friendlyError(error)); return; }
    state.settings = data || {};
    const s = state.settings;
    const f = settingsForm.elements;
    ["name", "descriptor", "hero_title", "hero_text", "whatsapp", "phone", "instagram", "address", "delivery_fee", "free_delivery_from"]
      .forEach((k) => { if (f[k]) f[k].value = s[k] ?? ""; });
    $("[data-info-editor]").innerHTML = (Array.isArray(s.info) ? s.info : []).map(infoRow).join("");
    $$("[data-brand]").forEach((el) => { el.textContent = s.name || "Admin panel"; });
  }

  $("[data-add-info]").addEventListener("click", () => {
    $("[data-info-editor]").insertAdjacentHTML("beforeend", infoRow());
    const rows = $$(".info-row");
    rows[rows.length - 1].querySelector("input").focus();
  });
  $("[data-info-editor]").addEventListener("click", (e) => {
    if (e.target.closest("[data-remove-info]")) e.target.closest(".info-row").remove();
  });

  settingsForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = settingsForm.elements;
    const whatsapp = f.whatsapp.value.replace(/\D/g, "");
    const waBad = whatsapp && (whatsapp.length < 10 || whatsapp.length > 15);
    $('[data-error="whatsapp"]').classList.toggle("show", !!waBad);
    if (waBad) return f.whatsapp.focus();
    if (!f.name.value.trim()) return f.name.focus();

    const info = $$(".info-row").map((row) => ({
      title: row.querySelector("[data-info-title]").value.trim(),
      text: row.querySelector("[data-info-text]").value.trim()
    })).filter((i) => i.title || i.text);

    const payload = {
      name: f.name.value.trim(),
      descriptor: f.descriptor.value.trim(),
      hero_title: f.hero_title.value.trim(),
      hero_text: f.hero_text.value.trim(),
      whatsapp,
      phone: f.phone.value.trim(),
      instagram: f.instagram.value.trim().replace(/^@/, ""),
      address: f.address.value.trim(),
      delivery_fee: Number(f.delivery_fee.value || 0),
      free_delivery_from: Number(f.free_delivery_from.value || 0),
      info,
      updated_at: new Date().toISOString()
    };
    const btn = settingsForm.querySelector('button[type="submit"]');
    btn.disabled = true;
    const { error } = await sb.from("settings").update(payload).eq("id", 1);
    btn.disabled = false;
    const errorBox = $("[data-settings-error]");
    if (error) { errorBox.textContent = friendlyError(error); errorBox.hidden = false; return; }
    errorBox.hidden = true;
    f.whatsapp.value = whatsapp;
    await loadSettings();
    toast("Mağaza məlumatları yadda saxlandı");
  });

  (async function boot() {
    const { data } = await sb.auth.getSession();
    if (data && data.session) await enter(data.session);
    else show("login");
    sb.auth.onAuthStateChange((event) => { if (event === "SIGNED_OUT") show("login"); });
  })();
})();
