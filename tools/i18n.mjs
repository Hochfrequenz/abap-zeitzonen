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
  de: 'SAP, R/3, S/4HANA und SAP GUI sind Marken oder eingetragene Marken der SAP SE in Deutschland und weiteren Ländern. Die Seite ist an das SAP GUI angelehnt, kein Angebot der SAP SE und nicht mit ihr verbunden.',
  en: 'SAP, R/3, S/4HANA and SAP GUI are trademarks or registered trademarks of SAP SE in Germany and other countries. The site is modelled on the SAP GUI, not an offering of SAP SE and not affiliated with it.',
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
    de: 'Die Seite ist wie ein SAP-Bild aufgebaut: oben Menüleiste und Befehlsfeld, unten die Statusleiste. F1 Hilfe zum Feld, F3 zurück, Umschalt+F3 beenden, F12 oder Esc abbrechen. Alle Tasten stehen unter Hilfe → Missverständnisse.',
    en: 'The page is laid out like a SAP screen: menu bar and command field on top, status bar at the bottom. F1 field help, F3 back, Shift+F3 exit, F12 or Esc cancel. All keys are listed under Help → Misconceptions.',
  },
  helpHome: {
    de: 'Zeitpunkt eingeben und mit F8 oder Enter ausführen. F4 öffnet die Liste der Fälle. F1 Hilfe zum Feld, Umschalt+F3 beenden, F12 oder Esc abbrechen (leert die Eingabe). Alle Tasten stehen unter Hilfe → Missverständnisse.',
    en: 'Enter an instant and run it with F8 or Enter. F4 opens the list of cases. F1 field help, Shift+F3 exit, F12 or Esc cancel (clears the input). All keys are listed under Help → Misconceptions.',
  },
  helpOkCode: {
    de: 'Befehlsfeld: Fallkennung (z. B. he-doppelt-1) oder API-Name eingeben, Enter springt dorthin. Ein führendes /n und die Groß-/Kleinschreibung werden ignoriert.',
    en: 'Command field: type a case ID (e.g. he-doppelt-1) or an API name, Enter jumps there. A leading /n and upper/lower case are ignored.',
  },
  helpInstant: {
    de: 'Zeitpunkt: Datum und Uhrzeit als deutsche Ortszeit (2026-10-25 02:30), mit Offset (2026-10-25T02:30+01:00) oder als UTC (2026-10-25T00:30Z).',
    en: 'Instant: date and time as German local time (2026-10-25 02:30), with an offset (2026-10-25T02:30+01:00) or as UTC (2026-10-25T00:30Z).',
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
    de: 'Alle SAP-APIs zum Umrechnen zwischen MEZ/MESZ und UTC, nebeneinander gemessen. Dazu gehören ABAP-Anweisungen, Funktionsbausteine und Methoden.',
    en: 'All SAP APIs that convert between CET/CEST and UTC, measured side by side. That includes ABAP statements, function modules and methods.',
  },
  purposeDst: {
    de: 'Im Mittelpunkt stehen die Randfälle: die fehlende Stunde im März, die doppelte im Oktober, Tages- und Jahreswechsel, Schalttage, Initialwerte und ungültige Eingaben. Je nach API kommt ein anderes Ergebnis, ein `sy-subrc`, eine Ausnahme oder ein Kurzdump.',
    en: 'Most of it is edge cases: the missing hour in March, the repeated one in October, day and year changes, leap days, initial values, invalid input. Depending on the API you get a different result, a `sy-subrc`, an exception or a short dump.',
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
    de: 'Empfehlungen je Verwendung, mit Fällen belegt.',
    en: 'Recommendations per use, backed by cases.',
  },
  purposeHow: {
    de: 'Zeitpunkt eingeben und F8 drücken, Fall wählen oder API-Namen ins OK-Code-Feld schreiben.',
    en: 'Enter an instant and press F8, pick a case, or type an API name into the OK-code field.',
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
    de: 'Wertehilfe (F4): öffnet die Liste der benannten Fälle. Ein Fall trägt sein Beispiel ins Zeitpunktfeld ein und führt aus. Esc schließt die Liste.',
    en: 'Value help (F4): opens the list of named cases. A case puts its example into the instant field and executes. Esc closes the list.',
  },
  helpExecute: {
    de: 'Ausführen (F8 oder Enter im Zeitpunktfeld): zeigt für jede API, was sie zum eingegebenen Zeitpunkt liefert.',
    en: 'Execute (F8 or Enter in the instant field): shows what each API returns for the instant entered.',
  },
  valueHelpTitle: { de: 'Fälle auswählen (Wertehilfe)', en: 'Choose a case (value help)' },
  valueHelpIntro: {
    de: 'Ein Fall mit Zeitpunkt trägt sein Beispiel ins Feld ein und führt aus. Fälle ohne Zeitpunkt öffnen die Fallseite.',
    en: 'A case with an instant puts its example into the field and executes. Cases without an instant open the case page.',
  },
  valueHelpClose: { de: 'Abbrechen (Esc)', en: 'Cancel (Esc)' },
  colExample: { de: 'Beispiel-Eingabe', en: 'Example input' },
  noInstantInput: { de: 'ohne Zeitpunkt (zur Fallseite)', en: 'no instant (to the case page)' },
  resultArea: { de: 'Ergebnis der Auswahl', en: 'Result of the choice' },
  resultToCase: { de: 'Fall anzeigen', en: 'Display case' },
  casesLoadError: {
    de: 'cases.json ließ sich nicht laden. Die Auswahl geht deshalb nicht.',
    en: 'cases.json could not be loaded, so choosing a case does not work.',
  },
  groupCases: { de: 'Benannte Fälle', en: 'Named cases' },

  // Overviews
  apiOverviewTitle: { de: 'APIs: Übersicht', en: 'APIs: overview' },
  caseOverviewTitle: { de: 'Fälle: Übersicht', en: 'Cases: overview' },
  apiOverviewIntro: {
    de: 'Alle gemessenen APIs, nach Art gruppiert. Die Empfehlung ist eine Einschätzung und stützt sich auf gemessene Fälle.',
    en: 'All measured APIs, grouped by kind. The recommendation is a judgement call based on measured cases.',
  },
  caseOverviewIntro: {
    de: 'Deutsche Zeitpunkte aus 2026 und dem Schaltjahr 2024: normale Tage, die Umstellungstage mit fehlender und doppelter Stunde, Tages- und Jahreswechsel. Dazu historische Stichproben vor 1996, Kalenderränder, ungültige und initiale Eingaben, Zonenangaben und Abfragen der Umgebung. Jeder Fall hat eine oder mehrere Varianten.',
    en: 'German instants from 2026 and the leap year 2024: ordinary days, the switch days with the missing and the repeated hour, day and year changes. Also historic samples before 1996, calendar edges, invalid and initial input, time zone arguments and queries of the environment. Every case has one or more variants.',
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
  apiCallExample: { de: 'Beispiel aus dem Fall „{0}“. Die anderen Fälle setzen nur andere Eingabewerte ein.', en: 'Example from the case "{0}". The other cases just use other input values.' },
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
    de: 'Zu diesem Fall gibt es noch keine Messung. Jede Variante ist nicht gemessen.',
    en: 'No measurement for this case yet. Every variant is not measured.',
  },

  // Cells
  // Cell texts shared with the picker: notMeasured, differs, bothSystems,
  // allSystems, result, onlyOn, outcome*, unchanged (site-src/result-cells.mjs).
  ...CELL_TEXT,
  // Answer boxes on the home page
  answersTitle: { de: 'Kurz beantwortet', en: 'Short answers' },
  answersIntro: {
    de: 'Die Antworten beruhen auf den Messungen auf R/3 und S/4. Die Links unter dem Code führen zu den Belegen.',
    en: 'Based on the measurements on R/3 and S/4. The links under the code lead to the evidence.',
  },
  answerSnippet: { de: 'ABAP-Beispiel: {0}', en: 'ABAP example: {0}' },
  answerCopy: { de: 'Kopieren', en: 'Copy' },
  answerCopied: { de: 'Kopiert', en: 'Copied' },
  answerAvoid: { de: 'Meiden', en: 'Avoid' },
  answerEvidence: { de: 'Belege', en: 'Evidence' },
  answerApiPages: { de: 'APIs', en: 'APIs' },
  legendValues: {
    de: 'Werte wie `40404040404040` schreibt die Messung vor jedem Aufruf in die Ausgabeparameter (Sentinel). Steht so ein Wert im Ergebnis, hat die API den Parameter nicht gesetzt. „unverändert“ listet die Parameter, die ihren Startwert behalten haben.',
    en: 'Values like `40404040404040` are written into the output parameters before every call (sentinel). If one shows up in a result, the API never set that parameter. "Unchanged" lists the parameters that kept their start value.',
  },
  metaHome: {
    de: 'ABAP-Beispiele für Ortszeit nach UTC und zurück, mit fehlender und doppelter Stunde, gemessen auf R/3 und S/4.',
    en: 'ABAP examples for local time to UTC and back, including the missing and the repeated hour, measured on R/3 and S/4.',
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
    de: '{0} von {1} Fall-Varianten passen nicht zu dieser API und sind ausgeblendet. Sie nimmt die Eingabeart nicht an, z. B. Ortszeit statt Zeitstempel.',
    en: '{0} of {1} case variants do not fit this API and are hidden. It does not take that kind of input, e.g. local time instead of a time stamp.',
  },
  deviatesLegend: {
    de: '≠ Das Ergebnis weicht von dem ab, was die Mehrheit vergleichbarer APIs für dieselbe Eingabe liefert. Verglichen werden nur Umrechnungs-APIs, die auf die Eingabe reagieren, und nur Fälle mit echten Zeitpunkten und Umschaltungen. Ungültige und initiale Eingaben, Zonen, Randwerte und Umgebung zählen nicht. Gibt es keine klare Mehrheit oder weniger als drei APIs, wird nichts markiert.',
    en: '≠ The result differs from what the majority of comparable APIs return for the same input. Only conversion APIs that react to the input are compared, and only cases with real instants and switches. Invalid and initial input, zones, edge values and environment do not count. With no clear majority or fewer than three APIs nothing is marked.',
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
    de: 'Alle Messwerte stammen aus dem veröffentlichten Messpaket (ABAP, abapGit-Format) im Verzeichnis `src/` des Repositorys. Auf dem eigenen System liefert es eine vergleichbare JSON-Datei. Pro Lauf werden nur Produkt, Release, Kernel, Datenbank, Messdatum und die drei Umgebungseinstellungen veröffentlicht.',
    en: 'All measured values come from the published measurement package (ABAP, abapGit format) in the directory `src/` of the repository. On your own system it produces a comparable JSON file. Per run only product, release, kernel, database, date and the three environment settings are published.',
  },
  measIntroNone: {
    de: 'Gemessen wird mit dem Messpaket (ABAP, abapGit-Format) im Verzeichnis `src/` des Repositorys, auf einem R/3- und einem S/4-System. Pro Lauf kommen nur Produkt, Release, Kernel, Datenbank, Messdatum und drei Umgebungseinstellungen auf die Seite. Das sind die Systemzeitzone (`TTZCU`), die Zeitzone des messenden Benutzers (`sy-zonlo`) und der Profilparameter `zdate/DSTswitch_contloctime`.',
    en: 'Measuring will use the measurement package (ABAP, abapGit format) in the directory `src/` of the repository, on an R/3 and an S/4 system. Per run only product, release, kernel, database, date and three environment settings will go on the site. These are the system time zone (`TTZCU`), the time zone of the measuring user (`sy-zonlo`) and the profile parameter `zdate/DSTswitch_contloctime`.',
  },
  measNone: {
    de: 'Noch kein Messlauf. Die API-Übersicht ist leer und jeder Fall zeigt „nicht gemessen“.',
    en: 'No measurement run yet. The API overview is empty and every case shows "not measured".',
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
    de: 'Jeder Aufruf läuft per `CALL FUNCTION … DESTINATION \'NONE\'` in einer eigenen RFC-Sitzung. Ein Kurzdump trifft damit nur diesen einen Messwert. Nach jedem Aufruf wird die Verbindung geschlossen (Konstante `close_per` im Läufer), damit keine API den Zustand einer anderen erbt. Die Varianten laufen immer in der Reihenfolge der Katalogquelle. Vor jedem Aufruf bekommt jeder Ausgabeparameter einen Sentinel, einen gültigen Wert seines Typs. Behält er ihn, hat die API den Parameter nicht angefasst und er gilt als unverändert. Ein Lauf besteht aus Teilen (`ZCL_TZM_RUN_1` bis `_6`). Jeder Teil trägt eine in ABAP berechnete SHA-256-Prüfsumme über seine Ergebnisse, die beim Import geprüft wird. Das Paket schreibt nur in die eigene Tabelle `ZTZM_ONE` auf S/4 und ruft `TZON_SYS_DEFAULT` nie auf.',
    en: 'Every call runs in an RFC session of its own via `CALL FUNCTION … DESTINATION \'NONE\'`. A short dump therefore hits only that one measurement. The connection is closed after every call (constant `close_per` in the runner), so no API inherits state from another. The variants always run in the order of the catalogue source. Before each call every output parameter gets a sentinel, a valid value of its type. If it keeps it, the API did not touch the parameter and it counts as unchanged. A run consists of parts (`ZCL_TZM_RUN_1` to `_6`). Each part carries a SHA-256 digest over its results, computed in ABAP and checked on import. The package only writes to its own table `ZTZM_ONE` on S/4 and never calls `TZON_SYS_DEFAULT`.',
  },
  measPackage: { de: 'Das Messpaket im Repository', en: 'The measurement package in the repository' },
  measData: { de: 'Die zusammengeführten Daten als eine Datei:', en: 'The merged data as one file:' },

  // Misconceptions page
  miscTitle: { de: 'Hilfe: Missverständnisse', en: 'Help: misconceptions' },
  miscIntro: {
    de: 'Bekannte Fallen beim Umrechnen zwischen deutscher Zeit und UTC in ABAP. Sie stammen aus der Dokumentation und aus Community-Recherche. Als gemessen gelten sie erst, wenn ein Fall sie misst. Passende Fälle sind verlinkt. SAP-Hinweise stehen nur mit Nummer da.',
    en: 'Known traps when converting between German time and UTC in ABAP. They come from the documentation and from community research. They count as measured only once a case measures them. Matching cases are linked. SAP Notes are cited by number only.',
  },
  miscContext: { de: 'Betrifft', en: 'Applies to' },
  miscCases: { de: 'Passender Fall', en: 'Matching case' },
  keysHeading: { de: 'Tastenbelegung', en: 'Key bindings' },
  keysIntro: {
    de: 'Die Knöpfe auf der Seite gehen immer, die Tasten sind eine Abkürzung. Der Browser nimmt sich manche Tasten selbst (F12 öffnet oft die Entwicklerwerkzeuge, F3 ist „Weitersuchen“, F1 die Browserhilfe). Auf dem Mac liegen die F-Tasten oft hinter Fn.',
    en: 'The buttons on the page always work, the keys are a shortcut. The browser keeps some keys for itself (F12 often opens the developer tools, F3 is "find next", F1 the browser help). On a Mac the function keys often need Fn.',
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
      de: 'Diese Methoden rechnen in „kontinuierlicher Systemzeit“. In der doppelten Stunde läuft die SAP-Uhr dabei mit halber Geschwindigkeit (SAP-Hinweis 7417, Profilparameter `zdate/DSTswitch_contloctime`). Aus 02:30 wird 02:15.',
      en: 'These methods work in “continuous system time”. In the repeated hour the SAP clock runs at half speed (SAP Note 7417, profile parameter `zdate/DSTswitch_contloctime`). 02:30 becomes 02:15.',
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
      de: 'Die Zeitzonendaten von ABAP und HANA können voneinander abweichen. Eine HANA-Datenbank hat nur einen Satz Zeitzonendaten, und `\'platform\'` nimmt die des Betriebssystems.',
      en: 'The time zone data of ABAP and HANA can differ. A HANA database holds only one set of time zone data, and `\'platform\'` takes the one of the operating system.',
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
      de: 'Falsch. `CET` hat in SAP Sommerzeit nach den Regeln in `TTZDV`, im Sommer 2026 gilt also UTC+2. In welchen Jahren die Regeln Sommerzeit vorsehen, zeigt der Fall „SAP-Regeln vor 1996 und vor 1990“ (`historisch`).',
      en: 'Wrong. In SAP, `CET` has summer time according to the rules in `TTZDV`, so UTC+2 applies in summer 2026. The case “Dates before 1996 and before 1990” (`historisch`) shows in which years the rules have summer time.',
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
      de: 'Das ist die Quellzone, also die Zone, in der Datum und Uhrzeit gelesen werden. Das Ergebnis ist immer UTC.',
      en: 'It is the source zone, the zone in which date and time are read. The result is always UTC.',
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
      de: '`sy-subrc` = 4 bedeutet leere Zone.',
      en: '`sy-subrc` = 4 means an empty time zone.',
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
      de: '`sy-zonlo` ist die Zeitzone des Benutzers. Die des Systems steht in `TTZCU`.',
      en: '`sy-zonlo` is the time zone of the user. The one of the system is in `TTZCU`.',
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
      de: 'Manche Systeme hatten falsche Regeldaten, zum Beispiel für `GMTUK` (per SAP-Hinweis behoben). Und `\'UTC+1\'` statt `\'CET\'` kennt keine Sommerzeit.',
      en: 'Some systems had wrong rule data, for example for `GMTUK` (fixed by an SAP Note). And `\'UTC+1\'` instead of `\'CET\'` knows no summer time.',
    },
    cases: ['zone'],
  },
  {
    title: { de: 'Vorab beobachtet, noch nicht bestätigt', en: 'Observed beforehand, not confirmed yet' },
    context: {
      de: '`CONVERT TIME STAMP`, `CONVERT DATE … INTO TIME STAMP` und die `utclong`-Formen mit initialen, ungültigen und historischen Eingaben',
      en: '`CONVERT TIME STAMP`, `CONVERT DATE … INTO TIME STAMP` and the `utclong` forms with initial, invalid and historic inputs',
    },
    body: {
      de: 'Nur vorab beobachtet, mit dem Messpaket noch nicht bestätigt. Eine ungültige Quelle scheint Vorrang vor einer unbekannten Zone zu haben. Zeitstempel 0 und Datum `00000000` wurden als ungültig gemeldet (`sy-subrc` = 12). Eine leere Zone schrieb trotzdem die Ziele. `CET` zeigte vor 1990 keine Sommerzeit und beendete sie von 1990 bis 1995 im September. Die Lücke von 1582 war in den gepackten Formen gültig, in den `utclong`-Formen nicht. Die verlinkten Fälle sollen das messen.',
      en: 'Only observed beforehand, not confirmed with the measurement package yet. An invalid source appears to take precedence over an unknown zone. Time stamp 0 and date `00000000` were reported as invalid (`sy-subrc` = 12). An empty zone still wrote the targets. `CET` showed no summer time before 1990 and ended it in September from 1990 to 1995. The gap of 1582 was valid in the packed forms but not in the `utclong` forms. The linked cases are meant to measure this.',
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
