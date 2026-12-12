# eBay-Preisdienst einrichten (kostenlos, ca. 15 Minuten)

Die App fragt eBay nicht direkt ab – dafür braucht es einen kleinen eigenen Dienst
(Cloudflare Worker), der deine eBay-Zugangsdaten sicher aufbewahrt.

## 1. eBay-Entwickler-Zugang

1. Auf https://developer.ebay.com mit deinem eBay-Konto registrieren (kostenlos).
2. **Application Keys** öffnen → bei **Production** ein Keyset erstellen (Name z. B. „WhiteHeadCollection“).
3. eBay fragt nach den **Marketplace Account Deletion Notifications**:
   Wähle die Ausnahme („I do not persist eBay data / exemption“) – die App speichert keine eBay-Nutzerdaten.
4. Notieren: **App ID (Client ID)** und **Cert ID (Client Secret)** des Production-Keysets.

## 2. Cloudflare Worker

1. Auf https://dash.cloudflare.com kostenlos registrieren.
2. **Workers & Pages** → **Create** → **Create Worker** → Name z. B. `whc-ebay` → **Deploy**.
3. **Edit code** → den gesamten Inhalt von `worker.js` (dieser Ordner) einfügen → **Deploy**.
4. Im Worker unter **Settings → Variables and Secrets** hinzufügen (Typ *Secret*):
   - `EBAY_CLIENT_ID` = App ID
   - `EBAY_CLIENT_SECRET` = Cert ID
   - optional `ALLOWED_ORIGIN` = `https://darkg4m3r.github.io`
5. Die Worker-Adresse kopieren, z. B. `https://whc-ebay.deinname.workers.dev`.

## 3. In der App

Zahnrad → **eBay-Preisdienst (Topps)** → Adresse einfügen → **Speichern & testen**.

Danach zeigt die Einkaufsliste bei Topps-Karten „eBay ab … · n Angebote“; die Preise
werden beim Öffnen der Liste automatisch aktualisiert (alle 6 Stunden, ↻ für sofort).

Hinweis: Das sind **Angebotspreise** (Sofort-Kaufen), keine Verkaufspreise.
Beide Dienste haben kostenlose Tageskontingente, die für eine private Sammlung weit ausreichen (aktuelle Grenzen siehe Cloudflare- bzw. eBay-Entwicklerseite).
