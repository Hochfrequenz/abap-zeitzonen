INTERFACE zif_tzm_executor PUBLIC.
  " Runs one API for one variant. The RFC executor isolates the call in a session of its own,
  " the local executor calls the adapter directly (ABAP Unit).
  "! Runs the API once.
  "! @parameter source | Name of the catalogue source, DATA or TEST
  "! @parameter api | Catalogue entry
  "! @parameter variant | Case variant
  "! @parameter result | One entry of results
  METHODS execute
    IMPORTING
      source        TYPE string
      api           TYPE zcl_tzm_catalog=>ty_api
      variant       TYPE zcl_tzm_cases=>ty_variant
    RETURNING
      VALUE(result) TYPE zif_tzm_types=>ty_result.
  "! Ends the session of the executor, so that the next call starts in a fresh one.
  METHODS close.
ENDINTERFACE.
