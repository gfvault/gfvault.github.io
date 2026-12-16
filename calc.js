// Founders net calculator (Dec 14, 2026 redesign). Loaded only when the portal's Net calculator tab opens.
// Rates come from the Settings tab (opts.rates), cached on this device; the built-in rates below are only a fallback.
window.GFCalc = function (root, opts) {
  opts = opts || {};
  if (root.dataset.on) return; root.dataset.on = "1";

  // ---------- styles (self-contained so the portal needs nothing else) ----------
  if (!document.getElementById("gfc-css")) {
    const st = document.createElement("style"); st.id = "gfc-css";
    st.textContent = `
.gfc{--n:#0A2148;--a:#1A4F86;--s:#667484;--g:#353E4A;--v:#C4CDD6;--i:#EEF2F6;--ok:#1D7A46;--bad:#B3261E;color:var(--g);font-family:Inter,system-ui,sans-serif}
.gfc *{box-sizing:border-box}
.gfc-top{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:12px;margin-bottom:16px}
.gfc h2{margin:0;font-size:24px;color:var(--n);letter-spacing:-.01em}.gfc .sub{margin:4px 0 0;color:var(--s);font-size:14px}
.gfc-mode{display:inline-flex;background:var(--i);border-radius:999px;padding:4px}
.gfc-mode button{border:0;background:none;font:600 14px Inter,system-ui,sans-serif;color:var(--s);padding:9px 16px;border-radius:999px;cursor:pointer}
.gfc-mode button.on{background:#fff;color:var(--n);box-shadow:0 1px 3px rgba(10,33,72,.15)}
.gfc-grid{display:grid;grid-template-columns:minmax(0,380px) minmax(0,1fr);gap:20px;align-items:start}
.gfc-in{background:#F7F9FB;border-radius:14px;padding:18px;position:sticky;top:12px}
.gfc-f{margin-bottom:12px}.gfc-f label{display:block;font-size:12.5px;font-weight:700;color:var(--n);margin-bottom:5px}
.gfc-f .hint{font-weight:500;color:var(--s)}
.gfc-m{position:relative}.gfc-m span{position:absolute;left:12px;top:50%;transform:translateY(-50%);color:var(--s);font-weight:600;pointer-events:none}
.gfc-m.pct span{left:auto;right:12px}
.gfc input,.gfc select{width:100%;font:500 16px Inter,system-ui,sans-serif;padding:11px 12px 11px 26px;border:1px solid var(--v);border-radius:10px;background:#fff;color:var(--g);outline:0}
.gfc .pct input{padding:11px 28px 11px 12px}.gfc select{padding-left:12px}
.gfc input:focus,.gfc select:focus{border-color:var(--a);box-shadow:0 0 0 3px rgba(26,79,134,.15)}
.gfc-big input{font-size:24px;font-weight:700;color:var(--n);padding:13px 12px 13px 30px}.gfc-big .gfc-m span{font-size:22px}
.gfc-2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.gfc details{border-top:1px solid #E1E7EE;margin-top:6px;padding-top:10px}
.gfc summary{cursor:pointer;font-weight:700;color:var(--a);font-size:13.5px;list-style:none;padding:4px 0}.gfc summary::-webkit-details-marker{display:none}
.gfc summary:before{content:"+ "}.gfc details[open]>summary:before{content:"\\2212 "}
.gfc details .note{font-size:12.5px;color:var(--s);margin:6px 0 10px}
.gfc-btn{border:1px solid var(--v);background:#fff;color:var(--n);border-radius:10px;padding:9px 14px;font:700 13px Inter,system-ui,sans-serif;cursor:pointer}
.gfc-wi{font-size:12.5px;color:var(--s);margin-top:6px;line-height:1.45}.gfc-wi b{color:var(--n)}
.gfc-open{display:inline-flex;align-items:center;gap:6px;margin-top:8px;font-size:13.5px;font-weight:700;color:var(--a);text-decoration:none;border:1px solid #C9D7E6;background:#fff;border-radius:999px;padding:6px 12px}
.gfc-open:hover{background:#F2F7FC}.gfc-open[hidden]{display:none}
.gfc-src{font-size:12px;color:var(--s);margin-top:10px}
.gfc-hero{background:var(--n);color:#fff;border-radius:16px;padding:20px 22px}
.gfc-hero .lab{font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#B9C8DA}
.gfc-hero .ch{font-size:17px;font-weight:600;margin-top:2px}
.gfc-hero .row{display:flex;flex-wrap:wrap;gap:18px 34px;margin-top:14px}
.gfc-hero .k{font-size:12.5px;color:#B9C8DA}.gfc-hero .v{font-size:34px;font-weight:800;letter-spacing:-.02em;line-height:1.1}
.gfc-hero .v.sm{font-size:24px}.gfc-hero .v.neg{color:#FFB4AB}.gfc-hero .v.pos{color:#9BE3B5}
.gfc-pick{display:flex;flex-wrap:wrap;gap:10px;margin:-4px 0 16px;padding-bottom:16px;border-bottom:1px solid rgba(255,255,255,.14)}
.gfc-pick label{flex:1 1 200px;min-width:0}.gfc-pick label.cu{flex:0 1 120px}
.gfc-pick span{display:block;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#B9C8DA;margin-bottom:5px}
.gfc .gfc-pick select,.gfc .gfc-pick input{background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.25);color:#fff;font-weight:600;padding:10px 12px;border-radius:10px}
.gfc .gfc-pick select option{color:#353E4A}
.gfc-hero .op{font-size:13px;font-weight:500;color:#B9C8DA;margin-left:6px}.gfc-hero .vsb{margin-left:8px;color:#FFD08A;letter-spacing:0;text-transform:none}
.gfc-hero .v small{font-size:14px;font-weight:600;color:#B9C8DA}
.gfc-tbl tr[data-pick],.gfc-card[data-pick]{cursor:pointer}.gfc-tbl tr.sel td{box-shadow:inset 0 0 0 9999px rgba(232,163,61,.08)}.gfc-tbl tr.sel td:first-child{box-shadow:inset 3px 0 0 #E8A33D,inset 0 0 0 9999px rgba(232,163,61,.08)}
.gfc-card.sel{box-shadow:inset 3px 0 0 #E8A33D}
.gfc-tbl .nt b,.gfc-card .meta b{color:#353E4A;font-weight:600}
.gfc-bar{display:flex;height:14px;border-radius:7px;overflow:hidden;margin-top:18px;background:rgba(255,255,255,.12)}
.gfc-bar i{display:block;height:100%}
.gfc-leg{display:flex;flex-wrap:wrap;gap:6px 16px;margin-top:8px;font-size:12.5px;color:#DCE4EE}
.gfc-leg b{display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:6px;vertical-align:0}
.gfc-h3{font-size:13px;font-weight:700;color:var(--n);text-transform:uppercase;letter-spacing:.06em;margin:22px 0 8px}
.gfc-tbl{width:100%;border-collapse:collapse;font-size:14px}
.gfc-tbl th{text-align:right;font-size:11.5px;font-weight:700;color:var(--s);text-transform:uppercase;letter-spacing:.04em;padding:8px 10px;border-bottom:1px solid #E1E7EE;white-space:nowrap}
.gfc-tbl th:first-child,.gfc-tbl td:first-child{text-align:left}
.gfc-tbl td{text-align:right;padding:11px 10px;border-bottom:1px solid #EEF2F6;white-space:nowrap;font-variant-numeric:tabular-nums}
.gfc-tbl td:first-child{white-space:normal;min-width:170px}
.gfc-tbl tr.best td{background:#F2F7FC}
.gfc-tbl .nm{font-weight:700;color:var(--n)}.gfc-tbl .tag{display:inline-block;font-size:10.5px;font-weight:700;background:var(--n);color:#fff;border-radius:999px;padding:2px 7px;margin-left:6px;vertical-align:1px}
.gfc-tbl .nt{display:block;font-size:12px;color:var(--s);margin-top:3px;font-weight:400}
.gfc-tbl .meter{display:block;height:5px;border-radius:3px;background:var(--i);margin-top:7px;overflow:hidden}.gfc-tbl .meter i{display:block;height:100%;background:var(--a)}
.gfc-tbl .keep{font-weight:800;color:var(--n);font-size:15.5px}.gfc-tbl .diff{color:var(--s);font-size:12.5px}
.gfc .neg{color:var(--bad)!important}.gfc .pos{color:var(--ok)}
.gfc-empty{border:1px dashed var(--v);border-radius:16px;padding:40px 20px;text-align:center;color:var(--s)}
.gfc-empty b{display:block;color:var(--n);font-size:17px;margin-bottom:4px}
.gfc-cards{display:none}
@media(max-width:900px){.gfc-grid{grid-template-columns:minmax(0,1fr)}.gfc-in{position:static}}
@media(max-width:640px){.gfc-tbl{display:none}.gfc-cards{display:block}
 .gfc-card{border:1px solid #E1E7EE;border-radius:12px;padding:12px 14px;margin-bottom:8px;background:#fff}
 .gfc-card.best{border-color:var(--a);box-shadow:0 0 0 1px var(--a)}
 .gfc-card .t{display:flex;justify-content:space-between;gap:10px;align-items:baseline}
 .gfc-card .nm{font-weight:700;color:var(--n)}.gfc-card .keep{font-weight:800;font-size:19px;color:var(--n);white-space:nowrap}
 .gfc-card .meta{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:12.5px;color:var(--s);margin-top:4px}
 .gfc-card .meter{height:5px;border-radius:3px;background:var(--i);margin-top:8px;overflow:hidden}.gfc-card .meter i{display:block;height:100%;background:var(--a)}
 .gfc-hero .v{font-size:28px}.gfc-hero{padding:18px}.gfc-2{grid-template-columns:1fr 1fr}}
`;
    document.head.appendChild(st);
  }

  // ---------- helpers ----------
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
  const num = v => { const x = parseFloat(String(v == null ? "" : v).replace(/[$,%\s]/g, "")); return isNaN(x) ? 0 : x; };
  const m0 = n => (n < 0 ? "\u2212" : "") + "$" + Math.abs(Math.round(n)).toLocaleString("en-US");
  const m2 = n => (n < 0 ? "\u2212" : "") + "$" + Math.abs(n).toLocaleString("en-US", {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const comma = v => { const x = num(v); if (!String(v).trim()) return ""; return x.toLocaleString("en-US", {maximumFractionDigits: 2}); };
  const LS = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || "null"); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } };

  // ---------- rates (Settings tab values as of Dec 14, 2026 are the fallback) ----------
  const FALLBACK = {
    plat: [
      {name: "eBay", fee: "15%", t2: "6.5%", t3: "3%", e1: "1000", e2: "7500", flat: "0.40", ship: "Yes"},
      {name: "Chrono24", fee: "6.95%", flat: "", ship: "No"},
      {name: "Grailzee", fee: "0%", flat: "149", ship: "No"},
      {name: "Bezel", fee: "12%", flat: "0", ship: "No"},
      {name: "Facebook Checkout (shipped)", fee: "10%", flat: "0", ship: "Yes"},
      {name: "Dealer Direct", fee: "0%", flat: "0", ship: "No"}
    ],
    pay: [{name: "PayPal G&S \u2013 seller covers fee", fee: "2.99%", fixed: "0.49"}]
  };
  let RATES = LS("gfcalc_rates") || FALLBACK, SRC = LS("gfcalc_rates") ? "saved" : "built-in";
  const MINS = {bezel: 225};   // minimum commission Bezel charges (Settings notes)
  const NOTES = {
    ebay: "Tiered fee on price + shipping + sales tax, plus $0.40 per order.",
    chrono24: "Fee on the item price. Escrow included.",
    grailzee: "Flat fee only if it sells. Buyer pays their own 5%. Final sale.",
    bezel: "Seller-level rate, $225 minimum commission.",
    facebook: "Meta checkout on shipped sales: fee on price + shipping.",
    paypal: "Reddit, forums or Instagram with you paying the PayPal fee.",
    direct: "Dealer wire, Zelle, Reddit, forums, Instagram or local. No fee."
  };
  const key = n => /ebay/i.test(n) ? "ebay" : /chrono/i.test(n) ? "chrono24" : /grailzee/i.test(n) ? "grailzee" : /bezel/i.test(n) ? "bezel" : /facebook/i.test(n) ? "facebook" : "";

  function channels() {
    const out = [];
    (RATES.plat || []).forEach(p => {
      const k = key(p.name); if (!k) return;              // fee-free platforms are grouped into "Direct" below
      if (k === "facebook" && !/ship|checkout/i.test(p.name)) return;
      out.push({k: k, name: p.name.replace(/ \(shipped\)/, ", shipped"), pct: num(p.fee), t2: num(p.t2), t3: num(p.t3), e1: num(p.e1) || 1e12, e2: num(p.e2) || 1e12,
        flat: num(p.flat), onShip: /^y/i.test(p.ship || ""), min: MINS[k] || 0, note: NOTES[k]});
    });
    const pp = (RATES.pay || []).find(x => /paypal/i.test(x.name) && /i pay|seller covers/i.test(x.name));
    if (pp) out.push({k: "paypal", name: "PayPal G&S (you pay fee)", pct: num(pp.fee), flat: num(pp.fixed), onShip: true, payFee: true, note: NOTES.paypal});
    out.push({k: "direct", name: "Direct: wire / Zelle", pct: 0, flat: 0, onShip: false, note: NOTES.direct});
    return out;
  }

  // Fee options per site (researched Dec 14, 2026): Grailzee Classic $49 / Marketplace $99 / up to $149, first listing free;
  // Bezel 12% at Level 1 falling to 5.5% at the top level, $225 minimum; Chrono24 6.95% now, 6.5% before Dec 13, 2026.
  const W0 = {id: "waived", label: "Fee waived ($0)", zero: true}, CU = {id: "custom", label: "Custom"};
  function feeOpts(c) {
    const pctTxt = c.t2 ? c.pct + "% / " + c.t2 + "% / " + c.t3 + "% tiers" : c.pct + "%";
    switch (c.k) {
      case "ebay": return [{id: "std", label: "Standard (" + pctTxt + " + $0.40)"}, W0, CU];
      case "chrono24": return [{id: "std", label: c.pct + "% (current rate)"}, {id: "p65", label: "6.5% (old rate)", pct: 6.5}, W0, CU];
      case "grailzee": return [{id: "c49", label: "Classic: $49", flat: 49}, {id: "m99", label: "Marketplace: $99", flat: 99}, {id: "t149", label: "$149 listing", flat: 149}, {id: "waived", label: "Free (first listing / waived)", zero: true}, CU];
      case "bezel": return [{id: "l1", label: "Level 1: 12%", pct: 12}, {id: "top", label: "Top level: 5.5%", pct: 5.5}, W0, CU];
      case "facebook": return [{id: "std", label: "Meta checkout: " + c.pct + "%"}, {id: "waived", label: "Local / off-app: $0", zero: true}, CU];
      case "paypal": return [{id: "std", label: "You pay: " + c.pct + "% + " + m2(c.flat)}, {id: "waived", label: "Buyer pays the fee", zero: true}, CU];
      default: return [];
    }
  }
  function defOpt(c) { if (c.k === "grailzee") return c.flat <= 49 ? "c49" : c.flat <= 99 ? "m99" : "t149"; if (c.k === "bezel") return "l1"; return "std"; }
  function eff(c) {     // the channel with the fee option you picked applied
    const os = feeOpts(c); if (!os.length) return Object.assign({}, c, {opt: ""});
    const id = (S.fo || {})[c.k] || defOpt(c), o = os.find(x => x.id === id) || os[0], e = Object.assign({}, c, {opt: o.label, optId: o.id});
    if (o.zero) Object.assign(e, {pct: 0, t2: 0, t3: 0, flat: 0, min: 0});
    else if (o.id === "custom") { const v = num((S.fc || {})[c.k]); if (c.k === "grailzee") Object.assign(e, {pct: 0, flat: v, opt: "Custom: " + m0(v)}); else Object.assign(e, {pct: v, t2: 0, t3: 0, flat: 0, opt: "Custom: " + v + "%"}); }
    else { if (o.pct != null) Object.assign(e, {pct: o.pct, t2: 0, t3: 0}); if (o.flat != null) e.flat = o.flat; }
    return e;
  }

  // ---------- state ----------
  const SAVED = LS("gfcalc") || {};
  const S = Object.assign({mode: "sell", price: "", want: "", shipC: "", shipM: "75", misc: "", paid: "", tax: "", ad: "", stock: "", hero: "best", fo: {}, fc: {}}, SAVED);
  S.fo = S.fo || {}; S.fc = S.fc || {}; S.hero = S.hero || "best";
  const W = (opts.watches || []).filter(w => w && w.stock && w.status !== "Sold" && !/return|refund/i.test(w.status || ""));

  function fee(c, P, ship, taxPct, adPct) {
    if (P <= 0) return 0;
    const base = c.onShip ? P + ship : P, taxed = c.k === "ebay" || c.k === "facebook" ? base * (1 + taxPct / 100) : base;
    let f;
    if (c.t2 || c.t3) f = Math.min(taxed, c.e1) * c.pct / 100 + Math.max(0, Math.min(taxed, c.e2) - c.e1) * (c.t2 || c.pct) / 100 + Math.max(0, taxed - c.e2) * (c.t3 || c.t2 || c.pct) / 100;
    else f = taxed * c.pct / 100;
    f += c.flat; if (c.k === "ebay") f += (P + ship) * adPct / 100;
    return Math.max(f, c.min || 0);
  }
  function netAt(c, P) {
    const ship = num(S.shipC);
    return P + ship - fee(c, P, ship, num(S.tax), num(S.ad)) - num(S.shipM) - num(S.misc);
  }
  function priceFor(c, target) {      // smallest list price that leaves `target` in your pocket
    let lo = 0, hi = Math.max(1000, target * 3);
    while (netAt(c, hi) < target && hi < 1e8) hi *= 2;
    for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (netAt(c, mid) >= target) hi = mid; else lo = mid; }
    return Math.ceil(hi);
  }

  // ---------- layout ----------
  const money = (id, lab, ph, hint, big) => '<div class="gfc-f' + (big ? " gfc-big" : "") + '"><label for="gfc_' + id + '">' + lab + (hint ? ' <span class="hint">' + hint + "</span>" : "") + '</label><div class="gfc-m"><span>$</span><input id="gfc_' + id + '" data-k="' + id + '" inputmode="decimal" autocomplete="off" placeholder="' + ph + '" value="' + esc(comma(S[id])) + '"></div></div>';
  const pct = (id, lab, hint) => '<div class="gfc-f"><label for="gfc_' + id + '">' + lab + (hint ? ' <span class="hint">' + hint + "</span>" : "") + '</label><div class="gfc-m pct"><span>%</span><input id="gfc_' + id + '" data-k="' + id + '" inputmode="decimal" autocomplete="off" placeholder="0" value="' + esc(S[id]) + '"></div></div>';

  root.innerHTML = '<div class="gfc"><div class="gfc-top"><div><h2>Net calculator</h2><p class="sub">What you actually keep on every channel, after fees and shipping.</p></div>' +
    '<div class="gfc-mode" role="tablist"><button type="button" data-m="sell">Enter sale price</button><button type="button" data-m="want">Enter what I keep</button></div></div>' +
    '<div class="gfc-grid"><div class="gfc-in">' +
    (W.length ? '<div class="gfc-f"><label for="gfc_w">Watch <span class="hint">(fills the boxes)</span></label><select id="gfc_w"><option value="">Any watch</option>' +
      W.map(w => '<option value="' + esc(w.stock) + '"' + (w.stock === S.stock ? " selected" : "") + ">" + esc(w.stock + " \u00b7 " + [w.brand, w.model].filter(Boolean).join(" ")) + "</option>").join("") + '</select><a class="gfc-open" id="gfc_open" href="#" hidden></a><div class="gfc-wi" id="gfc_wi"></div></div>' : "") +
    '<div id="gfc_pricebox">' + money("price", "Sale price", "0", "", true) + '</div><div id="gfc_wantbox">' + money("want", "You want to keep", "0", "(after fees and shipping)", true) + "</div>" +
    money("paid", "What you paid", "0", "(for profit)") +
    '<div class="gfc-2">' + money("shipM", "Your shipping cost", "75") + money("shipC", "Shipping buyer pays", "0") + "</div>" +
    '<details><summary>More options</summary><div class="gfc-2">' + money("misc", "Other costs", "0", "") + pct("tax", "Buyer sales tax", "") + "</div>" + pct("ad", "eBay promoted listing", "(if used)") +
    '<p class="note">eBay and Facebook charge their fee on the sales tax too, so it lowers what you keep there.</p></details>' +
    '<details><summary>Fee rates used</summary><div id="gfc_rates"></div><p class="note">These come from the Settings tab. Change a rate there and it shows up here.</p></details>' +
    '<div style="margin-top:12px"><button type="button" class="gfc-btn" id="gfc_clear">Clear</button></div>' +
    '</div><div id="gfc_out" aria-live="polite"></div></div></div>';

  const q = s => root.querySelector(s);

  function drawRates() {
    q("#gfc_rates").innerHTML = '<table class="gfc-tbl" style="display:table;font-size:13px"><tr><th>Channel</th><th>Fee</th><th>Flat</th></tr>' + channels().map(c =>
      "<tr><td>" + esc(c.name) + "</td><td>" + (c.t2 ? c.pct + " / " + c.t2 + " / " + c.t3 + "%" : c.pct + "%") + "</td><td>" + (c.flat ? m2(c.flat) : c.min ? m0(c.min) + " min" : "\u2014") + "</td></tr>").join("") +
      '</table><p class="gfc-src">' + (SRC === "live" ? "Live from Settings." : SRC === "saved" ? "Last saved copy from Settings." : "Built-in rates (Settings not loaded yet).") + "</p>";
  }

  function draw() {
    root.querySelectorAll(".gfc-mode button").forEach(b => b.classList.toggle("on", b.dataset.m === S.mode));
    q("#gfc_pricebox").hidden = S.mode !== "sell"; q("#gfc_wantbox").hidden = S.mode !== "want";
    LS("gfcalc", S);
    const o = q("#gfc_out"), paid = num(S.paid), costs = num(S.shipM) + num(S.misc);
    const want = num(S.want), price = num(S.price);
    if (S.mode === "sell" ? !(price > 0) : !(want > 0)) {
      o.innerHTML = '<div class="gfc-empty"><b>' + (S.mode === "sell" ? "Type a sale price" : "Type what you want to keep") + "</b>" +
        (S.mode === "sell" ? "Every channel is compared side by side, best first." : "You'll see the price to list at on each channel.") + "</div>";
      return;
    }
    const rows = channels().map(eff).map(c => {
      const P = S.mode === "sell" ? price : priceFor(c, want), ship = num(S.shipC), f = fee(c, P, ship, num(S.tax), num(S.ad)), net = S.mode === "sell" ? P + ship - f - costs : Math.floor(P + ship - f - costs);
      return {c: c, P: P, fee: f, net: net, profit: paid > 0 ? net - paid : null, fpct: P + ship > 0 ? f / (P + ship) * 100 : 0};
    });
    if (S.mode === "sell") rows.sort((a, b) => b.net - a.net); else rows.sort((a, b) => a.P - b.P);
    const best = rows[0], maxV = Math.max.apply(null, rows.map(r => S.mode === "sell" ? r.net : r.P).concat([1]));

    // hero: the platform you picked (or the best one), with a split of where the money goes
    const sel = S.hero !== "best" && rows.find(r => r.c.k === S.hero) || best;
    const gross = sel.P + num(S.shipC);
    const segs = paid > 0
      ? [["What you paid", Math.min(paid, gross), "#8FA6C1"], ["Fees", sel.fee, "#E8A33D"], ["Shipping and other", costs, "#C4CDD6"], [sel.profit >= 0 ? "Profit" : "Loss", Math.abs(sel.profit), sel.profit >= 0 ? "#4CC283" : "#E5484D"]]
      : [["Fees", sel.fee, "#E8A33D"], ["Shipping and other", costs, "#C4CDD6"], ["You keep", Math.max(0, sel.net), "#4CC283"]];
    const tot = segs.reduce((s, x) => s + x[1], 0) || 1;
    const sopts = feeOpts(sel.c);
    let h = '<div class="gfc-hero"><div class="gfc-pick"><label><span>Platform</span><select data-h="1"><option value="best"' + (S.hero === "best" ? " selected" : "") + '>Best: ' + esc(best.c.name) + "</option>" +
      rows.map(r => '<option value="' + r.c.k + '"' + (S.hero === r.c.k ? " selected" : "") + ">" + esc(r.c.name) + "</option>").join("") + "</select></label>" +
      (sopts.length ? '<label><span>Fee type</span><select data-fo="' + sel.c.k + '">' + sopts.map(o => '<option value="' + o.id + '"' + (o.id === sel.c.optId ? " selected" : "") + ">" + esc(o.label) + "</option>").join("") + "</select></label>" : "") +
      (sel.c.optId === "custom" ? '<label class="cu"><span>' + (sel.c.k === "grailzee" ? "Flat fee $" : "Fee %") + '</span><input data-fc="' + sel.c.k + '" inputmode="decimal" value="' + esc(S.fc[sel.c.k] || "") + '" placeholder="0"></label>' : "") + "</div>";
    h += '<div class="lab">' + (sel === best ? (S.mode === "sell" ? "Best channel" : "Lowest price that gets you there") : "Your pick") + (sel !== best ? ' <span class="vsb">' + (S.mode === "sell" ? m0(sel.net - best.net) + " vs best" : "+" + m0(sel.P - best.P) + " vs best") + "</span>" : "") + '</div><div class="ch">' + esc(sel.c.name) + (sel.c.opt ? ' <span class="op">' + esc(sel.c.opt) + "</span>" : "") + '</div><div class="row">';
    if (S.mode === "want") h += '<div><div class="k">List at</div><div class="v">' + m0(sel.P) + "</div></div>";
    h += '<div><div class="k">You keep</div><div class="v' + (S.mode === "want" ? " sm" : "") + (sel.net < 0 ? " neg" : "") + '">' + m0(sel.net) + "</div></div>";
    if (sel.profit !== null) h += '<div><div class="k">Profit</div><div class="v sm ' + (sel.profit < 0 ? "neg" : "pos") + '">' + m0(sel.profit) + '</div></div>' +
      '<div><div class="k">Profit % of sale</div><div class="v sm' + (sel.profit < 0 ? " neg" : "") + '">' + (gross > 0 ? (sel.profit / gross * 100).toFixed(1) : "0.0") + '%</div></div>' +
      '<div><div class="k">Return on cost</div><div class="v sm' + (sel.profit < 0 ? " neg" : "") + '">' + (sel.profit / paid * 100).toFixed(1) + "%</div></div>";
    h += '<div><div class="k">Fees</div><div class="v sm">' + m0(sel.fee) + ' <small>' + sel.fpct.toFixed(1) + "%</small></div></div></div>";
    h += '<div class="gfc-bar">' + segs.filter(x => x[1] > 0).map(x => '<i style="width:' + (x[1] / tot * 100).toFixed(2) + "%;background:" + x[2] + '" title="' + esc(x[0]) + '"></i>').join("") + "</div>";
    h += '<div class="gfc-leg">' + segs.filter(x => x[1] > 0).map(x => '<span><b style="background:' + x[2] + '"></b>' + esc(x[0]) + " " + m0(x[1]) + "</span>").join("") + "</div></div>";

    // comparison table (desktop) and cards (phone)
    h += '<div class="gfc-h3">' + (S.mode === "sell" ? "Every channel at " + m0(price) : "Price to list at to keep " + m0(want)) + ' <span style="text-transform:none;letter-spacing:0;font-weight:500;color:#667484">\u00b7 tap one to show it up top</span></div>';
    const vs = r => r === best ? "" : S.mode === "sell" ? m0(r.net - best.net) + " vs best" : "+" + m0(r.P - best.P) + " vs best";
    h += '<table class="gfc-tbl"><tr><th>Channel</th>' + (S.mode === "want" ? "<th>List at</th>" : "") + "<th>Fees</th><th>Fee %</th><th>You keep</th>" + (paid > 0 ? "<th>Profit</th>" : "") + "</tr>" +
      rows.map((r, i) => '<tr data-pick="' + r.c.k + '" class="' + (i ? "" : "best") + (r === sel ? " sel" : "") + '"><td><span class="nm">' + esc(r.c.name) + "</span>" + (i ? "" : '<span class="tag">Best</span>') + '<span class="nt">' + (r.c.opt ? "<b>" + esc(r.c.opt) + ".</b> " : "") + esc(r.c.note) + '</span><span class="meter"><i style="width:' + Math.max(2, (S.mode === "sell" ? r.net / maxV : best.P / r.P) * 100).toFixed(1) + '%"></i></span></td>' +
        (S.mode === "want" ? '<td class="keep">' + m0(r.P) + '<br><span class="diff">' + vs(r) + "</span></td>" : "") +
        "<td>" + m2(r.fee) + "</td><td>" + r.fpct.toFixed(1) + '%</td><td><span class="keep' + (r.net < 0 ? " neg" : "") + '">' + m0(r.net) + "</span>" + (S.mode === "sell" ? '<br><span class="diff">' + vs(r) + "</span>" : "") + "</td>" +
        (paid > 0 ? '<td class="' + (r.profit < 0 ? "neg" : "pos") + '" style="font-weight:700">' + m0(r.profit) + "</td>" : "") + "</tr>").join("") + "</table>";
    h += '<div class="gfc-cards">' + rows.map((r, i) => '<div data-pick="' + r.c.k + '" class="gfc-card' + (i ? "" : " best") + (r === sel ? " sel" : "") + '"><div class="t"><span class="nm">' + esc(r.c.name) + (i ? "" : ' <span class="tag" style="font-size:10.5px;background:#0A2148;color:#fff;border-radius:999px;padding:2px 7px">Best</span>') + "</span>" +
      '<span class="keep' + (r.net < 0 ? " neg" : "") + '">' + (S.mode === "want" ? m0(r.P) : m0(r.net)) + "</span></div>" +
      '<div class="meta">' + (S.mode === "want" ? "<span>List at \u00b7 keep " + m0(r.net) + "</span>" : "<span>You keep</span>") + "<span>Fees " + m0(r.fee) + " (" + r.fpct.toFixed(1) + "%)</span>" +
      (r.profit !== null ? '<span class="' + (r.profit < 0 ? "neg" : "pos") + '">Profit ' + m0(r.profit) + "</span>" : "") + (i ? "<span>" + vs(r) + "</span>" : "") + "</div>" +
      '<div class="meta"><span>' + (r.c.opt ? "<b>" + esc(r.c.opt) + ".</b> " : "") + esc(r.c.note) + "</span></div></div>").join("") + "</div>";
    o.innerHTML = h;
  }

  // ---------- events ----------
  root.querySelectorAll("input[data-k]").forEach(e => {
    e.addEventListener("input", () => { S[e.dataset.k] = e.value.replace(/[^0-9.]/g, ""); draw(); });
    e.addEventListener("blur", () => { if (!e.closest(".pct")) e.value = comma(S[e.dataset.k]); });
    e.addEventListener("focus", () => { e.value = S[e.dataset.k] || ""; });
  });
  root.querySelectorAll(".gfc-mode button").forEach(b => b.onclick = () => { S.mode = b.dataset.m; draw(); });
  const ws = q("#gfc_w");
  const setBox = (k, v) => { S[k] = v === "" || v == null ? "" : String(Math.round(v)); const e = q("#gfc_" + k); if (e) e.value = comma(S[k]); };
  const wi = d => { const e = q("#gfc_wi"); if (!e) return; e.innerHTML = d; };
  function openLink(stock) {
    const a = q("#gfc_open"); if (!a) return;
    if (!stock) { a.hidden = true; return; }
    a.hidden = false; a.href = "/portal/watch/" + encodeURIComponent(stock);
    a.textContent = "Open " + stock + " \u2192 purchase details";
  }
  function pick(stock, fromUser) {
    const w = W.find(x => x.stock === stock);
    openLink(w ? stock : "");
    if (!w) { wi(""); return; }
    if (fromUser && w.cost !== "" && w.cost != null) { setBox("paid", w.cost); setBox("want", w.cost * 1.05); }
    wi("Looking up sold prices\u2026"); draw();
    if (!opts.watchInfo) { wi(""); return; }
    Promise.resolve().then(() => opts.watchInfo(stock)).then(d => {
      if (S.stock !== stock || !d) return;
      if (fromUser && d.cost !== "" && d.cost != null && !(w.cost > 0)) { setBox("paid", d.cost); setBox("want", d.cost * 1.05); }
      if (d.exit > 0) {
        if (fromUser) setBox("price", d.exit);
        wi("Sale price is the <b>" + m0(d.exit) + "</b> sold-data exit (Grailzee, last 60 days: " + d.sales + " sales, " + esc(String(d.liq || "").toLowerCase()) + "). Keep target is what you paid + 5%.");
      } else wi("No sold data for this reference yet, so type the sale price. Keep target is what you paid + 5%.");
      draw();
    }).catch(() => wi(""));
  }
  const oa = q("#gfc_open");
  if (oa) oa.onclick = e => { if (!opts.openWatch || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); opts.openWatch(S.stock); };
  if (ws) ws.onchange = () => { S.stock = ws.value; pick(ws.value, true); };
  if (ws && S.stock) pick(S.stock, false);
  q("#gfc_clear").onclick = () => { ["price", "want", "shipC", "misc", "paid", "tax", "ad", "stock"].forEach(k => S[k] = ""); S.shipM = "75";
    root.querySelectorAll("input[data-k]").forEach(e => e.value = comma(S[e.dataset.k])); if (ws) ws.value = ""; wi(""); openLink(""); draw(); };

  const out = q("#gfc_out");
  out.addEventListener("change", e => {
    const el = e.target;
    if (el.dataset.h) S.hero = el.value;
    else if (el.dataset.fo) S.fo[el.dataset.fo] = el.value;
    else if (el.dataset.fc) S.fc[el.dataset.fc] = el.value.replace(/[^0-9.]/g, "");
    else return;
    draw();
  });
  out.addEventListener("click", e => {
    const r = e.target.closest("[data-pick]"); if (!r || e.target.closest("select,input")) return;
    S.hero = r.dataset.pick; draw(); const hb = q(".gfc-hero"); if (hb && hb.getBoundingClientRect().top < 0) hb.scrollIntoView({behavior: "smooth", block: "start"});
  });

  drawRates(); draw();
  if (opts.rates) Promise.resolve().then(opts.rates).then(d => {
    if (!d || !d.plat || !d.plat.length) return;
    RATES = {plat: d.plat, pay: d.pay || []}; SRC = "live"; LS("gfcalc_rates", RATES); drawRates(); draw();
  }).catch(() => {});
};
