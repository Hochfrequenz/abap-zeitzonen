CLASS zcl_tzm_a_write_tz DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    " WRITE timestamp TO text TIME ZONE tz, with timestamp from utc_timestamp and text as
    " c LENGTH 32 (longer than the output, so nothing is cut off; trailing blanks are kept).
    " The date format follows the user settings of the session. Target: text.
    INTERFACES zif_tzm_adapter.
ENDCLASS.



CLASS zcl_tzm_a_write_tz IMPLEMENTATION.

  METHOD zif_tzm_adapter~run.
    FIELD-SYMBOLS <zone> TYPE csequence.
    DATA timestamp TYPE timestamp.
    DATA text TYPE c LENGTH 32.
    result = zcl_tzm_adapter_kit=>start( api     = api
                                         variant = variant ).
    DATA(zone) = zcl_tzm_adapter_kit=>zone_field( variant ).
    ASSIGN zone->* TO <zone>.
    DATA(raw_timestamp) = zcl_tzm_adapter_kit=>role( variant = variant
                                                     name    = `utc_timestamp` ).
    DATA(raw_zone) = zcl_tzm_adapter_kit=>role( variant = variant
                                                name    = `tz` ).
    TRY.
        timestamp = raw_timestamp.
        <zone> = raw_zone.
      CATCH cx_root INTO DATA(input_error).
        result-call = |WRITE { zcl_tzm_adapter_kit=>literal( raw_timestamp ) } TO text TIME ZONE |
                   && |{ zcl_tzm_adapter_kit=>literal( raw_zone ) } (input conversion)|.
        zcl_tzm_adapter_kit=>exception( EXPORTING error  = input_error
                                        CHANGING  result = result ).
        RETURN.
    ENDTRY.
    result-call = |WRITE { zcl_tzm_probe=>to_text( timestamp ) } TO text TIME ZONE |
               && |{ zcl_tzm_adapter_kit=>zone_literal( <zone> ) }|.
    zcl_tzm_probe=>fill_sentinel( CHANGING target = text ).
    TRY.
        sy-subrc = zcl_tzm_adapter_kit=>subrc_unset.
        WRITE timestamp TO text TIME ZONE <zone>.
        DATA(subrc) = sy-subrc.
        zcl_tzm_adapter_kit=>subrc( EXPORTING subrc  = subrc
                                    CHANGING  result = result ).
      CATCH cx_root INTO DATA(error).
        zcl_tzm_adapter_kit=>exception( EXPORTING error  = error
                                        CHANGING  result = result ).
    ENDTRY.
    zcl_tzm_adapter_kit=>target( EXPORTING name   = `text`
                                           target = text
                                 CHANGING  result = result ).
  ENDMETHOD.

ENDCLASS.
