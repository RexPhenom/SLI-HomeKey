"use strict";
$("#yr").textContent = new Date().getFullYear();
initNav(); loadBanners(); addWhatsApp(); initReveal();
(async function () {
  /* credentials the owner has filled in under Admin > Manual tools > Site and contact details */
  try {
    const r = await sb.from("hk_settings").select("key,value").like("key", "site\\_%"), s = {};
    (r.data || []).forEach(x => { if (x.value) s[x.key] = String(x.value); });
    const items = [
      s.site_cac ? ["Registered company", s.site_cac] : null,
      s.site_since ? ["Building since", s.site_since] : null,
      s.site_address ? ["Office", s.site_address] : null,
      s.site_hours ? ["Hours", s.site_hours] : null
    ].filter(Boolean);
    const box = $("#creds");
    if (items.length && box) { clear(box).append(...items.map(i => h("div", { class: "cred" }, h("small", { text: i[0] }), h("b", { text: i[1] })))); box.hidden = false; }
  } catch (e) { /* the page works without credentials */ }
  /* real client words, approved by the owner only */
  try {
    const r = await sb.from("hk_testimonials").select("name,location,quote").eq("approved", true).order("created_at", { ascending: false }).limit(6);
    const box = $("#tsts"), rows = r.data || [];
    if (rows.length && box) {
      clear(box).append(h("div", { class: "sec-head reveal" }, h("span", { class: "eyebrow", text: "In their words" }), h("h2", { text: "Families we have built for" })),
        h("div", { class: "tgrid" }, ...rows.map(t => h("figure", { class: "tq reveal" }, h("blockquote", { text: t.quote }), h("figcaption", { text: t.name + (t.location ? ", " + t.location : "") })))));
      box.hidden = false; initReveal();
    }
  } catch (e) { /* hidden when there is nothing to show */ }
})();
