CLASS zcl_tzm_a_test_value DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    " Test adapter of the test catalogue: always returns the same value.
    INTERFACES zif_tzm_adapter.
ENDCLASS.



CLASS zcl_tzm_a_test_value IMPLEMENTATION.

  METHOD zif_tzm_adapter~run.
    result = zcl_tzm_adapter_kit=>start( api     = api
                                         variant = variant ).
    result-call = `TEST_VALUE`.
    INSERT VALUE #( name  = `value`
                    value = `fixed` ) INTO TABLE result-outputs.
  ENDMETHOD.

ENDCLASS.
