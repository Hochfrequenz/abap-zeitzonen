# abap-zeitzonen

## Deutsch

Referenzseite dazu, wie SAP zwischen deutscher Zeit (MEZ/MESZ) und UTC umrechnet. Node-Skripte (ohne npm-Abhängigkeiten) erzeugen aus JSON-Daten eine zweisprachige (de/en) statische Seite. Das ABAP-Messpaket liegt in `src/` (abapGit-Format).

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

**Veröffentlichen:** CI baut die Seite bei jedem Pull Request als Artefakt (`site`, mit Beispielmesswerten `site-fixture`). Veröffentlicht wird nur im öffentlichen Repository über `.github/workflows/pages.yml`, sobald die Repository-Variable `PAGES_ENABLED` auf `true` steht.

**Messen**

- Voraussetzungen: ABAP 7.50 oder höher, `IF_OO_ADT_CLASSRUN` (Ausführung per ADT-Konsole). Keine Customizing-Änderung nötig.
- Installation: `src/` per abapGit in das lokale Paket `$ZEITZONEN` laden (oder die Objekte per ADT anlegen). Auf S/4 zusätzlich `src/s4/` in `$ZEITZONEN_S4`.
- Ausführen: `ZCL_TZM_RUN_1` bis `ZCL_TZM_RUN_6` je als ABAP-Anwendung (F9) starten; jede Klasse gibt einen Teil als JSON aus.
- Import: `node tools/import-part.mjs <konsolenausgabe.json> <lauf>` prüft den Teil samt Prüfsumme und schreibt `data/laeufe/<lauf>/<teil>.json`.
- Isolation: Jeder Aufruf läuft per `CALL FUNCTION … DESTINATION 'NONE'` in einer eigenen RFC-Sitzung, die nach dem Aufruf geschlossen wird (`close_per`). Ausgabeparameter starten mit Sentinels, die Reihenfolge der Varianten ist fest, jeder Teil trägt eine SHA-256-Prüfsumme.
- Was das Paket nicht tut: Es schreibt nichts außer der eigenen Tabelle `ZTZM_ONE` auf S/4, ändert kein Customizing und ruft `TZON_SYS_DEFAULT` nie auf.

**CI** (`.github/workflows/ci.yml`, bei jedem Pull Request):

| Job | Prüft |
|---|---|
| `abaplint` | `src/` (7.50) und `src/s4/` (7.57) mit dem vollen Regelsatz |
| `check` | `npm test`; die generierten ABAP-Klassen sind aktuell (`npm run gen:check`) |
| `lint` | ESLint, Stylelint, actionlint |
| `build` | Daten validieren, Seite bauen (auch mit Beispielmesswerten), HTML-Lint |
| `smoke` | Browser-Test der Seite (Playwright) |

ABAP Unit läuft nicht in CI, sondern von Hand auf R/3 und S/4.

**S/4-Teil:** Die Objekte unter `src/s4/` (Paket `$ZEITZONEN_S4`) brauchen S/4 (ABAP 7.57 oder höher, HANA). Auf R/3 (7.50) nur `$ZEITZONEN` installieren: Die Objekte unter `src/s4/` scheitern dort bei der Aktivierung und können übergangen werden.

**Lizenzen:** Code MIT (`LICENSE`), Daten und Texte CC BY 4.0 (`LICENSE-DATA`).

**Marken:** SAP, R/3, S/4HANA und SAP GUI sind Marken oder eingetragene Marken der SAP SE in Deutschland und weiteren Ländern. Diese Seite ist eine Hommage an das SAP GUI, kein Angebot der SAP SE und nicht mit ihr verbunden.

## English

Reference site on how SAP converts between German time (CET/CEST) and UTC. Node scripts (no npm dependencies) generate a bilingual (de/en) static site from JSON data. The ABAP measurement package lives in `src/` (abapGit format).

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

**Publishing:** CI builds the site as an artifact on every pull request (`site`, plus `site-fixture` with sample measurements). Publishing happens only in the public repository via `.github/workflows/pages.yml`, once the repository variable `PAGES_ENABLED` is set to `true`.

**Measuring**

- Requirements: ABAP 7.50 or higher, `IF_OO_ADT_CLASSRUN` (run from the ADT console). No customizing change needed.
- Installation: load `src/` into the local package `$ZEITZONEN` with abapGit (or create the objects with ADT). On S/4 also load `src/s4/` into `$ZEITZONEN_S4`.
- Run: start `ZCL_TZM_RUN_1` to `ZCL_TZM_RUN_6` as ABAP applications (F9); each class prints one part as JSON.
- Import: `node tools/import-part.mjs <console-output.json> <run>` checks the part including its digest and writes `data/laeufe/<run>/<part>.json`.
- Isolation: every call runs in an RFC session of its own via `CALL FUNCTION … DESTINATION 'NONE'`, closed after the call (`close_per`). Output parameters start with sentinels, the order of the variants is fixed, every part carries a SHA-256 digest.
- What the package does not do: it writes nothing except its own table `ZTZM_ONE` on S/4, changes no customizing and never calls `TZON_SYS_DEFAULT`.

**CI** (`.github/workflows/ci.yml`, on every pull request):

| Job | Checks |
|---|---|
| `abaplint` | `src/` (7.50) and `src/s4/` (7.57) with the full rule set |
| `check` | `npm test`; the generated ABAP classes are up to date (`npm run gen:check`) |
| `lint` | ESLint, Stylelint, actionlint |
| `build` | validate data, build the site (also with sample measurements), HTML lint |
| `smoke` | browser test of the site (Playwright) |

ABAP Unit does not run in CI; it is run by hand on R/3 and S/4.

**S/4 part:** The objects under `src/s4/` (package `$ZEITZONEN_S4`) need S/4 (ABAP 7.57 or higher, HANA). On R/3 (7.50) install only `$ZEITZONEN`: the objects under `src/s4/` fail to activate there and can be skipped.

**Licences:** code MIT (`LICENSE`), data and texts CC BY 4.0 (`LICENSE-DATA`).

**Trademarks:** SAP, R/3, S/4HANA and SAP GUI are trademarks or registered trademarks of SAP SE in Germany and other countries. This site is a homage to the SAP GUI, not an offering of SAP SE and not affiliated with it.
