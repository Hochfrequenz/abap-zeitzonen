CLASS zcl_tzm_a_test_raise DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    " Test adapter of the test catalogue: provokes a catchable exception (division by zero).
    INTERFACES zif_tzm_adapter.
ENDCLASS.



CLASS zcl_tzm_a_test_raise IMPLEMENTATION.

  METHOD zif_tzm_adapter~run.
    DATA zero TYPE i.
    result = zcl_tzm_adapter_kit=>start( api     = api
                                         variant = variant ).
    result-call = `TEST_RAISE`.
    TRY.
        INSERT VALUE #( name  = `value`
                        value = |{ 1 / zero }| ) INTO TABLE result-outputs.
      CATCH cx_root INTO DATA(error).
        zcl_tzm_adapter_kit=>exception( EXPORTING error  = error
                                        CHANGING  result = result ).
    ENDTRY.
  ENDMETHOD.

ENDCLASS.
