CLASS zcl_tzm_a_test_dump DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    " Test adapter of the test catalogue: ends the session with a short dump (ASSERTION_FAILED).
    INTERFACES zif_tzm_adapter.
ENDCLASS.



CLASS zcl_tzm_a_test_dump IMPLEMENTATION.

  METHOD zif_tzm_adapter~run.
    DATA zero TYPE i.
    result = zcl_tzm_adapter_kit=>start( api     = api
                                         variant = variant ).
    ASSERT zero = 1.
  ENDMETHOD.

ENDCLASS.
