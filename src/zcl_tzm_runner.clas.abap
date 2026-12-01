CLASS zcl_tzm_runner DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    " Runs one part of a measurement run: every API of the part against every variant, in the
    " fixed order of the catalogue source, and writes the part file (zcl_tzm_json=>part).
    "! When the RFC session of the executor is closed: after every call (call) or after
    "! every API (api). Every call in a fresh session is the cleanest, because no value then
    "! depends on the order; Task 10 of the plan measured what it costs.
    CONSTANTS close_per TYPE string VALUE `call`.
    "! @parameter source | Catalogue source (data or test)
    "! @parameter executor | Runs one call
    "! @parameter system | The system block and the zone rows
    METHODS constructor
      IMPORTING
        source   TYPE REF TO zif_tzm_catalog_source
        executor TYPE REF TO zif_tzm_executor
        system   TYPE REF TO zif_tzm_system.
    "! Runs one part. APIs that are not on this system are listed as absent (part 1 only),
    "! the others are spread over the parts in turn: the API at position k (from 0) of the
    "! sorted present APIs belongs to part k mod of + 1.
    "! @parameter part | Number of the part, from 1
    "! @parameter of | Number of parts of the run
    "! @parameter text | Content of the part file, or the error text if it could not be written
    METHODS run_part
      IMPORTING
        part        TYPE i
        of          TYPE i
      RETURNING
        VALUE(text) TYPE string.
    "! The system block as JSON text: exactly the eight keys of the part format.
    "! @parameter block | System block
    "! @parameter json | JSON object
    CLASS-METHODS system_json
      IMPORTING
        block       TYPE zif_tzm_system=>ty_block
      RETURNING
        VALUE(json) TYPE string.
  PRIVATE SECTION.
    DATA source TYPE REF TO zif_tzm_catalog_source.
    DATA executor TYPE REF TO zif_tzm_executor.
    DATA system TYPE REF TO zif_tzm_system.
    METHODS exists
      IMPORTING
        api           TYPE zcl_tzm_catalog=>ty_api
      RETURNING
        VALUE(result) TYPE abap_bool.
    METHODS class_exists
      IMPORTING
        name          TYPE string
      RETURNING
        VALUE(result) TYPE abap_bool.
    METHODS method_exists
      IMPORTING
        class         TYPE string
        member        TYPE string
      RETURNING
        VALUE(result) TYPE abap_bool.
    METHODS run_api
      IMPORTING
        api           TYPE zcl_tzm_catalog=>ty_api
        variants      TYPE zcl_tzm_cases=>ty_variants
      RETURNING
        VALUE(result) TYPE zif_tzm_types=>ty_results.
    METHODS run_variant
      IMPORTING
        api           TYPE zcl_tzm_catalog=>ty_api
        variant       TYPE zcl_tzm_cases=>ty_variant
      RETURNING
        VALUE(result) TYPE zif_tzm_types=>ty_result.
    CLASS-METHODS api_json
      IMPORTING
        api         TYPE zcl_tzm_catalog=>ty_api
      RETURNING
        VALUE(json) TYPE string.
    CLASS-METHODS api_list
      IMPORTING
        apis        TYPE zcl_tzm_catalog=>ty_apis
      RETURNING
        VALUE(json) TYPE string.
ENDCLASS.



CLASS zcl_tzm_runner IMPLEMENTATION.

  METHOD constructor.
    me->source = source.
    me->executor = executor.
    me->system = system.
  ENDMETHOD.


  METHOD class_exists.
    DATA descr TYPE REF TO cl_abap_typedescr.
    cl_abap_typedescr=>describe_by_name( EXPORTING p_name          = name
                                         RECEIVING p_descr_ref     = descr
                                         EXCEPTIONS type_not_found = 1
                                                    OTHERS         = 2 ).
    result = xsdbool( sy-subrc = 0 AND descr->kind = cl_abap_typedescr=>kind_class ).
  ENDMETHOD.


  METHOD method_exists.
    DATA descr TYPE REF TO cl_abap_typedescr.
    cl_abap_typedescr=>describe_by_name( EXPORTING p_name          = class
                                         RECEIVING p_descr_ref     = descr
                                         EXCEPTIONS type_not_found = 1
                                                    OTHERS         = 2 ).
    IF sy-subrc <> 0.
      RETURN.
    ENDIF.
    DATA(upper) = to_upper( member ).
    TRY.
        DATA(classdescr) = CAST cl_abap_classdescr( descr ).
        result = xsdbool( line_exists( classdescr->methods[ name = upper ] ) ).
      CATCH cx_sy_move_cast_error.
        result = abap_false.
    ENDTRY.
  ENDMETHOD.


  METHOD exists.
    DATA function TYPE tfdir-funcname.
    DATA(adapter) = zcl_tzm_exec_local=>adapter_name( api ).
    IF adapter IS INITIAL OR class_exists( adapter ) = abap_false.
      RETURN.
    ENDIF.
    CASE api-call_type.
      WHEN `function`.
        SELECT SINGLE funcname FROM tfdir WHERE funcname = @api-object INTO @function.
        result = xsdbool( sy-subrc = 0 ).
      WHEN `method`.
        result = method_exists( class  = to_upper( api-object )
                                member = api-member ).
      WHEN OTHERS.
        result = abap_true.
    ENDCASE.
  ENDMETHOD.


  METHOD system_json.
    json = zcl_tzm_json=>node( zcl_tzm_json_node=>object(
      )->add( name = `product`
              node = zcl_tzm_json_node=>string( block-product )
      )->add( name = `release`
              node = zcl_tzm_json_node=>string( block-release )
      )->add( name = `kernel`
              node = zcl_tzm_json_node=>string( block-kernel )
      )->add( name = `db`
              node = zcl_tzm_json_node=>string( block-db )
      )->add( name = `date`
              node = zcl_tzm_json_node=>string( block-date )
      )->add( name = `tzone_system`
              node = zcl_tzm_json_node=>string( block-tzone_system )
      )->add( name = `user_tzone`
              node = zcl_tzm_json_node=>string( block-user_tzone )
      )->add( name = `dst_param`
              node = zcl_tzm_json_node=>string( block-dst_param ) ) ).
  ENDMETHOD.


  METHOD api_list.
    json = `[` && concat_lines_of( table = VALUE string_table( FOR api IN apis ( api_json( api ) ) )
                                   sep   = `,` ) && `]`.
  ENDMETHOD.


  METHOD api_json.
    json = zcl_tzm_json=>node( zcl_tzm_json_node=>object(
      )->add( name = `id`
              node = zcl_tzm_json_node=>string( api-id )
      )->add( name = `name`
              node = zcl_tzm_json_node=>string( api-name )
      )->add( name = `kind`
              node = zcl_tzm_json_node=>string( api-kind )
      )->add( name = `package`
              node = zcl_tzm_json_node=>string( api-package )
      )->add( name = `released_cloud`
              node = SWITCH #( api-released_cloud
                               WHEN `true` THEN zcl_tzm_json_node=>bool( abap_true )
                               WHEN `false` THEN zcl_tzm_json_node=>bool( abap_false )
                               ELSE zcl_tzm_json_node=>null( ) )
      )->add( name = `direction`
              node = zcl_tzm_json_node=>string( api-direction ) ) ).
  ENDMETHOD.


  METHOD run_variant.
    IF zcl_tzm_applies=>check( api     = api
                               variant = variant ) = abap_false.
      result = VALUE #( api     = api-id
                        case_id = variant-case_id
                        variant = variant-variant_id
                        call    = `-`
                        outcome = `not-applicable` ).
      RETURN.
    ENDIF.
    result = executor->execute( source  = source->name( )
                                api     = api
                                variant = variant ).
    IF close_per = `call`.
      executor->close( ).
    ENDIF.
  ENDMETHOD.


  METHOD run_api.
    result = VALUE #( FOR variant IN variants ( run_variant( api     = api
                                                             variant = variant ) ) ).
    IF close_per = `api`.
      executor->close( ).
    ENDIF.
  ENDMETHOD.


  METHOD run_part.
    DATA part_apis TYPE zcl_tzm_catalog=>ty_apis.
    DATA absent_apis TYPE zcl_tzm_catalog=>ty_apis.
    DATA results TYPE zif_tzm_types=>ty_results.
    DATA api TYPE zcl_tzm_catalog=>ty_api.
    DATA position TYPE i.
    DATA(is_s4) = system->is_s4( ).
    DATA(apis) = source->apis( ).
    SORT apis BY id.
    LOOP AT apis INTO api.
      IF ( is_s4 = abap_true AND api-on_s4 = abap_false )
          OR ( is_s4 = abap_false AND api-on_r3 = abap_false )
          OR exists( api ) = abap_false.
        APPEND api TO absent_apis.
        CONTINUE.
      ENDIF.
      IF position MOD of + 1 = part.
        APPEND api TO part_apis.
      ENDIF.
      position = position + 1.
    ENDLOOP.
    DATA(variants) = source->variants( ).
    LOOP AT part_apis INTO api.
      APPEND LINES OF run_api( api      = api
                               variants = variants ) TO results.
    ENDLOOP.
    DATA(header) = VALUE zif_tzm_types=>ty_part_header( run    = COND #( WHEN is_s4 = abap_true THEN `s4` ELSE `r3` )
                                                        part   = part
                                                        of     = of
                                                        system = system_json( system->block( ) )
                                                        apis   = api_list( part_apis ) ).
    IF part = 1.
      header-absent = api_list( absent_apis ).
      header-zones = system->zones( ).
    ENDIF.
    TRY.
        text = zcl_tzm_json=>part( header  = header
                                   results = results ).
      CATCH cx_abap_message_digest cx_sy_conversion_codepage INTO DATA(error).
        text = |ERROR: { error->get_text( ) }|.
    ENDTRY.
  ENDMETHOD.

ENDCLASS.
