CLASS zcl_tzm_a_utclong_current DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    " utc = utclong_current( ), for the query now. The value itself differs from run to run and
    " from system to system, so only whether it was set and its length are outputs:
    " utclong_set = X and utclong_length; untouched, utclong is in unchanged.
    INTERFACES zif_tzm_adapter.
ENDCLASS.



CLASS zcl_tzm_a_utclong_current IMPLEMENTATION.

  METHOD zif_tzm_adapter~run.
    DATA utc TYPE utclong.
    result = zcl_tzm_adapter_kit=>start( api     = api
                                         variant = variant ).
    result-call = `utclong = utclong_current( )`.
    zcl_tzm_probe=>fill_sentinel( CHANGING target = utc ).
    TRY.
        utc = utclong_current( ).
      CATCH cx_root INTO DATA(error).
        zcl_tzm_adapter_kit=>exception( EXPORTING error  = error
                                        CHANGING  result = result ).
    ENDTRY.
    IF zcl_tzm_probe=>is_sentinel( utc ) = abap_true.
      APPEND `utclong` TO result-unchanged.
    ELSE.
      INSERT VALUE #( name  = `utclong_length`
                      value = |{ strlen( zcl_tzm_probe=>to_text( utc ) ) }| ) INTO TABLE result-outputs.
      INSERT VALUE #( name  = `utclong_set`
                      value = `X` ) INTO TABLE result-outputs.
    ENDIF.
  ENDMETHOD.

ENDCLASS.
