CLASS zcl_tzm_a_sql DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    " ABAP SQL functions TSTMP_TO_DATS, TSTMP_TO_TIMS, TSTMP_TO_DST, DATS_TIMS_TO_TSTMP,
    " ABAP_SYSTEM_TIMEZONE and ABAP_USER_TIMEZONE, each once with on_error FAIL and once with
    " SET_TO_NULL (the only two values ABAP SQL knows). The api id is sql_<function>__<fail|null>.
    " The statement reads one row of the own table ZTZM_ONE (filled here with one row if empty).
    " Targets: result (the function value) and is_null (X if the function returned NULL).
    INTERFACES zif_tzm_adapter.
    "! Makes sure the own table has its one row (also used by the CDS adapter).
    CLASS-METHODS ensure_row.
  PRIVATE SECTION.
    CONSTANTS prefix TYPE string VALUE `sql_`.
    "! The function call as it stands in the field list.
    "! @parameter function | tstmp_to_dats, tstmp_to_tims, tstmp_to_dst, dats_tims_to_tstmp,
    "! abap_system_timezone or abap_user_timezone
    "! @parameter on_error | fail or set_to_null
    "! @parameter args | Texts for tstmp, date, time and zone: host variables or literals
    "! @parameter at | The escape character for host variables: @ in the statement, empty in call
    "! @parameter expression | The function call
    METHODS expression
      IMPORTING
        function          TYPE string
        on_error          TYPE string
        args              TYPE string_table
        at                TYPE string
      RETURNING
        VALUE(expression) TYPE string.
ENDCLASS.



CLASS zcl_tzm_a_sql IMPLEMENTATION.

  METHOD ensure_row.
    SELECT SINGLE FROM ztzm_one FIELDS k WHERE k = 'X' INTO @DATA(existing_key).
    IF sy-subrc = 0 AND existing_key = 'X'.
      RETURN.
    ENDIF.
    " Another session may have inserted the row meanwhile: that is as good.
    INSERT ztzm_one FROM @( VALUE #( client = sy-mandt
                                     k      = 'X' ) ).
    IF sy-subrc <> 0.
      sy-subrc = 0.
    ENDIF.
  ENDMETHOD.


  METHOD expression.
    " args: 1 tstmp, 2 date, 3 time, 4 zone
    DATA(tstmp) = args[ 1 ].
    DATA(date) = args[ 2 ].
    DATA(time) = args[ 3 ].
    DATA(zone) = args[ 4 ].
    DATA(error) = |sql_{ function }=>{ on_error }|.
    expression = SWITCH #( function
      WHEN `tstmp_to_dats` OR `tstmp_to_tims` OR `tstmp_to_dst`
        THEN |{ function }( tstmp = { tstmp }, tzone = { zone }, client = { at }sy-mandt, on_error = { at }{ error } )|
      WHEN `dats_tims_to_tstmp`
        THEN |dats_tims_to_tstmp( date = { date }, time = { time }, tzone = { zone }, client = { at }sy-mandt, |
          && |on_error = { at }{ error } )|
      WHEN `abap_system_timezone`
        THEN |abap_system_timezone( client = { at }sy-mandt, on_error = { at }{ error } )|
      ELSE |abap_user_timezone( user = { at }sy-uname, client = { at }sy-mandt, on_error = { at }{ error } )| ).
  ENDMETHOD.


  METHOD zif_tzm_adapter~run.
    DATA value_ref TYPE REF TO data.
    DATA is_null TYPE c LENGTH 1.
    FIELD-SYMBOLS <value> TYPE any.
    result = zcl_tzm_adapter_kit=>start( api     = api
                                         variant = variant ).
    DATA(function) = substring_after( val = substring_before( val = api-id
                                                              sub = `__` )
                                      sub = prefix ).
    DATA(on_error) = COND string( WHEN substring_after( val = api-id
                                                        sub = `__` ) = `fail` THEN `fail`
                                  ELSE `set_to_null` ).
    CASE function.
      WHEN `tstmp_to_dats` OR `tstmp_to_tims`.
        CREATE DATA value_ref TYPE d.
        IF function = `tstmp_to_tims`.
          CREATE DATA value_ref TYPE t.
        ENDIF.
      WHEN `tstmp_to_dst`.
        CREATE DATA value_ref TYPE c LENGTH 1.
      WHEN `dats_tims_to_tstmp`.
        CREATE DATA value_ref TYPE timestamp.
      WHEN OTHERS.
        CREATE DATA value_ref TYPE tznzone.
    ENDCASE.
    ASSIGN value_ref->* TO <value>.
    DATA(with_ts) = xsdbool( function = `tstmp_to_dats` OR function = `tstmp_to_tims`
                          OR function = `tstmp_to_dst` ).
    DATA(with_date) = xsdbool( function = `dats_tims_to_tstmp` ).
    DATA(with_zone) = xsdbool( with_ts = abap_true OR with_date = abap_true ).
    DATA(zone_is_string) = xsdbool( zcl_tzm_adapter_kit=>role( variant = variant
                                                               name    = `tz_type` ) = `string` ).
    DATA(raw_ts) = zcl_tzm_adapter_kit=>role( variant = variant
                                              name    = `utc_timestamp` ).
    DATA(raw_date) = zcl_tzm_adapter_kit=>role( variant = variant
                                                name    = `local_date` ).
    DATA(raw_time) = zcl_tzm_adapter_kit=>role( variant = variant
                                                name    = `local_time` ).
    DATA(raw_zone) = zcl_tzm_adapter_kit=>role( variant = variant
                                                name    = `tz` ).
    DATA(statement) = |SELECT SINGLE FROM ztzm_one FIELDS |.
    TRY.
        DATA(ts) = COND timestamp( WHEN with_ts = abap_true THEN raw_ts ).
        DATA(date) = COND d( WHEN with_date = abap_true THEN raw_date ).
        DATA(time) = COND t( WHEN with_date = abap_true THEN raw_time ).
        DATA(zone_c) = COND tznzone( WHEN with_zone = abap_true THEN raw_zone ) ##NEEDED.
        DATA(zone_s) = COND string( WHEN with_zone = abap_true THEN raw_zone ) ##NEEDED.
      CATCH cx_root INTO DATA(input_error).
        result-call = |{ statement }{ function }( ... ) (input conversion)|.
        zcl_tzm_adapter_kit=>exception( EXPORTING error  = input_error
                                        CHANGING  result = result ).
        RETURN.
    ENDTRY.
    DATA(zone_text) = COND string( WHEN zone_is_string = abap_true
                                   THEN zcl_tzm_adapter_kit=>literal( value     = raw_zone
                                                                      as_string = abap_true )
                                   ELSE zcl_tzm_adapter_kit=>literal( raw_zone ) ).
    result-call = statement && expression(
      function = function
      on_error = on_error
      at       = ``
      args     = VALUE #( ( zcl_tzm_probe=>to_text( ts ) )
                          ( zcl_tzm_adapter_kit=>literal( zcl_tzm_probe=>to_text( date ) ) )
                          ( zcl_tzm_adapter_kit=>literal( zcl_tzm_probe=>to_text( time ) ) )
                          ( zone_text ) ) ).
    DATA(zone_host) = COND string( WHEN zone_is_string = abap_true THEN `@zone_s` ELSE `@zone_c` ).
    DATA(expr) = expression( function = function
                             on_error = on_error
                             at       = `@`
                             args     = VALUE #( ( `@ts` ) ( `@date` ) ( `@time` ) ( zone_host ) ) ).
    DATA(fields) = |{ expr } AS val, CASE WHEN { expr } IS NULL THEN 'X' ELSE ' ' END AS is_null|.
    zcl_tzm_probe=>fill_sentinel( CHANGING target = <value> ).
    zcl_tzm_probe=>fill_sentinel( CHANGING target = is_null ).
    TRY.
        ensure_row( ).
        sy-subrc = zcl_tzm_adapter_kit=>subrc_unset.
        SELECT SINGLE FROM ztzm_one FIELDS (fields) INTO ( @<value>, @is_null ).
        DATA(subrc) = sy-subrc.
        zcl_tzm_adapter_kit=>subrc( EXPORTING subrc  = subrc
                                    CHANGING  result = result ).
      CATCH cx_root INTO DATA(error).
        zcl_tzm_adapter_kit=>exception( EXPORTING error  = error
                                        CHANGING  result = result ).
    ENDTRY.
    zcl_tzm_adapter_kit=>target( EXPORTING name   = `result`
                                           target = <value>
                                 CHANGING  result = result ).
    zcl_tzm_adapter_kit=>target( EXPORTING name   = `is_null`
                                           target = is_null
                                 CHANGING  result = result ).
  ENDMETHOD.

ENDCLASS.
