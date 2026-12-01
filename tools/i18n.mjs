// Every fixed text of the site, in German and English. Data texts (case
// names, explanations, recommendations) come from the data files; everything
// else that appears on a page is here.
//
// Inline markup in longer texts: `code` becomes <code>code</code>; the rest
// is escaped (see fmt() in render/html.mjs).

import { CELL_TEXT, PRODUCTS } from '../site-src/result-cells.mjs';

export const LANGS = ['de', 'en'];

// Placeholder: Plan 3 sets the URL of the public repository.
export const REPO_URL = 'https://github.com/Hochfrequenz/abap-zeitzonen';

// Path segments per language.
export const SEGMENTS = {
  de: { case: 'fall', misc: 'missverstaendnisse', meas: 'messung' },
  en: { case: 'case', misc: 'misconceptions', meas: 'measurement' },
};

export const BRAND = {
  de: 'ABAP-Zeitzonen: deutsche Zeit und UTC',
  en: 'ABAP time zones: German time and UTC',
};

export const TRADEMARK = {
  de: 'SAP, R/3, S/4HANA und SAP GUI sind Marken oder eingetragene Marken der SAP SE in Deutschland und weiteren Ländern. Diese Seite ist eine Hommage an das SAP GUI, kein Angebot der SAP SE und nicht mit ihr verbunden.',
  en: 'SAP, R/3, S/4HANA and SAP GUI are trademarks or registered trademarks of SAP SE in Germany and other countries. This site is a homage to the SAP GUI, not an offering of SAP SE and not affiliated with it.',
};

// The short line in the footer of every page; the full TRADEMARK sentence
// stands on the measurement page and in the README.
export const FOOTER_NOTE = {
  de: 'Inoffizielle Hommage, nicht von SAP.',
  en: 'Unofficial homage, not by SAP.',
};

// The system fields of the status bar: invented, speaking values. They are
// constants on purpose and never come from the measurement data.
export const SYSTEM_FIELDS = [
  { id: 'system', label: { de: 'System (Zone)', en: 'System (zone)' }, value: 'UTC (000)' },
  { id: 'program', label: { de: 'Programm', en: 'Program' }, value: 'zeitzonen' },
  { id: 'mode', label: { de: 'Eingabemodus', en: 'Input mode' }, value: 'OVR' },
];

export const LANGUAGE_NAME = { de: 'Deutsch', en: 'English' };

// Short UI texts: T.key[lang].
export const T = {
  skip: { de: 'Zum Inhalt springen', en: 'Skip to content' },
  menuBar: { de: 'Menüleiste', en: 'Menu bar' },
  menuButton: { de: 'Menü', en: 'Menu' },
  menuInstant: { de: 'Zeitpunkt', en: 'Instant' },
  menuGoto: { de: 'Springen', en: 'Goto' },
  menuSystem: { de: 'System', en: 'System' },
  menuHelp: { de: 'Hilfe', en: 'Help' },
  menuInstantHint: { de: 'Fallübersicht', en: 'Case overview' },
  menuGotoHint: { de: 'API-Übersicht', en: 'API overview' },
  menuSystemHint: { de: 'Wie gemessen wird', en: 'How it is measured' },
  menuHelpHint: { de: 'Missverständnisse und Tastenbelegung', en: 'Misconceptions and key bindings' },
  okCodeLabel: { de: 'Befehlsfeld (OK-Code): API-Name oder Fallkennung', en: 'Command field (OK code): API name or case ID' },
  okCodePlaceholder: { de: 'z. B. he-doppelt-1', en: 'e.g. he-doppelt-1' },
  okCodeUnknown: { de: 'Transaktion {0} gibt es nicht', en: 'Transaction {0} does not exist' },
  enter: { de: 'Weiter (Enter)', en: 'Continue (Enter)' },
  save: { de: 'Sichern', en: 'Save' },
  back: { de: 'Zurück (F3)', en: 'Back (F3)' },
  exit: { de: 'Beenden (Umschalt+F3, Shift+F3)', en: 'Exit (Shift+F3)' },
  cancel: { de: 'Abbrechen (F12, Esc)', en: 'Cancel (F12, Esc)' },
  print: { de: 'Drucken', en: 'Print' },
  find: { de: 'Suchen', en: 'Find' },
  help: { de: 'Hilfe (F1)', en: 'Help (F1)' },
  notAvailable: { de: 'nicht verfügbar', en: 'not available' },
  systemToolbar: { de: 'Systemfunktionen', en: 'System functions' },
  appToolbar: { de: 'Drucktasten der Anwendung', en: 'Application functions' },
  // Accessible name of the language link; starts with its visible text.
  langSwitch: { de: 'EN – English version', en: 'DE – Deutsche Fassung' },
  helpTitle: { de: 'Hilfe', en: 'Help' },
  helpClose: { de: 'Schließen (Esc)', en: 'Close (Esc)' },
  helpPage: {
    de: 'Diese Seite ist ein Bild wie in einer Transaktion: oben Menüleiste und Befehlsfeld, unten die Statusleiste. Tasten: F1 Hilfe zum Feld, F3 Zurück, Umschalt+F3 Beenden, F12 oder Esc Abbrechen. Alle Tasten stehen unter Hilfe → Missverständnisse.',
    en: 'This page is a screen as in a transaction: menu bar and command field at the top, status bar at the bottom. Keys: F1 help for the field, F3 back, Shift+F3 exit, F12 or Esc cancel. All keys are listed under Help → Misconceptions.',
  },
  helpHome: {
    de: 'Einstiegsbild: Zeitpunkt eingeben und mit F8 oder Enter ausführen; F4 öffnet die Liste der Fälle. Weitere Tasten: F1 Hilfe zum Feld, Umschalt+F3 Beenden, F12 oder Esc Abbrechen (leert die Eingabe). Alle Tasten stehen unter Hilfe → Missverständnisse.',
    en: 'Initial screen: enter an instant and execute with F8 or Enter; F4 opens the list of cases. More keys: F1 help for the field, Shift+F3 exit, F12 or Esc cancel (clears the input). All keys are listed under Help → Misconceptions.',
  },
  helpOkCode: {
    de: 'Befehlsfeld: Kennung eines Falls (z. B. he-doppelt-1) oder Name einer API eingeben und mit Enter springen. /n davor und Groß-/Kleinschreibung werden ignoriert.',
    en: 'Command field: type a case ID (e.g. he-doppelt-1) or an API name and press Enter to jump there. A leading /n and upper/lower case are ignored.',
  },
  helpInstant: {
    de: 'Zeitpunkt: Datum und Uhrzeit als deutsche Ortszeit (2026-10-25 02:30), mit Offset (2026-10-25T02:30+01:00) oder in UTC (2026-10-25T00:30Z).',
    en: 'Instant: date and time as German local time (2026-10-25 02:30), with an offset (2026-10-25T02:30+01:00) or in UTC (2026-10-25T00:30Z).',
  },
  footerLicence: {
    de: 'Code: MIT-Lizenz. Daten und Texte:',
    en: 'Code: MIT licence. Data and texts:',
  },
  footerLicenceLink: { de: 'CC BY 4.0', en: 'CC BY 4.0' },
  pageTitleSuffix: { de: 'ABAP-Zeitzonen', en: 'ABAP time zones' },

  // Home
  homeTitle: { de: 'Zeitstempel umrechnen: Einstieg', en: 'Convert time stamp: initial screen' },
  purposeTitle: { de: 'Inhalt', en: 'Scope' },
  purposeLead: {
    de: 'Alle SAP-APIs, die zwischen MEZ/MESZ und UTC umrechnen, im Vergleich: Anweisungen, Funktionsbausteine, Methoden.',
    en: 'All SAP APIs that convert between CET/CEST and UTC, side by side: statements, function modules, methods.',
  },
  purposeDst: {
    de: 'Schwerpunkt Randfälle: fehlende Stunde im März, doppelte Stunde im Oktober, Tages- und Jahreswechsel, Schalttage, Initialwerte, ungültige Eingaben. Je nach API kann das Ergebnis abweichen oder ein `sy-subrc`, eine Ausnahme oder ein Kurzdump folgen.',
    en: 'Focus on edge cases: the missing hour in March, the repeated hour in October, day and year boundaries, leap days, initial values, invalid input. Depending on the API, the result can differ or end in a `sy-subrc`, an exception or a short dump.',
  },
  purposeMeasured: {
    de: 'Gemessen: {0} APIs, {1} Fälle und Varianten, auf {2}.',
    en: 'Measured: {0} APIs, {1} cases and variants, on {2}.',
  },
  purposeUnmeasured: {
    de: 'Noch keine Messung. Geplant: alle APIs, {0} Fälle und Varianten, auf R/3 und S/4.',
    en: 'No measurement yet. Planned: all APIs, {0} cases and variants, on R/3 and S/4.',
  },
  and: { de: 'und', en: 'and' },
  purposeRec: {
    de: 'Empfehlungen je Zweck, belegt durch Fälle.',
    en: 'Recommendations per use case, backed by cases.',
  },
  purposeHow: {
    de: 'Bedienung: Zeitpunkt eingeben und F8, Fall wählen oder API-Namen ins OK-Code-Feld.',
    en: 'Usage: enter an instant and press F8, pick a case, or type an API name into the OK-code field.',
  },
  groupInstant: { de: 'Zeitpunkt', en: 'Instant' },
  instantLabel: { de: 'Datum und Uhrzeit', en: 'Date and time' },
  instantHint: {
    de: 'Ortszeit, mit Offset oder UTC, z. B. 2026-10-25 02:30',
    en: 'Local time, with offset or UTC, e.g. 2026-10-25 02:30',
  },
  execute: { de: 'Ausführen (F8)', en: 'Execute (F8)' },
  valueHelp: { de: 'Wertehilfe (F4): Liste der Fälle', en: 'Value help (F4): list of cases' },
  helpValueHelp: {
    de: 'Wertehilfe (F4): öffnet die Liste der benannten Fälle. Ein Fall füllt das Zeitpunktfeld mit seinem Beispiel und führt aus; Esc schließt die Liste.',
    en: 'Value help (F4): opens the list of named cases. A case fills the instant field with its example and executes; Esc closes the list.',
  },
  helpExecute: {
    de: 'Ausführen (F8 oder Enter im Zeitpunktfeld): zeigt, was jede API zum eingegebenen Zeitpunkt liefert.',
    en: 'Execute (F8 or Enter in the instant field): shows what every API returns for the instant entered.',
  },
  valueHelpTitle: { de: 'Fälle auswählen (Wertehilfe)', en: 'Choose a case (value help)' },
  valueHelpIntro: {
    de: 'Ein Fall mit Zeitpunkt füllt das Feld mit seinem Beispiel und führt aus. Fälle ohne Zeitpunkt-Eingabe führen zur Fallseite.',
    en: 'A case with an instant fills the field with its example and executes. Cases without an instant input lead to the case page.',
  },
  valueHelpClose: { de: 'Abbrechen (Esc)', en: 'Cancel (Esc)' },
  colExample: { de: 'Beispiel-Eingabe', en: 'Example input' },
  noInstantInput: { de: 'ohne Zeitpunkt (zur Fallseite)', en: 'no instant (to the case page)' },
  resultArea: { de: 'Ergebnis der Auswahl', en: 'Result of the choice' },
  resultToCase: { de: 'Fall anzeigen', en: 'Display case' },
  casesLoadError: {
    de: 'Die Falldaten (cases.json) konnten nicht geladen werden; die Auswahl ist nicht möglich.',
    en: 'The case data (cases.json) could not be loaded; choosing by instant is not possible.',
  },
  groupCases: { de: 'Benannte Fälle', en: 'Named cases' },

  // Overviews
  apiOverviewTitle: { de: 'APIs: Übersicht', en: 'APIs: overview' },
  caseOverviewTitle: { de: 'Fälle: Übersicht', en: 'Cases: overview' },
  apiOverviewIntro: {
    de: 'Jede gemessene API, nach Art gruppiert. Die Empfehlung ist eine Meinung, begründet mit gemessenen Fällen.',
    en: 'Every measured API, grouped by kind. A recommendation is an opinion, backed by measured cases.',
  },
  caseOverviewIntro: {
    de: 'Der Fallkatalog: deutsche Zeitpunkte in 2026 und im Schaltjahr 2024 (normale Tage, die Umstellungstage mit fehlender und doppelter Stunde, Tages- und Jahreswechsel), dazu historische Stichproben vor 1996, Kalenderränder, ungültige und initiale Eingaben, Zonenangaben und Abfragen der Umgebung. Jeder Fall hat eine oder mehrere Varianten.',
    en: 'The case catalogue: German instants in 2026 and in the leap year 2024 (ordinary days, the switch days with the missing and the repeated hour, day and year rollovers), plus historic samples before 1996, calendar edges, invalid and initial inputs, time zone arguments and queries of the environment. Every case has one or more variants.',
  },
  noApis: { de: 'Noch keine API gemessen.', en: 'No API measured yet.' },
  notMeasuredHeading: { de: 'Bekannt, nicht gemessen', en: 'Known, not measured' },
  colApi: { de: 'API', en: 'API' },
  colKind: { de: 'Art', en: 'Kind' },
  colDirection: { de: 'Richtung', en: 'Direction' },
  colCloud: { de: 'ABAP Cloud', en: 'ABAP Cloud' },
  colVerdict: { de: 'Empfehlung', en: 'Recommendation' },
  colReason: { de: 'Grund', en: 'Reason' },
  colId: { de: 'Kennung', en: 'ID' },
  colName: { de: 'Name', en: 'Name' },
  colVariants: { de: 'Varianten', en: 'Variants' },
  colCase: { de: 'Fall / Variante', en: 'Case / variant' },
  released: { de: 'freigegeben', en: 'released' },
  notReleased: { de: 'nicht freigegeben', en: 'not released' },
  releaseUnknown: { de: 'unbekannt', en: 'unknown' },
  noVerdict: { de: 'keine', en: 'none' },

  // API page
  apiTitle: { de: 'API anzeigen: {0}', en: 'Display API: {0}' },
  apiAttributes: { de: 'Eigenschaften', en: 'Attributes' },
  apiPackage: { de: 'Paket', en: 'Package' },
  apiCall: { de: 'Aufruf', en: 'Call' },
  apiCallExample: { de: 'Beispiel aus dem Fall „{0}“; die übrigen Fälle setzen nur andere Eingabewerte ein.', en: 'Example from the case "{0}"; the other cases only use other input values.' },
  apiMatrix: { de: 'Ergebnisse je Fall', en: 'Results per case' },
  apiRecommendation: { de: 'Empfehlung', en: 'Recommendation' },
  apiRecommendationFor: { de: 'Für', en: 'For' },
  apiBecause: { de: 'Begründet mit', en: 'Based on' },
  apiPerRun: { de: 'Abweichende Angaben in Lauf {0}', en: 'Different attributes in run {0}' },
  apiNotMeasuredNote: { de: 'Hinweis', en: 'Note' },
  apiNote: { de: 'Hinweis', en: 'Note' },
  toApiOverview: { de: 'API-Übersicht', en: 'API overview' },
  toCaseOverview: { de: 'Fallübersicht', en: 'Case overview' },
  toHome: { de: 'Startseite', en: 'Home page' },

  // Case page
  caseTitle: { de: 'Fall anzeigen: {0}', en: 'Display case: {0}' },
  caseExplanation: { de: 'Erklärung', en: 'Explanation' },
  caseVariant: { de: 'Variante: {0}', en: 'Variant: {0}' },
  caseInputs: { de: 'Eingaben', en: 'Inputs' },
  inputLocal: { de: 'Ortszeit', en: 'Local time' },
  inputUtc: { de: 'UTC', en: 'UTC' },
  inputRaw: { de: 'Rohwert {0}', en: 'Raw value {0}' },
  caseNoApis: {
    de: 'Für diesen Fall liegt noch keine Messung vor: jede Variante ist nicht gemessen.',
    en: 'No measurement for this case yet: every variant is not measured.',
  },

  // Cells
  // Cell texts shared with the picker: notMeasured, differs, bothSystems,
  // allSystems, result, onlyOn, outcome*, unchanged (site-src/result-cells.mjs).
  ...CELL_TEXT,
  // Answer boxes on the home page
  answersTitle: { de: 'Kurz beantwortet', en: 'Short answers' },
  answersIntro: {
    de: 'Die Antworten stammen aus den Messungen auf R/3 und S/4. Unter dem Code führen die Links zu den Belegen.',
    en: 'The answers come from the measurements on R/3 and S/4. The links below the code lead to the evidence.',
  },
  answerSnippet: { de: 'ABAP-Beispiel: {0}', en: 'ABAP example: {0}' },
  answerCopy: { de: 'Kopieren', en: 'Copy' },
  answerCopied: { de: 'Kopiert', en: 'Copied' },
  answerAvoid: { de: 'Meiden', en: 'Avoid' },
  answerEvidence: { de: 'Belege', en: 'Evidence' },
  answerApiPages: { de: 'APIs', en: 'APIs' },
  legendValues: {
    de: 'Sentinel: Werte wie `40404040404040` setzt die Messung vor jedem Aufruf in die Ausgabeparameter. Taucht so ein Wert im Ergebnis auf, hat die API den Parameter nicht gesetzt; es ist kein Umrechnungsergebnis. „unverändert“ nennt die Parameter, die ihren Startwert behalten haben.',
    en: 'Sentinel: values like `40404040404040` are put into the output parameters by the measurement before every call. If such a value shows up in a result, the API did not set the parameter; it is not a conversion result. “Unchanged” lists the parameters that kept their start value.',
  },
  metaHome: {
    de: 'Ortszeit nach UTC, UTC nach Ortszeit, fehlende und doppelte Stunde: ABAP-Beispiele, belegt durch Messungen auf R/3 und S/4.',
    en: 'Local time to UTC, UTC to local time, missing and repeated hour: ABAP examples backed by measurements on R/3 and S/4.',
  },
  metaApi: {
    de: '{0}: gemessene Ergebnisse für MEZ/MESZ <-> UTC an den Sommerzeit-Umschaltungen auf R/3 und S/4',
    en: '{0}: measured results for CET/CEST <-> UTC at DST switches on R/3 and S/4',
  },
  metaCase: {
    de: '{0}: Ergebnis jeder API für MEZ/MESZ <-> UTC, gemessen auf R/3 und S/4',
    en: '{0}: result of every API for CET/CEST <-> UTC, measured on R/3 and S/4',
  },
  noApplicableRows: {
    de: '{0} von {1} Fall-Varianten sind für diese API nicht anwendbar und hier ausgeblendet: Sie nimmt die Eingabeart dieser Varianten nicht entgegen (z. B. Ortszeit statt Zeitstempel).',
    en: '{0} of {1} case variants do not apply to this API and are hidden here: it does not accept the kind of input of those variants (e.g. local time instead of a timestamp).',
  },
  deviatesLegend: {
    de: '≠ Dieses Ergebnis weicht vom Ergebnis der Mehrheit vergleichbarer APIs für dieselbe Eingabe ab. Verglichen werden nur Umrechnungs-APIs, die auf die Eingabe reagieren, und nur Fälle zu echten Zeitpunkten und Umschaltungen (nicht ungültige oder initiale Eingaben, Zonen, Randwerte, Umgebung). Ohne eindeutige Mehrheit oder mit weniger als drei APIs wird nicht markiert.',
    en: '≠ This result differs from the result of the majority of comparable APIs for the same input. Compared are only conversion APIs that react to the input and only cases about real points in time and switches (not invalid or initial input, zones, edge values, environment). With no clear majority or fewer than three APIs nothing is marked.',
  },
  listOf: { de: 'Liste: {0}', en: 'List: {0}' },
  measuredOn: { de: 'Gemessen auf', en: 'Measured on' },
  msgE: { de: 'Fehler', en: 'Error' },
  msgW: { de: 'Warnung', en: 'Warning' },
  msgS: { de: 'Erfolg', en: 'Success' },
  empty: { de: '(leer)', en: '(empty)' },

  // Measurement page
  measTitle: { de: 'System: Wie gemessen wird', en: 'System: how it is measured' },
  measIntro: {
    de: 'Jeder Messwert dieser Seite stammt aus dem veröffentlichten Messpaket (ABAP, abapGit-Format) im Verzeichnis `src/` des Repositorys. Wer es auf seinem System laufen lässt, bekommt eine vergleichbare JSON-Datei. Veröffentlicht werden je Lauf nur Produkt, Release, Kernel, Datenbank, Messdatum und die drei Umgebungseinstellungen.',
    en: 'Every measured value on this site comes from the published measurement package (ABAP, abapGit format) in the directory `src/` of the repository. Run it on your own system and you get a comparable JSON file. Per run, only product, release, kernel, database, date and the three environment settings are published.',
  },
  measIntroNone: {
    de: 'Gemessen wird mit dem Messpaket (ABAP, abapGit-Format) im Verzeichnis `src/` des Repositorys, auf einem R/3- und einem S/4-System. Je Lauf werden dann nur Produkt, Release, Kernel, Datenbank, Messdatum und die drei Umgebungseinstellungen veröffentlicht: Systemzeitzone (`TTZCU`), Zeitzone des messenden Benutzers (`sy-zonlo`) und Profilparameter `zdate/DSTswitch_contloctime`.',
    en: 'Measurements will be taken with the measurement package (ABAP, abapGit format) in the directory `src/` of the repository, on an R/3 and an S/4 system. Per run, only product, release, kernel, database, date and the three environment settings will be published: system time zone (`TTZCU`), time zone of the measuring user (`sy-zonlo`) and profile parameter `zdate/DSTswitch_contloctime`.',
  },
  measNone: {
    de: 'Noch kein Messlauf. Bis dahin listet die API-Übersicht keine API, und jeder Fall zeigt „nicht gemessen“.',
    en: 'No measurement run yet. Until then the API overview lists no API and every case shows “not measured”.',
  },
  measRun: { de: 'Lauf {0}: {1}', en: 'Run {0}: {1}' },
  measProduct: { de: 'Produkt', en: 'Product' },
  measRelease: { de: 'Release', en: 'Release' },
  measKernel: { de: 'Kernel', en: 'Kernel' },
  measDb: { de: 'Datenbank', en: 'Database' },
  measDate: { de: 'Messdatum', en: 'Measured on' },
  measSystemZone: { de: 'Systemzeitzone (`TTZCU`)', en: 'System time zone (`TTZCU`)' },
  measUserZone: { de: 'Zeitzone des messenden Benutzers (`sy-zonlo`)', en: 'Time zone of the measuring user (`sy-zonlo`)' },
  measDstParam: { de: 'Profilparameter `zdate/DSTswitch_contloctime`', en: 'Profile parameter `zdate/DSTswitch_contloctime`' },
  measHowHeading: { de: 'So wurde gemessen', en: 'How it was measured' },
  measHow: {
    de: 'Jeder Aufruf läuft per `CALL FUNCTION … DESTINATION \'NONE\'` in einer eigenen RFC-Sitzung; ein Kurzdump trifft nur diesen einen Messwert. Die Verbindung wird nach jedem Aufruf geschlossen (Konstante `close_per` im Läufer), damit keine API Zustand einer anderen erbt. Die Reihenfolge der Varianten ist fest (Reihenfolge der Katalogquelle). Vor jedem Aufruf erhält jeder Ausgabeparameter einen Sentinel, einen gültigen Wert seines Typs; behält er ihn, hat die API ihn nicht angefasst und er gilt als unverändert. Ein Lauf besteht aus Teilen (`ZCL_TZM_RUN_1` bis `_6`); jeder Teil trägt eine in ABAP berechnete SHA-256-Prüfsumme über seine Ergebnisse, die beim Import geprüft wird. Das Paket schreibt nichts außer der eigenen Tabelle `ZTZM_ONE` auf S/4 und ruft `TZON_SYS_DEFAULT` nie auf.',
    en: 'Every call runs in an RFC session of its own via `CALL FUNCTION … DESTINATION \'NONE\'`; a short dump hits only that one measurement. The connection is closed after every call (constant `close_per` in the runner), so no API inherits state from another. The order of the variants is fixed (order of the catalogue source). Before each call every output parameter gets a sentinel, a valid value of its type; if it keeps it, the API did not touch it and it counts as unchanged. A run consists of parts (`ZCL_TZM_RUN_1` to `_6`); each part carries a SHA-256 digest over its results, computed in ABAP and checked on import. The package writes nothing except its own table `ZTZM_ONE` on S/4 and never calls `TZON_SYS_DEFAULT`.',
  },
  measPackage: { de: 'Das Messpaket im Repository', en: 'The measurement package in the repository' },
  measData: { de: 'Die zusammengeführten Daten als eine Datei:', en: 'The merged data as one file:' },

  // Misconceptions page
  miscTitle: { de: 'Hilfe: Missverständnisse', en: 'Help: misconceptions' },
  miscIntro: {
    de: 'Bekannte Fallen beim Umrechnen zwischen deutscher Zeit und UTC in ABAP. Die Punkte stammen aus Dokumentation und Recherche in der Community; als gemessen gelten sie erst, wenn ein Fall sie misst. Wo es einen passenden Fall gibt, ist er verlinkt. SAP-Hinweise werden nur mit Nummer genannt.',
    en: 'Known traps when converting between German time and UTC in ABAP. The points come from documentation and community research; they count as measured only once a case measures them. Where a matching case exists, it is linked. SAP Notes are cited by number only.',
  },
  miscContext: { de: 'Betrifft', en: 'Applies to' },
  miscCases: { de: 'Passender Fall', en: 'Matching case' },
  keysHeading: { de: 'Tastenbelegung', en: 'Key bindings' },
  keysIntro: {
    de: 'Die sichtbaren Knöpfe sind der Hauptweg, die Tasten eine Abkürzung. Browser behalten sich manche Tasten vor (F12 öffnet oft die Entwicklerwerkzeuge, F3 ist „Weitersuchen“, F1 die Browserhilfe); auf dem Mac liegen F-Tasten oft hinter Fn.',
    en: 'The visible buttons are the main way, the keys a shortcut. Browsers reserve some keys (F12 often opens the developer tools, F3 is “find next”, F1 the browser help); on a Mac, function keys often need Fn.',
  },
  colKey: { de: 'Taste', en: 'Key' },
  colFunction: { de: 'Funktion', en: 'Function' },
  colWhere: { de: 'Wo', en: 'Where' },

  // Root redirect page
  rootChoose: { de: 'Sprache wählen:', en: 'Choose a language:' },
};

// Verdicts of a recommendation: word and traffic-light shape.
export const VERDICTS = {
  empfohlen: { word: { de: 'empfohlen', en: 'recommended' }, shape: 'check' },
  'mit-vorsicht': { word: { de: 'mit Vorsicht', en: 'with care' }, shape: 'triangle' },
  meiden: { word: { de: 'meiden', en: 'avoid' }, shape: 'cross' },
};

// Kinds of API: plural for group rows, singular for an attribute row.
export const API_KINDS = {
  statement: { de: 'ABAP-Anweisungen', en: 'ABAP statements' },
  builtin: { de: 'Eingebaute Funktionen', en: 'Built-in functions' },
  method: { de: 'Methoden', en: 'Methods' },
  function: { de: 'Funktionsbausteine', en: 'Function modules' },
  sql: { de: 'ABAP-SQL-Funktionen', en: 'ABAP SQL functions' },
  cds: { de: 'CDS-Funktionen', en: 'CDS functions' },
  hana: { de: 'HANA-SQL-Funktionen', en: 'HANA SQL functions' },
};

export const API_KIND_ONE = {
  statement: { de: 'ABAP-Anweisung', en: 'ABAP statement' },
  builtin: { de: 'Eingebaute Funktion', en: 'Built-in function' },
  method: { de: 'Methode', en: 'Method' },
  function: { de: 'Funktionsbaustein', en: 'Function module' },
  sql: { de: 'ABAP-SQL-Funktion', en: 'ABAP SQL function' },
  cds: { de: 'CDS-Funktion', en: 'CDS function' },
  hana: { de: 'HANA-SQL-Funktion', en: 'HANA SQL function' },
};

export const DIRECTIONS = {
  'local-to-utc': { de: 'Ortszeit → UTC', en: 'Local time → UTC' },
  'utc-to-local': { de: 'UTC → Ortszeit', en: 'UTC → local time' },
  lookup: { de: 'Abfrage', en: 'Lookup' },
  arithmetic: { de: 'Rechnen', en: 'Arithmetic' },
};

// Kinds of case: plural for group rows, singular for an attribute row.
export const CASE_KINDS = {
  zeitpunkt: { de: 'Zeitpunkte', en: 'Instants' },
  eingabe: { de: 'Besondere Eingaben', en: 'Special inputs' },
  umgebung: { de: 'Umgebung (ohne Zeitpunkt-Eingabe)', en: 'Environment (no instant input)' },
};

export const CASE_KIND_ONE = {
  zeitpunkt: { de: 'Zeitpunkt', en: 'Instant' },
  eingabe: { de: 'Besondere Eingabe', en: 'Special input' },
  umgebung: { de: 'Umgebung (ohne Zeitpunkt-Eingabe)', en: 'Environment (no instant input)' },
};

// Product label of a run, from system.product (defined with the cell texts).
export { PRODUCTS };

const EVERY = { de: 'jede Seite', en: 'every page' };
const HOME = { de: 'Startseite', en: 'home page' };

// The key binding table (misconceptions page). F8 and F4 belong to the time
// field of the home page.
export const KEY_BINDINGS = [
  { key: 'Enter', fn: { de: 'Im Befehlsfeld: zur API oder zum Fall springen', en: 'In the command field: jump to the API or case' }, where: EVERY },
  { key: 'F8', fn: { de: 'Ausführen', en: 'Execute' }, where: HOME },
  { key: 'F4', fn: { de: 'Wertehilfe: Liste der Fälle', en: 'Value help: list of cases' }, where: HOME },
  { key: 'F1', fn: { de: 'Hilfe zum Feld', en: 'Help for the field' }, where: EVERY },
  { key: 'F3', fn: { de: 'Zurück', en: 'Back' }, where: { de: 'jede Seite außer der Startseite', en: 'every page except the home page' } },
  { key: 'Shift+F3', fn: { de: 'Beenden (zur Startseite)', en: 'Exit (to the home page)' }, where: EVERY },
  { key: 'F12', fn: { de: 'Abbrechen (auf der Startseite: Eingabe leeren)', en: 'Cancel (on the home page: clear the input)' }, where: EVERY },
  { key: 'Esc', fn: { de: 'wie F12; schließt zuerst einen offenen Dialog oder das Menü', en: 'like F12; closes an open dialog or the menu first' }, where: EVERY },
];

// Content of the misconceptions page (design, appendix B). `context` names
// the statement or API and the input; `cases` links matching cases (only
// those that exist in the catalogue are shown).
export const MISCONCEPTIONS = [
  {
    title: { de: 'Kontinuierliche Systemzeit', en: 'Continuous system time' },
    context: {
      de: '`CL_ABAP_TSTMP=>SYSTEMTSTMP_SYST2UTC`, `SYSTEMTSTMP_UTC2SYST`, `SYSTEMTSTMP_LOC2SYST` mit einer Ortszeit in der doppelten Stunde, z. B. 25.10.2026 02:30',
      en: '`CL_ABAP_TSTMP=>SYSTEMTSTMP_SYST2UTC`, `SYSTEMTSTMP_UTC2SYST`, `SYSTEMTSTMP_LOC2SYST` with a local time in the repeated hour, e.g. 25 Oct 2026 02:30',
    },
    body: {
      de: 'Diese Methoden rechnen in „kontinuierlicher Systemzeit“: In der doppelten Stunde läuft die SAP-Uhr mit halber Geschwindigkeit (SAP-Hinweis 7417, Profilparameter `zdate/DSTswitch_contloctime`). Ergebnis: 02:15 statt 02:30.',
      en: 'These methods compute in “continuous system time”: during the repeated hour the SAP clock runs at half speed (SAP Note 7417, profile parameter `zdate/DSTswitch_contloctime`). Result: 02:15 instead of 02:30.',
    },
    cases: ['he-doppelt-1', 'he-doppelt-2'],
  },
  {
    title: { de: 'ABAP- und HANA-Zeitzonendaten', en: 'ABAP and HANA time zone data' },
    context: {
      de: 'HANA-SQL `UTCTOLOCAL`/`LOCALTOUTC` im Vergleich zu `CONVERT`, Zone `\'CET\'`, beliebiger Zeitpunkt',
      en: 'HANA SQL `UTCTOLOCAL`/`LOCALTOUTC` compared with `CONVERT`, zone `\'CET\'`, any instant',
    },
    body: {
      de: 'Die Zeitzonendaten von ABAP und HANA können voneinander abweichen. Eine HANA-Datenbank hat nur einen Satz Zeitzonendaten; `\'platform\'` nutzt die Daten des Betriebssystems.',
      en: 'The time zone data of ABAP and HANA can differ. A HANA database holds only one set of time zone data; `\'platform\'` uses the data of the operating system.',
    },
    cases: [],
  },
  {
    title: { de: '„MEZ ist immer UTC+1“', en: '“CET is always UTC+1”' },
    context: {
      de: '`CONVERT DATE … TIME … INTO TIME STAMP … TIME ZONE \'CET\'` mit 15.07.2026 12:00',
      en: '`CONVERT DATE … TIME … INTO TIME STAMP … TIME ZONE \'CET\'` with 15 July 2026 12:00',
    },
    body: {
      de: 'Falsch: `CET` kennt in SAP Sommerzeit nach den Regeln in `TTZDV`; im Sommer 2026 gilt also UTC+2. Für welche Jahre die Regeln Sommerzeit vorsehen, zeigt der Fall „SAP-Regeln vor 1996 und vor 1990“ (`historisch`).',
      en: 'Wrong: in SAP, `CET` has summer time according to the rules in `TTZDV`, so UTC+2 applies in summer 2026. For which years the rules provide summer time is shown by the case “Dates before 1996 and before 1990” (`historisch`).',
    },
    cases: ['sommer', 'historisch'],
  },
  {
    title: { de: '„`TIME ZONE` in `INTO TIME STAMP` ist die Zielzone“', en: '“`TIME ZONE` in `INTO TIME STAMP` is the target zone”' },
    context: {
      de: '`CONVERT DATE d TIME t INTO TIME STAMP ts TIME ZONE tz`',
      en: '`CONVERT DATE d TIME t INTO TIME STAMP ts TIME ZONE tz`',
    },
    body: {
      de: 'Es ist die Quellzone: die Zone, in der Datum und Uhrzeit gelesen werden. Das Ergebnis ist immer UTC.',
      en: 'It is the source zone: the zone in which date and time are read. The result is always UTC.',
    },
    cases: ['winter'],
  },
  {
    title: { de: '„`sy-subrc` = 4 heißt Sommerzeitproblem“', en: '“`sy-subrc` = 4 means a summer time problem”' },
    context: {
      de: '`CONVERT … TIME ZONE tz` mit leerer Zone `tz`',
      en: '`CONVERT … TIME ZONE tz` with an empty zone `tz`',
    },
    body: {
      de: '`sy-subrc` = 4 heißt: leere Zone.',
      en: '`sy-subrc` = 4 means: empty time zone.',
    },
    cases: ['initial'],
  },
  {
    title: { de: 'Benutzerzone ist nicht Systemzone', en: 'User zone is not system zone' },
    context: {
      de: '`sy-zonlo`, `TZON_GET_USER_TIMEZONE` im Vergleich zu `GET_SYSTEM_TIMEZONE`, Tabelle `TTZCU`',
      en: '`sy-zonlo`, `TZON_GET_USER_TIMEZONE` compared with `GET_SYSTEM_TIMEZONE`, table `TTZCU`',
    },
    body: {
      de: '`sy-zonlo` ist die Zeitzone des Benutzers, nicht die des Systems (`TTZCU`).',
      en: '`sy-zonlo` is the time zone of the user, not that of the system (`TTZCU`).',
    },
    cases: ['umgebung-benutzerzone', 'umgebung-systemzone'],
  },
  {
    title: { de: 'Falsche Regeldaten', en: 'Wrong rule data' },
    context: {
      de: 'Zonen `GMTUK` und `\'UTC+1\'` in `CONVERT` und den Funktionsbausteinen',
      en: 'Zones `GMTUK` and `\'UTC+1\'` in `CONVERT` and the function modules',
    },
    body: {
      de: 'Manche Systeme hatten falsche Regeldaten (etwa für `GMTUK`, behoben per SAP-Hinweis). Und `\'UTC+1\'` statt `\'CET\'` kennt keine Sommerzeit.',
      en: 'Some systems had wrong rule data (for example for `GMTUK`, fixed by an SAP Note). And `\'UTC+1\'` instead of `\'CET\'` knows no summer time.',
    },
    cases: ['zone'],
  },
  {
    title: { de: 'Vorab beobachtet, mit dem Messpaket noch zu bestätigen', en: 'Observed beforehand, still to be confirmed with the measurement package' },
    context: {
      de: '`CONVERT TIME STAMP`, `CONVERT DATE … INTO TIME STAMP` und die `utclong`-Formen mit initialen, ungültigen und historischen Eingaben',
      en: '`CONVERT TIME STAMP`, `CONVERT DATE … INTO TIME STAMP` and the `utclong` forms with initial, invalid and historic inputs',
    },
    body: {
      de: 'Beobachtet, aber noch nicht mit dem Messpaket bestätigt: Eine ungültige Quelle scheint Vorrang vor einer unbekannten Zone zu haben; Zeitstempel 0 und Datum `00000000` wurden als ungültig gemeldet (`sy-subrc` = 12); eine leere Zone schrieb trotzdem die Ziele; `CET` zeigte vor 1990 keine Sommerzeit und beendete sie 1990–1995 im September; die Lücke von 1582 war in den gepackten Formen gültig, in den `utclong`-Formen nicht. Die verlinkten Fälle werden das messen.',
      en: 'Observed, but not yet confirmed with the measurement package: an invalid source appears to take precedence over an unknown zone; time stamp 0 and date `00000000` were reported as invalid (`sy-subrc` = 12); an empty zone still wrote the targets; `CET` showed no summer time before 1990 and ended it in September from 1990 to 1995; the gap of 1582 was valid in the packed forms but not in the `utclong` forms. The linked cases will measure this.',
    },
    cases: ['ungueltig', 'zone', 'initial', 'historisch', 'rand'],
  },
];

// Returns the text for key in lang with {0}, {1}, … replaced.
export function t(key, lang, ...args) {
  const entry = T[key];
  if (!entry || typeof entry[lang] !== 'string') {
    throw new Error(`i18n: missing text ${key}.${lang}`);
  }
  return entry[lang].replace(/\{(\d)\}/g, (_, i) => String(args[Number(i)]));
}
