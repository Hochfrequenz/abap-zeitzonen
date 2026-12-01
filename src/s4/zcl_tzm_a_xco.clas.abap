CLASS zcl_tzm_a_xco DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    " XCO_CP_TIME, one switch per call chain (the api id). XCO_CP_TIME knows only the time zones
    " user and utc, so a conversion goes over the unix time stamp:
    " xco_cp_time__utc_to_user: a UTC moment -> unix time stamp (utc) -> moment in the user time zone.
    " xco_cp_time__user_to_utc: a moment in the user time zone -> unix time stamp (user) -> UTC moment.
    " Targets: date and time of the resulting moment.
    INTERFACES zif_tzm_adapter.
ENDCLASS.



CLASS zcl_tzm_a_xco IMPLEMENTATION.

  METHOD zif_tzm_adapter~run.
    DATA date TYPE d.
    DATA time TYPE t.
    DATA target_moment TYPE REF TO if_xco_cp_tm_moment.
    result = zcl_tzm_adapter_kit=>start( api     = api
                                         variant = variant ).
    DATA(utc_to_user) = xsdbool( api-id = `xco_cp_time__utc_to_user` ).
    DATA(raw) = zcl_tzm_adapter_kit=>role( variant = variant
                                           name    = COND #( WHEN utc_to_user = abap_true
                                                             THEN `utc_timestamp`
                                                             ELSE `local_timestamp` ) ).
    DATA(from_zone) = COND string( WHEN utc_to_user = abap_true THEN `utc` ELSE `user` ).
    DATA(to_zone) = COND string( WHEN utc_to_user = abap_true THEN `user` ELSE `utc` ).
    TRY.
        DATA(year) = CONV i( substring( val = raw
                                        off = 0
                                        len = 4 ) ).
        DATA(month) = CONV i( substring( val = raw
                                         off = 4
                                         len = 2 ) ).
        DATA(day) = CONV i( substring( val = raw
                                       off = 6
                                       len = 2 ) ).
        DATA(hour) = CONV i( substring( val = raw
                                        off = 8
                                        len = 2 ) ).
        DATA(minute) = CONV i( substring( val = raw
                                          off = 10
                                          len = 2 ) ).
        DATA(second) = CONV i( substring( val = raw
                                          off = 12
                                          len = 2 ) ).
      CATCH cx_root INTO DATA(input_error).
        result-call = |xco_cp_time=>moment( ... of { zcl_tzm_adapter_kit=>literal( raw ) } )->get_unix_timestamp( |
                   && |xco_cp_time=>time_zone->{ from_zone } )->get_moment( xco_cp_time=>time_zone->{ to_zone } ) |
                   && |(input conversion)|.
        zcl_tzm_adapter_kit=>exception( EXPORTING error  = input_error
                                        CHANGING  result = result ).
        RETURN.
    ENDTRY.
    result-call = |xco_cp_time=>moment( iv_year = { year } iv_month = { month } iv_day = { day } |
               && |iv_hour = { hour } iv_minute = { minute } iv_second = { second } )|
               && |->get_unix_timestamp( xco_cp_time=>time_zone->{ from_zone } )|
               && |->get_moment( xco_cp_time=>time_zone->{ to_zone } )|.
    zcl_tzm_probe=>fill_sentinel( CHANGING target = date ).
    zcl_tzm_probe=>fill_sentinel( CHANGING target = time ).
    TRY.
        DATA(moment) = xco_cp_time=>moment( iv_year   = CONV #( year )
                                            iv_month  = CONV #( month )
                                            iv_day    = CONV #( day )
                                            iv_hour   = CONV #( hour )
                                            iv_minute = CONV #( minute )
                                            iv_second = CONV #( second ) ).
        IF utc_to_user = abap_true.
          target_moment = moment->get_unix_timestamp( xco_cp_time=>time_zone->utc
                                  )->get_moment( xco_cp_time=>time_zone->user ).
        ELSE.
          target_moment = moment->get_unix_timestamp( xco_cp_time=>time_zone->user
                                  )->get_moment( xco_cp_time=>time_zone->utc ).
        ENDIF.
        date = |{ target_moment->date->year }{ target_moment->date->month }{ target_moment->date->day }|.
        time = |{ target_moment->time->hour }{ target_moment->time->minute }{ target_moment->time->second }|.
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
  ENDMETHOD.

ENDCLASS.
