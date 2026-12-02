// The answer boxes of the start page: hand-written, short, and checked against
// the measurement. Every claim a snippet makes is a `proof` entry: the API,
// the case/variant ("case/variant") and what the measurement must show there
// (subset of outcome, sy_subrc, outputs, unchanged). tools/test/answers.test.mjs
// compares every entry with the merged data of every run, so a snippet cannot
// drift from the measurement.
//
// Fields per box:
//   id, title, api (the recommended API: its verdict comes from the data),
//   summary (de/en, `code` markup), snippet (de/en, plain ABAP valid on 7.50),
//   avoid [{ api, reason }], proof [{ api, at, expect }].

const P = (api, at, expect) => ({ api, at, expect });
const SUBRC = (n, unchanged) => ({ sy_subrc: n, ...(unchanged ? { unchanged } : {}) });
const CDTS = 'convert_date_into_time_stamp';
const CTS = 'convert_time_stamp';
const SYST2UTC = 'cl_abap_tstmp_systemtstmp_syst2utc';
const UTC2SYST = 'cl_abap_tstmp_systemtstmp_utc2syst';

export const ANSWERS = [
  {
    id: 'local-to-utc',
    title: { de: 'Ortszeit nach UTC', en: 'Local time to UTC' },
    api: CDTS,
    summary: {
      de: '`CONVERT DATE … INTO TIME STAMP … TIME ZONE` prüft die Eingabe und meldet Fehler über `sy-subrc`. Bei 12 und 8 bleibt das Ziel unverändert.',
      en: '`CONVERT DATE … INTO TIME STAMP … TIME ZONE` checks the input and reports errors through `sy-subrc`. With 12 and 8 the target stays unchanged.',
    },
    snippet: {
      de: `DATA lv_utc TYPE timestamp.

CONVERT DATE iv_date TIME iv_time
        INTO TIME STAMP lv_utc TIME ZONE 'CET'.
CASE sy-subrc.
  WHEN 0.
    " lv_utc ist gesetzt
  WHEN 12.
    " Datum initial/ungültig oder Zeit in der fehlenden Stunde: lv_utc unverändert
  WHEN OTHERS.
    " 8: Zone unbekannt (auch kleingeschrieben), lv_utc unverändert
    " 4: Zone leer, lv_utc enthält die Eingabe, als wäre sie UTC
ENDCASE.`,
      en: `DATA lv_utc TYPE timestamp.

CONVERT DATE iv_date TIME iv_time
        INTO TIME STAMP lv_utc TIME ZONE 'CET'.
CASE sy-subrc.
  WHEN 0.
    " lv_utc is set
  WHEN 12.
    " date initial/invalid or time in the missing hour: lv_utc unchanged
  WHEN OTHERS.
    " 8: unknown zone (lower case too), lv_utc unchanged
    " 4: empty zone, lv_utc holds the input as if it were UTC
ENDCASE.`,
    },
    avoid: [{
      api: SYST2UTC,
      reason: {
        de: 'meldet in der fehlenden Stunde keinen Fehler und liefert in der doppelten Stunde keine der beiden Lesarten',
        en: 'reports no error in the missing hour and gives neither reading in the repeated hour',
      },
    }],
    proof: [
      P(CDTS, 'winter/zeitpunkt', { sy_subrc: 0, outputs: { timestamp: '20260115110000' } }),
      P(CDTS, 'sommer/zeitpunkt', { sy_subrc: 0, outputs: { timestamp: '20260715100000' } }),
      P(CDTS, 'fr-luecke/ortszeit', SUBRC(12, ['timestamp'])),
      P(CDTS, 'initial/datum-0', SUBRC(12, ['timestamp'])),
      P(CDTS, 'ungueltig/31-februar', SUBRC(12, ['timestamp'])),
      P(CDTS, 'zone/unbekannt', SUBRC(8, ['timestamp'])),
      P(CDTS, 'zone/klein', SUBRC(8, ['timestamp'])),
      P(CDTS, 'initial/zone-leer', { sy_subrc: 4, outputs: { timestamp: '20260115120000' } }),
      P(SYST2UTC, 'he-doppelt-1/ohne-offset', { outputs: { UTC_TSTMP: '20261025010000' } }),
    ],
  },
  {
    id: 'utc-to-local',
    title: { de: 'UTC nach Ortszeit', en: 'UTC to local time' },
    api: CTS,
    summary: {
      de: '`CONVERT TIME STAMP … TIME ZONE` liefert Datum, Uhrzeit und Sommerzeitkennzeichen und meldet Fehler über `sy-subrc`.',
      en: '`CONVERT TIME STAMP … TIME ZONE` returns date, time and the daylight saving flag and reports errors through `sy-subrc`.',
    },
    snippet: {
      de: `DATA: lv_date TYPE d, lv_time TYPE t, lv_dst TYPE c LENGTH 1.

CONVERT TIME STAMP iv_utc TIME ZONE 'CET'
        INTO DATE lv_date TIME lv_time DAYLIGHT SAVING TIME lv_dst.
CASE sy-subrc.
  WHEN 0.
    " lv_dst = 'X': Sommerzeit (MESZ), ' ': Winterzeit (MEZ)
  WHEN 12.
    " Zeitstempel 0 oder ungültig: Ziele unverändert
  WHEN OTHERS.
    " 8: Zone unbekannt (auch kleingeschrieben), Ziele unverändert
    " 4: Zone leer, Ziele enthalten die UTC-Werte
ENDCASE.`,
      en: `DATA: lv_date TYPE d, lv_time TYPE t, lv_dst TYPE c LENGTH 1.

CONVERT TIME STAMP iv_utc TIME ZONE 'CET'
        INTO DATE lv_date TIME lv_time DAYLIGHT SAVING TIME lv_dst.
CASE sy-subrc.
  WHEN 0.
    " lv_dst = 'X': summer time (CEST), ' ': winter time (CET)
  WHEN 12.
    " timestamp 0 or invalid: targets unchanged
  WHEN OTHERS.
    " 8: unknown zone (lower case too), targets unchanged
    " 4: empty zone, targets hold the UTC values
ENDCASE.`,
    },
    avoid: [{
      api: UTC2SYST,
      reason: {
        de: 'weicht in der doppelten Stunde vom Kalender ab (00:30 UTC ergibt 02:15 statt 02:30)',
        en: 'departs from the calendar in the repeated hour (00:30 UTC gives 02:15 instead of 02:30)',
      },
    }],
    proof: [
      P(CTS, 'winter/zeitpunkt', { sy_subrc: 0, outputs: { date: '20260115', time: '120000', dst: ' ' } }),
      P(CTS, 'sommer/zeitpunkt', { sy_subrc: 0, outputs: { date: '20260715', time: '120000', dst: 'X' } }),
      P(CTS, 'initial/ts-0', SUBRC(12, ['date', 'time', 'dst'])),
      P(CTS, 'ungueltig/ts-30-februar', SUBRC(12, ['date', 'time', 'dst'])),
      P(CTS, 'zone/unbekannt', SUBRC(8, ['date', 'time', 'dst'])),
      P(CTS, 'zone/klein', SUBRC(8, ['date', 'time', 'dst'])),
      P(CTS, 'initial/zone-leer', { sy_subrc: 4, outputs: { date: '20260115', time: '110000' } }),
      P(UTC2SYST, 'he-doppelt-1/sommerzeit', { outputs: { SYST_DATE: '20261025', SYST_TIME: '021500' } }),
    ],
  },
  {
    id: 'missing-hour',
    title: { de: 'Fehlende Stunde (März)', en: 'Missing hour (March)' },
    api: CDTS,
    summary: {
      de: 'Am 29.03.2026 gibt es 02:00 bis 02:59:59 Ortszeit nicht. `CONVERT DATE … INTO TIME STAMP` meldet das mit `sy-subrc` 12, auch mit `DAYLIGHT SAVING TIME` `\'X\'` oder `\' \'`. Das Ziel bleibt unverändert.',
      en: 'On 29 March 2026 local time 02:00 to 02:59:59 does not exist. `CONVERT DATE … INTO TIME STAMP` reports it with `sy-subrc` 12, also with `DAYLIGHT SAVING TIME` `\'X\'` or `\' \'`. The target stays unchanged.',
    },
    snippet: {
      de: `DATA lv_utc TYPE timestamp.

" 29.03.2026 02:30 gibt es nicht (Uhr springt von 02:00 auf 03:00)
CONVERT DATE '20260329' TIME '023000'
        INTO TIME STAMP lv_utc TIME ZONE 'CET'.
IF sy-subrc = 12.
  " lv_utc unverändert: Eingabe ablehnen. Ein Kennzeichen hilft nicht,
  " DAYLIGHT SAVING TIME 'X' und ' ' ergeben ebenfalls 12.
ELSEIF sy-subrc = 0.
  " lv_utc ist gesetzt
ENDIF.`,
      en: `DATA lv_utc TYPE timestamp.

" 29.03.2026 02:30 does not exist (clocks jump from 02:00 to 03:00)
CONVERT DATE '20260329' TIME '023000'
        INTO TIME STAMP lv_utc TIME ZONE 'CET'.
IF sy-subrc = 12.
  " lv_utc unchanged: reject the input. A flag does not help,
  " DAYLIGHT SAVING TIME 'X' and ' ' give 12 as well.
ELSEIF sy-subrc = 0.
  " lv_utc is set
ENDIF.`,
    },
    avoid: [{
      api: SYST2UTC,
      reason: {
        de: 'meldet keinen Fehler (`sy-subrc` 0), das Ziel bleibt unverändert',
        en: 'reports no error (`sy-subrc` 0), the target stays unchanged',
      },
    }],
    proof: [
      P(CDTS, 'fr-luecke/ortszeit', SUBRC(12, ['timestamp'])),
      P(CDTS, 'fr-luecke/ortszeit-0200', SUBRC(12, ['timestamp'])),
      P(CDTS, 'fr-luecke/ortszeit-0259', SUBRC(12, ['timestamp'])),
      P(CDTS, 'daylight/luecke-x', SUBRC(12, ['timestamp'])),
      P(CDTS, 'daylight/luecke-leer', SUBRC(12, ['timestamp'])),
      P(SYST2UTC, 'fr-luecke/ortszeit', { sy_subrc: 0, unchanged: ['UTC_TSTMP'] }),
    ],
  },
  {
    id: 'repeated-hour',
    title: { de: 'Doppelte Stunde (Oktober)', en: 'Repeated hour (October)' },
    api: CDTS,
    summary: {
      de: 'Am 25.10.2026 kommt 02:00 bis 02:59:59 zweimal vor. Ohne Angabe gilt die erste Lesart (Sommerzeit). Mit `DAYLIGHT SAVING TIME` wählst du: `\'X\'` Sommerzeit, `\' \'` Winterzeit.',
      en: 'On 25 October 2026 02:00 to 02:59:59 occurs twice. Without a flag the first reading (summer time) applies. `DAYLIGHT SAVING TIME` chooses: `\'X\'` summer time, `\' \'` winter time.',
    },
    snippet: {
      de: `DATA lv_utc TYPE timestamp.

" 25.10.2026 02:30 kommt zweimal vor, das Kennzeichen wählt die Lesart
CONVERT DATE '20261025' TIME '023000' DAYLIGHT SAVING TIME 'X'
        INTO TIME STAMP lv_utc TIME ZONE 'CET'.  " Sommerzeit: 00:30:00 UTC
CONVERT DATE '20261025' TIME '023000' DAYLIGHT SAVING TIME ' '
        INTO TIME STAMP lv_utc TIME ZONE 'CET'.  " Winterzeit: 01:30:00 UTC
" ohne Kennzeichen gilt die erste Lesart (Sommerzeit)
IF sy-subrc <> 0.
  " 12 bei jedem anderen Kennzeichen, z. B. 'Y': lv_utc unverändert
ENDIF.`,
      en: `DATA lv_utc TYPE timestamp.

" 25.10.2026 02:30 occurs twice, the flag chooses the reading
CONVERT DATE '20261025' TIME '023000' DAYLIGHT SAVING TIME 'X'
        INTO TIME STAMP lv_utc TIME ZONE 'CET'.  " summer time: 00:30:00 UTC
CONVERT DATE '20261025' TIME '023000' DAYLIGHT SAVING TIME ' '
        INTO TIME STAMP lv_utc TIME ZONE 'CET'.  " winter time: 01:30:00 UTC
" without a flag the first reading (summer time) applies
IF sy-subrc <> 0.
  " 12 for any other flag, e.g. 'Y': lv_utc unchanged
ENDIF.`,
    },
    avoid: [{
      api: SYST2UTC,
      reason: {
        de: 'liefert für 02:30 den Wert 01:00 UTC, weder 00:30 noch 01:30',
        en: 'gives 01:00 UTC for 02:30, neither 00:30 nor 01:30',
      },
    }],
    proof: [
      P(CDTS, 'daylight/doppelt-x', { sy_subrc: 0, outputs: { timestamp: '20261025003000' } }),
      P(CDTS, 'daylight/doppelt-leer', { sy_subrc: 0, outputs: { timestamp: '20261025013000' } }),
      P(CDTS, 'he-doppelt-1/ohne-offset', { sy_subrc: 0, outputs: { timestamp: '20261025003000' } }),
      P(CDTS, 'daylight/doppelt-ungueltig', SUBRC(12, ['timestamp'])),
      P(SYST2UTC, 'he-doppelt-1/ohne-offset', { outputs: { UTC_TSTMP: '20261025010000' } }),
    ],
  },
  {
    id: 'now',
    title: { de: 'Aktuelle Zeit', en: 'Current time' },
    api: 'tz_utc_systemclock',
    summary: {
      de: 'Aktuelles UTC liefert `TZ_UTC_SYSTEMCLOCK` (R/3 und S/4, nicht freigegeben); die Ortszeit des Benutzers `TZ_USER_SYSTEMCLOCK`. Welche Zeit `GET TIME STAMP FIELD` und `utclong_current( )` liefern, zeigt die Messung nicht.',
      en: 'Current UTC comes from `TZ_UTC_SYSTEMCLOCK` (R/3 and S/4, not released); the user local time from `TZ_USER_SYSTEMCLOCK`. Which time `GET TIME STAMP FIELD` and `utclong_current( )` give, the measurement does not show.',
    },
    snippet: {
      de: `DATA: lv_date TYPE d, lv_time TYPE t, lv_ts TYPE timestamp.

CALL FUNCTION 'TZ_UTC_SYSTEMCLOCK'
  IMPORTING
    utc_date      = lv_date
    utc_time      = lv_time
    utc_timestamp = lv_ts.
IF sy-subrc <> 0.
  " in der Messung 0, andere Werte sind nicht gemessen: als Fehler behandeln
ENDIF.
" Ortszeit des Benutzers: TZ_USER_SYSTEMCLOCK (user_date, user_time, user_timestamp)`,
      en: `DATA: lv_date TYPE d, lv_time TYPE t, lv_ts TYPE timestamp.

CALL FUNCTION 'TZ_UTC_SYSTEMCLOCK'
  IMPORTING
    utc_date      = lv_date
    utc_time      = lv_time
    utc_timestamp = lv_ts.
IF sy-subrc <> 0.
  " 0 in the measurement, other values are not measured: treat as an error
ENDIF.
" user local time: TZ_USER_SYSTEMCLOCK (user_date, user_time, user_timestamp)`,
    },
    avoid: [{
      api: 'cl_abap_context_info_get_system_time',
      reason: {
        de: 'liefert trotz des Namens UTC, nicht die Ortszeit des Systems (nur S/4)',
        en: 'returns UTC despite its name, not the system local time (S/4 only)',
      },
    }],
    proof: [
      P('tz_utc_systemclock', 'umgebung-jetzt/jetzt', { sy_subrc: 0 }),
      P('tz_user_systemclock', 'umgebung-jetzt/jetzt', { sy_subrc: 0 }),
      P('cl_abap_context_info_get_system_time', 'umgebung-jetzt/jetzt', { sy_subrc: 0 }),
    ],
  },
];
