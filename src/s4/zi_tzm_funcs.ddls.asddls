@AccessControl.authorizationCheck: #NOT_REQUIRED
@EndUserText.label: 'Time zone measurement: CDS functions'
define view entity zi_tzm_funcs
  with parameters
    p_ts   : abap.dec(15,0),
    p_date : abap.dats,
    p_time : abap.tims,
    p_tz   : abap.char(6)
  as select from ztzm_one
{
  key ztzm_one.k as k,

      // utc to local, from p_ts and p_tz
      tstmp_to_dats( $parameters.p_ts, cast( $parameters.p_tz as abap.char(6) ), $session.client, 'NULL' ) as dats_null,
      case when tstmp_to_dats( $parameters.p_ts, cast( $parameters.p_tz as abap.char(6) ), $session.client, 'NULL' ) is null
        then 'X' else ' ' end as dats_isnull,
      tstmp_to_dats( $parameters.p_ts, cast( $parameters.p_tz as abap.char(6) ), $session.client, 'INITIAL' ) as dats_init,
      tstmp_to_tims( $parameters.p_ts, cast( $parameters.p_tz as abap.char(6) ), $session.client, 'NULL' ) as tims_null,
      case when tstmp_to_tims( $parameters.p_ts, cast( $parameters.p_tz as abap.char(6) ), $session.client, 'NULL' ) is null
        then 'X' else ' ' end as tims_isnull,
      tstmp_to_tims( $parameters.p_ts, cast( $parameters.p_tz as abap.char(6) ), $session.client, 'INITIAL' ) as tims_init,
      tstmp_to_dst( $parameters.p_ts, cast( $parameters.p_tz as abap.char(6) ), $session.client, 'NULL' ) as dst_null,
      case when tstmp_to_dst( $parameters.p_ts, cast( $parameters.p_tz as abap.char(6) ), $session.client, 'NULL' ) is null
        then 'X' else ' ' end as dst_isnull,
      tstmp_to_dst( $parameters.p_ts, cast( $parameters.p_tz as abap.char(6) ), $session.client, 'INITIAL' ) as dst_init,

      // local to utc, from p_date, p_time and p_tz
      dats_tims_to_tstmp( $parameters.p_date, $parameters.p_time, cast( $parameters.p_tz as abap.char(6) ), $session.client, 'NULL' ) as tstmp_null,
      case when dats_tims_to_tstmp( $parameters.p_date, $parameters.p_time, cast( $parameters.p_tz as abap.char(6) ), $session.client, 'NULL' ) is null
        then 'X' else ' ' end as tstmp_isnull,
      dats_tims_to_tstmp( $parameters.p_date, $parameters.p_time, cast( $parameters.p_tz as abap.char(6) ), $session.client, 'INITIAL' ) as tstmp_init,

      // queries
      abap_system_timezone( $session.client, 'NULL' ) as system_tz_null,
      case when abap_system_timezone( $session.client, 'NULL' ) is null
        then 'X' else ' ' end as system_tz_isnull,
      abap_system_timezone( $session.client, 'INITIAL' ) as system_tz_init,
      abap_user_timezone( $session.user, $session.client, 'NULL' ) as user_tz_null,
      case when abap_user_timezone( $session.user, $session.client, 'NULL' ) is null
        then 'X' else ' ' end as user_tz_isnull,
      abap_user_timezone( $session.user, $session.client, 'INITIAL' ) as user_tz_init
}
