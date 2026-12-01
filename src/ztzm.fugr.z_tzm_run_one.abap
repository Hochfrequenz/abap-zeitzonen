FUNCTION z_tzm_run_one.
*"----------------------------------------------------------------------
*"*"Local Interface:
*"  IMPORTING
*"     VALUE(IV_SOURCE) TYPE  STRING
*"     VALUE(IV_API) TYPE  STRING
*"     VALUE(IV_CASE) TYPE  STRING
*"     VALUE(IV_VARIANT) TYPE  STRING
*"  EXPORTING
*"     VALUE(EV_RESULT) TYPE  STRING
*"----------------------------------------------------------------------

  " Runs one API for one variant in the RFC session of the caller (DESTINATION 'NONE') and
  " returns the result as JSON text. A short dump ends this session and only this call.
  DATA api TYPE zcl_tzm_catalog=>ty_api.
  DATA variant TYPE zcl_tzm_cases=>ty_variant.
  DATA source TYPE REF TO zif_tzm_catalog_source.

  CLEAR ev_result.
  IF iv_source = `TEST`.
    source = NEW zcl_tzm_source_test( ).
  ELSE.
    source = NEW zcl_tzm_source_data( ).
  ENDIF.
  DATA(apis) = source->apis( ).
  DATA(variants) = source->variants( ).
  READ TABLE apis INTO api WITH KEY id = iv_api.
  IF sy-subrc <> 0.
    RETURN.
  ENDIF.
  READ TABLE variants INTO variant WITH KEY case_id = iv_case variant_id = iv_variant.
  IF sy-subrc <> 0.
    RETURN.
  ENDIF.
  ev_result = zcl_tzm_json=>result( NEW zcl_tzm_exec_local( )->zif_tzm_executor~execute( source  = iv_source
                                                                                         api     = api
                                                                                         variant = variant ) ).
ENDFUNCTION.
