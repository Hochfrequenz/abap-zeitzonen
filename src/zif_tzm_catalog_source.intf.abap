INTERFACE zif_tzm_catalog_source PUBLIC.
  " Where the runner gets its APIs and case variants from: the generated classes (DATA) or
  " a handwritten test catalogue (TEST). Z_TZM_RUN_ONE opens the source by this name.
  "! Name of the source: DATA or TEST.
  "! @parameter result | Name
  METHODS name
    RETURNING
      VALUE(result) TYPE string.
  "! The APIs of the source.
  "! @parameter result | Catalogue entries
  METHODS apis
    RETURNING
      VALUE(result) TYPE zcl_tzm_catalog=>ty_apis.
  "! The case variants of the source, in the order the runner calls them.
  "! @parameter result | Variants
  METHODS variants
    RETURNING
      VALUE(result) TYPE zcl_tzm_cases=>ty_variants.
ENDINTERFACE.
