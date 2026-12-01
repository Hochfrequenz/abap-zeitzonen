CLASS zcl_tzm_a_cds DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    " The CDS view entity ZI_TZM_FUNCS: its fields hold the CDS functions TSTMP_TO_DATS, TSTMP_TO_TIMS,
    " TSTMP_TO_DST, DATS_TIMS_TO_TSTMP, ABAP_SYSTEM_TIMEZONE and ABAP_USER_TIMEZONE, each with on_error
    " 'NULL' (plus a field that tells NULL) and 'INITIAL'. One api id selects the fields of one group:
    " cds_tstmp_functions, cds_dats_tims_to_tstmp, cds_abap_system_timezone, cds_abap_user_timezone.
    " Every selected field is a target; the call names all of them.
    INTERFACES zif_tzm_adapter.
  PRIVATE SECTION.
    "! The fields of the view that an api selects.
    "! @parameter api_id | Catalogue id
    "! @parameter fields | Field names separated by comma and blank
    METHODS fields_of
      IMPORTING
        api_id        TYPE string
      RETURNING
        VALUE(fields) TYPE string.
ENDCLASS.



CLASS zcl_tzm_a_cds IMPLEMENTATION.

  METHOD fields_of.
    fields = SWITCH #( api_id
      WHEN `cds_tstmp_functions`
        THEN `dats_null, dats_isnull, dats_init, tims_null, tims_isnull, tims_init, dst_null, dst_isnull, dst_init`
      WHEN `cds_dats_tims_to_tstmp`
        THEN `tstmp_null, tstmp_isnull, tstmp_init`
      WHEN `cds_abap_system_timezone`
        THEN `system_tz_null, system_tz_isnull, system_tz_init`
      WHEN `cds_abap_user_timezone`
        THEN `user_tz_null, user_tz_isnull, user_tz_init` ).
  ENDMETHOD.


  METHOD zif_tzm_adapter~run.
    DATA row TYPE zi_tzm_funcs.
    FIELD-SYMBOLS <field> TYPE any.
    result = zcl_tzm_adapter_kit=>start( api     = api
                                         variant = variant ).
    DATA(fields) = fields_of( api-id ).
    DATA(raw_ts) = zcl_tzm_adapter_kit=>role( variant = variant
                                              name    = `utc_timestamp` ).
    DATA(raw_date) = zcl_tzm_adapter_kit=>role( variant = variant
                                                name    = `local_date` ).
    DATA(raw_time) = zcl_tzm_adapter_kit=>role( variant = variant
                                                name    = `local_time` ).
    DATA(raw_zone) = zcl_tzm_adapter_kit=>role( variant = variant
                                                name    = `tz` ).
    DATA(from_view) = `SELECT SINGLE FROM zi_tzm_funcs`.
    DATA(uses_ts) = xsdbool( api-id = `cds_tstmp_functions` ).
    DATA(uses_local) = xsdbool( api-id = `cds_dats_tims_to_tstmp` ).
    TRY.
        DATA(ts) = COND timestamp( WHEN uses_ts = abap_true THEN raw_ts ).
        DATA(date) = COND d( WHEN uses_local = abap_true THEN raw_date ).
        DATA(time) = COND t( WHEN uses_local = abap_true THEN raw_time ).
        DATA(zone) = COND tznzone( WHEN uses_ts = abap_true OR uses_local = abap_true THEN raw_zone ).
      CATCH cx_root INTO DATA(input_error).
        result-call = |{ from_view }( ... ) FIELDS { fields } (input conversion)|.
        zcl_tzm_adapter_kit=>exception( EXPORTING error  = input_error
                                        CHANGING  result = result ).
        RETURN.
    ENDTRY.
    result-call = |{ from_view }( p_ts = { zcl_tzm_probe=>to_text( ts ) }, |
               && |p_date = { zcl_tzm_adapter_kit=>literal( zcl_tzm_probe=>to_text( date ) ) }, |
               && |p_time = { zcl_tzm_adapter_kit=>literal( zcl_tzm_probe=>to_text( time ) ) }, |
               && |p_tz = { zcl_tzm_adapter_kit=>literal( |{ zone }| ) } ) FIELDS { fields }|.
    zcl_tzm_probe=>fill_sentinel( CHANGING target = row ).
    TRY.
        zcl_tzm_a_sql=>ensure_row( ).
        sy-subrc = zcl_tzm_adapter_kit=>subrc_unset.
        SELECT SINGLE FROM zi_tzm_funcs( p_ts = @ts, p_date = @date, p_time = @time, p_tz = @zone )
          FIELDS (fields)
          INTO CORRESPONDING FIELDS OF @row.
        DATA(subrc) = sy-subrc.
        zcl_tzm_adapter_kit=>subrc( EXPORTING subrc  = subrc
                                    CHANGING  result = result ).
      CATCH cx_root INTO DATA(error).
        zcl_tzm_adapter_kit=>exception( EXPORTING error  = error
                                        CHANGING  result = result ).
    ENDTRY.
    SPLIT fields AT `, ` INTO TABLE DATA(names).
    LOOP AT names INTO DATA(name).
      ASSIGN COMPONENT name OF STRUCTURE row TO <field>.
      IF sy-subrc = 0.
        zcl_tzm_adapter_kit=>target( EXPORTING name   = name
                                               target = <field>
                                     CHANGING  result = result ).
      ENDIF.
    ENDLOOP.
  ENDMETHOD.

ENDCLASS.
