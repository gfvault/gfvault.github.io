/* Founders portal add-on: send the buyer form (link, text, email, QR) and pull submitted details into a sale. */
(() => {
  const BASE = "https://gfvaultco.com/buyer", view = document.querySelector("#view");
  if (!view) return;
  let cache = null, at = 0;
  const forms = () => (cache && Date.now() - at < 30000) ? cache : (at = Date.now(), cache = call("leadsData").then(d => d.leads.filter(x => x.notes.indexOf("GF VAULT BUYER FORM") === 0).map(x => {
    const o = {when: x.when};
    x.notes.split("\n").slice(1).forEach(l => { const i = l.indexOf(": "); if (i > 0) o[l.slice(0, i)] = l.slice(i + 2); });
    o.stocks = (o.Watches || "").split(", ");
    return o;
  })).catch(e => { cache = null; throw e; }));
  const title = w => [w.brand, w.model].join(" ");
  /* In-stock watches on the site get their photo and specs from the public feed; anything else carries its title and photo in the link.
     Serials ride after the # so they are never sent to a server. */
  const onFeed = w => w.status === "In Stock" && w.onsite !== false;
  const link = ws => {
    if (!ws.length) return BASE;
    const list = f => encodeURIComponent(ws.map(f).join("|"));
    let u = BASE + "?w=" + ws.map(w => w.stock).join(",");
    const h = [];
    if (ws.some(w => w.serial)) h.push("sn=" + list(w => w.serial || ""));
    if (ws.some(w => !onFeed(w))) h.push("n=" + list(w => onFeed(w) ? "" : title(w)), "p=" + list(w => onFeed(w) ? "" : (w.photo_list || [])[0] || ""));
    return u + (h.length ? "#" + h.join("&") : "");
  };
  const chosen = new Set();   // kept outside the box so a background refresh of the screen never loses the ticks
  const el = html => { const d = document.createElement("div"); d.innerHTML = html; return d.firstChild; };

  function sendBox(picked) {
    const all = ((D && D.watches) || []).filter(w => w.status !== "Returned" && w.status !== "Refunded");
    const box = el('<div class="sheetbox bf" style="margin-bottom:14px"><b>Buyer details form</b><p class="muted">Send it to a buyer. Their answers land in Leads and your GF Vault inbox.</p></div>');
    if (!picked) {
      const list = el('<div style="max-height:330px;overflow-y:auto;border:1px solid var(--silver);border-radius:10px;margin:6px 0 4px"></div>');
      const count = el('<div class="muted" style="font-size:13px"></div>');
      const sel = () => all.filter(w => chosen.has(w.stock));
      const tally = () => { count.textContent = sel().length ? sel().length + " selected: " + sel().map(w => w.stock).join(", ") : "None selected"; };
      all.slice().sort((a, b) => (b.status === "In Stock") - (a.status === "In Stock")).slice(0, 40).forEach(w => {
        const r = el('<label style="display:flex;align-items:center;gap:10px;padding:8px 10px;margin:0;border-bottom:1px solid var(--ice);cursor:pointer"><input type="checkbox" style="width:22px;height:22px;flex:0 0 auto;margin:0;accent-color:var(--navy)"><img alt="" loading="lazy" style="width:46px;height:46px;border-radius:8px;object-fit:cover;background:var(--ice);flex:0 0 auto"><span style="min-width:0"><b style="display:block;font-size:14px"></b><small class="muted"></small></span></label>');
        const [box1, img, txt] = r.children, ph = (w.photo_list || [])[0];
        if (ph) img.src = ph; else img.style.visibility = "hidden";
        txt.children[0].textContent = w.stock + " · " + title(w);
        txt.children[1].textContent = w.status || "";
        box1.checked = chosen.has(w.stock);
        box1.onchange = () => { box1.checked ? chosen.add(w.stock) : chosen.delete(w.stock); tally(); set(sel()); };
        list.append(r);
      });
      tally();
      box.append(el('<div style="font-weight:700;font-size:14px">Tap the watch or watches they are buying (none = they type it in)</div>'), list, count);
      picked = sel();
    }
    const row = el('<div class="ibb" style="flex-wrap:wrap"><button type="button" class="btn">Copy link</button><a class="btn ghost">Text</a><a class="btn ghost">Email</a><button type="button" class="btn ghost">QR code</button></div>');
    const [copy, sms, mail, qrb] = row.children, qr = el('<div style="text-align:center;margin-top:10px"></div>');
    let url = "";
    function set(ws) {
      url = link(ws); qr.innerHTML = "";
      const msg = "Here's the GF Vault form for your invoice and shipping details: " + url;
      sms.href = "sms:?&body=" + encodeURIComponent(msg);
      mail.href = "mailto:?subject=" + encodeURIComponent("Your invoice details - GF Vault") + "&body=" + encodeURIComponent(msg + "\n\nThank you,\nGF Vault");
    }
    copy.onclick = () => navigator.clipboard.writeText(url).then(() => toast("Link copied"), () => prompt("Copy this link", url));
    qrb.onclick = async () => {
      if (!window.qrcode) await new Promise((ok, no) => { const s = document.createElement("script"); s.src = "/assets/qrcode.js"; s.onload = ok; s.onerror = no; document.head.append(s); });
      const q = qrcode(0, "M"); q.addData(url); q.make();
      qr.innerHTML = '<img alt="QR code for the buyer form" style="width:240px;max-width:100%;image-rendering:pixelated" src="' + q.createDataURL(8, 32) + '"><div class="muted">Have them scan it, or hold to save the picture.</div>';
    };
    box.append(row, qr); set(picked || []);
    return box;
  }

  /* put a matching form's answers into the fields on screen; the sale form then saves the normal way */
  function fill(scope, pairs) {
    let last;
    pairs.forEach(([n, v]) => { const i = scope.querySelector('[name="' + n + '"]'); if (i) { i.value = v || ""; last = i; } });
    if (last) ["input", "change"].forEach(t => last.dispatchEvent(new Event(t, {bubbles: true})));
  }
  function offer(host, stock, label, apply) {
    forms().then(list => {
      if (!host.isConnected) return;
      const hit = list.filter(x => x.stocks.includes(stock)), use = hit.length ? hit : list.slice(0, 5);
      use.forEach(x => {
        const b = el('<button type="button" class="btn ghost" style="margin:8px 0 0"></button>');
        b.textContent = label + " from " + x["Full name"] + "'s form (" + x.when + ")" + (hit.length ? "" : " · other watch");
        b.onclick = () => { apply(x); toast("Filled from their form. Check it over and save."); };
        host.append(b);
      });
    }).catch(() => {});
  }

  function enhance() {
    const stock = CURW && CURW.stock;
    const name = view.querySelector('input[name="buyer"]');
    if (name && stock) {
      const box = name.closest(".sheetbox");
      if (box && !box.dataset.bf) {
        box.dataset.bf = 1;
        const form = box.closest("form");
        offer(box, stock, "Fill buyer", x => fill(form, [["buyer", x["Full name"]], ["b_email", x.Email], ["b_phone", x.Phone], ["b_street", x.Street], ["b_street2", x.Unit], ["b_city", x.City], ["b_state", x.State], ["b_zip", x.ZIP]]));
        const wrap = el('<details style="margin-top:10px"><summary style="cursor:pointer;font-weight:600;color:var(--atl)">Send them the buyer form</summary></details>');
        wrap.append(sendBox([CURW])); box.append(wrap);
      }
    }
    const same = view.querySelector('#ivbox input[name="iv_same"]');
    if (same && stock) {
      const box = same.closest(".sheetbox");
      if (!box.dataset.bf) {
        box.dataset.bf = 1;
        const host = el("<div></div>"); box.querySelector("#ivsave").before(host);
        offer(host, stock, "Fill Ship to and payment", x => {
          if (x["FedEx street"]) {
            same.checked = false; same.dispatchEvent(new Event("change"));
            fill(box, [["s_street", "FedEx Office Print & Ship Center (hold for pickup)"], ["s_street2", x["FedEx street"]], ["s_city", x["FedEx city"]], ["s_state", x["FedEx state"]], ["s_zip", x["FedEx ZIP"]]]);
          }
          fill(box, [["iv_pay", (x.Payment || "").toLowerCase()]]);
        });
      }
    }
    if (VIEW === "leads" && view.querySelector(".subtabs") && !view.querySelector(".bf")) view.prepend(sendBox());
  }
  new MutationObserver(enhance).observe(view, {childList: true, subtree: true});
  enhance();
})();
