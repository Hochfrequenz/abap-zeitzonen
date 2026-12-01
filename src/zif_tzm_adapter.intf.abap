INTERFACE zif_tzm_adapter PUBLIC.
  " One adapter per API that the generic function module and method adapters cannot call:
  " statements, string templates, SQL, CDS and HANA functions, instance and fluent APIs.
  "! Runs the API once for one variant. Never raises: everything catchable
  "! ends up in the result. Uncatchable errors end the RFC session (Task 10).
  "! @parameter api | Catalogue entry of the API
  "! @parameter variant | Case variant with its input roles
  "! @parameter result | One entry of results
  METHODS run
    IMPORTING
      api           TYPE zcl_tzm_catalog=>ty_api
      variant       TYPE zcl_tzm_cases=>ty_variant
    RETURNING
      VALUE(result) TYPE zif_tzm_types=>ty_result.
ENDINTERFACE.
