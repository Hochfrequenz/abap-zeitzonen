" The generic function module adapter against the test module Z_TZM_TEST_ECHO and one catalogue API.
CLASS ltcl_fm_adapter DEFINITION FINAL FOR TESTING RISK LEVEL HARMLESS DURATION SHORT.
  PRIVATE SECTION.
    METHODS echo_all FOR TESTING.
    METHODS call_text FOR TESTING.
    METHODS optional_not_passed FOR TESTING.
    METHODS optional_passed FOR TESTING.
    METHODS keep_is_unchanged FOR TESTING.
    METHODS by_value_export FOR TESTING.
    METHODS classic_exception FOR TESTING.
    METHODS message_raising FOR TESTING.
    METHODS input_conversion FOR TESTING.
    METHODS missing_parameter FOR TESTING.
    METHODS unknown_parameter FOR TESTING.
    METHODS typed_like_dbfield FOR TESTING.
    METHODS substitute_types FOR TESTING RAISING zcx_tzm_unsupported.
    METHODS substitute_unsupported FOR TESTING.
    METHODS type_override FOR TESTING.
    METHODS unknown_override_type FOR TESTING.
    METHODS full_in
      RETURNING
        VALUE(result) TYPE zcl_tzm_catalog=>ty_params.
    METHODS all_out
      RETURNING
        VALUE(result) TYPE string_table.
    METHODS run_echo
      IMPORTING
        inputs        TYPE zcl_tzm_catalog=>ty_params
        out           TYPE string_table OPTIONAL
        roles         TYPE zcl_tzm_cases=>ty_roles OPTIONAL
        types         TYPE zcl_tzm_catalog=>ty_types OPTIONAL
      RETURNING
        VALUE(result) TYPE zif_tzm_types=>ty_result.
    METHODS default_roles
      RETURNING
        VALUE(result) TYPE zcl_tzm_cases=>ty_roles.
ENDCLASS.

CLASS ltcl_fm_adapter IMPLEMENTATION.

  METHOD default_roles.
    result = VALUE #( ( name = `local_date` value = `20260115` )
                      ( name = `local_time` value = `120000` )
                      ( name = `tz` value = `CET` )
                      ( name = `utc_timestamp` value = `20260115110000` ) ).
  ENDMETHOD.


  METHOD full_in.
    result = VALUE #( ( name = `IV_STRING` const = `hello` )
                      ( name = `IV_DATE` role = `local_date` )
                      ( name = `IV_TIME` role = `local_time` )
                      ( name = `IV_INT` const = `42` )
                      ( name = `IV_ZONE` role = `tz` )
                      ( name = `IV_STAMP` role = `utc_timestamp` )
                      ( name = `IV_ANY` const = `anything` )
                      ( name = `IV_C` const = `chars` )
                      ( name = `IV_N` const = `0815` )
                      ( name = `CV_COUNT` const = `5` ) ).
  ENDMETHOD.


  METHOD all_out.
    result = VALUE #( ( `EV_STRING` ) ( `EV_DATE` ) ( `EV_TIME` ) ( `EV_INT` ) ( `EV_ZONE` ) ( `EV_STAMP` )
                      ( `EV_ANY_TEXT` ) ( `EV_C_TEXT` ) ( `EV_N_TEXT` ) ( `EV_OPT` ) ( `EV_UNTOUCHED` )
                      ( `CV_COUNT` ) ).
  ENDMETHOD.


  METHOD run_echo.
    DATA(adapter) = CAST zif_tzm_adapter( NEW zcl_tzm_fm_adapter( ) ).
    DATA(api) = VALUE zcl_tzm_catalog=>ty_api( id         = `echo`
                                                call_type = `function`
                                                object    = `Z_TZM_TEST_ECHO`
                                                in        = inputs
                                                types     = types
                                                out       = out ).
    DATA(variant) = VALUE zcl_tzm_cases=>ty_variant( case_id     = `winter`
                                                      variant_id = `zeitpunkt`
                                                      roles      = COND #( WHEN roles IS INITIAL
                                                                           THEN default_roles( )
                                                                           ELSE roles ) ).
    result = adapter->run( api     = api
                           variant = variant ).
  ENDMETHOD.


  METHOD echo_all.
    DATA(result) = run_echo( inputs = full_in( )
                             out    = all_out( ) ).
    cl_abap_unit_assert=>assert_equals( act = result-outcome
                                        exp = `value` ).
    cl_abap_unit_assert=>assert_true( result-has_subrc ).
    cl_abap_unit_assert=>assert_equals( act = result-sy_subrc
                                        exp = 0 ).
    cl_abap_unit_assert=>assert_equals( act = result-api
                                        exp = `echo` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `EV_STRING` ]-value
                                        exp = `hello` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `EV_DATE` ]-value
                                        exp = `20260115` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `EV_TIME` ]-value
                                        exp = `120000` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `EV_INT` ]-value
                                        exp = `42` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `EV_ZONE` ]-value
                                        exp = `CET   ` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `EV_STAMP` ]-value
                                        exp = `20260115110000` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `EV_ANY_TEXT` ]-value
                                        exp = `anything` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `EV_C_TEXT` ]-value
                                        exp = `chars` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `EV_N_TEXT` ]-value
                                        exp = `00000000000000000000000000000815` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `EV_OPT` ]-value
                                        exp = `` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `CV_COUNT` ]-value
                                        exp = `6` ).
    cl_abap_unit_assert=>assert_equals( act = result-unchanged
                                        exp = VALUE string_table( ( `EV_UNTOUCHED` ) ) ).
  ENDMETHOD.


  METHOD call_text.
    DATA(result) = run_echo( inputs = full_in( )
                             out    = all_out( ) ).
    cl_abap_unit_assert=>assert_equals(
      act = result-call
      exp = |CALL FUNCTION 'Z_TZM_TEST_ECHO' EXPORTING iv_string = `hello` iv_date = '20260115' |
         && |iv_time = '120000' iv_int = 42 iv_zone = 'CET' iv_stamp = 20260115110000 |
         && |iv_any = `anything` (as string) iv_c = 'chars' (as c LENGTH 255) |
         && |iv_n = '0815' (as n LENGTH 32) CHANGING cv_count = 5 IMPORTING ev_string = ... |
         && |ev_date = ... ev_time = ... ev_int = ... ev_zone = ... ev_stamp = ... ev_any_text = ... |
         && |ev_c_text = ... ev_n_text = ... ev_opt = ... ev_untouched = ...| ).
  ENDMETHOD.


  METHOD optional_not_passed.
    " iv_opt takes the role dst, which this variant does not have: the parameter is not passed
    DATA(in) = full_in( ).
    APPEND VALUE #( name = `IV_OPT` role = `dst` ) TO in.
    DATA(result) = run_echo( inputs = in
                             out    = all_out( ) ).
    cl_abap_unit_assert=>assert_false( xsdbool( result-call CS `iv_opt` ) ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `EV_OPT` ]-value
                                        exp = `` ).
  ENDMETHOD.


  METHOD optional_passed.
    DATA(in) = full_in( ).
    APPEND VALUE #( name = `IV_OPT` role = `dst` ) TO in.
    DATA(roles) = default_roles( ).
    INSERT VALUE #( name = `dst` value = `X` ) INTO TABLE roles.
    DATA(result) = run_echo( inputs = in
                             out    = all_out( )
                             roles  = roles ).
    cl_abap_unit_assert=>assert_true( xsdbool( result-call CS |iv_opt = `X`| ) ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `EV_OPT` ]-value
                                        exp = `X` ).
  ENDMETHOD.


  METHOD keep_is_unchanged.
    " With KEEP the module touches nothing: every target stays at its sentinel, and the changing
    " parameter, which carries its input, still equals it.
    DATA(in) = full_in( ).
    APPEND VALUE #( name = `IV_MODE` const = `KEEP` ) TO in.
    DATA(result) = run_echo( inputs = in
                             out    = all_out( ) ).
    cl_abap_unit_assert=>assert_equals( act = result-outcome
                                        exp = `value` ).
    cl_abap_unit_assert=>assert_initial( result-outputs ).
    cl_abap_unit_assert=>assert_equals( act = lines( result-unchanged )
                                        exp = 12 ).
    cl_abap_unit_assert=>assert_true( xsdbool( line_exists( result-unchanged[ table_line = `CV_COUNT` ] ) ) ).
  ENDMETHOD.


  METHOD by_value_export.
    " A parameter passed by value is copied back even if the module never sets it, so the untouched
    " EV_VALUE comes back initial: an output without the sentinel, not unchanged.
    DATA(result) = run_echo( inputs = full_in( )
                             out    = VALUE #( ( `EV_VALUE` ) ) ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `EV_VALUE` ]-value
                                        exp = `` ).
    cl_abap_unit_assert=>assert_initial( result-unchanged ).
  ENDMETHOD.


  METHOD classic_exception.
    DATA(in) = full_in( ).
    APPEND VALUE #( name = `IV_MODE` const = `EXCEPTION` ) TO in.
    DATA(result) = run_echo( inputs = in
                             out    = all_out( ) ).
    cl_abap_unit_assert=>assert_equals( act = result-outcome
                                        exp = `sy-subrc` ).
    cl_abap_unit_assert=>assert_true( result-has_subrc ).
    cl_abap_unit_assert=>assert_equals( act = result-sy_subrc
                                        exp = 1 ).
    cl_abap_unit_assert=>assert_equals( act = result-fm_exception
                                        exp = `NOT_FOUND` ).
    cl_abap_unit_assert=>assert_false( result-has_message ).
    cl_abap_unit_assert=>assert_initial( result-outputs ).
  ENDMETHOD.


  METHOD message_raising.
    DATA(in) = full_in( ).
    APPEND VALUE #( name = `IV_MODE` const = `MESSAGE` ) TO in.
    DATA(result) = run_echo( inputs = in
                             out    = all_out( ) ).
    cl_abap_unit_assert=>assert_equals( act = result-outcome
                                        exp = `sy-subrc` ).
    cl_abap_unit_assert=>assert_equals( act = result-sy_subrc
                                        exp = 2 ).
    cl_abap_unit_assert=>assert_equals( act = result-fm_exception
                                        exp = `FAILED` ).
    cl_abap_unit_assert=>assert_true( result-has_message ).
    cl_abap_unit_assert=>assert_equals( act = result-message
                                        exp = VALUE zif_tzm_types=>ty_message( id = `00` number = `001` type = `E` ) ).
  ENDMETHOD.


  METHOD input_conversion.
    DATA(in) = full_in( ).
    in[ name = `IV_INT` ]-const = `abc`.
    DATA(result) = run_echo( inputs = in
                             out    = all_out( ) ).
    cl_abap_unit_assert=>assert_equals( act = result-outcome
                                        exp = `exception` ).
    cl_abap_unit_assert=>assert_true( result-has_exception ).
    cl_abap_unit_assert=>assert_equals( act = result-exception-class
                                        exp = `CX_SY_CONVERSION_NO_NUMBER` ).
    cl_abap_unit_assert=>assert_true( xsdbool( result-call CP `*(input conversion)` ) ).
    cl_abap_unit_assert=>assert_false( result-has_subrc ).
  ENDMETHOD.


  METHOD missing_parameter.
    " A mandatory parameter that the catalogue entry does not give: the call itself fails
    DATA(result) = run_echo( inputs = VALUE #( ( name = `IV_STRING` const = `hello` ) )
                             out    = VALUE #( ( `EV_STRING` ) ) ).
    cl_abap_unit_assert=>assert_equals( act = result-outcome
                                        exp = `exception` ).
    cl_abap_unit_assert=>assert_equals( act = result-exception-class
                                        exp = `CX_SY_DYN_CALL_PARAM_MISSING` ).
  ENDMETHOD.


  METHOD unknown_parameter.
    DATA(result) = run_echo( VALUE #( ( name = `NO_SUCH_PARAMETER` const = `x` ) ) ).
    cl_abap_unit_assert=>assert_equals( act = result-outcome
                                        exp = `exception` ).
    cl_abap_unit_assert=>assert_equals( act = result-exception-class
                                        exp = `ZCX_TZM_UNSUPPORTED` ).
    cl_abap_unit_assert=>assert_true( xsdbool( result-call CP `*(unsupported)` ) ).
  ENDMETHOD.


  METHOD typed_like_dbfield.
    " TZ_LOCAL_TO_GLOBAL types its parameters LIKE table fields (SY-DATLO, TTZDATA-TIMESTAMP, ...)
    DATA(adapter) = CAST zif_tzm_adapter( NEW zcl_tzm_fm_adapter( ) ).
    DATA(apis) = zcl_tzm_catalog=>all( ).
    DATA(variants) = zcl_tzm_cases=>all( ).
    DATA(result) = adapter->run( api     = apis[ id = `tz_local_to_global` ]
                                 variant = variants[ case_id = `winter` variant_id = `zeitpunkt` ] ).
    cl_abap_unit_assert=>assert_equals( act = result-outcome
                                        exp = `value` ).
    cl_abap_unit_assert=>assert_equals( act = result-sy_subrc
                                        exp = 0 ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `TIMESTAMP_GLOBAL` ]-value
                                        exp = `20260115110000` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `DATE_GLOBAL` ]-value
                                        exp = `20260115` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `TIME_GLOBAL` ]-value
                                        exp = `110000` ).
    cl_abap_unit_assert=>assert_equals(
      act = result-call
      exp = |CALL FUNCTION 'TZ_LOCAL_TO_GLOBAL' EXPORTING date_local = '20260115' timezone = 'CET' |
         && |time_local = '120000' IMPORTING date_global = ... timestamp_global = ... time_global = ...| ).
  ENDMETHOD.


  METHOD substitute_types.
    DATA labels TYPE string_table.
    DATA substitute TYPE zcl_tzm_fm_adapter=>ty_substitute.
    DATA typing TYPE string.
    DATA typings TYPE string_table.
    typings = VALUE #( ( `ANY` ) ( `DATA` ) ( `SIMPLE` ) ( `CLIKE` ) ( `CSEQUENCE` ) ( `C` ) ( `N` ) ( `P` )
                       ( `NUMERIC` ) ( `X` ) ( `XSEQUENCE` ) ( `TABLE` ) ( `STANDARD TABLE` ) ).
    LOOP AT typings INTO typing.
      substitute = zcl_tzm_fm_adapter=>substitute( typing ).
      cl_abap_unit_assert=>assert_true( substitute-generic ).
      cl_abap_unit_assert=>assert_bound( substitute-data ).
      APPEND substitute-label TO labels.
    ENDLOOP.
    cl_abap_unit_assert=>assert_equals(
      act = labels
      exp = VALUE string_table( ( `string` ) ( `string` ) ( `string` ) ( `string` ) ( `string` )
                                ( `c LENGTH 255` ) ( `n LENGTH 32` )
                                ( `p LENGTH 16 DECIMALS 7` ) ( `p LENGTH 16 DECIMALS 7` )
                                ( `x LENGTH 255` ) ( `xstring` )
                                ( `string_table` ) ( `string_table` ) ) ).
    substitute = zcl_tzm_fm_adapter=>substitute( `STRING` ).
    cl_abap_unit_assert=>assert_false( substitute-generic ).
    substitute = zcl_tzm_fm_adapter=>substitute( `TZNZONE` ).
    cl_abap_unit_assert=>assert_false( substitute-generic ).
  ENDMETHOD.


  METHOD substitute_unsupported.
    DATA typing TYPE string.
    DATA typings TYPE string_table.
    DATA error TYPE REF TO zcx_tzm_unsupported.
    typings = VALUE #( ( `ANY TABLE` ) ( `INDEX TABLE` ) ( `SORTED TABLE` ) ( `HASHED TABLE` ) ( `OBJECT` ) ).
    LOOP AT typings INTO typing.
      CLEAR error.
      TRY.
          zcl_tzm_fm_adapter=>substitute( typing ).
        CATCH zcx_tzm_unsupported INTO error.
          cl_abap_unit_assert=>assert_true( xsdbool( error->reason CS typing ) ).
      ENDTRY.
      cl_abap_unit_assert=>assert_bound( act = error
                                         msg = |{ typing } should be unsupported| ).
    ENDLOOP.
  ENDMETHOD.


  METHOD type_override.
    " IV_ANY is typed ANY (substitute string); the catalogue entry can name the type a developer passes
    DATA(in) = full_in( ).
    in[ name = `IV_ANY` ]-const = `20260115110000`.
    DATA(result) = run_echo( inputs = in
                             out    = VALUE #( ( `EV_ANY_TEXT` ) )
                             types  = VALUE #( ( name = `IV_ANY` type = `TIMESTAMP` ) ) ).
    cl_abap_unit_assert=>assert_equals( act = result-outcome
                                        exp = `value`
                                        msg = |{ result-exception-class } { result-call }| ).
    cl_abap_unit_assert=>assert_true( xsdbool( result-call CS `iv_any = 20260115110000 (as timestamp)` ) ).
    cl_abap_unit_assert=>assert_true( xsdbool( result-outputs[ name = `EV_ANY_TEXT` ]-value CP `20260115110000*` ) ).
  ENDMETHOD.


  METHOD unknown_override_type.
    DATA(result) = run_echo( inputs = VALUE #( ( name = `IV_ANY` const = `x` ) )
                             types  = VALUE #( ( name = `IV_ANY` type = `ZZ_NO_SUCH_TYPE` ) ) ).
    cl_abap_unit_assert=>assert_equals( act = result-outcome
                                        exp = `exception` ).
    cl_abap_unit_assert=>assert_equals( act = result-exception-class
                                        exp = `ZCX_TZM_UNSUPPORTED` ).
  ENDMETHOD.

ENDCLASS.
