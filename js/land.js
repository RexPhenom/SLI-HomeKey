"use strict";
$("#yr").textContent = new Date().getFullYear();
initNav(); loadBanners(); addWhatsApp(); initReveal();
(async function () {
  var STATES = ["Akwa Ibom", "Rivers", "Cross River", "Delta", "Edo"], cur = "All", rows = [];
  function safeUrl(u) { try { var x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : ""; } catch (e) { return ""; } }
  function card(r) {
    var links = [];
    var w = r.website && safeUrl(r.website), s = r.source_url && safeUrl(r.source_url);
    if (w) links.push(h("a", { href: w, target: "_blank", rel: "noopener noreferrer", text: "Website" }));
    if (r.phone) links.push(h("a", { href: "tel:" + r.phone.replace(/[^+\d]/g, ""), text: r.phone }));
    if (s) links.push(h("a", { href: s, target: "_blank", rel: "noopener noreferrer", text: "See the listing" }));
    return h("article", { class: "lcard reveal" },
      h("div", { class: "lhead" }, h("h3", { text: r.name }), r.verified ? h("span", { class: "lbadge ok", text: "Checked by SLI" }) : h("span", { class: "lbadge", text: "Not yet checked" })),
      h("p", { class: "lwhere", text: [r.town, r.state].filter(Boolean).join(", ") }),
      r.institution ? h("p", { class: "lnear", text: "Near: " + r.institution }) : null,
      r.kind ? h("p", { class: "lkind", text: r.kind }) : null,
      r.note ? h("p", { class: "lnote", text: r.note }) : null,
      links.length ? h("div", { class: "llinks" }, ...links) : null);
  }
  function draw() {
    var bar = $("#lstates"); clear(bar).append(...["All"].concat(STATES).map(function (s) {
      var n = s === "All" ? rows.length : rows.filter(function (r) { return r.state === s; }).length;
      var b = h("button", { type: "button", class: "lchip" + (s === cur ? " on" : ""), text: s + " (" + n + ")" });
      b.onclick = function () { cur = s; draw(); }; return b;
    }));
    var list = rows.filter(function (r) { return cur === "All" || r.state === cur; }), box = $("#llist");
    clear(box);
    if (!list.length) { box.append(h("p", { class: "empty", text: "No sellers listed for this state yet." })); return; }
    box.append(...list.map(card)); initReveal();
  }
  try {
    var r = await sb.from("hk_land_sellers").select("*").eq("active", true).order("state").order("sort");
    rows = (r.data || []).sort(function (a, b) { return STATES.indexOf(a.state) - STATES.indexOf(b.state) || a.sort - b.sort; });
    draw();
    var last = rows.map(function (x) { return x.reviewed_on; }).sort().pop();
    if (last) { var d = new Date(last + "T12:00:00"); $("#lupd").textContent = "List last reviewed " + d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) + ". We review it every month."; }
  } catch (e) { $("#llist").append(h("p", { class: "empty", text: "The list could not load. Please try again shortly." })); }
})();
