" CONVERT TIME STAMP: a winter day, the repeated hour, an empty zone and the zone as string.
CLASS ltcl_convert_tstmp DEFINITION FINAL FOR TESTING RISK LEVEL HARMLESS DURATION SHORT.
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

CLASS ltcl_convert_tstmp IMPLEMENTATION.

  METHOD run.
    DATA(adapter) = CAST zif_tzm_adapter( NEW zcl_tzm_a_convert_tstmp( ) ).
    DATA(apis) = zcl_tzm_catalog=>all( ).
    DATA(variants) = zcl_tzm_cases=>all( ).
    result = adapter->run( api     = apis[ id = `convert_time_stamp` ]
                           variant = variants[ case_id = case_id variant_id = variant_id ] ).
  ENDMETHOD.


  METHOD winter.
    DATA(result) = run( case_id    = `winter`
                        variant_id = `zeitpunkt` ).
    cl_abap_unit_assert=>assert_equals( act = result-outcome
                                        exp = `value` ).
    cl_abap_unit_assert=>assert_equals( act = result-sy_subrc
                                        exp = 0 ).
    cl_abap_unit_assert=>assert_true( result-has_subrc ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `date` ]-value
                                        exp = `20260115` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `time` ]-value
                                        exp = `120000` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `dst` ]-value
                                        exp = ` ` ).
    cl_abap_unit_assert=>assert_initial( result-unchanged ).
    cl_abap_unit_assert=>assert_equals(
      act = result-call
      exp = `CONVERT TIME STAMP 20260115110000 TIME ZONE 'CET' INTO DATE date TIME time DAYLIGHT SAVING TIME dst` ).
    cl_abap_unit_assert=>assert_equals( act = result-api
                                        exp = `convert_time_stamp` ).
    cl_abap_unit_assert=>assert_equals( act = result-case_id
                                        exp = `winter` ).
    cl_abap_unit_assert=>assert_equals( act = result-variant
                                        exp = `zeitpunkt` ).
  ENDMETHOD.


  METHOD repeated_hour.
    DATA(result) = run( case_id    = `he-doppelt-1`
                        variant_id = `sommerzeit` ).
    cl_abap_unit_assert=>assert_false( result-has_exception ).
    cl_abap_unit_assert=>assert_equals( act = lines( result-outputs ) + lines( result-unchanged )
                                        exp = 3 ).
  ENDMETHOD.


  METHOD empty_zone.
    DATA(result) = run( case_id    = `initial`
                        variant_id = `zone-leer` ).
    cl_abap_unit_assert=>assert_false( xsdbool( line_exists( result-outputs[ name = `date` value = `04040404` ] )
                                             OR line_exists( result-outputs[ name = `time` value = `040404` ] )
                                             OR line_exists( result-outputs[ name = `dst` value = `4` ] ) ) ).
    cl_abap_unit_assert=>assert_equals( act = lines( result-outputs ) + lines( result-unchanged )
                                        exp = 3 ).
    cl_abap_unit_assert=>assert_char_cp( act = result-call
                                         exp = `*TIME ZONE '' INTO*` ).
  ENDMETHOD.


  METHOD zone_as_string.
    DATA(result) = run( case_id    = `zone`
                        variant_id = `als-string` ).
    cl_abap_unit_assert=>assert_char_cp( act = result-call
                                         exp = '*TIME ZONE `CET` INTO*' ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `time` ]-value
                                        exp = `120000` ).
  ENDMETHOD.

ENDCLASS.
