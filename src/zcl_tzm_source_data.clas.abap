CLASS zcl_tzm_source_data DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    " The real catalogue and the real case variants, from the generated classes.
    INTERFACES zif_tzm_catalog_source.
ENDCLASS.



CLASS zcl_tzm_source_data IMPLEMENTATION.

  METHOD zif_tzm_catalog_source~name.
    result = `DATA`.
  ENDMETHOD.


  METHOD zif_tzm_catalog_source~apis.
    result = zcl_tzm_catalog=>all( ).
  ENDMETHOD.


  METHOD zif_tzm_catalog_source~variants.
    result = zcl_tzm_cases=>all( ).
  ENDMETHOD.

ENDCLASS.
