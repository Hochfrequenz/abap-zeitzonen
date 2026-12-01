CLASS zcl_tzm_a_convert_utclong DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    " CONVERT UTCLONG utc TIME ZONE tz INTO DATE date TIME time DAYLIGHT SAVING TIME dst,
    " with utc from the role utclong. Targets: date, time, dst.
    INTERFACES zif_tzm_adapter.
ENDCLASS.



CLASS zcl_tzm_a_convert_utclong IMPLEMENTATION.

  METHOD zif_tzm_adapter~run.
    FIELD-SYMBOLS <zone> TYPE csequence.
    DATA date TYPE d.
    DATA time TYPE t.
    DATA dst TYPE c LENGTH 1.
    result = zcl_tzm_adapter_kit=>start( api     = api
                                         variant = variant ).
    DATA(zone) = zcl_tzm_adapter_kit=>zone_field( variant ).
    ASSIGN zone->* TO <zone>.
    DATA(raw_utc) = zcl_tzm_adapter_kit=>role( variant = variant
                                               name    = `utclong` ).
    DATA(raw_zone) = zcl_tzm_adapter_kit=>role( variant = variant
                                                name    = `tz` ).
    TRY.
        DATA(utc) = CONV utclong( raw_utc ).
        <zone> = raw_zone.
      CATCH cx_root INTO DATA(input_error).
        result-call = |CONVERT UTCLONG { zcl_tzm_adapter_kit=>literal( raw_utc ) } TIME ZONE |
                   && |{ zcl_tzm_adapter_kit=>literal( raw_zone ) } INTO DATE date TIME time |
                   && |DAYLIGHT SAVING TIME dst (input conversion)|.
        zcl_tzm_adapter_kit=>exception( EXPORTING error  = input_error
                                        CHANGING  result = result ).
        RETURN.
    ENDTRY.
    result-call = |CONVERT UTCLONG { zcl_tzm_probe=>to_text( utc ) } TIME ZONE |
               && |{ zcl_tzm_adapter_kit=>zone_literal( <zone> ) } INTO DATE date TIME time |
               && |DAYLIGHT SAVING TIME dst|.
    zcl_tzm_probe=>fill_sentinel( CHANGING target = date ).
    zcl_tzm_probe=>fill_sentinel( CHANGING target = time ).
    zcl_tzm_probe=>fill_sentinel( CHANGING target = dst ).
    TRY.
        sy-subrc = zcl_tzm_adapter_kit=>subrc_unset.
        CONVERT UTCLONG utc TIME ZONE <zone> INTO DATE date TIME time DAYLIGHT SAVING TIME dst.
        DATA(subrc) = sy-subrc.
        zcl_tzm_adapter_kit=>subrc( EXPORTING subrc  = subrc
                                    CHANGING  result = result ).
      CATCH cx_root INTO DATA(error).
        zcl_tzm_adapter_kit=>exception( EXPORTING error  = error
                                        CHANGING  result = result ).
    ENDTRY.
    zcl_tzm_adapter_kit=>target( EXPORTING name   = `date`
                                           target = date
                                 CHANGING  result = result ).
    zcl_tzm_adapter_kit=>target( EXPORTING name   = `time`
                                           target = time
                                 CHANGING  result = result ).
    zcl_tzm_adapter_kit=>target( EXPORTING name   = `dst`
                                           target = dst
                                 CHANGING  result = result ).
  ENDMETHOD.

ENDCLASS.
