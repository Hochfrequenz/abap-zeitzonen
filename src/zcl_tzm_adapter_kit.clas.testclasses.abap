" Adapter helpers: literals, targets into outputs or unchanged, sy-subrc and exceptions.
CLASS ltcl_kit DEFINITION FINAL FOR TESTING RISK LEVEL HARMLESS DURATION SHORT.
  PRIVATE SECTION.
    METHODS literals FOR TESTING.
    METHODS zone_literals FOR TESTING.
    METHODS roles FOR TESTING.
    METHODS targets FOR TESTING.
    METHODS subrc FOR TESTING.
    METHODS exception FOR TESTING.
ENDCLASS.

CLASS ltcl_kit IMPLEMENTATION.

  METHOD literals.
    cl_abap_unit_assert=>assert_equals( act = zcl_tzm_adapter_kit=>literal( `it's` )
                                        exp = `'it''s'` ).
    cl_abap_unit_assert=>assert_equals( act = zcl_tzm_adapter_kit=>literal( value     = 'a`b'
                                                                            as_string = abap_true )
                                        exp = '`a``b`' ).
    cl_abap_unit_assert=>assert_equals( act = zcl_tzm_adapter_kit=>literal( `` )
                                        exp = `''` ).
  ENDMETHOD.


  METHOD zone_literals.
    DATA zone TYPE tznzone VALUE 'CET'.
    cl_abap_unit_assert=>assert_equals( act = zcl_tzm_adapter_kit=>zone_literal( zone )
                                        exp = `'CET'` ).
    cl_abap_unit_assert=>assert_equals( act = zcl_tzm_adapter_kit=>zone_literal( `CET` )
                                        exp = '`CET`' ).
  ENDMETHOD.


  METHOD roles.
    DATA(variant) = VALUE zcl_tzm_cases=>ty_variant( roles = VALUE #( ( name = `tz` value = `` )
                                                                      ( name = `tz_type` value = `string` ) ) ).
    cl_abap_unit_assert=>assert_true( zcl_tzm_adapter_kit=>has_role( variant = variant
                                                                     name    = `tz` ) ).
    cl_abap_unit_assert=>assert_false( zcl_tzm_adapter_kit=>has_role( variant = variant
                                                                      name    = `dst` ) ).
    cl_abap_unit_assert=>assert_initial( zcl_tzm_adapter_kit=>role( variant = variant
                                                                    name    = `dst` ) ).
    DATA(zone) = zcl_tzm_adapter_kit=>zone_field( variant ).
    cl_abap_unit_assert=>assert_equals( act = cl_abap_typedescr=>describe_by_data_ref( zone )->type_kind
                                        exp = cl_abap_typedescr=>typekind_string ).
    zone = zcl_tzm_adapter_kit=>zone_field( VALUE #( ) ).
    cl_abap_unit_assert=>assert_equals( act = cl_abap_typedescr=>describe_by_data_ref( zone )->absolute_name
                                        exp = `\TYPE=TZNZONE` ).
  ENDMETHOD.


  METHOD targets.
    DATA date TYPE d.
    DATA time TYPE t.
    DATA result TYPE zif_tzm_types=>ty_result.
    zcl_tzm_probe=>fill_sentinel( CHANGING target = date ).
    zcl_tzm_probe=>fill_sentinel( CHANGING target = time ).
    time = '120000'.
    zcl_tzm_adapter_kit=>target( EXPORTING name   = `date`
                                           target = date
                                 CHANGING  result = result ).
    zcl_tzm_adapter_kit=>target( EXPORTING name   = `time`
                                           target = time
                                 CHANGING  result = result ).
    cl_abap_unit_assert=>assert_equals( act = result-unchanged
                                        exp = VALUE string_table( ( `date` ) ) ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs
                                        exp = VALUE zif_tzm_types=>ty_outputs( ( name = `time` value = `120000` ) ) ).
  ENDMETHOD.


  METHOD subrc.
    DATA(result) = VALUE zif_tzm_types=>ty_result( outcome = `value` ).
    zcl_tzm_adapter_kit=>subrc( EXPORTING subrc  = zcl_tzm_adapter_kit=>subrc_unset
                                CHANGING  result = result ).
    cl_abap_unit_assert=>assert_false( result-has_subrc ).
    zcl_tzm_adapter_kit=>subrc( EXPORTING subrc  = 0
                                CHANGING  result = result ).
    cl_abap_unit_assert=>assert_true( result-has_subrc ).
    cl_abap_unit_assert=>assert_equals( act = result-outcome
                                        exp = `value` ).
    zcl_tzm_adapter_kit=>subrc( EXPORTING subrc  = 12
                                CHANGING  result = result ).
    cl_abap_unit_assert=>assert_equals( act = result-sy_subrc
                                        exp = 12 ).
    cl_abap_unit_assert=>assert_equals( act = result-outcome
                                        exp = `sy-subrc` ).
  ENDMETHOD.


  METHOD exception.
    DATA result TYPE zif_tzm_types=>ty_result.
    zcl_tzm_adapter_kit=>exception( EXPORTING error  = NEW cx_sy_zerodivide( )
                                    CHANGING  result = result ).
    cl_abap_unit_assert=>assert_equals( act = result-outcome
                                        exp = `exception` ).
    cl_abap_unit_assert=>assert_true( result-has_exception ).
    cl_abap_unit_assert=>assert_equals( act = result-exception-class
                                        exp = `CX_SY_ZERODIVIDE` ).
  ENDMETHOD.

ENDCLASS.
