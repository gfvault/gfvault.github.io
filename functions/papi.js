// Founders portal data line through Cloudflare's edge (2026-12-13).
// Reads (dashboard, inventory, payouts, books...) come from a copy kept at Cloudflare: answered in milliseconds and
// refreshed from the Google Sheet in the background. Saves always go straight to the sheet (the master record); right
// after a save the copies it touches are rebuilt and every other copy is marked out of date, so the next read is right.
// Only a sign-in token the Apps Script web app has accepted can read a copy. If anything here fails, the portal talks
// to Apps Script directly, exactly as before.
const APPS = "https://script.google.com/macros/s/AKfycbyXfGhkw1ClKhTPCar8ZsOjcPztJA4rVSXvnFUQ8IM5S0x6xQpGHIVui6Ykbf-GOIoa/exec";
const READS = new Set(["portalData", "dashboard", "analytics", "payoutsData", "booksData", "leadsData", "sourcingData", "reviewsData", "settingsData", "taxData", "safetyData", "calcWatch"]);
const AFTER = {   // which copies to rebuild right after each kind of save
  saveWatch: ["portalData", "dashboard"], uploadPhoto: ["portalData"], reorderPhotos: ["portalData"], removePhoto: ["portalData"],
  logSale: ["portalData", "dashboard", "payoutsData"], updateSale: ["portalData", "dashboard", "payoutsData"],
  saveExpense: ["booksData", "dashboard"], saveDraw: ["booksData"], saveMoney: ["booksData", "dashboard"],
  setLead: ["leadsData", "dashboard"], setReview: ["reviewsData"], addReview: ["reviewsData"], setReviewsLive: ["reviewsData", "settingsData"],
  saveSourcing: ["sourcingData"], setChannel: ["dashboard"], setOnSite: ["portalData", "dashboard"],
  needDone: ["dashboard"], needUndo: ["dashboard"], needNote: ["dashboard"], inboxDone: ["dashboard"], inboxNow: ["dashboard", "settingsData"],
  saveSetting: ["settingsData", "portalData"], saveBrands: ["settingsData", "portalData"], setInboxReader: ["settingsData"],
  backupNow: ["safetyData"], sendInvoice: ["portalData"], saveInvoiceInfo: ["portalData"], markInvoicePaid: ["portalData"], savePaidDate: ["portalData"], saveInvoiceTracking: ["portalData"]
};
const NO_COPY = new Set(["login", "aiAsk", "aiWarm", "aiBench", "invoicePreview", "invoiceDownload", "filesList", "filesMkdir", "filesUpload", "filesRename", "filesArchive", "filesThumbs", "filesSearch"]);
const FRESH_MS = 15000;
const J = {"content-type": "application/json; charset=utf-8", "cache-control": "no-store"};

async function sha(s) { const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, "0")).join(""); }
const up = body => fetch(APPS, {method: "POST", body: JSON.stringify(body), redirect: "follow"}).then(r => r.text());

export async function onRequestPost(ctx) {
  const cache = caches.default, origin = new URL(ctx.request.url).origin;
  let b; try { b = await ctx.request.json(); } catch (e) { return new Response('{"e":"Bad request"}', {status: 400, headers: J}); }
  const fn = String(b.fn || ""), args = Array.isArray(b.args) ? b.args : [], tok = typeof args[0] === "string" ? args[0] : "";
  const K = p => new Request(origin + "/__papi/" + p);
  const okKey = K("ok/" + await sha("gfv|" + tok)), epochKey = K("epoch");
  const snapKey = (f, a) => K("snap/" + f + "/" + encodeURIComponent(JSON.stringify(a)));
  const epoch = async () => { const r = await cache.match(epochKey); return r ? +(await r.text()) || 0 : 0; };
  const keep = async (f, a, text) => {   // store a fresh copy (only real answers, never errors)
    let j; try { j = JSON.parse(text); } catch (e) { return; }
    if (j && "r" in j) {
      await cache.put(snapKey(f, a), new Response(text, {headers: {"content-type": "application/json", "cache-control": "max-age=604800", "x-at": String(Date.now()), "x-epoch": String(await epoch())}}));
      await cache.put(okKey, new Response("1", {headers: {"cache-control": "max-age=21600"}}));
    } else if (j && j.e && /LOCKED/.test(j.e)) await cache.delete(okKey);
  };
  const refresh = async (f, a) => { const t = await up({fn: f, args: [tok].concat(a)}); await keep(f, a, t); return t; };

  if (READS.has(fn) && tok) {
    const rest = args.slice(1), [ok, snap] = await Promise.all([cache.match(okKey), cache.match(snapKey(fn, rest))]);
    if (ok && snap && +snap.headers.get("x-epoch") >= await epoch()) {
      const age = Date.now() - (+snap.headers.get("x-at") || 0);
      if (age > FRESH_MS) ctx.waitUntil(refresh(fn, rest).catch(() => {}));
      return new Response(await snap.text(), {headers: {...J, "x-edge": "hit", "x-age": String(Math.round(age / 1000))}});
    }
    const t = await refresh(fn, rest);
    return new Response(t, {headers: {...J, "x-edge": "miss"}});
  }

  const t = await up(b);   // saves go straight to the sheet
  if (fn === "logout") ctx.waitUntil(cache.delete(okKey));
  else if (tok && !NO_COPY.has(fn)) {
    let okSave = false; try { okSave = "r" in JSON.parse(t); } catch (e) {}
    if (okSave) ctx.waitUntil((async () => {
      const e = Date.now(); await cache.put(epochKey, new Response(String(e), {headers: {"cache-control": "max-age=604800"}}));   // every older copy is now out of date
      for (const f of (AFTER[fn] || ["portalData", "dashboard"])) { try { await refresh(f, []); } catch (x) {} }
    })());
  }
  return new Response(t, {headers: {...J, "x-edge": "pass"}});
}
