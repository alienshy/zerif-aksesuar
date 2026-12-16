(function () {
  const DEFAULTS = window.STORE || {};

  function mapSettings(s) {
    if (!s) return { ...DEFAULTS };
    return {
      ...DEFAULTS,
      name: s.name || DEFAULTS.name,
      descriptor: s.descriptor ?? DEFAULTS.descriptor,
      heroTitle: s.hero_title || DEFAULTS.heroTitle,
      heroText: s.hero_text || DEFAULTS.heroText,
      whatsapp: (s.whatsapp || "").replace(/\D/g, ""),
      phone: s.phone || "",
      instagram: (s.instagram || "").replace(/^@/, ""),
      address: s.address || "",
      currency: s.currency || "₼",
      deliveryFee: Number(s.delivery_fee ?? DEFAULTS.deliveryFee ?? 0),
      freeDeliveryFrom: Number(s.free_delivery_from ?? DEFAULTS.freeDeliveryFrom ?? 0),
      info: Array.isArray(s.info) ? s.info : DEFAULTS.info || []
    };
  }

  function mapProduct(p) {
    return {
      id: p.id,
      name: p.name,
      description: p.description || "",
      category: p.category_id || "",
      price: Number(p.price),
      oldPrice: p.old_price != null ? Number(p.old_price) : null,
      image: p.image_url || "",
      icon: p.icon || "bag",
      color: p.color || "#8A4B2E",
      isNew: !!p.is_new
    };
  }

  window.isSupabaseConfigured = function () {
    return Boolean(window.SUPABASE_URL && window.SUPABASE_KEY);
  };

  window.loadStoreData = async function () {
    if (!window.isSupabaseConfigured()) {
      return {
        source: "local",
        store: { ...DEFAULTS },
        categories: window.CATEGORIES || [{ id: "all", name: "Hamısı" }],
        products: window.PRODUCTS || []
      };
    }

    const base = window.SUPABASE_URL.replace(/\/+$/, "") + "/rest/v1/";
    const headers = { apikey: window.SUPABASE_KEY, Accept: "application/json" };
    const get = async (path) => {
      const res = await fetch(base + path, { headers });
      if (!res.ok) throw new Error(`${path}: ${res.status}`);
      return res.json();
    };

    const [settings, categories, products] = await Promise.all([
      get("settings?select=*&id=eq.1"),
      get("categories?select=id,name,sort&order=sort.asc,name.asc"),
      get("products?select=*&is_active=eq.true&order=sort.asc,created_at.desc")
    ]);

    return {
      source: "supabase",
      store: mapSettings(settings[0]),
      categories: [{ id: "all", name: "Hamısı" }, ...categories.map((c) => ({ id: c.id, name: c.name }))],
      products: products.map(mapProduct)
    };
  };
})();
