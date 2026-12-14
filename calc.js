// Founders net calculator: what each sales channel leaves you. Loaded only when the Founders view opens it. Rates checked Dec 2, 2026; every rate is editable on screen.
window.GFCalc = function (root) {
  if (root.dataset.on) return; root.dataset.on = "1";
  const FEE0 = {ebay1: 15, ebay2: 6.5, ebay3: 3, ebayOrder: 0.4, c24p: 6.95, c24d: 5, gz: 49, fb: 10, fbmin: 0.8, pp: 3.49, ppfix: 0.49};
  const FEE = Object.assign({}, FEE0), IN = {price: "", shipC: "", shipM: "", misc: "", paid: "", tax: "", ad: ""};
  const esc = s => String(s).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
  const m2 = n => (n < 0 ? "-" : "") + "$" + Math.abs(n).toLocaleString("en-US", {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const inp = (id, lab, ph, pre) => '<div><label for="' + (pre || "") + id + '">' + lab + '</label><input id="' + (pre || "") + id + '" inputmode="decimal" type="number" step="any" min="0" placeholder="' + ph + '" value="' + esc(pre ? FEE[id] : IN[id]) + '"></div>';
  const rate = (id, lab) => inp(id, lab, "", "r_");
  root.innerHTML = '<div class="nc"><h2>Net calculator</h2><p class="nm">Enter the sale price and your costs to see what you keep on each channel, best first.</p>' +
    '<div class="g2">' + inp("price", "Sale price ($)", "0") + inp("shipC", "Shipping charged to buyer ($)", "0") + '</div>' +
    '<div class="g2">' + inp("shipM", "Your shipping cost, FedEx insured ($)", "0") + inp("misc", "Misc ($)", "packaging, wire fee") + '</div>' +
    '<div class="g2">' + inp("paid", "What you paid, for profit (optional)", "0") + inp("tax", "Buyer sales tax % (optional)", "0") + '</div>' +
    '<details><summary>Fee rates (tap to edit)</summary><p class="nm">Checked Dec 2, 2026 from each site\'s published fee page. Change a rate here if a site changes it.</p>' +
    '<div class="g2">' + rate("ebay1", "eBay % up to $1,000") + rate("ebay2", "eBay % from $1,000 to $7,500") + '</div>' +
    '<div class="g2">' + rate("ebay3", "eBay % above $7,500") + rate("ebayOrder", "eBay per-order fee ($)") + '</div>' +
    '<div class="g2">' + inp("ad", "eBay promoted listing % (optional)", "0") + rate("c24p", "Chrono24 private-seller %") + '</div>' +
    '<div class="g2">' + rate("c24d", "Chrono24 dealer %") + rate("gz", "Grailzee flat fee ($)") + '</div>' +
    '<div class="g2">' + rate("fb", "Facebook shipped %") + rate("fbmin", "Facebook minimum ($)") + '</div>' +
    '<div class="g2">' + rate("pp", "PayPal %") + rate("ppfix", "PayPal fixed fee ($)") + '</div>' +
    '<button type="button" class="nb" id="nc_reset">Reset rates</button></details><div id="nc_out"></div></div>';
  const q = s => root.querySelector(s);
  function calc() {
    const n = k => { const x = parseFloat(IN[k]); return isNaN(x) ? 0 : x; }, r = k => { const x = parseFloat(FEE[k]); return isNaN(x) ? 0 : x; };
    const P = n("price"), S = n("shipC"), SM = n("shipM"), M = n("misc"), paid = n("paid"), G = P + S, T = G * n("tax") / 100, ad = n("ad") / 100;
    const eb = B => B <= 0 ? 0 : Math.min(B, 1000) * r("ebay1") / 100 + Math.max(0, Math.min(B, 7500) - 1000) * r("ebay2") / 100 + Math.max(0, B - 7500) * r("ebay3") / 100 + (B > 10 ? r("ebayOrder") : 0.3);
    const rows = [
      {n: "eBay", note: "Fee is charged on price + shipping + sales tax. Tiered: the top rate on the first $1,000, lower above.", gross: G, fee: eb(G + T) + G * ad},
      {n: "Chrono24, private-seller rate", note: "Charged on price + shipping. Escrow included, no listing fee.", gross: G, fee: G * r("c24p") / 100},
      {n: "Chrono24, dealer rate", note: "Your own dealer percentage (edit under Fee rates). Monthly subscription not included.", gross: G, fee: G * r("c24d") / 100},
      {n: "Grailzee", note: "Flat fee only if it sells. The buyer pays a separate 5% and the shipping from the authenticator. Final sale. You pay to ship it to the authenticator.", gross: P, fee: P > 0 ? r("gz") : 0},
      {n: "Facebook Marketplace, shipped", note: "Fee on price + shipping + sales tax, with a minimum. Local meet-ups are free.", gross: G, fee: G > 0 ? Math.max(r("fbmin"), (G + T) * r("fb") / 100) : 0},
      {n: "Reddit, forums, Instagram: PayPal Goods & Services", note: "PayPal's fee is on the total received, including shipping. Many sellers pass it to the buyer, which makes it the same as Zelle.", gross: G, fee: G > 0 ? G * r("pp") / 100 + r("ppfix") : 0},
      {n: "Reddit, forums, Instagram: Zelle or wire", note: "No fee. Bank wire fees, if any, go in Misc.", gross: G, fee: 0}
    ];
    rows.forEach(x => { x.net = x.gross - x.fee - (P > 0 ? SM + M : 0); x.profit = paid > 0 ? x.net - paid : null; });
    rows.sort((a, b) => b.net - a.net);
    return {rows: rows, P: P, cost: SM + M, paid: paid};
  }
  function draw() {
    ["price", "shipC", "shipM", "misc", "paid", "tax", "ad"].forEach(k => { IN[k] = q("#" + k).value; });
    Object.keys(FEE0).forEach(k => { FEE[k] = q("#r_" + k).value; });
    const c = calc(), o = q("#nc_out");
    if (!(c.P > 0)) { o.innerHTML = '<p class="nm" style="margin-top:14px">Enter a sale price to compare channels.</p>'; return; }
    o.innerHTML = '<div class="nchips"><span>Sale ' + m2(c.P) + '</span>' + (c.cost > 0 ? '<span>Your costs ' + m2(c.cost) + '</span>' : '') + (c.paid > 0 ? '<span>Paid ' + m2(c.paid) + '</span>' : '') + '</div>' +
      c.rows.map((x, i) => '<div class="ncard' + (i === 0 ? " best" : "") + '"><div class="ncl"><b>' + esc(x.n) + (i === 0 ? ' <em>Best</em>' : '') + '</b><span>Fees ' + m2(x.fee) + (x.gross > 0 ? " (" + (x.fee / x.gross * 100).toFixed(1) + "%)" : "") + '</span><span>' + esc(x.note) + '</span></div>' +
        '<div class="ncr"><b class="' + (x.net < 0 ? "neg" : "") + '">' + m2(x.net) + '</b><span>you keep</span>' + (x.profit === null ? "" : '<span>profit <i class="' + (x.profit < 0 ? "neg" : "") + '">' + m2(x.profit) + '</i></span>') + '</div></div>').join("");
  }
  root.querySelectorAll("input").forEach(e => e.addEventListener("input", draw));
  q("#nc_reset").onclick = () => { Object.keys(FEE0).forEach(k => { FEE[k] = FEE0[k]; q("#r_" + k).value = FEE0[k]; }); draw(); };
  draw();
};
