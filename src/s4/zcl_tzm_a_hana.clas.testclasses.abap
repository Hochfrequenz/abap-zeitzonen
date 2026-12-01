" HANA UTCTOLOCAL and LOCALTOUTC with the data sets 'sap' and 'platform': a winter day, an unknown zone.
CLASS ltcl_hana DEFINITION FINAL FOR TESTING RISK LEVEL HARMLESS DURATION SHORT.
  PRIVATE SECTION.
    METHODS utctolocal_sap FOR TESTING.
    METHODS utctolocal_platform FOR TESTING.
    METHODS localtoutc_sap FOR TESTING.
    METHODS localtoutc_platform FOR TESTING.
    METHODS unknown_zone FOR TESTING.
    METHODS run
      IMPORTING
        api_id        TYPE string
        case_id       TYPE string DEFAULT `winter`
        variant_id    TYPE string DEFAULT `zeitpunkt`
      RETURNING
        VALUE(result) TYPE zif_tzm_types=>ty_result.
ENDCLASS.

CLASS ltcl_hana IMPLEMENTATION.

  METHOD run.
    DATA(adapter) = CAST zif_tzm_adapter( NEW zcl_tzm_a_hana( ) ).
    DATA(apis) = zcl_tzm_catalog=>all( ).
    DATA(variants) = zcl_tzm_cases=>all( ).
    result = adapter->run( api     = apis[ id = api_id ]
                           variant = variants[ case_id = case_id variant_id = variant_id ] ).
  ENDMETHOD.


  METHOD utctolocal_sap.
    DATA(result) = run( `hana_utctolocal_sap` ).
    cl_abap_unit_assert=>assert_equals( act = result-outcome
                                        exp = `value` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `result` ]-value
                                        exp = `20260115120000` ).
    cl_abap_unit_assert=>assert_equals(
      act = result-call
      exp = `UTCTOLOCAL( TO_TIMESTAMP( '20260115110000', 'YYYYMMDDHH24MISS' ), 'CET', 'sap' )` ).
  ENDMETHOD.


  METHOD utctolocal_platform.
    DATA(result) = run( `hana_utctolocal_platform` ).
    cl_abap_unit_assert=>assert_char_cp( act = result-call
                                         exp = `UTCTOLOCAL(*, 'platform' )` ).
    cl_abap_unit_assert=>assert_equals( act = lines( result-outputs ) + lines( result-unchanged )
                                        exp = 1 ).
  ENDMETHOD.


  METHOD localtoutc_sap.
    DATA(result) = run( `hana_localtoutc_sap` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `result` ]-value
                                        exp = `20260115110000` ).
    cl_abap_unit_assert=>assert_char_cp( act = result-call
                                         exp = `LOCALTOUTC(*, 'sap' )` ).
  ENDMETHOD.


  METHOD localtoutc_platform.
    DATA(result) = run( `hana_localtoutc_platform` ).
    cl_abap_unit_assert=>assert_char_cp( act = result-call
                                         exp = `LOCALTOUTC(*, 'platform' )` ).
    cl_abap_unit_assert=>assert_equals( act = lines( result-outputs ) + lines( result-unchanged )
                                        exp = 1 ).
  ENDMETHOD.


  METHOD unknown_zone.
    DATA(result) = run( api_id     = `hana_utctolocal_sap`
                        case_id    = `zone`
                        variant_id = `unbekannt` ).
    cl_abap_unit_assert=>assert_false(
      xsdbool( line_exists( result-outputs[ name = `result` value = `4444444444444` ] ) ) ).
    cl_abap_unit_assert=>assert_equals( act = lines( result-outputs ) + lines( result-unchanged )
                                        exp = 1 ).
  ENDMETHOD.

ENDCLASS.
