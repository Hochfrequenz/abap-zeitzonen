CLASS zcl_tzm_source_test DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    " A handwritten catalogue for ABAP Unit and for the probe run (ZCL_TZM_RUN_TEST). It is not
    " derived from data/apis.json. Test APIs: test_value (fixed value), test_raise (catchable
    " exception), test_dump (short dump, only with with_dump). Entries that are absent on a
    " system: test_only_r3 on S/4, test_only_s4 on R/3, a function module, a method of an
    " existing class and an adapter class that do not exist.
    INTERFACES zif_tzm_catalog_source.
    "! @parameter with_dump | abap_false leaves out test_dump (ABAP Unit cannot survive a dump)
    METHODS constructor
      IMPORTING
        with_dump TYPE abap_bool DEFAULT abap_true.
  PRIVATE SECTION.
    DATA with_dump TYPE abap_bool.
    METHODS entry
      IMPORTING
        id         TYPE string
        call_type  TYPE string
        object     TYPE string
        member     TYPE string OPTIONAL
        on_r3      TYPE abap_bool DEFAULT abap_true
        on_s4      TYPE abap_bool DEFAULT abap_true
        needs      TYPE string_table
      RETURNING
        VALUE(api) TYPE zcl_tzm_catalog=>ty_api.
ENDCLASS.



CLASS zcl_tzm_source_test IMPLEMENTATION.

  METHOD constructor.
    me->with_dump = with_dump.
  ENDMETHOD.


  METHOD entry.
    api = VALUE #( id             = id
                   name           = to_upper( id )
                   kind           = COND #( WHEN call_type = `adapter` THEN `statement` ELSE call_type )
                   package        = `TEST`
                   released_cloud = `null`
                   direction      = `lookup`
                   on_r3          = on_r3
                   on_s4          = on_s4
                   call_type      = call_type
                   object         = object
                   member         = member
                   needs          = needs ).
  ENDMETHOD.


  METHOD zif_tzm_catalog_source~name.
    result = `TEST`.
  ENDMETHOD.


  METHOD zif_tzm_catalog_source~apis.
    DATA(needs) = VALUE string_table( ( `local_date` ) ( `local_time` ) ).
    result = VALUE #( ( entry( id        = `test_value`
                               call_type = `adapter`
                               object    = `ZCL_TZM_A_TEST_VALUE`
                               needs     = needs ) )
                      ( entry( id        = `test_raise`
                               call_type = `adapter`
                               object    = `ZCL_TZM_A_TEST_RAISE`
                               needs     = needs ) )
                      ( entry( id        = `test_only_r3`
                               call_type = `adapter`
                               object    = `ZCL_TZM_A_TEST_VALUE`
                               on_s4     = abap_false
                               needs     = needs ) )
                      ( entry( id        = `test_only_s4`
                               call_type = `adapter`
                               object    = `ZCL_TZM_A_TEST_VALUE`
                               on_r3     = abap_false
                               needs     = needs ) )
                      ( entry( id        = `test_no_function`
                               call_type = `function`
                               object    = `Z_TZM_DOES_NOT_EXIST`
                               needs     = needs ) )
                      ( entry( id        = `test_no_method`
                               call_type = `method`
                               object    = `CL_ABAP_TSTMP`
                               member    = `DOES_NOT_EXIST`
                               needs     = needs ) )
                      ( entry( id        = `test_no_adapter`
                               call_type = `adapter`
                               object    = `ZCL_TZM_A_DOES_NOT_EXIST`
                               needs     = needs ) ) ).
    IF with_dump = abap_true.
      INSERT entry( id        = `test_dump`
                    call_type = `adapter`
                    object    = `ZCL_TZM_A_TEST_DUMP`
                    needs     = needs ) INTO TABLE result.
    ENDIF.
  ENDMETHOD.


  METHOD zif_tzm_catalog_source~variants.
    DATA(full) = VALUE zcl_tzm_cases=>ty_roles( ( name = `local_date` value = `20260115` )
                                                ( name = `local_time` value = `120000` ) ).
    result = VALUE #( ( case_id = `winter` variant_id = `zeitpunkt` kind = `zeitpunkt` roles = full )
                      ( case_id = `sommer` variant_id = `zeitpunkt` kind = `zeitpunkt`
                        roles = VALUE #( ( name = `local_date` value = `20260715` )
                                         ( name = `local_time` value = `120000` ) ) )
                      ( case_id = `winter` variant_id = `ohne-zeit` kind = `zeitpunkt`
                        roles = VALUE #( ( name = `local_date` value = `20260115` ) ) )
                      ( case_id = `sommer` variant_id = `spaet` kind = `zeitpunkt`
                        roles = VALUE #( ( name = `local_date` value = `20260715` )
                                         ( name = `local_time` value = `235959` ) ) ) ).
  ENDMETHOD.

ENDCLASS.
