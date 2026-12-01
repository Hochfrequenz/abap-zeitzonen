CLASS zcl_tzm_exec_local DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    " Calls the adapter in the current session. Z_TZM_RUN_ONE uses it inside the RFC session,
    " ABAP Unit uses it instead of the RFC executor.
    INTERFACES zif_tzm_executor.
    "! The adapter class that runs an API: the generic function module or method adapter,
    "! else the class named in the object of the entry.
    "! @parameter api | Catalogue entry
    "! @parameter result | Class name, empty for an unknown call type
    CLASS-METHODS adapter_name
      IMPORTING
        api           TYPE zcl_tzm_catalog=>ty_api
      RETURNING
        VALUE(result) TYPE string.
ENDCLASS.



CLASS zcl_tzm_exec_local IMPLEMENTATION.

  METHOD adapter_name.
    result = SWITCH #( api-call_type
                       WHEN `function` THEN `ZCL_TZM_FM_ADAPTER`
                       WHEN `method` THEN `ZCL_TZM_METHOD_ADAPTER`
                       WHEN `adapter` THEN to_upper( api-object ) ).
  ENDMETHOD.


  METHOD zif_tzm_executor~execute.
    DATA adapter TYPE REF TO zif_tzm_adapter.
    DATA(name) = adapter_name( api ).
    CREATE OBJECT adapter TYPE (name).
    result = adapter->run( api     = api
                           variant = variant ).
  ENDMETHOD.


  METHOD zif_tzm_executor~close ##NEEDED.
  ENDMETHOD.

ENDCLASS.
