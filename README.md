# Gestrandet

Survival-Spiel auf einer Vulkaninsel im Browser. Vite, three.js 0.187, WebGPU mit automatischem WebGL-2-Fallback, alle Shader in TSL.

Spielen: https://timorruemper.github.io/gestrandet/

- `CLAUDE.md`: Projektbeschreibung, Entscheidungen, Roadmap. Zuerst lesen.
- `docs/ARCHITEKTUR.md`: Aufbau des Projekts und Regeln (Farben, Licht, Compute, Spielstände).
- `docs/SYSTEME.md`: Ressourcen, Gegenstände, Rezepte, Bauten.
- `prototype/`: der alte Einzeldatei-Prototyp (three.js r128) als Referenz. `npm test` vergleicht die Weltgenerierung damit.

## Starten

```bash
npm install
```

```bash
npm run dev
```

Dann http://localhost:5173 öffnen. `?gl=1` an die Adresse hängen erzwingt den WebGL-2-Pfad. Welche Grafikschnittstelle läuft, steht im Pausenmenü.

## Auf dem iPhone im WLAN testen

WebGPU gibt es nur in sicheren Kontexten (https oder localhost). Über `http://<Mac-IP>:5173` läuft das Spiel deshalb mit WebGL 2. Für WebGPU auf dem iPhone:

```bash
npm run dev:https
```

Dann am iPhone `https://<Mac-IP>:5173` öffnen und die Zertifikatswarnung bestätigen (selbstsigniert, nur für den lokalen Test). Mac und iPhone müssen im selben WLAN sein. Die IP zeigt Vite beim Start an.

## Testen

```bash
npm test
```

Prüft, dass die Weltgenerierung exakt der des Prototyps entspricht (Spielstände verweisen per Index auf Inselobjekte).

```bash
npx playwright install chromium
```

```bash
node tools/shot.mjs http://localhost:5173/ "(()=>{window.__g.S.t=18*60;return 1})()" 390 844
```

Screenshots in `shots/`. `--gl` testet den WebGL-2-Pfad. `node tools/compare.mjs` fotografiert dieselben Szenen im Prototyp und in der neuen Version (`shots/cmp_*`). Beides braucht einen laufenden Dev-Server.

## Bauen und veröffentlichen

```bash
npm run build
```

Ergebnis in `dist/`, mit relativen Pfaden, läuft also auch unter einem Unterpfad. `.github/workflows/pages.yml` baut und veröffentlicht auf GitHub Pages bei jedem Push auf `main` (im Repo unter Settings → Pages die Quelle „GitHub Actions“ wählen).

## Alte Spielstände übernehmen

Das Speicherformat ist unverändert (`gestrandet_save_v2`). Spielstände liegen aber im Browser pro Adresse. Ein Stand aus dem alten Prototyp taucht deshalb nicht von selbst unter der neuen Adresse auf. So kommt er rüber:

1. Den alten Prototyp im selben Browser öffnen, in dem gespielt wurde, und in der Entwicklerkonsole ausführen:
   ```js
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([localStorage.gestrandet_save_v2]));a.download='gestrandet.json';a.click()
   ```
2. In der neuen Version im Menü „Spielstand importieren“ wählen und die Datei laden.

Zwischen Geräten und Browsern geht es genauso: „Spielstand exportieren“, Datei übertragen, „Spielstand importieren“.
