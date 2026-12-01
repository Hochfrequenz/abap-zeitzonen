" CDS view entity ZI_TZM_FUNCS: the winter day, and every field of the view appears in the call of some api.
CLASS ltcl_cds DEFINITION FINAL FOR TESTING RISK LEVEL HARMLESS DURATION SHORT.
  PRIVATE SECTION.
    METHODS tstmp_functions FOR TESTING.
    METHODS dats_tims_to_tstmp FOR TESTING.
    METHODS timezones FOR TESTING.
    METHODS unknown_zone FOR TESTING.
    METHODS every_field_is_called FOR TESTING.
    METHODS run
      IMPORTING
        api_id        TYPE string
        case_id       TYPE string
        variant_id    TYPE string
      RETURNING
        VALUE(result) TYPE zif_tzm_types=>ty_result.
ENDCLASS.

CLASS ltcl_cds IMPLEMENTATION.

  METHOD run.
    DATA(adapter) = CAST zif_tzm_adapter( NEW zcl_tzm_a_cds( ) ).
    DATA(apis) = zcl_tzm_catalog=>all( ).
    DATA(variants) = zcl_tzm_cases=>all( ).
    result = adapter->run( api     = apis[ id = api_id ]
                           variant = variants[ case_id = case_id variant_id = variant_id ] ).
  ENDMETHOD.


  METHOD tstmp_functions.
    DATA(result) = run( api_id     = `cds_tstmp_functions`
                        case_id    = `winter`
                        variant_id = `zeitpunkt` ).
    cl_abap_unit_assert=>assert_equals( act = result-outcome
                                        exp = `value` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `dats_null` ]-value
                                        exp = `20260115` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `dats_init` ]-value
                                        exp = `20260115` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `tims_null` ]-value
                                        exp = `120000` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `dats_isnull` ]-value
                                        exp = ` ` ).
    cl_abap_unit_assert=>assert_char_cp(
      act = result-call
      exp = `SELECT SINGLE FROM zi_tzm_funcs( p_ts = 20260115110000, *p_tz = 'CET' ) FIELDS dats_null,*` ).
  ENDMETHOD.


  METHOD dats_tims_to_tstmp.
    DATA(result) = run( api_id     = `cds_dats_tims_to_tstmp`
                        case_id    = `winter`
                        variant_id = `zeitpunkt` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `tstmp_null` ]-value
                                        exp = `20260115110000` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `tstmp_init` ]-value
                                        exp = `20260115110000` ).
  ENDMETHOD.


  METHOD timezones.
    DATA(system) = run( api_id     = `cds_abap_system_timezone`
                        case_id    = `umgebung-systemzone`
                        variant_id = `systemzone` ).
    cl_abap_unit_assert=>assert_equals( act = system-outputs[ name = `system_tz_null` ]-value
                                        exp = `CET   ` ).
    DATA(user) = run( api_id     = `cds_abap_user_timezone`
                      case_id    = `umgebung-benutzerzone`
                      variant_id = `benutzerzone` ).
    cl_abap_unit_assert=>assert_equals( act = user-outputs[ name = `user_tz_init` ]-value
                                        exp = `CET   ` ).
  ENDMETHOD.


  METHOD unknown_zone.
    DATA(result) = run( api_id     = `cds_tstmp_functions`
                        case_id    = `zone`
                        variant_id = `unbekannt` ).
    cl_abap_unit_assert=>assert_equals( act = result-outcome
                                        exp = `value` ).
    cl_abap_unit_assert=>assert_equals( act = result-outputs[ name = `dats_isnull` ]-value
                                        exp = `X` ).
  ENDMETHOD.


  METHOD every_field_is_called.
    DATA calls TYPE string.
    DATA case_id TYPE string.
    DATA variant_id TYPE string.
    LOOP AT VALUE string_table( ( `cds_tstmp_functions` ) ( `cds_dats_tims_to_tstmp` )
                                ( `cds_abap_system_timezone` ) ( `cds_abap_user_timezone` ) ) INTO DATA(api_id).
      case_id = COND #( WHEN api_id = `cds_abap_system_timezone` THEN `umgebung-systemzone`
                        WHEN api_id = `cds_abap_user_timezone` THEN `umgebung-benutzerzone`
                        ELSE `winter` ).
      variant_id = COND #( WHEN api_id = `cds_abap_system_timezone` THEN `systemzone`
                           WHEN api_id = `cds_abap_user_timezone` THEN `benutzerzone`
                           ELSE `zeitpunkt` ).
      calls = calls && run( api_id     = api_id
                            case_id    = case_id
                            variant_id = variant_id )-call && ` | `.
    ENDLOOP.
    DATA(struct) = CAST cl_abap_structdescr( cl_abap_typedescr=>describe_by_name( `ZI_TZM_FUNCS` ) ).
    LOOP AT struct->get_components( ) INTO DATA(component) WHERE name <> `K`.
      cl_abap_unit_assert=>assert_true( act = xsdbool( calls CS to_lower( component-name ) )
                                        msg = |field { component-name } is in no call| ).
    ENDLOOP.
  ENDMETHOD.

ENDCLASS.
