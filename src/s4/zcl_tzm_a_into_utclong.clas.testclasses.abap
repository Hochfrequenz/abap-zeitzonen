" CONVERT DATE INTO UTCLONG: a winter day, the repeated hour, an empty zone and the zone as string.
CLASS ltcl_into_utclong DEFINITION FINAL FOR TESTING RISK LEVEL HARMLESS DURATION SHORT.
  PRIVATE SECTION.
    METHODS winter FOR TESTING.
    METHODS repeated_hour FOR TESTING.
    METHODS empty_zone FOR TESTING.
    METHODS zone_as_string FOR TESTING.
    METHODS run
      IMPORTING
        case_id       TYPE string
        variant_id    TYPE string
      RETURNING
        VALUE(result) TYPE zif_tzm_types=>ty_result.
ENDCLASS.

CLASS ltcl_into_utclong IMPLEMENTATION.

  METHOD run.
    DATA(adapter) = CAST zif_tzm_adapter( NEW zcl_tzm_a_into_utclong( ) ).
    DATA(apis) = zcl_tzm_catalog=>all( ).
    DATA(variants) = zcl_tzm_cases=>all( ).
    result = adapter->run( api     = apis[ id = `convert_date_into_utclong` ]
                           variant = variants[ case_id = case_id variant_id = variant_id ] ).
  ENDMETHOD.


  METHOD winter.
    DATA(result) = run( case_id    = `winter`
                        variant_id = `zeitpunkt` ).
    cl_abap_unit_assert=>assert_equals( act = result-outcome
                                        exp = `value` ).
    cl_abap_unit_assert=>assert_equals( act = result-sy_subrc
                                        exp = 0 ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `utclong` ]-value
                                        exp = `2026-01-15T11:00:00.0000000` ).
    cl_abap_unit_assert=>assert_initial( result-unchanged ).
    cl_abap_unit_assert=>assert_equals(
      act = result-call
      exp = `CONVERT DATE '20260115' TIME '120000' INTO UTCLONG utc TIME ZONE 'CET'` ).
  ENDMETHOD.


  METHOD repeated_hour.
    DATA(result) = run( case_id    = `he-doppelt-1`
                        variant_id = `ohne-offset` ).
    cl_abap_unit_assert=>assert_false( result-has_exception ).
    cl_abap_unit_assert=>assert_equals( act = lines( result-outputs ) + lines( result-unchanged )
                                        exp = 1 ).
  ENDMETHOD.


  METHOD empty_zone.
    DATA(result) = run( case_id    = `initial`
                        variant_id = `zone-leer` ).
    cl_abap_unit_assert=>assert_false(
      xsdbool( line_exists( result-outputs[ name = `utclong` value = `4040-04-04T04:04:04.4040404` ] ) ) ).
    cl_abap_unit_assert=>assert_equals( act = lines( result-outputs ) + lines( result-unchanged )
                                        exp = 1 ).
    cl_abap_unit_assert=>assert_char_cp( act = result-call
                                         exp = `*TIME ZONE ''` ).
  ENDMETHOD.


  METHOD zone_as_string.
    DATA(result) = run( case_id    = `zone`
                        variant_id = `als-string` ).
    cl_abap_unit_assert=>assert_char_cp( act = result-call
                                         exp = '*TIME ZONE `CET`' ).
  ENDMETHOD.

ENDCLASS.
