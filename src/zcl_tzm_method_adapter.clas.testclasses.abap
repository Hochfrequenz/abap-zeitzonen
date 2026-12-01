" The generic method adapter against a local static test class and one catalogue API.
CLASS lcx_t100 DEFINITION FINAL INHERITING FROM cx_static_check.
  PUBLIC SECTION.
    INTERFACES if_t100_message.
    METHODS constructor.
ENDCLASS.

CLASS lcx_t100 IMPLEMENTATION.

  METHOD constructor.
    super->constructor( ).
    if_t100_message~t100key = VALUE #( msgid = `SY`
                                       msgno = `499` ).
  ENDMETHOD.

ENDCLASS.

CLASS lcl_target DEFINITION FINAL.
  PUBLIC SECTION.
    CLASS-METHODS echo
      IMPORTING
        text            TYPE string
        day             TYPE d
        number          TYPE i
        anything        TYPE any
        opt             TYPE string OPTIONAL
        mode            TYPE string OPTIONAL
      EXPORTING
        echo_text       TYPE string
        echo_day        TYPE d
        echo_number     TYPE i
        echo_anything   TYPE string
        echo_opt        TYPE string
        untouched       TYPE string
        VALUE(by_value) TYPE string
      CHANGING
        counter         TYPE i.
    CLASS-METHODS double
      IMPORTING
        amount         TYPE i
      RETURNING
        VALUE(doubled) TYPE i.
    CLASS-METHODS fail
      RAISING
        lcx_t100.
    CLASS-METHODS with_reference
      IMPORTING
        ref TYPE REF TO data.
    METHODS instance_method.
ENDCLASS.

CLASS lcl_target IMPLEMENTATION.

  METHOD echo.
    IF mode = `KEEP`.
      RETURN.
    ENDIF.
    echo_text = text.
    echo_day = day.
    echo_number = number.
    echo_anything = |{ anything }|.
    echo_opt = opt.
    counter = counter + 1.
  ENDMETHOD.


  METHOD double.
    doubled = amount * 2.
  ENDMETHOD.


  METHOD fail.
    RAISE EXCEPTION TYPE lcx_t100.
  ENDMETHOD.


  METHOD with_reference.
    ASSERT ref IS NOT INITIAL.
  ENDMETHOD.


  METHOD instance_method.
    ASSERT me IS BOUND.
  ENDMETHOD.

ENDCLASS.

CLASS ltcl_method_adapter DEFINITION FINAL FOR TESTING RISK LEVEL HARMLESS DURATION SHORT.
  PRIVATE SECTION.
    CONSTANTS target TYPE string VALUE `\CLASS-POOL=ZCL_TZM_METHOD_ADAPTER\CLASS=LCL_TARGET`.
    METHODS echo_all FOR TESTING.
    METHODS call_text FOR TESTING.
    METHODS returning_value FOR TESTING.
    METHODS optional_not_passed FOR TESTING.
    METHODS optional_passed FOR TESTING.
    METHODS keep_is_unchanged FOR TESTING.
    METHODS by_value_export FOR TESTING.
    METHODS class_exception FOR TESTING.
    METHODS input_conversion FOR TESTING.
    METHODS unknown_method FOR TESTING.
    METHODS unknown_class FOR TESTING.
    METHODS instance_method FOR TESTING.
    METHODS unknown_parameter FOR TESTING.
    METHODS unknown_output FOR TESTING.
    METHODS reference_parameter FOR TESTING.
    METHODS catalogue_utc2syst FOR TESTING.
    METHODS generic_p_substitute FOR TESTING.
    METHODS type_override FOR TESTING.
    METHODS unknown_override_type FOR TESTING.
    METHODS full_in
      RETURNING
        VALUE(result) TYPE zcl_tzm_catalog=>ty_params.
    METHODS all_out
      RETURNING
        VALUE(result) TYPE string_table.
    METHODS run_target
      IMPORTING
        member        TYPE string
        inputs        TYPE zcl_tzm_catalog=>ty_params
        out           TYPE string_table OPTIONAL
        roles         TYPE zcl_tzm_cases=>ty_roles OPTIONAL
      RETURNING
        VALUE(result) TYPE zif_tzm_types=>ty_result.
    METHODS default_roles
      RETURNING
        VALUE(result) TYPE zcl_tzm_cases=>ty_roles.
ENDCLASS.

CLASS ltcl_method_adapter IMPLEMENTATION.

  METHOD default_roles.
    result = VALUE #( ( name = `local_date` value = `20260115` )
                      ( name = `local_time` value = `120000` )
                      ( name = `tz` value = `CET` )
                      ( name = `utc_timestamp` value = `20260115110000` ) ).
  ENDMETHOD.


  METHOD full_in.
    result = VALUE #( ( name = `TEXT` const = `hello` )
                      ( name = `DAY` role = `local_date` )
                      ( name = `NUMBER` const = `42` )
                      ( name = `ANYTHING` const = `anything` )
                      ( name = `COUNTER` const = `5` ) ).
  ENDMETHOD.


  METHOD all_out.
    result = VALUE #( ( `ECHO_TEXT` ) ( `ECHO_DAY` ) ( `ECHO_NUMBER` ) ( `ECHO_ANYTHING` ) ( `ECHO_OPT` )
                      ( `UNTOUCHED` ) ( `COUNTER` ) ).
  ENDMETHOD.


  METHOD run_target.
    DATA(adapter) = CAST zif_tzm_adapter( NEW zcl_tzm_method_adapter( ) ).
    DATA(api) = VALUE zcl_tzm_catalog=>ty_api( id         = `target`
                                                call_type = `method`
                                                object    = target
                                                member    = member
                                                in        = inputs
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
    DATA(result) = run_target( member = `ECHO`
                               inputs = full_in( )
                               out    = all_out( ) ).
    cl_abap_unit_assert=>assert_equals( act = result-outcome
                                        exp = `value` ).
    cl_abap_unit_assert=>assert_equals( act = result-api
                                        exp = `target` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `ECHO_TEXT` ]-value
                                        exp = `hello` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `ECHO_DAY` ]-value
                                        exp = `20260115` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `ECHO_NUMBER` ]-value
                                        exp = `42` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `ECHO_ANYTHING` ]-value
                                        exp = `anything` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `ECHO_OPT` ]-value
                                        exp = `` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `COUNTER` ]-value
                                        exp = `6` ).
    cl_abap_unit_assert=>assert_equals( act = result-unchanged
                                        exp = VALUE string_table( ( `UNTOUCHED` ) ) ).
  ENDMETHOD.


  METHOD call_text.
    DATA(result) = run_target( member = `ECHO`
                               inputs = full_in( )
                               out    = all_out( ) ).
    cl_abap_unit_assert=>assert_equals(
      act = result-call
      exp = |CALL METHOD { target }=>ECHO EXPORTING text = `hello` day = '20260115' |
         && |number = 42 anything = `anything` (as string) CHANGING counter = 5 IMPORTING |
         && |echo_text = ... echo_day = ... echo_number = ... echo_anything = ... echo_opt = ... untouched = ...| ).
  ENDMETHOD.


  METHOD returning_value.
    DATA(result) = run_target( member = `DOUBLE`
                               inputs = VALUE #( ( name = `AMOUNT` const = `21` ) )
                               out    = VALUE #( ( `DOUBLED` ) ) ).
    cl_abap_unit_assert=>assert_equals( act = result-outcome
                                        exp = `value` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `DOUBLED` ]-value
                                        exp = `42` ).
    cl_abap_unit_assert=>assert_equals( act = result-call
                                        exp = |CALL METHOD { target }=>DOUBLE EXPORTING amount = 21 | &&
                                              |RECEIVING doubled = ...| ).
  ENDMETHOD.


  METHOD optional_not_passed.
    " opt takes the role dst, which this variant does not have: the parameter is not passed
    DATA(in) = full_in( ).
    APPEND VALUE #( name = `OPT` role = `dst` ) TO in.
    DATA(result) = run_target( member = `ECHO`
                               inputs = in
                               out    = all_out( ) ).
    cl_abap_unit_assert=>assert_false( xsdbool( result-call CS ` opt =` ) ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `ECHO_OPT` ]-value
                                        exp = `` ).
  ENDMETHOD.


  METHOD optional_passed.
    DATA(in) = full_in( ).
    APPEND VALUE #( name = `OPT` role = `dst` ) TO in.
    DATA(roles) = default_roles( ).
    INSERT VALUE #( name = `dst` value = `X` ) INTO TABLE roles.
    DATA(result) = run_target( member = `ECHO`
                               inputs = in
                               out    = all_out( )
                               roles  = roles ).
    cl_abap_unit_assert=>assert_true( xsdbool( result-call CS | opt = `X`| ) ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `ECHO_OPT` ]-value
                                        exp = `X` ).
  ENDMETHOD.


  METHOD keep_is_unchanged.
    " With KEEP the method touches nothing: every target stays at its sentinel, and the changing
    " parameter, which carries its input, still equals it.
    DATA(in) = full_in( ).
    APPEND VALUE #( name = `MODE` const = `KEEP` ) TO in.
    DATA(result) = run_target( member = `ECHO`
                               inputs = in
                               out    = all_out( ) ).
    cl_abap_unit_assert=>assert_equals( act = result-outcome
                                        exp = `value` ).
    cl_abap_unit_assert=>assert_initial( result-outputs ).
    cl_abap_unit_assert=>assert_equals( act = lines( result-unchanged )
                                        exp = 7 ).
    cl_abap_unit_assert=>assert_true( xsdbool( line_exists( result-unchanged[ table_line = `COUNTER` ] ) ) ).
  ENDMETHOD.


  METHOD by_value_export.
    " A parameter passed by value is copied back even if the method never sets it, so the untouched
    " BY_VALUE comes back initial: an output without the sentinel, not unchanged.
    DATA(result) = run_target( member = `ECHO`
                               inputs = full_in( )
                               out    = VALUE #( ( `BY_VALUE` ) ) ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `BY_VALUE` ]-value
                                        exp = `` ).
    cl_abap_unit_assert=>assert_initial( result-unchanged ).
  ENDMETHOD.


  METHOD class_exception.
    DATA(result) = run_target( member = `FAIL`
                               inputs = VALUE #( ) ).
    cl_abap_unit_assert=>assert_equals( act = result-outcome
                                        exp = `exception` ).
    cl_abap_unit_assert=>assert_true( result-has_exception ).
    cl_abap_unit_assert=>assert_true( xsdbool( result-exception-class CP `*LCX_T100` ) ).
    cl_abap_unit_assert=>assert_equals( act = result-exception-textid
                                        exp = `SY/499` ).
    cl_abap_unit_assert=>assert_false( xsdbool( result-call CS `(input conversion)` ) ).
  ENDMETHOD.


  METHOD input_conversion.
    DATA(in) = full_in( ).
    in[ name = `NUMBER` ]-const = `abc`.
    DATA(result) = run_target( member = `ECHO`
                               inputs = in
                               out    = all_out( ) ).
    cl_abap_unit_assert=>assert_equals( act = result-outcome
                                        exp = `exception` ).
    cl_abap_unit_assert=>assert_true( xsdbool( result-exception-class CP `CX_SY_CONVERSION*` ) ).
    cl_abap_unit_assert=>assert_true( xsdbool( result-call CP `*(input conversion)` ) ).
  ENDMETHOD.


  METHOD unknown_method.
    DATA(result) = run_target( member = `NO_SUCH_METHOD`
                               inputs = VALUE #( ) ).
    cl_abap_unit_assert=>assert_equals( act = result-outcome
                                        exp = `exception` ).
    cl_abap_unit_assert=>assert_equals( act = result-exception-class
                                        exp = `ZCX_TZM_UNSUPPORTED` ).
    cl_abap_unit_assert=>assert_true( xsdbool( result-call CP `*(unsupported)` ) ).
  ENDMETHOD.


  METHOD unknown_class.
    DATA(adapter) = CAST zif_tzm_adapter( NEW zcl_tzm_method_adapter( ) ).
    DATA(api) = VALUE zcl_tzm_catalog=>ty_api( id = `x` call_type = `method` object = `ZCL_NO_SUCH_CLASS_TZM`
                                                member = `M` ).
    DATA(variant) = VALUE zcl_tzm_cases=>ty_variant( case_id = `winter` variant_id = `zeitpunkt` ).
    DATA(result) = adapter->run( api     = api
                                 variant = variant ).
    cl_abap_unit_assert=>assert_equals( act = result-exception-class
                                        exp = `ZCX_TZM_UNSUPPORTED` ).
  ENDMETHOD.


  METHOD instance_method.
    DATA(result) = run_target( member = `INSTANCE_METHOD`
                               inputs = VALUE #( ) ).
    cl_abap_unit_assert=>assert_equals( act = result-exception-class
                                        exp = `ZCX_TZM_UNSUPPORTED` ).
    cl_abap_unit_assert=>assert_true( xsdbool( result-call CP `*(unsupported)` ) ).
  ENDMETHOD.


  METHOD unknown_parameter.
    DATA(result) = run_target( member = `DOUBLE`
                               inputs = VALUE #( ( name = `NO_SUCH_PARAMETER` const = `x` ) ) ).
    cl_abap_unit_assert=>assert_equals( act = result-outcome
                                        exp = `exception` ).
    cl_abap_unit_assert=>assert_equals( act = result-exception-class
                                        exp = `ZCX_TZM_UNSUPPORTED` ).
  ENDMETHOD.


  METHOD unknown_output.
    " an importing parameter is no output
    DATA(result) = run_target( member = `DOUBLE`
                               inputs = VALUE #( ( name = `AMOUNT` const = `1` ) )
                               out    = VALUE #( ( `AMOUNT` ) ) ).
    cl_abap_unit_assert=>assert_equals( act = result-exception-class
                                        exp = `ZCX_TZM_UNSUPPORTED` ).
  ENDMETHOD.


  METHOD reference_parameter.
    DATA(result) = run_target( member = `WITH_REFERENCE`
                               inputs = VALUE #( ( name = `REF` const = `x` ) ) ).
    cl_abap_unit_assert=>assert_equals( act = result-exception-class
                                        exp = `ZCX_TZM_UNSUPPORTED` ).
  ENDMETHOD.


  METHOD catalogue_utc2syst.
    " a catalogue entry end to end: CL_ABAP_TSTMP=>SYSTEMTSTMP_UTC2SYST with its concrete TIMESTAMP typing
    DATA(adapter) = CAST zif_tzm_adapter( NEW zcl_tzm_method_adapter( ) ).
    DATA(apis) = zcl_tzm_catalog=>all( ).
    DATA(variants) = zcl_tzm_cases=>all( ).
    DATA(result) = adapter->run( api     = apis[ id = `cl_abap_tstmp_systemtstmp_utc2syst` ]
                                 variant = variants[ case_id = `winter` variant_id = `zeitpunkt` ] ).
    cl_abap_unit_assert=>assert_equals( act = result-outcome
                                        exp = `value` ).
    cl_abap_unit_assert=>assert_equals( act = result-api
                                        exp = `cl_abap_tstmp_systemtstmp_utc2syst` ).
    cl_abap_unit_assert=>assert_true( xsdbool( result-outputs[ name = `SYST_DATE` ]-value CP `202601*` ) ).
    cl_abap_unit_assert=>assert_false( xsdbool( result-outputs[ name = `SYST_TIME` ]-value IS INITIAL ) ).
    cl_abap_unit_assert=>assert_true( xsdbool( result-call CP `CALL METHOD CL_ABAP_TSTMP=>SYSTEMTSTMP_UTC2SYST ` &&
                                                              `EXPORTING utc_tstmp = 20260115110000 IMPORTING *` ) ).
  ENDMETHOD.


  METHOD generic_p_substitute.
    " TSTMP of CL_ABAP_TSTMP=>ADD is typed P, a generic typing: the adapter passes the substitute type
    " p LENGTH 16 DECIMALS 7, and call says so. ADD accepts only 8 or 11 bytes with 0 or 7 decimals,
    " so the measured outcome is its CX_PARAMETER_INVALID_TYPE, not an adapter error.
    DATA(adapter) = CAST zif_tzm_adapter( NEW zcl_tzm_method_adapter( ) ).
    DATA(apis) = zcl_tzm_catalog=>all( ).
    DATA(variants) = zcl_tzm_cases=>all( ).
    DATA(api) = apis[ id = `cl_abap_tstmp_add` ].
    CLEAR api-types.
    DATA(result) = adapter->run( api     = api
                                 variant = variants[ case_id = `winter` variant_id = `zeitpunkt` ] ).
    cl_abap_unit_assert=>assert_equals( act = result-outcome
                                        exp = `exception` ).
    cl_abap_unit_assert=>assert_equals( act = result-exception-class
                                        exp = `CX_PARAMETER_INVALID_TYPE` ).
    cl_abap_unit_assert=>assert_true( xsdbool( result-call CS `tstmp = 20260115110000 (as p LENGTH 16 DECIMALS 7)` ) ).
    cl_abap_unit_assert=>assert_false( xsdbool( result-call CS `(unsupported)` ) ).
  ENDMETHOD.


  METHOD type_override.
    " The catalogue entry of ADD names the type a developer passes (types: TSTMP is TIMESTAMP), so the
    " call works, and call says which type was used
    DATA(adapter) = CAST zif_tzm_adapter( NEW zcl_tzm_method_adapter( ) ).
    DATA(apis) = zcl_tzm_catalog=>all( ).
    DATA(variants) = zcl_tzm_cases=>all( ).
    DATA(result) = adapter->run( api     = apis[ id = `cl_abap_tstmp_add` ]
                                 variant = variants[ case_id = `winter` variant_id = `zeitpunkt` ] ).
    cl_abap_unit_assert=>assert_equals( act = result-outcome
                                        exp = `value` ).
    cl_abap_unit_assert=>assert_true( xsdbool( result-call CS `tstmp = 20260115110000 (as timestamp)` ) ).
    cl_abap_unit_assert=>assert_true( xsdbool( result-outputs[ name = `R_TSTMP` ]-value CP `20260115120000*` ) ).
  ENDMETHOD.


  METHOD unknown_override_type.
    DATA(adapter) = CAST zif_tzm_adapter( NEW zcl_tzm_method_adapter( ) ).
    DATA(apis) = zcl_tzm_catalog=>all( ).
    DATA(variants) = zcl_tzm_cases=>all( ).
    DATA(api) = apis[ id = `cl_abap_tstmp_add` ].
    api-types = VALUE #( ( name = `TSTMP` type = `ZZ_NO_SUCH_TYPE` ) ).
    DATA(result) = adapter->run( api     = api
                                 variant = variants[ case_id = `winter` variant_id = `zeitpunkt` ] ).
    cl_abap_unit_assert=>assert_equals( act = result-outcome
                                        exp = `exception` ).
    cl_abap_unit_assert=>assert_equals( act = result-exception-class
                                        exp = `ZCX_TZM_UNSUPPORTED` ).
  ENDMETHOD.

ENDCLASS.
