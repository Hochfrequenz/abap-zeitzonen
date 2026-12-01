" TZON_GET_USER_TIMEZONE: the value depends on the user, so only the shape of the result is
" checked.
CLASS ltcl_user_timezone DEFINITION FINAL FOR TESTING RISK LEVEL HARMLESS DURATION SHORT.
  PRIVATE SECTION.
    METHODS lookup FOR TESTING.
ENDCLASS.

CLASS ltcl_user_timezone IMPLEMENTATION.

  METHOD lookup.
    DATA(adapter) = CAST zif_tzm_adapter( NEW zcl_tzm_a_user_timezone( ) ).
    DATA(apis) = zcl_tzm_catalog=>all( ).
    DATA(variants) = zcl_tzm_cases=>all( ).
    DATA(result) = adapter->run( api     = apis[ id = `tzon_get_user_timezone` ]
                                 variant = variants[ case_id = `umgebung-benutzerzone` variant_id = `benutzerzone` ] ).
    cl_abap_unit_assert=>assert_false( result-has_exception ).
    cl_abap_unit_assert=>assert_equals( act = lines( result-outputs ) + lines( result-unchanged )
                                        exp = 1 ).
    cl_abap_unit_assert=>assert_char_cp( act = result-call
                                         exp = `CALL FUNCTION 'TZON_GET_USER_TIMEZONE'*` ).
    IF result-outcome = `value`.
      cl_abap_unit_assert=>assert_equals( act = result-outputs[ 1 ]-name
                                          exp = `ef_timezone` ).
    ELSE.
      cl_abap_unit_assert=>assert_equals( act = result-outcome
                                          exp = `sy-subrc` ).
    ENDIF.
  ENDMETHOD.

ENDCLASS.
