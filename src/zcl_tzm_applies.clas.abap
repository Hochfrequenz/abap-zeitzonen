CLASS zcl_tzm_applies DEFINITION PUBLIC FINAL CREATE PRIVATE.
  PUBLIC SECTION.
    " Says whether an API of the catalogue is called for a case variant.
    " Same rule as applies() in tools/abap-inputs.mjs: the API's case list (if any) names the case,
    " the query of the API equals the query role of the variant (both may be absent),
    " and the variant has every role the API needs.
    "! Whether the runner calls the API for the variant.
    "! @parameter api | Catalogue entry
    "! @parameter variant | Case variant with its roles
    "! @parameter result | abap_true if the API applies
    CLASS-METHODS check
      IMPORTING
        api           TYPE zcl_tzm_catalog=>ty_api
        variant       TYPE zcl_tzm_cases=>ty_variant
      RETURNING
        VALUE(result) TYPE abap_bool.
ENDCLASS.



CLASS zcl_tzm_applies IMPLEMENTATION.
  METHOD check.
    result = xsdbool(
      ( api-cases IS INITIAL OR line_exists( api-cases[ table_line = variant-case_id ] ) )
      AND ( ( api-query IS INITIAL AND NOT line_exists( variant-roles[ name = `query` ] ) )
         OR ( api-query IS NOT INITIAL AND line_exists( variant-roles[ name = `query` value = api-query ] ) ) )
      AND REDUCE i( INIT missing = 0
                    FOR need IN api-needs
                    NEXT missing = missing + COND i( WHEN line_exists( variant-roles[ name = need ] ) THEN 0 ELSE 1 ) )
          = 0 ).
  ENDMETHOD.
ENDCLASS.
