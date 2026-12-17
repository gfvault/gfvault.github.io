// GF Vault site: every page has its own address (/inventory, /about, /watch/...), served by one page, inventory from data/inventory.json (built from the sheet by scripts/site_inventory.py), inquiries by email.
const EMAIL = "gfvaultco@gmail.com", IG = "https://instagram.com/gfvault";
// Live inventory: the dealer portal's public feed (Apps Script web app, ?feed=1). Fallback: data/inventory.json.
const PORTAL_URL = "/portal";   // the founders screen is a static page on this site (instant); it fetches its data from the Apps Script web app
const FEED_URL = "https://script.google.com/macros/s/AKfycbyXfGhkw1ClKhTPCar8ZsOjcPztJA4rVSXvnFUQ8IM5S0x6xQpGHIVui6Ykbf-GOIoa/exec";
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]));
let WATCHES = [], SOLD = [], brandFilter = "All", query = "";

const VIEWS = ["home", "inventory", "sold", "sell", "review", "about", "contact", "founders", "terms", "privacy", "faq", "unsubscribe"];
let REVIEWS_LIVE = false, FEED_READY = false;   // the home reviews section only appears once reviews are switched on in the founders portal; the /review page is always open
const setModal = open => { $("#modal").hidden = !open; document.body.classList.toggle("lock", open); if (!open) document.querySelectorAll(".lightbox").forEach(l => l.remove()); };
function zoom(srcs, start) {
  if (!Array.isArray(srcs)) srcs = [srcs]; start = start || 0;
  const d = document.createElement("div"); d.className = "lightbox"; const n = srcs.length;
  d.innerHTML = `<div class="lbtrack">${srcs.map(u => `<div class="lbslide"><img src="${esc(u)}" alt="" draggable="false"></div>`).join("")}</div><button class="lbx" aria-label="Close">&times;</button>` +
    (n > 1 ? `<button class="lbnav prev" aria-label="Previous photo">&#8249;</button><button class="lbnav next" aria-label="Next photo">&#8250;</button><span class="lbcount" aria-hidden="true">${start + 1} / ${n}</span>` : "");
  const t = d.querySelector(".lbtrack"), c = d.querySelector(".lbcount");
  const idx = () => Math.round(t.scrollLeft / t.clientWidth);
  const go = i => { i = Math.max(0, Math.min(n - 1, i)); t.scrollTo({ left: i * t.clientWidth, behavior: "smooth" }); };
  d.onclick = e => { if (e.target.closest(".lbx")) return d.remove(); if (e.target.closest(".prev")) return go(idx() - 1); if (e.target.closest(".next")) return go(idx() + 1); if (!e.target.closest("img")) d.remove(); };
  t.addEventListener("scroll", () => { if (c) c.textContent = (idx() + 1) + " / " + n; }, { passive: true });
  d._go = go; d._idx = idx;
  document.body.appendChild(d); t.scrollLeft = start * t.clientWidth;
}
const seg = () => location.pathname.replace(/^\/+|\/+$/g, "").split("/");
const slug = w => (title(w) + " " + (w.stock || "")).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
let WPUSH = false, PREVW = "";   // closing a watch goes back to the same scroll spot in the list
function go(path, replace) { if (location.pathname + location.search !== path) history[replace ? "replaceState" : "pushState"](null, "", path); route(); }
function closeWatch() { if (seg()[0] !== "watch") return setModal(false); if (WPUSH) { WPUSH = false; history.back(); } else go("/inventory", true); }
function route() {
  const h = location.hash.slice(1);   // old #links (and emailed links) still work: #about becomes /about
  if (h) { const [n, q] = h.split("?"); if (VIEWS.includes(n)) history.replaceState(null, "", (n === "home" ? "/" : "/" + n) + (q ? "?" + q : "")); }
  let name = seg()[0] || "home";
  if (name === "watch") {
    const id = seg()[1] || "", all = WATCHES.concat(SOLD.map(s => Object.assign({}, s, {wasSold: true}))), w = all.find(x => slug(x) === id);
    if (!w) { if (WATCHES.length || SOLD.length) go("/inventory", true); return; }   // still loading: show() calls route() again
    const base = w.wasSold ? "sold" : "inventory"; PREVW = base;
    document.querySelectorAll(".view").forEach(v => v.hidden = v.dataset.view !== base);
    document.querySelectorAll("nav a").forEach(a => a.classList.toggle("on", a.getAttribute("href") === "/" + base));
    document.title = title(w) + " · GF Vault"; canon("/watch/" + id);
    if ($("#modal").hidden || $("#modal").dataset.w !== id) openWatch(w, true);
    return;
  }
  if (name === "founders") { location.replace(PORTAL_URL); return; }   // the founders portal is its own page now, never shown inside the public site
  if (!VIEWS.includes(name)) name = "home";
  document.querySelectorAll(".view").forEach(v => v.hidden = v.dataset.view !== name);
  const nt = $("#notify"); if (nt) nt.hidden = name === "founders" || name === "unsubscribe";
  if (name === "unsubscribe") unsub();
  document.querySelectorAll("nav a").forEach(a => a.classList.toggle("on", a.getAttribute("href") === (name === "home" ? "/" : "/" + name)));
  canon(name === "home" ? "/" : "/" + name);
  document.title = (name === "home" ? "" : {inventory: "Inventory", sold: "Sold", sell: "Inquire", review: "Leave a review", about: "About", contact: "Contact", founders: "Founders", faq: "FAQ", terms: "Terms of Service", privacy: "Privacy Policy", unsubscribe: "Unsubscribe"}[name] + " · ") + "GF Vault · Luxury Watch Company";
  const keep = PREVW && PREVW === name; PREVW = "";
  setModal(false); closeMenu(); if (!keep) scrollTo(0, 0);
}
function closeMenu() { $(".top").classList.remove("open"); $(".menu").setAttribute("aria-expanded", "false"); }
$(".menu").addEventListener("click", () => $(".menu").setAttribute("aria-expanded", $(".top").classList.toggle("open")));
function canon(p) { const l = document.querySelector('link[rel="canonical"]'); if (l) l.href = "https://gfvaultco.com" + p; }
window.addEventListener("popstate", route);
window.addEventListener("hashchange", route);
document.addEventListener("click", e => {   // internal links change the address without reloading the page
  if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest("a[href]"); if (!a || a.target || a.hasAttribute("download")) return;
  const u = new URL(a.href, location.href); if (u.origin !== location.origin) return;
  const s0 = u.pathname.replace(/^\/+/, "").split("/")[0] || "home"; if (!VIEWS.includes(s0) && s0 !== "watch") return;
  e.preventDefault(); go(u.pathname + u.search);
});
document.addEventListener("click", e => {
  const i = e.target.closest("[data-intent]");
  if (i) { $("#sellform").elements.intent.value = i.dataset.intent; syncForm(); }
  if (e.target.closest("nav a")) closeMenu();
  const t = e.target.closest("[data-brand]");
  if (t) {
    const b = t.dataset.brand;
    brandFilter = b; query = $("#search").value = ""; filters(); render(); go("/inventory");   // out of stock shows a "none available" note there
  }
  if (e.target.closest("[data-allbrands]")) { brandFilter = "All"; filters(); render(); }
});

const title = w => [w.brand, w.model].filter(Boolean).join(" ");
const specs = w => [w.ref, w.year, w.dial && w.dial + " dial", w.condition, w.set].filter(Boolean).join(" · ");
const price = w => w.price ? "$" + Number(w.price).toLocaleString() : "Inquire";
const thumb = (u, n) => String(u).replace(/=w\d+$/, "=w" + n);
// sharp on retina screens: the browser picks the 1200 / 2400px file only when the card and screen need it
const set = u => `srcset="${esc(thumb(u, 800))} 800w, ${esc(thumb(u, 1200))} 1200w, ${esc(thumb(u, 2400))} 2400w" sizes="(max-width:640px) 50vw, 300px"`;
const photo = (w, i = 0, hover = false) => w.photos && w.photos[i]
  ? `<img src="${esc(thumb(w.photos[i], 800))}" ${set(w.photos[i])} alt="${esc(title(w))}" loading="lazy" decoding="async">`
    + (hover && w.photos[i + 1] ? `<img class="alt" src="${esc(thumb(w.photos[i + 1], 800))}" ${set(w.photos[i + 1])} alt="" loading="lazy" decoding="async" aria-hidden="true">` : "")
  : `<div class="soon"><img class="badge" src="assets/badge.webp?v=3" alt=""><span>Image coming soon</span></div>`;

const card = w => `
    <article class="card" data-i="${WATCHES.indexOf(w)}" tabindex="0">
      <div class="ph">${photo(w, 0, !w.coming)}${w.coming ? `<span class="soldtag comingtag">Coming soon</span>` : ""}</div>
      <div class="info">
        <span class="brandname">${esc(w.brand)}</span>
        <span class="model">${esc(w.model)}</span>
        <span class="specs">${esc(specs(w))}</span>
        <span class="price">${price(w)}<small>Details &rsaquo;</small></span>
      </div>
    </article>`;
const soldCard = w => `
    <article class="card sold" data-s="${SOLD.indexOf(w)}" tabindex="0">
      <div class="ph">${photo(w, 0, true)}<span class="soldtag">Sold</span></div>
      <div class="info">
        <span class="brandname">${esc(w.brand)}</span>
        <span class="model">${esc(w.model)}</span>
        <span class="specs">${esc(specs(w))}</span>
        <span class="price">${w.sold ? "Sold " + esc(new Date(w.sold + "-15T12:00:00").toLocaleDateString(undefined, {month: "long", year: "numeric"})) : "Sold"}<small>Details &rsaquo;</small></span>
      </div>
    </article>`;
const none = `<div class="empty"><h3>New pieces are on the way</h3><p>Follow <a href="${IG}" target="_blank" rel="noopener">@gfvault</a> for new arrivals, or tell us what you're looking for.</p><a class="btn navy" href="/sell" data-intent="Find a specific watch">Request a watch</a></div>`;

// Default: Brand A-Z (then model). Watches without photos sit at the bottom, except in the two newest sorts, which are exact.
let sortMode = "brand";
function sortWatches() {
  const has = w => (w.photos && w.photos.length) ? 1 : 0, pr = w => w.price || -1;
  const cmp = {
    brand: (a, b) => String(a.brand).localeCompare(String(b.brand)) || String(a.model).localeCompare(String(b.model)),
    high: (a, b) => pr(b) - pr(a) || String(a.brand).localeCompare(String(b.brand)),
    low: (a, b) => (pr(a) < 0) - (pr(b) < 0) || pr(a) - pr(b) || String(a.brand).localeCompare(String(b.brand)),
    new: (a, b) => String(b.stock).localeCompare(String(a.stock)),   // stock numbers are assigned in the order added
    year: (a, b) => (Number(b.year) || 0) - (Number(a.year) || 0) || String(b.stock).localeCompare(String(a.stock)),
  }[sortMode];
  const exact = sortMode === "new" || sortMode === "year";
  WATCHES.sort((a, b) => (exact ? 0 : has(b) - has(a)) || cmp(a, b));
}
$("#sort").addEventListener("change", e => { sortMode = e.target.value; sortWatches(); render(); });

function render() {
  // every typed word must appear somewhere; punctuation is ignored so "21030" finds 210.30...
  const norm = s => String(s).toLowerCase().replace(/[^a-z0-9 ]/g, "");
  const words = norm(query).split(" ").filter(Boolean);
  const list = WATCHES.filter(w => (brandFilter === "All" || w.brand === brandFilter) &&
    words.every(t => norm([w.brand, w.model, w.ref, w.year, w.dial && w.dial + " dial", w.set].filter(Boolean).join(" ")).includes(t)));
  const noMatch = `<div class="empty"><h3>No matches in stock</h3><p>Try another search, or tell us what you're looking for.</p><a class="btn navy" href="/sell" data-intent="Find a specific watch">Request a watch</a></div>`;
  const brandNone = brandFilter !== "All" && !WATCHES.some(w => w.brand === brandFilter);
  const noBrand = `<div class="empty"><h3>No ${esc(brandFilter)} available at the moment</h3><p>Check back soon, or tell us what you're looking for and we'll help source it.</p><a class="btn navy" href="/sell" data-intent="Find a specific watch">Request a watch</a> <a class="more" href="/inventory" data-allbrands>View all inventory &rarr;</a></div>`;
  $("#grid").innerHTML = list.length ? list.map(card).join("") : WATCHES.length ? (brandNone ? noBrand : noMatch) : none;
  // photographed watches lead the homepage
  const feat = WATCHES.filter(w => !w.coming).sort((a, b) => !!(b.photos || []).length - !!(a.photos || []).length).slice(0, 4);
  const ask = `<a class="askcard" href="/sell" data-intent="Find a specific watch"><b>Not seeing it?</b><span>Tell us what you want and we'll help source it.</span><em>Request a watch &rarr;</em></a>`;
  $("#featured").innerHTML = feat.length ? feat.map(card).join("") + (feat.length < 4 ? ask : "") : none;
}

function renderSold() {
  $("#soldgrid").innerHTML = SOLD.length ? SOLD.map(soldCard).join("") : `<p class="empty">No sold watches to show yet.</p>`;
  $("#homesold").hidden = !SOLD.length;
  $("#homesoldgrid").innerHTML = SOLD.slice(0, 4).map(soldCard).join("");
}

function filters() {
  const brands = ["All", ...new Set(WATCHES.map(w => w.brand).filter(Boolean))];
  $("#filters").innerHTML = brands.length > 2 ? brands.map(b => `<button class="${b === brandFilter ? "on" : ""}" data-b="${esc(b)}">${esc(b)}</button>`).join("") : "";
}
$("#search").addEventListener("input", e => { query = e.target.value; render(); });
$("#searchform").addEventListener("submit", e => { e.preventDefault(); $("#search").blur(); });
$("#filters").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { brandFilter = b.dataset.b; filters(); render(); } });

// Phone swipe gallery: match the frame to the photo on screen, so tall and wide shots both fill it with no bars.
function fitGallery() {
  const g = $("#modal-body .gallery"); if (!g) return;
  const s = g.children[Math.round(g.scrollLeft / Math.max(1, g.clientWidth))];
  g.style.height = matchMedia("(max-width:760px)").matches && s && s.offsetHeight ? s.offsetHeight + "px" : "";
}
addEventListener("resize", fitGallery, {passive: true});

function openWatch(w, fromRoute) {
  const pics = w.photos && w.photos.length ? w.photos.map((p, k) => `<img src="${esc(thumb(p, 1200))}" srcset="${esc(thumb(p, 1200))} 1200w, ${esc(thumb(p, 2400))} 2400w" sizes="(max-width:900px) 100vw, 700px" data-full="${esc(thumb(p, 4096))}" alt="${esc(title(w))}" decoding="async"${k ? ' loading="lazy"' : ' fetchpriority="high"'}>`).join("") : `<div class="soon big"><img class="badge" src="assets/badge.webp?v=3" alt=""><span>Image coming soon</span></div>`;
  const rows = [["Reference", w.ref], ["Year", w.year], ["Dial", w.dial], ["Condition", w.condition], ["Box & papers", w.set], ["Stock #", w.stock]]
    .filter(r => r[1]).map(r => `<tr><td>${r[0]}</td><td>${esc(r[1])}</td></tr>`).join("");
  const hl = w.coming ? [] : String(w.description || "").split(/\r?\n/).map(x => x.replace(/^[\s\-\u2022*]+/, "").trim()).filter(Boolean).slice(0, 16);
  const comingNote = w.coming ? `<p>This watch is on its way to us. Ask about it now and we'll follow up. Condition and what's included will be listed after it arrives and we've checked it.</p>` : "";
  $("#modal-body").innerHTML = `<div class="detail"><div class="gwrap"><div class="gallery">${pics}</div>${w.photos && w.photos.length > 1 ? `<span class="gcount" aria-hidden="true">1 / ${w.photos.length}</span>` : ""}</div><div class="dinfo">
    ${w.coming ? `<span class="comingnote">Coming soon</span>` : ""}<span class="brandname">${esc(w.brand)}</span><h2>${esc(w.model)}</h2>
    <div class="dprice"><small>${w.wasSold ? "Status" : "Price"}</small><b>${w.wasSold ? (w.sold ? "Sold " + esc(new Date(w.sold + "-15T12:00:00").toLocaleDateString(undefined, {month: "long", year: "numeric"})) : "Sold") : price(w)}</b></div>
    ${comingNote}<table>${rows}</table>${hl.length ? `<div class="hlbox"><h4>Highlights</h4><ul class="hl">${hl.map(x => { const m = x.match(/^([^:]{2,26}):\s+(.+)$/); return m ? `<li><b>${esc(m[1])}</b><span>${esc(m[2])}</span></li>` : `<li>${esc(x)}</li>`; }).join("")}</ul></div>` : ""}
    <div class="actions">${w.wasSold ? `<a class="cta" href="/sell" data-intent="Find a specific watch">Find me a similar watch</a>` : `<a class="cta" href="/sell" data-ask="${WATCHES.indexOf(w)}">Ask about this watch</a>`}<a class="cta ghost" href="${IG}" target="_blank" rel="noopener">DM @gfvault</a></div>
  </div></div>`;
  { const g = $("#modal-body .gallery"), c = $("#modal-body .gcount"), n = w.photos ? w.photos.length : 0;
    // Resize only after the swipe settles, then snap squarely onto one photo (resizing mid-swipe left iPhones stuck between two photos).
    let t = 0; const idx = () => Math.min(Math.max(n, 1) - 1, Math.round(g.scrollLeft / Math.max(1, g.clientWidth)));
    const settle = () => { clearTimeout(t); const x = idx() * g.clientWidth; if (Math.abs(g.scrollLeft - x) > 1) g.scrollTo({left: x, behavior: "smooth"}); fitGallery(); };
    if (g) { g.addEventListener("scroll", () => { if (c) c.textContent = (idx() + 1) + " / " + n; clearTimeout(t); t = setTimeout(settle, 140); }, {passive: true});
      if ("onscrollend" in window) g.addEventListener("scrollend", settle, {passive: true});
      g.addEventListener("load", fitGallery, true); } }
  setModal(true); $("#modal").dataset.w = slug(w);
  if (!fromRoute) { PREVW = seg()[0] || "home"; history.pushState(null, "", "/watch/" + slug(w)); WPUSH = true; document.title = title(w) + " · GF Vault"; canon("/watch/" + slug(w)); }
  fitGallery();
}
["#soldgrid", "#homesoldgrid"].forEach(id => {
  const open = c => { const s = c && SOLD[c.dataset.s]; if (s) openWatch(Object.assign({}, s, {wasSold: true})); };
  $(id).addEventListener("click", e => open(e.target.closest(".card.sold")));
  $(id).addEventListener("keydown", e => { if (e.key === "Enter") open(e.target.closest(".card.sold")); });
});
["#grid", "#featured"].forEach(id => {
$(id).addEventListener("click", e => { const c = e.target.closest(".card"); if (c) openWatch(WATCHES[c.dataset.i]); });
$(id).addEventListener("keydown", e => { const c = e.target.closest(".card"); if (c && e.key === "Enter") openWatch(WATCHES[c.dataset.i]); });
});
$("#modal").addEventListener("click", e => { const g = e.target.closest(".gallery img[data-full]"); if (g) { const all = [...g.closest(".gallery").querySelectorAll("img[data-full]")]; return zoom(all.map(i => i.dataset.full), all.indexOf(g)); } if (e.target.id === "modal" || e.target.closest(".x")) closeWatch(); });
document.addEventListener("keydown", e => { const l = document.querySelector(".lightbox"); if (e.key === "Escape") { l ? l.remove() : closeWatch(); } else if (l && l._go && (e.key === "ArrowRight" || e.key === "ArrowLeft")) l._go(l._idx() + (e.key === "ArrowRight" ? 1 : -1)); });

const formNote = $("#formstatus").textContent;
function resetFormNote() { $("#formstatus").className = "fine"; $("#formstatus").textContent = formNote; }
$("#sellform").addEventListener("input", () => { resetFormNote(); updateSend(); });

// the choice at the top of the form decides which fields show and which are required
const MAXPICS = 6;
const KEY = {"Sell my watch": "sell", "Trade my watch": "trade", "Find a specific watch": "find", "Ask about a watch in stock": "ask"};
const kind = () => KEY[$("#sellform").elements.intent.value] || "ask";
const selling = () => kind() === "sell" || kind() === "trade";
const LABEL = {
  price: {sell: "Asking price", trade: "Value you'd like (optional)", find: "Budget (optional)"},
  notes: {sell: "Condition and other details", trade: "Condition and other details", find: "Anything else we should know", ask: "Your question or message"}
};
const HINT = {sell: "Service history, scratches, timing, links, etc.", trade: "Service history, scratches, timing, links, etc.", find: "Dial color, size, timing, how flexible your budget is, etc.", ask: "Is it still available? Anything you want to know."};
// the "how it works" panel follows the selected choice
const HOW = {
  sell: ["How selling works", [["Send the details", "Brand, model, asking price, and photos if you have them."], ["Get an offer", "We reply with a cash offer, usually within a day."], ["Get paid", "Once we agree on a price, we arrange payment and shipping or an in-person handoff."]], "Pictures get you a faster, better offer: the watch face, sides, bracelet and clasp. Attach them in the form, or email gfvaultco@gmail.com or send them by Instagram DM."],
  trade: ["How trading works", [["Tell us the swap", "The watch you want from us, and the brand and model of yours."], ["Get a trade offer", "We value your watch and tell you the difference, usually within a day."], ["Make the trade", "Once we agree, we arrange shipping or an in-person handoff."]], "Pictures get you a faster, better trade offer: the watch face, sides, bracelet and clasp. Attach them in the form, or email gfvaultco@gmail.com or send them by Instagram DM."],
  find: ["How sourcing works", [["Describe it", "The brand and model you want, plus budget and timing if you have them."], ["We search", "We look for the right piece and reply with options, usually within a day."], ["Approve and buy", "Pick the one you like, and we arrange payment and shipping or a handoff."]], "The more detail you give (dial, size, year, budget), the faster we can find it."],
  ask: ["How buying works", [["Ask about the watch", "Tell us which one and what you'd like to know."], ["Get a reply", "We answer usually within a day, with more photos or details if you want them."], ["Buy it", "We arrange payment and shipping or an in-person handoff."]], "Prefer to talk? Email gfvaultco@gmail.com or send us an Instagram DM."]
};
function syncHow(k) {
  const h = HOW[k]; $("#howtitle").textContent = h[0];
  $("#howsteps").querySelectorAll("li").forEach((li, i) => { li.querySelector("h3").textContent = h[1][i][0]; li.querySelector("p").textContent = h[1][i][1]; });
  $("#howhint").textContent = h[2];
}
// Send stays locked until the required fields are filled in correctly
let sending = false;
const WHAT = {name: "your name", contact: "a valid email", brand: "the brand", model: "the model", price: "an asking price"};
function updateSend() {
  const f = $("#sellform"), missing = [];
  for (const n of Object.keys(WHAT)) { const el = f.elements[n]; if (el && !el.disabled && !el.validity.valid) missing.push(WHAT[n]); }
  f.querySelector("button[type=submit]").disabled = sending || missing.length > 0;
  $("#needs").textContent = missing.length ? "Still needed: " + missing.join(", ") + "." : "";
  return missing.length === 0;
}
function syncForm() {
  const f = $("#sellform"), k = kind();
  f.querySelectorAll("[data-show]").forEach(el => {
    const off = !el.dataset.show.split(" ").includes(k);
    el.hidden = off;
    el.querySelectorAll("input,select,textarea").forEach(x => { x.disabled = off; });   // hidden fields are not sent or validated
  });
  f.elements.price.required = k === "sell";
  $("#lblprice").textContent = LABEL.price[k] || "Asking price";
  $("#lblnotes").textContent = LABEL.notes[k];
  $("#lblbrand").textContent = k === "trade" ? "Your watch: brand" : "Brand";
  $("#lblmodel").textContent = k === "trade" ? "Your watch: model / reference" : "Model / reference";
  syncHow(k);
  updateSend();
  f.elements.notes.placeholder = HINT[k];
}
$("#sellform").addEventListener("change", e => { if (e.target.name === "intent") syncForm(); });
$("#sellform").addEventListener("reset", () => setTimeout(() => { syncForm(); $("#photonote").textContent = ""; }));
syncForm();
$("#photos").addEventListener("change", e => {
  const n = e.target.files.length;
  $("#photonote").textContent = !n ? "" : n > MAXPICS ? `Only the first ${MAXPICS} photos will be sent.` : `${n} photo${n > 1 ? "s" : ""} selected.`;
});
// shrink a photo in the browser so phone pictures upload fast
async function shrink(file) {
  try {
    const bmp = await createImageBitmap(file), k = Math.min(1, 1400 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.8);
  } catch { return null; }
}

$("#sellform").addEventListener("submit", async e => {
  e.preventDefault();
  const form = e.target, btn = form.querySelector("button[type=submit]"), status = $("#formstatus");
  if (!updateSend()) return;
  sending = true; btn.disabled = true; btn.classList.add("sending"); btn.textContent = "Sending\u2026"; status.className = "fine";
  try {
    const body = Object.fromEntries(new FormData(form));
    const extra = []; if (body.phone) extra.push("Phone: " + body.phone); if (body.want) extra.push("Trade for: " + body.want);
    delete body.phone; delete body.want; body.notes = [...extra, body.notes].filter(Boolean).join("\n");
    const files = selling() ? [...$("#photos").files].slice(0, MAXPICS) : [];
    if (files.length) {
      status.textContent = "Preparing your photos\u2026";
      body.photos = (await Promise.all(files.map(shrink))).filter(Boolean);
      if (!body.photos.length) {
        status.className = "fine failed";
        status.textContent = "We couldn't read those photos. Try JPG or PNG, or email them to gfvaultco@gmail.com.";
        sending = false; btn.classList.remove("sending"); btn.textContent = "Send inquiry"; updateSend(); return;
      }
    }
    // a plain-text body keeps this a "simple" request, which Apps Script accepts from another site
    const r = await fetch(FEED_URL, {method: "POST", body: JSON.stringify(body), signal: AbortSignal.timeout(files.length ? 60000 : 20000)});
    const j = await r.json();
    if (!j.ok) throw new Error("not sent");
    const lost = files.length && j.photos !== body.photos.length;
    form.reset(); setStars(5); status.className = lost ? "fine failed" : "fine sent";
    status.textContent = lost ? "Your inquiry was sent, but your photos may not have arrived. Please email them to gfvaultco@gmail.com."
      : "Sent. Thanks \u2014 we'll be in touch soon.";
  } catch {
    status.className = "fine failed";
    status.textContent = "We couldn't confirm your inquiry was sent. Please email gfvaultco@gmail.com.";
  }
  sending = false; btn.classList.remove("sending"); btn.textContent = "Send inquiry"; updateSend();
});

$("#contactform").addEventListener("submit", async e => {
  e.preventDefault();
  const form = e.target, btn = form.querySelector("button[type=submit]"), status = $("#contactstatus");
  btn.disabled = true; btn.classList.add("sending"); btn.textContent = "Sending\u2026"; status.className = "fine";
  try {
    const body = Object.fromEntries(new FormData(form)); body.intent = "Contact message";
    const r = await fetch(FEED_URL, {method: "POST", body: JSON.stringify(body), signal: AbortSignal.timeout(20000)});
    const j = await r.json();
    if (!j.ok) throw new Error("not sent");
    form.reset(); setStars(5); status.className = "fine sent"; status.textContent = "Sent. Thanks \u2014 we'll be in touch soon.";
  } catch {
    status.className = "fine failed"; status.textContent = "We couldn't confirm your message was sent. Please email gfvaultco@gmail.com.";
  }
  btn.disabled = false; btn.classList.remove("sending"); btn.textContent = "Send message";
});

$("#reviewform").addEventListener("submit", async e => {
  e.preventDefault();
  const form = e.target, btn = form.querySelector("button[type=submit]"), status = $("#reviewstatus");
  btn.disabled = true; btn.classList.add("sending"); btn.textContent = "Sending\u2026"; status.className = "fine";
  try {
    const body = Object.fromEntries(new FormData(form)); body.intent = "Review";
    const r = await fetch(FEED_URL, {method: "POST", body: JSON.stringify(body), signal: AbortSignal.timeout(20000)});
    const j = await r.json();
    if (!j.ok) throw new Error("not sent");
    form.reset(); setStars(5); status.className = "fine sent"; status.textContent = "Thank you! Your review was sent.";
    if (j.google) { status.append(" "); const a = document.createElement("a"); a.href = j.google; a.target = "_blank"; a.rel = "noopener"; a.textContent = "Post it on Google too"; status.append(a); }
  } catch {
    status.className = "fine failed"; status.textContent = "We couldn't confirm your review was sent. Please try again, or email gfvaultco@gmail.com.";
  }
  btn.disabled = false; btn.classList.remove("sending"); btn.textContent = "Send review";
});

// "Ask about this watch" opens the form already filled in
$("#modal").addEventListener("click", e => {
  const a = e.target.closest("[data-ask]");
  if (!a) return;
  const w = WATCHES[a.dataset.ask], f = $("#sellform").elements;
  f.intent.value = "Ask about a watch in stock"; syncForm(); f.brand.value = w.brand || ""; f.model.value = [w.model, w.ref].filter(Boolean).join(" ");
  f.year.value = w.year || ""; f.set.value = w.set || "Not sure"; f.price.value = ""; f.notes.value = w.coming ? `I'm interested in this watch when it arrives. (Stock ${w.stock})` : `Is this watch still available? (Stock ${w.stock})`;
  resetFormNote(); updateSend(); $("#modal").hidden = true;
});

function parseCSV(t) {
  const rows = []; let row = [], f = "", q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true; else if (c === ",") { row.push(f); f = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && t[i + 1] === "\n") i++; row.push(f); rows.push(row); row = []; f = ""; }
    else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  const head = rows.shift() || [];
  return rows.filter(r => r[0]).map(r => Object.fromEntries(head.map((h, i) => [h, r[i] || ""])));
}
function fromSheet(list) {
  return list.map(w => ({...w, year: w.year ? (Number(w.year) || String(w.year)) : null,
    price: Number(String(w.price).replace(/[^0-9.]/g, "")) || null,
    photos: String(w.photos || "").split(/\s+/).filter(Boolean)}));
}
function starsHtml(n) { n = Math.max(0, Math.min(5, Number(n) || 0)); let h = ""; for (let i = 1; i <= 5; i++) h += `<span class="s" style="--f:${Math.round(Math.max(0, Math.min(1, n - (i - 1))) * 100)}%">\u2605</span>`; return h; }
function setStars(v) {
  const el = $("#starpick"); v = Math.max(0, Math.min(5, Math.round(v * 2) / 2));
  el.querySelectorAll(".s").forEach((s, i) => s.style.setProperty("--f", Math.round(Math.max(0, Math.min(1, v - i)) * 100) + "%"));
  document.querySelector("#reviewform [name=stars]").value = v; el.setAttribute("aria-valuenow", v);
  const t = (v % 1 ? v.toFixed(1) : v) + " out of 5"; $("#starval").textContent = t; el.setAttribute("aria-valuetext", t + " stars");
}
(function () {
  const el = $("#starpick"); if (!el) return; let down = false;
  const at = e => { const r = el.getBoundingClientRect(), x = Math.max(0, Math.min(r.width, e.clientX - r.left)); let v = Math.ceil(x / r.width * 10) / 2; return v; };
  el.addEventListener("pointerdown", e => { down = true; try { el.setPointerCapture(e.pointerId); } catch (x) {} const cur = Number(document.querySelector("#reviewform [name=stars]").value), v = at(e); setStars(v === 0.5 && cur === 0.5 ? 0 : v); e.preventDefault(); });
  el.addEventListener("pointermove", e => { if (down) setStars(at(e)); });
  el.addEventListener("pointerup", () => { down = false; }); el.addEventListener("pointercancel", () => { down = false; });
  el.addEventListener("keydown", e => { const c = Number(document.querySelector("#reviewform [name=stars]").value), k = {ArrowRight: c + .5, ArrowUp: c + .5, ArrowLeft: c - .5, ArrowDown: c - .5, Home: 0, End: 5}[e.key]; if (k !== undefined) { setStars(k); e.preventDefault(); } });
  setStars(5);
})();
function setReviews(d) {
  FEED_READY = true; REVIEWS_LIVE = !!(d && d.reviewsLive);
  const list = REVIEWS_LIVE ? (d.reviews || []).slice(0, 6) : [];
  $("#reviewsec").hidden = !list.length;
  $("#reviewgrid").innerHTML = list.map(r => `<article class="rcard"><span class="st" aria-label="${r.stars} out of 5 stars">${starsHtml(r.stars)}</span><p>${esc(r.text)}</p><span><b>${esc(r.name)}</b>${r.where ? ` <small>&middot; ${esc(r.where)}</small>` : ""}</span></article>`).join("");
  if (seg()[0] === "review" || location.hash === "#review") route();
}
function show(watches, updated, sold) {
  WATCHES = [...watches]; sortWatches();
  SOLD = sold || []; renderSold();
  $("#updated").textContent = updated === "live" ? "Live inventory" : updated ? "Inventory updated " + updated : "";
  filters(); render();
  if (seg()[0] === "watch") route();
}
const fallback = () => fetch("data/inventory.json", {cache: "no-store", ...tmo(10000)}).then(r => r.json())
  .then(d => d.watches && d.watches.length ? d : Promise.reject())
  .then(d => { setReviews({}); show(d.watches, d.updated ? new Date(d.updated + "T12:00:00").toLocaleDateString(undefined, {month: "long", day: "numeric", year: "numeric"}) : ""); })
  .catch(() => { $("#grid").innerHTML = $("#featured").innerHTML = `<p class="empty">We couldn't load the inventory. Refresh the page, or DM <a href="${IG}">@gfvault</a> to see what's available.</p>`; $("#soldgrid").innerHTML = `<p class="empty">We couldn't load sold watches. Please refresh the page.</p>`; });
const CK = "gfv_feed";
let cached = null; try { cached = localStorage.getItem(CK); if (cached) { const c = JSON.parse(cached); show(c.watches || [], "live", c.sold); setReviews(c); } } catch (x) { cached = null; }
const tmo = ms => typeof AbortSignal !== "undefined" && AbortSignal.timeout ? {signal: AbortSignal.timeout(ms)} : {};
const direct = () => fetch(FEED_URL + "?feed=1&t=" + Date.now(), tmo(12000)).then(r => r.ok ? r.json() : Promise.reject());
if (FEED_URL) fetch("/feed?m=" + Math.floor(Date.now() / 60000), tmo(7000)).then(r => r.ok ? r.json() : Promise.reject()).then(d => Array.isArray(d.watches) ? d : Promise.reject()).catch(direct)
  .then(d => { const j = JSON.stringify({watches: d.watches || [], sold: d.sold || [], reviewsLive: !!d.reviewsLive, reviews: d.reviews || []}); try { localStorage.setItem(CK, j); } catch (x) {} if (j !== cached) show(d.watches || [], "live", d.sold); setReviews(d); })
  .catch(() => { if (!cached) fallback(); });
else fallback();
route();

// If a watch photo fails to load, swap in the "Image coming soon" badge instead of a broken-image icon.
document.addEventListener("error", e => {
  const i = e.target;
  if (!i || i.tagName !== "IMG" || i.dataset.failed || !i.closest(".ph, .gallery") || i.classList.contains("badge")) return;
  i.dataset.failed = "1"; i.removeAttribute("data-full"); i.className = "badge"; i.src = "assets/badge.webp?v=3"; i.style.cursor = "default";
}, true);

try{document.getElementById("yr").textContent=new Date().getFullYear()}catch(e){}

// New-arrivals signup: one email field, saved to the Subscribers tab
$("#notifyform").addEventListener("submit", async e => {
  e.preventDefault(); const f = e.target, st = $("#notifystatus"), b = f.querySelector("button"), email = f.email.value.trim();
  if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)) { st.textContent = "Enter a valid email address."; f.email.focus(); return; }
  b.disabled = true; b.textContent = "Signing up…"; st.textContent = "";
  try {
    const r = await fetch(FEED_URL, {method: "POST", body: JSON.stringify({intent: "Subscribe", email, website: f.website.value, source: "Website"}), signal: AbortSignal.timeout(20000)});
    const d = await r.json(); if (!d.ok) throw 0;
    f.reset(); st.textContent = d.already ? "You're already on the list." : "You're on the list. Check your inbox for a confirmation.";
  } catch (x) { st.textContent = "That didn't go through. Try again, or email gfvaultco@gmail.com."; }
  b.disabled = false; b.textContent = "Sign up";
});

// One-tap unsubscribe from the new-arrivals emails (link carries the address and its key)
async function unsub() {
  const q = new URLSearchParams(location.search || location.hash.split("?")[1] || ""), m = $("#unsubmsg"), email = q.get("e") || "", k = q.get("k") || "";
  if (!email || !k) { m.textContent = "This unsubscribe link is incomplete. Reply \"unsubscribe\" to any of our emails, or write to gfvaultco@gmail.com, and we will remove you."; return; }
  $("#unsubemail").textContent = email; m.textContent = "Removing you from the list\u2026";
  try {
    const r = await fetch(FEED_URL, {method: "POST", body: JSON.stringify({intent: "Unsubscribe", email, k}), signal: AbortSignal.timeout(20000)});
    const d = await r.json(); if (!d.ok) throw 0;
    m.textContent = "Done. You will not receive any more new-arrival emails from GF Vault.";
  } catch (x) { m.textContent = "That didn't go through. Reply \"unsubscribe\" to any of our emails, or write to gfvaultco@gmail.com, and we will remove you."; }
}
