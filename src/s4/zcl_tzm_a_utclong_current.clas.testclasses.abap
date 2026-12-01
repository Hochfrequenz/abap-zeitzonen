" utclong_current( ): only whether a value was set and its length, never the value.
CLASS ltcl_utclong_current DEFINITION FINAL FOR TESTING RISK LEVEL HARMLESS DURATION SHORT.
  PRIVATE SECTION.
    METHODS now FOR TESTING.
ENDCLASS.

CLASS ltcl_utclong_current IMPLEMENTATION.

  METHOD now.
    DATA(adapter) = CAST zif_tzm_adapter( NEW zcl_tzm_a_utclong_current( ) ).
    DATA(apis) = zcl_tzm_catalog=>all( ).
    DATA(variants) = zcl_tzm_cases=>all( ).
    DATA(result) = adapter->run( api     = apis[ id = `utclong_current` ]
                                 variant = variants[ case_id = `umgebung-jetzt` variant_id = `jetzt` ] ).
    cl_abap_unit_assert=>assert_equals( act = result-outcome
                                        exp = `value` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `utclong_set` ]-value
                                        exp = `X` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `utclong_length` ]-value
                                        exp = `27` ).
    cl_abap_unit_assert=>assert_equals( act = lines( result-outputs )
                                        exp = 2 ).
    cl_abap_unit_assert=>assert_initial( result-unchanged ).
    cl_abap_unit_assert=>assert_equals( act = result-call
                                        exp = `utclong = utclong_current( )` ).
  ENDMETHOD.

ENDCLASS.
