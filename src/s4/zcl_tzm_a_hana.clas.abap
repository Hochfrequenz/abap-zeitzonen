CLASS zcl_tzm_a_hana DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    " HANA UTCTOLOCAL and LOCALTOUTC through the AMDP class ZCL_TZM_AMDP, with the time zone data set
    " 'sap' or 'platform'. The api id is hana_utctolocal_<sap|platform> or hana_localtoutc_<sap|platform>.
    " Target: result, a time stamp as text YYYYMMDDHHMMSS.
    INTERFACES zif_tzm_adapter.
ENDCLASS.



CLASS zcl_tzm_a_hana IMPLEMENTATION.

  METHOD zif_tzm_adapter~run.
    DATA out TYPE c LENGTH 14.
    result = zcl_tzm_adapter_kit=>start( api     = api
                                         variant = variant ).
    DATA(to_local) = xsdbool( api-id CP `hana_utctolocal*` ).
    DATA(data_set) = COND string( WHEN api-id CP `*_sap` THEN `sap` ELSE `platform` ).
    DATA(function) = COND string( WHEN to_local = abap_true THEN `UTCTOLOCAL` ELSE `LOCALTOUTC` ).
    DATA(raw_stamp) = zcl_tzm_adapter_kit=>role( variant = variant
                                                 name    = COND #( WHEN to_local = abap_true
                                                                   THEN `utc_timestamp`
                                                                   ELSE `local_timestamp` ) ).
    DATA(raw_zone) = zcl_tzm_adapter_kit=>role( variant = variant
                                                name    = `tz` ).
    TRY.
        DATA(stamp) = CONV char14( raw_stamp ).
        DATA(zone) = CONV char6( raw_zone ).
      CATCH cx_root INTO DATA(input_error).
        result-call = |{ function }( TO_TIMESTAMP( { zcl_tzm_adapter_kit=>literal( raw_stamp ) }, |
                   && |'YYYYMMDDHH24MISS' ), |
                   && |{ zcl_tzm_adapter_kit=>literal( raw_zone ) }, '{ data_set }' ) (input conversion)|.
        zcl_tzm_adapter_kit=>exception( EXPORTING error  = input_error
                                        CHANGING  result = result ).
        RETURN.
    ENDTRY.
    result-call = |{ function }( TO_TIMESTAMP( { zcl_tzm_adapter_kit=>literal( |{ stamp }| ) }, |
               && |'YYYYMMDDHH24MISS' ), |
               && |{ zcl_tzm_adapter_kit=>literal( |{ zone }| ) }, '{ data_set }' )|.
    zcl_tzm_probe=>fill_sentinel( CHANGING target = out ).
    TRY.
        CASE api-id.
          WHEN `hana_utctolocal_sap`.
            zcl_tzm_amdp=>utc_to_local_sap( EXPORTING utc   = stamp
                                                      zone  = zone
                                            IMPORTING local = out ).
          WHEN `hana_utctolocal_platform`.
            zcl_tzm_amdp=>utc_to_local_platform( EXPORTING utc   = stamp
                                                           zone  = zone
                                                 IMPORTING local = out ).
          WHEN `hana_localtoutc_sap`.
            zcl_tzm_amdp=>local_to_utc_sap( EXPORTING local = stamp
                                                      zone  = zone
                                            IMPORTING utc   = out ).
          WHEN OTHERS.
            zcl_tzm_amdp=>local_to_utc_platform( EXPORTING local = stamp
                                                           zone  = zone
                                                 IMPORTING utc   = out ).
        ENDCASE.
      CATCH cx_root INTO DATA(error).
        zcl_tzm_adapter_kit=>exception( EXPORTING error  = error
                                        CHANGING  result = result ).
    ENDTRY.
    zcl_tzm_adapter_kit=>target( EXPORTING name   = `result`
                                           target = out
                                 CHANGING  result = result ).
  ENDMETHOD.

ENDCLASS.
