CLASS zcl_tzm_a_get_time_stamp DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    " GET TIME STAMP FIELD timestamp, for the query now. The value itself differs from run to run
    " and from system to system, so only whether it was set and its length are outputs:
    " timestamp_set = X and timestamp_length; untouched, timestamp is in unchanged.
    INTERFACES zif_tzm_adapter.
ENDCLASS.



CLASS zcl_tzm_a_get_time_stamp IMPLEMENTATION.

  METHOD zif_tzm_adapter~run.
    DATA timestamp TYPE timestamp.
    result = zcl_tzm_adapter_kit=>start( api     = api
                                         variant = variant ).
    result-call = `GET TIME STAMP FIELD timestamp`.
    zcl_tzm_probe=>fill_sentinel( CHANGING target = timestamp ).
    TRY.
        sy-subrc = zcl_tzm_adapter_kit=>subrc_unset.
        GET TIME STAMP FIELD timestamp.
        DATA(subrc) = sy-subrc.
        zcl_tzm_adapter_kit=>subrc( EXPORTING subrc  = subrc
                                    CHANGING  result = result ).
      CATCH cx_root INTO DATA(error).
        zcl_tzm_adapter_kit=>exception( EXPORTING error  = error
                                        CHANGING  result = result ).
    ENDTRY.
    IF zcl_tzm_probe=>is_sentinel( timestamp ) = abap_true.
      APPEND `timestamp` TO result-unchanged.
    ELSE.
      INSERT VALUE #( name  = `timestamp_length`
                      value = |{ strlen( zcl_tzm_probe=>to_text( timestamp ) ) }| ) INTO TABLE result-outputs.
      INSERT VALUE #( name  = `timestamp_set`
                      value = `X` ) INTO TABLE result-outputs.
    ENDIF.
  ENDMETHOD.

ENDCLASS.
