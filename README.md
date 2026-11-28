# RezeptIndex

Rezeptsammlung als Progressive Web App (Neuschreibung der alten Ionic-App). Fastify-Server mit SQLite (Benutzer/Sessions), Rezeptdaten und Bilder als statische Dateien, Web-Frontend (Vite) mit Service Worker.

## Voraussetzungen

- Node.js 24 und npm (lokale Entwicklung, Datenimport)
- Docker (Image bauen bzw. betreiben)
- Für den Betrieb auf einer Synology: DSM mit Container Manager

## Datenimport

Die Rezeptdaten und Bilder der alten App werden einmalig importiert:

```bash
npm install
npm run import -- /Pfad/zur/alten/App
```

Ergebnis: `server/data/` (`recipes.json`, `images/full`, `images/thumb`, `icon.png`). Das Verzeichnis ist nicht im Git, wird aber ins Docker-Image eingebaut. Es muss vor dem Image-Build vorhanden sein.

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

Das Compose-File veröffentlicht Port 3000 und legt die Datenbank in `./data` (Volume `/data`) ab. `COOKIE_SECURE=true` ist gesetzt, die App ist daher nur über HTTPS nutzbar (z. B. hinter dem Reverse Proxy). Zum Testen über HTTP: `COOKIE_SECURE: "false"` setzen.

### Variante A: lokal bauen, Image auf die Synology importieren

Die Synology ist meist amd64, ein Apple-Silicon-Mac arm64. Daher explizit für amd64 bauen:

```bash
npm run docker:build:amd64   # docker buildx build --platform linux/amd64 ... --load
npm run docker:save          # erzeugt rezeptindex.tar.gz
```

In DSM: Container Manager -> Image -> Hinzufügen/Importieren -> `rezeptindex.tar.gz` wählen. Danach Container bzw. Projekt (Compose) mit dem `docker-compose.yml` aus diesem Repo anlegen (Port 3000, Volume `/data` auf einen Ordner, `COOKIE_SECURE=true`).

### Variante B: direkt auf der Synology bauen

Repo (inkl. `server/data/`, das nicht im Git liegt) in einen Ordner der Synology kopieren. Container Manager -> Projekt -> Erstellen, Pfad = Repo-Ordner, vorhandene `docker-compose.yml` verwenden. Der Build läuft dann auf der Synology.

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

## Backup

Alle veränderlichen Daten liegen in der SQLite-Datei `./data/rezeptindex.db` (Volume `/data`). Zum Sichern genügt es, diesen Ordner zu kopieren (am besten bei gestopptem Container oder per Synology Hyper Backup). Rezepte und Bilder sind im Image enthalten.

## PWA installieren (Android)

In Chrome die Seite öffnen, Menü (drei Punkte) -> "App installieren" bzw. "Zum Startbildschirm hinzufügen". Die App startet danach im Vollbild und funktioniert dank Service Worker auch mit schlechter Verbindung.
