/* Shared helpers: Supabase client, safe DOM builder, banners, reveal animations */
(function () {
  const sb = window.supabase.createClient(HK.SUPABASE_URL, HK.SUPABASE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true }
  });
  window.sb = sb;

  // Safe DOM builder: never uses innerHTML, so database text can't inject markup.
  window.h = function (tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) {
      if (v === null || v === undefined || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "text") el.textContent = v;
      else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v);
      else if (k === "style" && typeof v === "object") Object.assign(el.style, v);
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (const kid of kids.flat()) {
      if (kid === null || kid === undefined || kid === false) continue;
      el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
    }
    return el;
  };
  window.$ = (s, r = document) => r.querySelector(s);
  window.$$ = (s, r = document) => [...r.querySelectorAll(s)];
  window.clear = (el) => { while (el.firstChild) el.removeChild(el.firstChild); return el; };

  // Only allow safe link targets from the database.
  window.safeUrl = function (u) {
    if (!u) return "#";
    if (u.startsWith("#") || u.startsWith("/")) return u;
    try { const x = new URL(u); return ["http:", "https:", "mailto:", "tel:"].includes(x.protocol) ? x.href : "#"; }
    catch { return "#"; }
  };
  window.safeImg = function (u) {
    try { const x = new URL(u); return x.protocol === "https:" ? x.href : ""; } catch { return ""; }
  };
  window.initials = (n) => (n || "?").split(/\s+/).filter(Boolean).slice(0, 2).map(s => s[0].toUpperCase()).join("");
  window.slugify = (s) => (s || "").toLowerCase().trim().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  window.stars = function (r) {
    const full = Math.round(Number(r) || 0);
    return "★".repeat(full) + "☆".repeat(5 - full);
  };

  window.toast = function (msg, type) {
    let box = $("#toasts");
    if (!box) { box = h("div", { id: "toasts", "aria-live": "polite" }); document.body.append(box); }
    const t = h("div", { class: "toast " + (type || ""), text: msg });
    box.append(t);
    setTimeout(() => t.classList.add("out"), 3600);
    setTimeout(() => t.remove(), 4200);
  };

  // Scroll reveal
  window.initReveal = function () {
    const els = $$(".reveal:not(.in)");
    if (!("IntersectionObserver" in window)) { els.forEach(e => e.classList.add("in")); return; }
    const io = new IntersectionObserver((ents) => {
      ents.forEach(en => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    els.forEach(e => io.observe(e));
  };

  // Count-up numbers
  window.countUp = function (el, to) {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !to) { el.textContent = to; return; }
    const t0 = performance.now(), dur = 1200;
    (function tick(t) {
      const p = Math.min(1, (t - t0) / dur);
      el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
  };

  // Banners: top bar, bottom bar and a floating card that rotates.
  window.loadBanners = async function () {
    const { data, error } = await sb.from("hk_banners").select("*").order("sort_order");
    if (error || !data) return;
    const dismissed = JSON.parse(sessionStorage.getItem("hk_dismissed") || "[]");
    const live = data.filter(b => !dismissed.includes(b.id));
    const dismiss = (b, node) => {
      dismissed.push(b.id); sessionStorage.setItem("hk_dismissed", JSON.stringify(dismissed));
      node.classList.add("out"); setTimeout(() => node.remove(), 400);
    };
    const link = (b) => b.cta_label ? h("a", { class: "btn btn-gold btn-sm", href: safeUrl(b.link_url), text: b.cta_label }) : null;

    live.filter(b => b.position === "top").slice(0, 1).forEach(b => {
      const n = h("div", { class: "banner-top" }, h("span", { text: b.message }), link(b),
        h("button", { class: "x", "aria-label": "Close banner", text: "×", onclick: () => dismiss(b, n) }));
      document.body.prepend(n);
    });
    live.filter(b => b.position === "bottom").slice(0, 1).forEach(b => {
      const n = h("div", { class: "banner-bottom" }, h("span", { text: b.message }), link(b),
        h("button", { class: "x", "aria-label": "Close banner", text: "×", onclick: () => dismiss(b, n) }));
      setTimeout(() => document.body.append(n), 2500);
    });
    const fl = live.filter(b => b.position === "floating");
    if (fl.length) {
      let i = 0;
      const card = h("aside", { class: "banner-float", role: "complementary" });
      const render = () => {
        const b = fl[i % fl.length];
        clear(card).append(
          h("button", { class: "x", "aria-label": "Close banner", text: "×", onclick: () => { dismiss(b, card); clearInterval(timer); } }),
          h("div", { class: "bf-badge", text: "🔑 SLI HomeKey" }),
          h("p", { text: b.message }), link(b));
        card.classList.remove("pop"); void card.offsetWidth; card.classList.add("pop");
      };
      render();
      setTimeout(() => document.body.append(card), 3500);
      var timer = fl.length > 1 ? setInterval(() => { i++; render(); }, 8000) : null;
    }
  };

  // Floating WhatsApp button
  window.addWhatsApp = function () {
    if (!HK.WHATSAPP) return;
    const a = h("a", {
      class: "wa-fab", href: "https://wa.me/" + HK.WHATSAPP + "?text=" + encodeURIComponent("Hello SLI HomeKey, I want to build a home in Nigeria."),
      target: "_blank", rel: "noopener", "aria-label": "Chat on WhatsApp"
    }, h("span", { text: "💬" }), h("b", { text: "Chat with us" }));
    document.body.append(a);
  };

  // Mobile nav
  window.initNav = function () {
    const btn = $("#navToggle"), nav = $("#nav");
    if (!btn) return;
    btn.addEventListener("click", () => { const o = nav.classList.toggle("open"); btn.setAttribute("aria-expanded", o); });
    $$("#nav a").forEach(a => a.addEventListener("click", () => nav.classList.remove("open")));
    const bar = $(".site-header");
    addEventListener("scroll", () => bar.classList.toggle("scrolled", scrollY > 20), { passive: true });
  };
})();
