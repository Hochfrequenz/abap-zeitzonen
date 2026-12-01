" GET TIME STAMP: only whether a value was set and its length, never the value.
CLASS ltcl_get_time_stamp DEFINITION FINAL FOR TESTING RISK LEVEL HARMLESS DURATION SHORT.
  PRIVATE SECTION.
    METHODS now FOR TESTING.
ENDCLASS.

CLASS ltcl_get_time_stamp IMPLEMENTATION.

  METHOD now.
    DATA(adapter) = CAST zif_tzm_adapter( NEW zcl_tzm_a_get_time_stamp( ) ).
    DATA(apis) = zcl_tzm_catalog=>all( ).
    DATA(variants) = zcl_tzm_cases=>all( ).
    DATA(result) = adapter->run( api     = apis[ id = `get_time_stamp` ]
                                 variant = variants[ case_id = `umgebung-jetzt` variant_id = `jetzt` ] ).
    cl_abap_unit_assert=>assert_equals( act = result-outcome
                                        exp = `value` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `timestamp_set` ]-value
                                        exp = `X` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `timestamp_length` ]-value
                                        exp = `14` ).
    cl_abap_unit_assert=>assert_equals( act = lines( result-outputs )
                                        exp = 2 ).
    cl_abap_unit_assert=>assert_initial( result-unchanged ).
    cl_abap_unit_assert=>assert_equals( act = result-call
                                        exp = `GET TIME STAMP FIELD timestamp` ).
  ENDMETHOD.

ENDCLASS.
