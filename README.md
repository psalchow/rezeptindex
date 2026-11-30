# RezeptIndex

Rezeptsammlung als Progressive Web App (Neuschreibung der alten Ionic-App). Fastify-Server mit SQLite (Benutzer/Sessions), Rezeptdaten und Bilder als statische Dateien, Web-Frontend (Vite) mit Service Worker.

## Voraussetzungen

- Node.js 24 und npm (lokale Entwicklung)
- Docker (Image bauen bzw. betreiben)
- Für den Betrieb auf einer Synology: DSM mit Container Manager

## Rezeptdaten

Rezepte und Bilder sind nicht im Git und nicht im Docker-Image. Sie werden von außen bereitgestellt (Verzeichnis `DATA_DIR`) mit dieser Struktur:

```
recipes.json
images/full/<bild>.jpg
images/thumb/<bild>.jpg
```

- Lokal: Standard ist `server/data/` (per `.gitignore` ausgeschlossen); Daten dorthin kopieren oder `DATA_DIR` setzen.
- Docker: Das Compose-File mountet `./recipes` nur lesend nach `/recipes` (`DATA_DIR=/recipes`). Der Ordner muss für uid 1000 lesbar sein.

Fehlt `recipes.json`, beendet sich der Server mit einer Fehlermeldung. Nach Änderungen an den Daten den Container neu starten (Rezepte werden beim Start geladen).

## Lokale Entwicklung

```bash
npm install
npm run dev          # Server + Vite-Dev-Server
npm test             # alle Tests
```

Benutzer lokal anlegen (ohne HTTPS muss das Cookie unsicher sein):

```bash
COOKIE_SECURE=false npm run dev:server    # in einem Terminal
PASSWORD='geheim1234' npm run user:set -w server -- peter   # nach "npm run build -w server"
```

`COOKIE_SECURE=false` ist nur zum lokalen Testen über HTTP gedacht.

## Docker

Image bauen und starten:

```bash
docker compose up -d --build
```

Vor dem ersten Start die Rezeptdaten nach `./recipes` kopieren (siehe [Rezeptdaten](#rezeptdaten)), z. B. `cp -R server/data/recipes.json server/data/images recipes/`.

Außerdem muss der Datenordner existieren und dem Container-User (uid 1000, `node`) gehören:

```bash
mkdir -p data && chown 1000:1000 data
```

Auf der Synology per SSH: `sudo chown 1000:1000 /volume1/docker/rezeptindex/data` (Pfad anpassen). Legt Docker den Ordner selbst an, gehört er root; ein per File Station angelegter Ordner gehört meist admin. In beiden Fällen kann der Server die Datenbank nicht öffnen.

Das Compose-File veröffentlicht Port 3000 nur auf `127.0.0.1` (der Reverse Proxy läuft auf demselben NAS; so ist die App nicht direkt aus dem LAN erreichbar; das Proxy-Ziel bleibt `http://localhost:3000`) und legt die Datenbank in `./data` (Volume `/data`) ab. `COOKIE_SECURE=true` ist gesetzt, die App ist daher nur über HTTPS nutzbar (z. B. hinter dem Reverse Proxy). Zum Testen über HTTP: `COOKIE_SECURE: "false"` setzen.

### Variante A: lokal bauen, Image auf die Synology importieren

Die Synology ist meist amd64, ein Apple-Silicon-Mac arm64. Daher explizit für amd64 bauen:

```bash
npm run docker:build:amd64   # docker buildx build --platform linux/amd64 ... --load
npm run docker:save          # erzeugt rezeptindex.tar.gz
```

In DSM: Container Manager -> Image -> Hinzufügen/Importieren -> `rezeptindex.tar.gz` wählen. Danach Container bzw. Projekt (Compose) mit dem `docker-compose.yml` aus diesem Repo anlegen und mit `docker compose up -d --no-build` starten (sonst baut Compose das Image neu; alternativ die `build: .`-Zeile entfernen) (Port 3000, Volume `/data` auf einen Ordner, Volume `/recipes` nur lesend auf den Ordner mit den Rezeptdaten, `COOKIE_SECURE=true`).

### Variante B: direkt auf der Synology bauen

Repo in einen Ordner der Synology kopieren und die Rezeptdaten in dessen Unterordner `recipes/` legen. Container Manager -> Projekt -> Erstellen, Pfad = Repo-Ordner, vorhandene `docker-compose.yml` verwenden. Der Build läuft dann auf der Synology.

## Offline

Bereits angesehene Rezepte sind meist auch offline lesbar; Änderungen (Merkliste, Kochprotokoll) brauchen eine Verbindung.

## Reverse Proxy und HTTPS (Synology)

1. DSM Systemsteuerung -> Anmeldeportal -> Erweitert -> Reverse Proxy -> Erstellen.
2. Quelle: Protokoll HTTPS, Hostname z. B. `rezepte.example.de`, Port 443.
3. Ziel: Protokoll HTTP, Hostname `localhost`, Port 3000.
4. Zertifikat per Let's Encrypt anfordern (Systemsteuerung -> Sicherheit -> Zertifikat) und dem Eintrag zuweisen. Spezielle WebSocket-Header sind nicht nötig.

`TRUST_PROXY` gibt die Anzahl der vertrauenswürdigen Proxy-Hops an (Standard 1, passt für einen Reverse Proxy). Er wird für die korrekte Client-IP (Rate-Limit) benötigt; bei anderer Topologie anpassen.

Sicherheit: Die App nur über HTTPS ins Internet freigeben. Port 3000 nicht direkt weiterleiten.

## Benutzer anlegen

Im laufenden Container (setzt oder ändert das Passwort):

```bash
docker exec -it rezeptindex npm run user:set -w server -- peter
```

Das Passwort wird interaktiv abgefragt. Nicht-interaktiv: `docker exec -e PASSWORD='geheim1234' rezeptindex npm run user:set -w server -- peter`.

## Fehlersuche

- `SQLITE_CANTOPEN` / "nicht beschreibbar" beim Start: Der gemountete Ordner (`./data` bzw. Volume `/data`) gehört nicht uid 1000. Abhilfe: `chown 1000:1000 <Ordner>` wie oben (gilt auch bei Variante A und B).

## Backup

Der Ordner muss uid 1000 gehören (s. Docker). Alle veränderlichen Daten liegen in der SQLite-Datei `./data/rezeptindex.db` (Volume `/data`). Zum Sichern genügt es, diesen Ordner zu kopieren; die Dateien `rezeptindex.db-wal` und `rezeptindex.db-shm` gehören zum Backup (am besten bei gestopptem Container oder per Synology Hyper Backup). Rezepte und Bilder sind im Image enthalten.

## PWA installieren (Android)

In Chrome die Seite öffnen, Menü (drei Punkte) -> "App installieren" bzw. "Zum Startbildschirm hinzufügen". Die App startet danach im Vollbild und funktioniert dank Service Worker auch mit schlechter Verbindung.
