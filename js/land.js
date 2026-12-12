"use strict";
$("#yr").textContent = new Date().getFullYear();
initNav(); loadBanners(); addWhatsApp(); initReveal();
(async function () {
  var STATES = ["Akwa Ibom", "Rivers", "Cross River", "Delta", "Edo"], rows = [];
  function campuses(r) {
    var set = {};
    (r.institutions || []).forEach(function (i) { String(i).split(/,| and /).forEach(function (x) { x = x.trim(); if (x) set[x] = 1; }); });
    return Object.keys(set);
  }
  function card(r) {
    var c = campuses(r);
    return h("article", { class: "lcard reveal" },
      h("div", { class: "lhead" }, h("h3", { text: r.state + " State" }), h("span", { class: "lbadge ok", text: "Land available" })),
      c.length ? h("p", { class: "lnear", text: "Near: " + c.join(", ") }) : h("p", { class: "lkind", text: "Ask us how close this is to a campus." }),
      h("div", { class: "llinks" }, h("a", { class: "btn btn-gold btn-sm", href: "index.html#request", text: "Ask about land in " + r.state })));
  }
  function draw() {
    var box = $("#llist"); clear(box);
    if (!rows.length) { box.append(h("p", { class: "empty", text: "No states listed yet." })); return; }
    box.append(...rows.map(card)); initReveal();
  }
  try {
    var r = await sb.rpc("hk_land_states");
    rows = (r.data || []).sort(function (a, b) { return STATES.indexOf(a.state) - STATES.indexOf(b.state); });
    draw();
    var last = rows.map(function (x) { return x.reviewed_on; }).sort().pop();
    if (last) { var d = new Date(last + "T12:00:00"); $("#lupd").textContent = "List last reviewed " + d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) + ". We review it every month."; }
  } catch (e) { $("#llist").append(h("p", { class: "empty", text: "The list could not load. Please try again shortly." })); }
})();
