// WhiteHeadCollection – eBay-Preisdienst (Cloudflare Worker, kostenloser Tarif)
// Liefert aktuelle eBay-Angebotspreise (Sofort-Kaufen) für eine Suche.
// Benötigte Variablen (Settings → Variables and Secrets):
//   EBAY_CLIENT_ID      = App ID (Client ID) des eBay-Production-Keysets
//   EBAY_CLIENT_SECRET  = Cert ID (Client Secret) des eBay-Production-Keysets
// Optional:
//   ALLOWED_ORIGIN      = https://darkg4m3r.github.io  (nur diese Seite darf abfragen)

let tokenCache = { token: null, exp: 0 };

async function getToken(env) {
  if (tokenCache.token && Date.now() < tokenCache.exp - 60000) return tokenCache.token;
  const basic = btoa(env.EBAY_CLIENT_ID + ':' + env.EBAY_CLIENT_SECRET);
  const r = await fetch('https://api.ebay.com/identity/v1/oauth2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Authorization: 'Basic ' + basic },
    body: 'grant_type=client_credentials&scope=' + encodeURIComponent('https://api.ebay.com/oauth/api_scope')
  });
  const j = await r.json();
  if (!r.ok) throw new Error('eBay-Anmeldung fehlgeschlagen: ' + (j.error_description || r.status));
  tokenCache = { token: j.access_token, exp: Date.now() + j.expires_in * 1000 };
  return tokenCache.token;
}

function cors(env, req) {
  const origin = req.headers.get('Origin') || '*';
  const allow = env.ALLOWED_ORIGIN ? (origin === env.ALLOWED_ORIGIN ? origin : env.ALLOWED_ORIGIN) : '*';
  return { 'Access-Control-Allow-Origin': allow, 'Access-Control-Allow-Methods': 'GET, OPTIONS', 'Content-Type': 'application/json; charset=utf-8' };
}

export default {
  async fetch(req, env) {
    const h = cors(env, req);
    if (req.method === 'OPTIONS') return new Response(null, { headers: h });
    try {
      const u = new URL(req.url);
      const q = (u.searchParams.get('q') || '').slice(0, 200);
      if (!q) return new Response(JSON.stringify({ ok: true, info: 'WhiteHeadCollection eBay-Preisdienst läuft. Parameter q fehlt.' }), { headers: h });
      const mkt = u.searchParams.get('mkt') || 'EBAY_DE';
      const token = await getToken(env);
      const api = 'https://api.ebay.com/buy/browse/v1/item_summary/search?' + new URLSearchParams({
        q, limit: '50', sort: 'price', filter: 'buyingOptions:{FIXED_PRICE}'
      });
      const r = await fetch(api, { headers: { Authorization: 'Bearer ' + token, 'X-EBAY-C-MARKETPLACE-ID': mkt } });
      const j = await r.json();
      if (!r.ok) throw new Error('eBay-Suche fehlgeschlagen: ' + ((j.errors && j.errors[0] && j.errors[0].message) || r.status));
      const items = (j.itemSummaries || [])
        .filter((it) => it.price && it.price.currency === 'EUR')
        .map((it) => {
          const ship = it.shippingOptions && it.shippingOptions[0] && it.shippingOptions[0].shippingCost;
          return { title: it.title, price: parseFloat(it.price.value), ship: ship ? parseFloat(ship.value) : null, url: it.itemWebUrl };
        });
      const prices = items.map((i) => i.price).sort((a, b) => a - b);
      const med = prices.length ? (prices.length % 2 ? prices[prices.length >> 1] : (prices[prices.length / 2 - 1] + prices[prices.length / 2]) / 2) : null;
      const body = { ok: true, q, count: prices.length, total: j.total || prices.length, min: prices[0] ?? null, median: med, items: items.slice(0, 5), at: new Date().toISOString() };
      return new Response(JSON.stringify(body), { headers: { ...h, 'Cache-Control': 'public, max-age=900' } });
    } catch (e) {
      return new Response(JSON.stringify({ ok: false, error: String(e.message || e) }), { status: 502, headers: h });
    }
  }
};
