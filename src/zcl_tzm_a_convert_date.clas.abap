CLASS zcl_tzm_a_convert_date DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    " CONVERT DATE date TIME time [DAYLIGHT SAVING TIME dst] INTO TIME STAMP timestamp TIME ZONE tz,
    " with date and time from local_date and local_time; dst only if the variant has the role.
    " Target: timestamp.
    INTERFACES zif_tzm_adapter.
ENDCLASS.



CLASS zcl_tzm_a_convert_date IMPLEMENTATION.

  METHOD zif_tzm_adapter~run.
    FIELD-SYMBOLS <zone> TYPE csequence.
    DATA timestamp TYPE timestamp.
    result = zcl_tzm_adapter_kit=>start( api     = api
                                         variant = variant ).
    DATA(zone) = zcl_tzm_adapter_kit=>zone_field( variant ).
    ASSIGN zone->* TO <zone>.
    DATA(with_dst) = zcl_tzm_adapter_kit=>has_role( variant = variant
                                                    name    = `dst` ).
    DATA(raw_date) = zcl_tzm_adapter_kit=>role( variant = variant
                                                name    = `local_date` ).
    DATA(raw_time) = zcl_tzm_adapter_kit=>role( variant = variant
                                                name    = `local_time` ).
    DATA(raw_dst) = zcl_tzm_adapter_kit=>role( variant = variant
                                               name    = `dst` ).
    DATA(raw_zone) = zcl_tzm_adapter_kit=>role( variant = variant
                                                name    = `tz` ).
    TRY.
        DATA(date) = CONV d( raw_date ).
        DATA(time) = CONV t( raw_time ).
        DATA(dst) = CONV char1( raw_dst ).
        <zone> = raw_zone.
      CATCH cx_root INTO DATA(input_error).
        result-call = |CONVERT DATE { zcl_tzm_adapter_kit=>literal( raw_date ) } |
                   && |TIME { zcl_tzm_adapter_kit=>literal( raw_time ) }|.
        IF with_dst = abap_true.
          result-call = |{ result-call } DAYLIGHT SAVING TIME { zcl_tzm_adapter_kit=>literal( raw_dst ) }|.
        ENDIF.
        result-call = |{ result-call } INTO TIME STAMP timestamp TIME ZONE |
                   && |{ zcl_tzm_adapter_kit=>literal( raw_zone ) } (input conversion)|.
        zcl_tzm_adapter_kit=>exception( EXPORTING error  = input_error
                                        CHANGING  result = result ).
        RETURN.
    ENDTRY.
    result-call = |CONVERT DATE { zcl_tzm_adapter_kit=>literal( zcl_tzm_probe=>to_text( date ) ) } |
               && |TIME { zcl_tzm_adapter_kit=>literal( zcl_tzm_probe=>to_text( time ) ) }|.
    IF with_dst = abap_true.
      result-call = |{ result-call } DAYLIGHT SAVING TIME |
                 && |{ zcl_tzm_adapter_kit=>literal( zcl_tzm_probe=>to_text( dst ) ) }|.
    ENDIF.
    result-call = |{ result-call } INTO TIME STAMP timestamp TIME ZONE |
               && |{ zcl_tzm_adapter_kit=>zone_literal( <zone> ) }|.
    zcl_tzm_probe=>fill_sentinel( CHANGING target = timestamp ).
    TRY.
        " The IF does not touch sy-subrc, so it is still the value right before and after the statement.
        sy-subrc = zcl_tzm_adapter_kit=>subrc_unset.
        IF with_dst = abap_true.
          CONVERT DATE date TIME time DAYLIGHT SAVING TIME dst INTO TIME STAMP timestamp TIME ZONE <zone>.
        ELSE.
          CONVERT DATE date TIME time INTO TIME STAMP timestamp TIME ZONE <zone>.
        ENDIF.
        DATA(subrc) = sy-subrc.
        zcl_tzm_adapter_kit=>subrc( EXPORTING subrc  = subrc
                                    CHANGING  result = result ).
      CATCH cx_root INTO DATA(error).
        zcl_tzm_adapter_kit=>exception( EXPORTING error  = error
                                        CHANGING  result = result ).
    ENDTRY.
    zcl_tzm_adapter_kit=>target( EXPORTING name   = `timestamp`
                                           target = timestamp
                                 CHANGING  result = result ).
  ENDMETHOD.

ENDCLASS.
