# abap-zeitzonen

> [!TIP]
> 🇩🇪 Die Website ist über [hochfrequenz.github.io/abap-zeitzonen](https://hochfrequenz.github.io/abap-zeitzonen/de/index.html) erreichbar. Dieses Repository enthält nur den Quellcode.
>
> 🇬🇧 Ther website is availble at [hochfrequenz.github.io/abap-zeitzonen](https://hochfrequenz.github.io/abap-zeitzonen/en/index.html). This repository only contains its source code.

## Deutsch

Wie rechnet SAP zwischen deutscher Zeit (MEZ/MESZ) und UTC um? Die Seite sammelt die Messwerte. Node-Skripte ohne npm-Abhängigkeiten bauen aus den JSON-Daten eine statische Seite auf Deutsch und Englisch. Das ABAP-Messpaket liegt in `src/` (abapGit-Format).

**Bauen**

```
npm test
npm run validate   # prüft data/ (Verzeichnis über DATA_DIR)
npm run build      # baut site/ (Daten aus DATA_DIR; Ziel über SITE_DIR, nur site oder ein Verzeichnis unter build/)
```

**Prüfen**

```
npm test             # Node-Tests
npm run lint         # ESLint und Stylelint
npm run lint:html    # HTML der erzeugten Seite (nach dem Bauen; Verzeichnis über SITE_DIR, Vorgabe site)
npx --yes @abaplint/cli@2.120.95 abaplint.json      # abaplint für src/ (Kern, 7.50)
npx --yes @abaplint/cli@2.120.95 abaplint-s4.json   # abaplint für src/s4/ (S/4, 7.57)
```

**Veröffentlichen:** CI baut die Seite bei jedem Pull Request als Artefakt (`site`, dazu `site-fixture` mit Beispielmesswerten). Veröffentlicht wird nur im öffentlichen Repository über `.github/workflows/pages.yml`, und erst wenn die Repository-Variable `PAGES_ENABLED` auf `true` steht.

**Messen**

- Voraussetzung: ABAP 7.50 oder höher mit `IF_OO_ADT_CLASSRUN` (Ausführung über die ADT-Konsole). Customizing muss nicht geändert werden.
- Installation: `src/` per abapGit ins lokale Paket `$ZEITZONEN` laden oder die Objekte per ADT anlegen. Auf S/4 kommt `src/s4/` in `$ZEITZONEN_S4` dazu.
- Ausführen: `ZCL_TZM_RUN_1` bis `ZCL_TZM_RUN_6` nacheinander als ABAP-Anwendung (F9) starten. Jede Klasse gibt einen Teil als JSON aus.
- Import: `node tools/import-part.mjs <konsolenausgabe.json> <lauf>` prüft Teil und Prüfsumme und schreibt `data/laeufe/<lauf>/<teil>.json`.
- Isolation: Jeder Aufruf läuft per `CALL FUNCTION … DESTINATION 'NONE'` in einer eigenen RFC-Sitzung, die danach geschlossen wird (`close_per`). Die Ausgabeparameter starten mit Sentinels, die Varianten laufen in fester Reihenfolge, und jeder Teil hat eine SHA-256-Prüfsumme.
- Das Paket schreibt nur in die eigene Tabelle `ZTZM_ONE` auf S/4, ändert kein Customizing und ruft `TZON_SYS_DEFAULT` nie auf.

**CI** (`.github/workflows/ci.yml`, bei jedem Pull Request):

| Job | Prüft |
|---|---|
| `abaplint` | `src/` (7.50) und `src/s4/` (7.57) mit dem vollen Regelsatz |
| `check` | `npm test` und ob die generierten ABAP-Klassen aktuell sind (`npm run gen:check`) |
| `lint` | ESLint, Stylelint, actionlint |
| `build` | Daten validieren, Seite bauen (auch mit Beispielmesswerten), HTML-Lint |
| `smoke` | Browser-Test der Seite (Playwright) |

ABAP Unit läuft nicht in CI. Das wird von Hand auf R/3 und S/4 gemacht.

**S/4-Teil:** Die Objekte unter `src/s4/` (Paket `$ZEITZONEN_S4`) laufen nur auf S/4 (ABAP 7.57 oder höher, HANA). Auf R/3 (7.50) reicht `$ZEITZONEN`. Die S/4-Objekte lassen sich dort nicht aktivieren, man kann sie weglassen.

**Lizenzen:** Code MIT (`LICENSE`), Daten und Texte CC BY 4.0 (`LICENSE-DATA`).

**Marken:** SAP, R/3, S/4HANA und SAP GUI sind Marken oder eingetragene Marken der SAP SE in Deutschland und weiteren Ländern. Die Seite ist an das SAP GUI angelehnt, kein Angebot der SAP SE und nicht mit ihr verbunden.

## English

How does SAP convert between German time (CET/CEST) and UTC? This site collects the measurements. Node scripts without npm dependencies build a static site in German and English from the JSON data. The ABAP measurement package is in `src/` (abapGit format).

**Build**

```
npm test
npm run validate   # checks data/ (directory via DATA_DIR)
npm run build      # builds site/ (data from DATA_DIR; target via SITE_DIR, only site or a directory below build/)
```

**Checks**

```
npm test             # Node tests
npm run lint         # ESLint and Stylelint
npm run lint:html    # HTML of the generated site (after building; directory via SITE_DIR, default site)
npx --yes @abaplint/cli@2.120.95 abaplint.json      # abaplint for src/ (core, 7.50)
npx --yes @abaplint/cli@2.120.95 abaplint-s4.json   # abaplint for src/s4/ (S/4, 7.57)
```

**Publishing:** CI builds the site as an artifact on every pull request (`site`, plus `site-fixture` with sample measurements). It is published only from the public repository through `.github/workflows/pages.yml`, and only once the repository variable `PAGES_ENABLED` is `true`.

**Measuring**

- Requirement: ABAP 7.50 or higher with `IF_OO_ADT_CLASSRUN` (run from the ADT console). No customizing change.
- Installation: load `src/` into the local package `$ZEITZONEN` with abapGit or create the objects with ADT. On S/4 `src/s4/` goes into `$ZEITZONEN_S4` as well.
- Run: start `ZCL_TZM_RUN_1` to `ZCL_TZM_RUN_6` one after the other as ABAP applications (F9). Each class prints one part as JSON.
- Import: `node tools/import-part.mjs <console-output.json> <run>` checks the part and its digest and writes `data/laeufe/<run>/<part>.json`.
- Isolation: every call runs in an RFC session of its own via `CALL FUNCTION … DESTINATION 'NONE'`, which is closed afterwards (`close_per`). Output parameters start with sentinels, the variants run in a fixed order, and every part has a SHA-256 digest.
- The package only writes to its own table `ZTZM_ONE` on S/4, changes no customizing and never calls `TZON_SYS_DEFAULT`.

**CI** (`.github/workflows/ci.yml`, on every pull request):

| Job | Checks |
|---|---|
| `abaplint` | `src/` (7.50) and `src/s4/` (7.57) with the full rule set |
| `check` | `npm test` and whether the generated ABAP classes are up to date (`npm run gen:check`) |
| `lint` | ESLint, Stylelint, actionlint |
| `build` | validate data, build the site (also with sample measurements), HTML lint |
| `smoke` | browser test of the site (Playwright) |

ABAP Unit does not run in CI. It is run by hand on R/3 and S/4.

**S/4 part:** The objects under `src/s4/` (package `$ZEITZONEN_S4`) only run on S/4 (ABAP 7.57 or higher, HANA). On R/3 (7.50) `$ZEITZONEN` is enough. The S/4 objects cannot be activated there, so skip them.

**Licences:** code MIT (`LICENSE`), data and texts CC BY 4.0 (`LICENSE-DATA`).

**Trademarks:** SAP, R/3, S/4HANA and SAP GUI are trademarks or registered trademarks of SAP SE in Germany and other countries. The site is modelled on the SAP GUI, not an offering of SAP SE and not affiliated with it.
