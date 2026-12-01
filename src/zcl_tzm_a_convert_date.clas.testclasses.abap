" CONVERT DATE ... INTO TIME STAMP: a winter day, the repeated hour without offset, an empty
" zone and a daylight saving time flag.
CLASS ltcl_convert_date DEFINITION FINAL FOR TESTING RISK LEVEL HARMLESS DURATION SHORT.
  PRIVATE SECTION.
    METHODS winter FOR TESTING.
    METHODS repeated_hour FOR TESTING.
    METHODS empty_zone FOR TESTING.
    METHODS daylight_flag FOR TESTING.
    METHODS run
      IMPORTING
        case_id       TYPE string
        variant_id    TYPE string
      RETURNING
        VALUE(result) TYPE zif_tzm_types=>ty_result.
ENDCLASS.

CLASS ltcl_convert_date IMPLEMENTATION.

  METHOD run.
    DATA(adapter) = CAST zif_tzm_adapter( NEW zcl_tzm_a_convert_date( ) ).
    DATA(apis) = zcl_tzm_catalog=>all( ).
    DATA(variants) = zcl_tzm_cases=>all( ).
    result = adapter->run( api     = apis[ id = `convert_date_into_time_stamp` ]
                           variant = variants[ case_id = case_id variant_id = variant_id ] ).
  ENDMETHOD.


  METHOD winter.
    DATA(result) = run( case_id    = `winter`
                        variant_id = `zeitpunkt` ).
    cl_abap_unit_assert=>assert_equals( act = result-outcome
                                        exp = `value` ).
    cl_abap_unit_assert=>assert_true( result-has_subrc ).
    cl_abap_unit_assert=>assert_equals( act = result-sy_subrc
                                        exp = 0 ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `timestamp` ]-value
                                        exp = `20260115110000` ).
    cl_abap_unit_assert=>assert_equals(
      act = result-call
      exp = `CONVERT DATE '20260115' TIME '120000' INTO TIME STAMP timestamp TIME ZONE 'CET'` ).
  ENDMETHOD.


  METHOD repeated_hour.
    DATA(result) = run( case_id    = `he-doppelt-1`
                        variant_id = `ohne-offset` ).
    cl_abap_unit_assert=>assert_false( result-has_exception ).
    cl_abap_unit_assert=>assert_equals( act = lines( result-outputs ) + lines( result-unchanged )
                                        exp = 1 ).
    cl_abap_unit_assert=>assert_char_cp( act = result-call
                                         exp = `CONVERT DATE '20261025' TIME '023000' INTO*` ).
  ENDMETHOD.


  METHOD empty_zone.
    DATA(result) = run( case_id    = `initial`
                        variant_id = `zone-leer` ).
    cl_abap_unit_assert=>assert_false( xsdbool( line_exists( result-outputs[ value = `40404040404040` ] ) ) ).
    cl_abap_unit_assert=>assert_equals( act = lines( result-outputs ) + lines( result-unchanged )
                                        exp = 1 ).
  ENDMETHOD.


  METHOD daylight_flag.
    DATA(result) = run( case_id    = `daylight`
                        variant_id = `doppelt-x` ).
    cl_abap_unit_assert=>assert_char_cp( act = result-call
                                         exp = `* DAYLIGHT SAVING TIME 'X' INTO TIME STAMP *` ).
    cl_abap_unit_assert=>assert_false( result-has_exception ).
  ENDMETHOD.

ENDCLASS.
