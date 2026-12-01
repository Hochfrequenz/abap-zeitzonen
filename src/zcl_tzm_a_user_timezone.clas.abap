CLASS zcl_tzm_a_user_timezone DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    " CALL FUNCTION 'TZON_GET_USER_TIMEZONE' for the query user_timezone, with the user name
    " of the session (sy-uname). Target: ef_timezone. Both exceptions of the function module
    " give the outcome sy-subrc.
    INTERFACES zif_tzm_adapter.
ENDCLASS.



CLASS zcl_tzm_a_user_timezone IMPLEMENTATION.

  METHOD zif_tzm_adapter~run.
    DATA ef_timezone TYPE timezone.
    result = zcl_tzm_adapter_kit=>start( api     = api
                                         variant = variant ).
    result-call = `CALL FUNCTION 'TZON_GET_USER_TIMEZONE' EXPORTING if_username = sy-uname `
               && `IMPORTING ef_timezone = ef_timezone`.
    zcl_tzm_probe=>fill_sentinel( CHANGING target = ef_timezone ).
    TRY.
        sy-subrc = zcl_tzm_adapter_kit=>subrc_unset.
        CALL FUNCTION 'TZON_GET_USER_TIMEZONE'
          EXPORTING
            if_username             = sy-uname
          IMPORTING
            ef_timezone             = ef_timezone
          EXCEPTIONS
            no_timezone_customizing = 1
            no_valid_user           = 2
            OTHERS                  = 3.
        DATA(subrc) = sy-subrc.
        zcl_tzm_adapter_kit=>subrc( EXPORTING subrc  = subrc
                                    CHANGING  result = result ).
      CATCH cx_root INTO DATA(error).
        zcl_tzm_adapter_kit=>exception( EXPORTING error  = error
                                        CHANGING  result = result ).
    ENDTRY.
    zcl_tzm_adapter_kit=>target( EXPORTING name   = `ef_timezone`
                                           target = ef_timezone
                                 CHANGING  result = result ).
  ENDMETHOD.

ENDCLASS.
