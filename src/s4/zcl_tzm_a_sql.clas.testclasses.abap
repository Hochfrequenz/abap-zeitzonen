" ABAP SQL functions: the winter day for each function, an unknown zone with on_error FAIL and SET_TO_NULL.
CLASS ltcl_sql DEFINITION FINAL FOR TESTING RISK LEVEL HARMLESS DURATION SHORT.
  PRIVATE SECTION.
    METHODS tstmp_to_dats FOR TESTING.
    METHODS tstmp_to_tims FOR TESTING.
    METHODS tstmp_to_dst FOR TESTING.
    METHODS dats_tims_to_tstmp FOR TESTING.
    METHODS system_timezone FOR TESTING.
    METHODS user_timezone FOR TESTING.
    METHODS unknown_zone_null FOR TESTING.
    METHODS unknown_zone_fail FOR TESTING.
    METHODS zone_as_string FOR TESTING.
    METHODS run
      IMPORTING
        api_id        TYPE string
        case_id       TYPE string
        variant_id    TYPE string
      RETURNING
        VALUE(result) TYPE zif_tzm_types=>ty_result.
ENDCLASS.

CLASS ltcl_sql IMPLEMENTATION.

  METHOD run.
    DATA(adapter) = CAST zif_tzm_adapter( NEW zcl_tzm_a_sql( ) ).
    DATA(apis) = zcl_tzm_catalog=>all( ).
    DATA(variants) = zcl_tzm_cases=>all( ).
    result = adapter->run( api     = apis[ id = api_id ]
                           variant = variants[ case_id = case_id variant_id = variant_id ] ).
  ENDMETHOD.


  METHOD tstmp_to_dats.
    DATA(result) = run( api_id     = `sql_tstmp_to_dats__null`
                        case_id    = `winter`
                        variant_id = `zeitpunkt` ).
    cl_abap_unit_assert=>assert_equals( act = result-outcome
                                        exp = `value` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `result` ]-value
                                        exp = `20260115` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `is_null` ]-value
                                        exp = ` ` ).
    cl_abap_unit_assert=>assert_initial( result-unchanged ).
    cl_abap_unit_assert=>assert_equals(
      act = result-call
      exp = `SELECT SINGLE FROM ztzm_one FIELDS tstmp_to_dats( tstmp = 20260115110000, tzone = 'CET', `
         && `client = sy-mandt, on_error = sql_tstmp_to_dats=>set_to_null )` ).
  ENDMETHOD.


  METHOD tstmp_to_tims.
    DATA(result) = run( api_id     = `sql_tstmp_to_tims__fail`
                        case_id    = `winter`
                        variant_id = `zeitpunkt` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `result` ]-value
                                        exp = `120000` ).
    cl_abap_unit_assert=>assert_char_cp( act = result-call
                                         exp = `*on_error = sql_tstmp_to_tims=>fail )` ).
  ENDMETHOD.


  METHOD tstmp_to_dst.
    DATA(result) = run( api_id     = `sql_tstmp_to_dst__null`
                        case_id    = `winter`
                        variant_id = `zeitpunkt` ).
    cl_abap_unit_assert=>assert_equals( act = result-outcome
                                        exp = `value` ).
    cl_abap_unit_assert=>assert_not_initial( result-outputs ).
  ENDMETHOD.


  METHOD dats_tims_to_tstmp.
    DATA(result) = run( api_id     = `sql_dats_tims_to_tstmp__null`
                        case_id    = `winter`
                        variant_id = `zeitpunkt` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `result` ]-value
                                        exp = `20260115110000` ).
    cl_abap_unit_assert=>assert_char_cp(
      act = result-call
      exp = `*dats_tims_to_tstmp( date = '20260115', time = '120000', tzone = 'CET', *` ).
  ENDMETHOD.


  METHOD system_timezone.
    DATA(result) = run( api_id     = `sql_abap_system_timezone__null`
                        case_id    = `umgebung-systemzone`
                        variant_id = `systemzone` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `result` ]-value
                                        exp = `CET   ` ).
  ENDMETHOD.


  METHOD user_timezone.
    DATA(result) = run( api_id     = `sql_abap_user_timezone__fail`
                        case_id    = `umgebung-benutzerzone`
                        variant_id = `benutzerzone` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `result` ]-value
                                        exp = `CET   ` ).
    cl_abap_unit_assert=>assert_char_cp( act = result-call
                                         exp = `*abap_user_timezone( user = sy-uname, client = sy-mandt, *` ).
  ENDMETHOD.


  METHOD unknown_zone_null.
    DATA(result) = run( api_id     = `sql_tstmp_to_dats__null`
                        case_id    = `zone`
                        variant_id = `unbekannt` ).
    cl_abap_unit_assert=>assert_equals( act = result-outcome
                                        exp = `value` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `is_null` ]-value
                                        exp = `X` ).
  ENDMETHOD.


  METHOD unknown_zone_fail.
    DATA(result) = run( api_id     = `sql_tstmp_to_dats__fail`
                        case_id    = `zone`
                        variant_id = `unbekannt` ).
    cl_abap_unit_assert=>assert_equals( act = result-outcome
                                        exp = `exception` ).
    cl_abap_unit_assert=>assert_true( result-has_exception ).
  ENDMETHOD.


  METHOD zone_as_string.
    DATA(result) = run( api_id     = `sql_tstmp_to_dats__null`
                        case_id    = `zone`
                        variant_id = `als-string` ).
    cl_abap_unit_assert=>assert_char_cp( act = result-call
                                         exp = '*tzone = `CET`,*' ).
  ENDMETHOD.

ENDCLASS.
