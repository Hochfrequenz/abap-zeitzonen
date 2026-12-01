" WRITE ... TO ... TIME ZONE: a winter day (time part only, the date format follows the user
" settings), the repeated hour, an empty zone.
CLASS ltcl_write_tz DEFINITION FINAL FOR TESTING RISK LEVEL HARMLESS DURATION SHORT.
  PRIVATE SECTION.
    METHODS winter FOR TESTING.
    METHODS repeated_hour FOR TESTING.
    METHODS empty_zone FOR TESTING.
    METHODS run
      IMPORTING
        case_id       TYPE string
        variant_id    TYPE string
      RETURNING
        VALUE(result) TYPE zif_tzm_types=>ty_result.
ENDCLASS.

CLASS ltcl_write_tz IMPLEMENTATION.

  METHOD run.
    DATA(adapter) = CAST zif_tzm_adapter( NEW zcl_tzm_a_write_tz( ) ).
    DATA(apis) = zcl_tzm_catalog=>all( ).
    DATA(variants) = zcl_tzm_cases=>all( ).
    result = adapter->run( api     = apis[ id = `write_time_zone` ]
                           variant = variants[ case_id = case_id variant_id = variant_id ] ).
  ENDMETHOD.


  METHOD winter.
    DATA(result) = run( case_id    = `winter`
                        variant_id = `zeitpunkt` ).
    cl_abap_unit_assert=>assert_equals( act = result-outcome
                                        exp = `value` ).
    cl_abap_unit_assert=>assert_char_cp( act = result-outputs[ name = `text` ]-value
                                         exp = `*2026*12:00:00*` ).
    cl_abap_unit_assert=>assert_equals( act = strlen( result-outputs[ name = `text` ]-value )
                                        exp = 32 ).
    cl_abap_unit_assert=>assert_equals( act = result-call
                                        exp = `WRITE 20260115110000 TO text TIME ZONE 'CET'` ).
  ENDMETHOD.


  METHOD repeated_hour.
    DATA(result) = run( case_id    = `he-doppelt-1`
                        variant_id = `sommerzeit` ).
    cl_abap_unit_assert=>assert_false( result-has_exception ).
    cl_abap_unit_assert=>assert_equals( act = lines( result-outputs ) + lines( result-unchanged )
                                        exp = 1 ).
  ENDMETHOD.


  METHOD empty_zone.
    DATA(result) = run( case_id    = `initial`
                        variant_id = `zone-leer` ).
    DATA(sentinel) = repeat( val = `4`
                             occ = 32 ).
    cl_abap_unit_assert=>assert_false( xsdbool( line_exists( result-outputs[ value = sentinel ] ) ) ).
    cl_abap_unit_assert=>assert_equals( act = lines( result-outputs ) + lines( result-unchanged )
                                        exp = 1 ).
  ENDMETHOD.

ENDCLASS.
