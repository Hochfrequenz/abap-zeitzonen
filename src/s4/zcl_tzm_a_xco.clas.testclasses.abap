" XCO_CP_TIME: the two call chains on a winter day, and a timestamp that is no moment.
CLASS ltcl_xco DEFINITION FINAL FOR TESTING RISK LEVEL HARMLESS DURATION SHORT.
  PRIVATE SECTION.
    METHODS utc_to_user FOR TESTING.
    METHODS user_to_utc FOR TESTING.
    METHODS short_timestamp FOR TESTING.
    METHODS run
      IMPORTING
        api_id        TYPE string
        case_id       TYPE string DEFAULT `winter`
        variant_id    TYPE string DEFAULT `zeitpunkt`
      RETURNING
        VALUE(result) TYPE zif_tzm_types=>ty_result.
ENDCLASS.

CLASS ltcl_xco IMPLEMENTATION.

  METHOD run.
    DATA(adapter) = CAST zif_tzm_adapter( NEW zcl_tzm_a_xco( ) ).
    DATA(apis) = zcl_tzm_catalog=>all( ).
    DATA(variants) = zcl_tzm_cases=>all( ).
    result = adapter->run( api     = apis[ id = api_id ]
                           variant = variants[ case_id = case_id variant_id = variant_id ] ).
  ENDMETHOD.


  METHOD utc_to_user.
    DATA(result) = run( `xco_cp_time__utc_to_user` ).
    cl_abap_unit_assert=>assert_equals( act = result-outcome
                                        exp = `value` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `date` ]-value
                                        exp = `20260115` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `time` ]-value
                                        exp = `120000` ).
    cl_abap_unit_assert=>assert_equals(
      act = result-call
      exp = `xco_cp_time=>moment( iv_year = 2026 iv_month = 1 iv_day = 15 iv_hour = 11 iv_minute = 0 `
         && `iv_second = 0 )->get_unix_timestamp( xco_cp_time=>time_zone->utc )`
         && `->get_moment( xco_cp_time=>time_zone->user )` ).
  ENDMETHOD.


  METHOD user_to_utc.
    DATA(result) = run( `xco_cp_time__user_to_utc` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `date` ]-value
                                        exp = `20260115` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `time` ]-value
                                        exp = `110000` ).
    cl_abap_unit_assert=>assert_char_cp( act = result-call
                                         exp = `*get_unix_timestamp( xco_cp_time=>time_zone->user )*` ).
  ENDMETHOD.


  METHOD short_timestamp.
    " A timestamp that is no 14 digit text is no moment: the result is an exception, not a dump.
    DATA(result) = run( api_id     = `xco_cp_time__utc_to_user`
                        case_id    = `initial`
                        variant_id = `ts-0` ).
    cl_abap_unit_assert=>assert_equals( act = result-outcome
                                        exp = `exception` ).
    cl_abap_unit_assert=>assert_char_cp( act = result-call
                                         exp = `*(input conversion)` ).
  ENDMETHOD.

ENDCLASS.
