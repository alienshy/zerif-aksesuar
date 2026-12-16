(function () {
  const BRASS = "#B08A3E";

  function mix(hex, target, amount) {
    const h = hex.replace("#", "");
    const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    const t = target === "black" ? 0 : 255;
    const m = (v) => Math.round(v + (t - v) * amount);
    return "#" + [m(r), m(g), m(b)].map((v) => v.toString(16).padStart(2, "0")).join("");
  }

  const draw = {
    bag: (c, line) => {
      const dark = mix(c, "black", 0.28);
      return `
        <path d="M42 52 C42 24 78 24 78 52" fill="none" stroke="${line}" stroke-width="8" stroke-linecap="round"/>
        <path d="M42 52 C42 24 78 24 78 52" fill="none" stroke="${dark}" stroke-width="5" stroke-linecap="round"/>
        <path d="M24 52 H96 L90 98 C89.5 102 87 104 83 104 H37 C33 104 30.5 102 30 98 Z" fill="${c}" stroke="${line}"/>
        <path d="M24 52 H96 V64 C80 77 40 77 24 64 Z" fill="${dark}" stroke="${line}"/>
        <rect x="55" y="67" width="10" height="9" rx="2" fill="${BRASS}" stroke="${line}"/>`;
    },
    chainbag: (c, line) => {
      const dark = mix(c, "black", 0.25);
      const light = mix(c, "white", 0.18);
      return `
        <path d="M36 58 C33 16 87 16 84 58" fill="none" stroke="${BRASS}" stroke-width="5" stroke-linecap="round" stroke-dasharray="0.1 7"/>
        <rect x="28" y="56" width="64" height="46" rx="9" fill="${c}" stroke="${line}"/>
        <path d="M40 102 L80 62 M28 86 L58 56 M60 102 L92 70" stroke="${light}" stroke-width="1.4" opacity=".7"/>
        <path d="M28 66 Q28 56 38 56 H82 Q92 56 92 66 V70 Q60 86 28 70 Z" fill="${dark}" stroke="${line}"/>
        <circle cx="60" cy="76" r="5" fill="${BRASS}" stroke="${line}"/>`;
    },
    watch: (c, line) => `
        <rect x="47" y="8" width="26" height="32" rx="5" fill="${c}" stroke="${line}"/>
        <rect x="47" y="80" width="26" height="32" rx="5" fill="${c}" stroke="${line}"/>
        <circle cx="60" cy="94" r="1.8" fill="${line}"/><circle cx="60" cy="102" r="1.8" fill="${line}"/>
        <rect x="83" y="55" width="7" height="10" rx="2" fill="${BRASS}" stroke="${line}"/>
        <circle cx="60" cy="60" r="25" fill="${BRASS}" stroke="${line}"/>
        <circle cx="60" cy="60" r="19.5" fill="#FBF8F2" stroke="${line}" stroke-width="1.5"/>
        <path d="M60 43.5 V47 M60 73 V76.5 M43.5 60 H47 M73 60 H76.5" stroke="${line}" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M60 60 V48.5" stroke="${line}" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M60 60 L68.5 64.5" stroke="${line}" stroke-width="2.8" stroke-linecap="round"/>
        <circle cx="60" cy="60" r="2.2" fill="${line}"/>`,
    steelwatch: (c, line) => {
      const dark = mix(c, "black", 0.3);
      const links = [12, 20, 28, 86, 94, 102].map((y) => `<path d="M48 ${y} H72" stroke="${dark}" stroke-width="1.6"/>`).join("");
      return `
        <rect x="47" y="6" width="26" height="36" rx="3" fill="${c}" stroke="${line}"/>
        <rect x="47" y="78" width="26" height="36" rx="3" fill="${c}" stroke="${line}"/>
        ${links}
        <rect x="83" y="55" width="7" height="10" rx="2" fill="${c}" stroke="${line}"/>
        <circle cx="60" cy="60" r="25" fill="${c}" stroke="${line}"/>
        <circle cx="60" cy="60" r="19.5" fill="#22304A" stroke="${line}" stroke-width="1.5"/>
        <path d="M60 43.5 V47 M60 73 V76.5 M43.5 60 H47 M73 60 H76.5" stroke="#E8E4EC" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M60 60 V48.5" stroke="#E8E4EC" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M60 60 L51 65" stroke="#E8E4EC" stroke-width="2.8" stroke-linecap="round"/>
        <circle cx="60" cy="60" r="2.2" fill="${BRASS}"/>`;
    },
    aviator: (c, line) => `
        <path d="M23 50 L8 45 M97 50 L112 45" stroke="${line}" stroke-width="3" stroke-linecap="round"/>
        <path d="M51 44 Q60 39 69 44" fill="none" stroke="${BRASS}" stroke-width="3" stroke-linecap="round"/>
        <path d="M56 51 Q60 47 64 51" fill="none" stroke="${BRASS}" stroke-width="3" stroke-linecap="round"/>
        <path d="M22 53 Q22 46 30 46 H51 Q58 46 57 55 Q55 75 39 76 Q23 76 22 60 Z" fill="${c}" stroke="${BRASS}" stroke-width="3.2"/>
        <path d="M98 53 Q98 46 90 46 H69 Q62 46 63 55 Q65 75 81 76 Q97 76 98 60 Z" fill="${c}" stroke="${BRASS}" stroke-width="3.2"/>
        <path d="M28 54 Q30 50 36 50 M74 54 Q76 50 82 50" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>`,
    round: (c, line) => `
        <path d="M21 56 L9 51 M99 56 L111 51" stroke="${line}" stroke-width="3" stroke-linecap="round"/>
        <path d="M54 58 Q60 51 66 58" fill="none" stroke="${line}" stroke-width="3.2" stroke-linecap="round"/>
        <circle cx="37" cy="62" r="17" fill="${c}" stroke="${line}" stroke-width="3.6"/>
        <circle cx="83" cy="62" r="17" fill="${c}" stroke="${line}" stroke-width="3.6"/>
        <path d="M29 56 Q32 51 38 51 M75 56 Q78 51 84 51" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".5"/>`,
    necklace: (c, line) => `
        <path d="M22 16 C26 70 94 70 98 16" fill="none" stroke="${c}" stroke-width="3.4" stroke-linecap="round" stroke-dasharray="0.1 5.6"/>
        <circle cx="60" cy="60.5" r="3.4" fill="none" stroke="${c}" stroke-width="2.2"/>
        <path d="M60 64 C71 76 71 89 60 98 C49 89 49 76 60 64 Z" fill="${c}" stroke="${line}"/>
        <circle cx="60" cy="82" r="5.5" fill="#6B2F6A" stroke="${line}" stroke-width="1.5"/>
        <circle cx="58.3" cy="80.2" r="1.5" fill="#fff" opacity=".7"/>`,
    earrings: (c, line) => {
      const one = (x, y) => `
        <path d="M${x - 10} ${y} C${x - 10} ${y - 9} ${x} ${y - 9} ${x} ${y} V${y + 26}" fill="none" stroke="${BRASS}" stroke-width="3" stroke-linecap="round"/>
        <circle cx="${x}" cy="${y + 28}" r="3.2" fill="${BRASS}" stroke="${line}" stroke-width="1.5"/>
        <circle cx="${x}" cy="${y + 44}" r="13" fill="${c}" stroke="${line}"/>
        <circle cx="${x - 4.5}" cy="${y + 39}" r="3.6" fill="#fff" opacity=".8"/>`;
      return one(48, 22) + one(78, 30);
    },
    bracelet: (c, line) => `
        <ellipse cx="60" cy="60" rx="38" ry="23" fill="none" stroke="${line}" stroke-width="10"/>
        <ellipse cx="60" cy="60" rx="38" ry="23" fill="none" stroke="${c}" stroke-width="6.5"/>
        <ellipse cx="60" cy="58" rx="36" ry="20.5" fill="none" stroke="#fff" stroke-width="1.4" opacity=".4" stroke-dasharray="22 60"/>
        <path d="M60 83 V88" stroke="${line}" stroke-width="2"/>
        <path d="M60 88 L66 95 L60 103 L54 95 Z" fill="#6B2F6A" stroke="${line}" stroke-width="2"/>
        <circle cx="31" cy="76" r="3.4" fill="${c}" stroke="${line}" stroke-width="1.6"/>
        <circle cx="89" cy="76" r="3.4" fill="${c}" stroke="${line}" stroke-width="1.6"/>`,
    phonecase: (c, line) => {
      const dark = mix(c, "black", 0.22);
      return `
        <rect x="36" y="10" width="48" height="100" rx="12" fill="${c}" stroke="${line}"/>
        <rect x="84" y="32" width="3.5" height="13" rx="1.5" fill="${dark}" stroke="${line}" stroke-width="1.2"/>
        <rect x="43" y="17" width="21" height="24" rx="6.5" fill="${dark}" stroke="${line}"/>
        <circle cx="53.5" cy="24" r="4" fill="#1F1A22"/><circle cx="53.5" cy="34.5" r="4" fill="#1F1A22"/>
        <circle cx="52.2" cy="22.8" r="1.2" fill="#fff" opacity=".6"/>
        <path d="M46 96 H74" stroke="${dark}" stroke-width="2" stroke-linecap="round" opacity=".6"/>`;
    },
    belt: (c, line) => {
      const light = mix(c, "white", 0.35);
      return `
        <g transform="rotate(-14 60 60)">
          <path d="M10 52 H102 L112 60 L102 68 H10 Z" fill="${c}" stroke="${line}" stroke-linejoin="round"/>
          <path d="M12 55.5 H100 M12 64.5 H100" stroke="${light}" stroke-width="1.2" stroke-dasharray="3 3"/>
          <circle cx="76" cy="60" r="2" fill="${line}"/><circle cx="85" cy="60" r="2" fill="${line}"/><circle cx="94" cy="60" r="2" fill="${line}"/>
          <rect x="22" y="44" width="24" height="32" rx="4" fill="none" stroke="${line}" stroke-width="8"/>
          <rect x="22" y="44" width="24" height="32" rx="4" fill="none" stroke="${BRASS}" stroke-width="4.6"/>
          <path d="M34 60 H52" stroke="${line}" stroke-width="3.2" stroke-linecap="round"/>
        </g>`;
    }
  };

  window.productIcon = function (name, color, opts = {}) {
    const line = opts.line || "#2A1F2C";
    const fn = draw[name] || draw.bag;
    return `<svg viewBox="0 0 120 120" aria-hidden="true" focusable="false" stroke-width="2.4" stroke-linejoin="round">${fn(color, line)}</svg>`;
  };
})();
