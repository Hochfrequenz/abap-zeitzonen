CLASS zcl_tzm_fm_adapter DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    " The generic adapter for function modules (call_type function): reads the interface with
    " FUNCTION_IMPORT_INTERFACE, builds a data object for every parameter of the API entry and
    " calls the module dynamically. The module name is the object of the catalogue entry.
    INTERFACES zif_tzm_adapter.
    TYPES:
      BEGIN OF ty_substitute,
        generic TYPE abap_bool,
        label   TYPE string,
        data    TYPE REF TO data,
      END OF ty_substitute.
    "! The fixed substitute type for a generic typing: ANY, DATA, SIMPLE, CLIKE and CSEQUENCE
    "! become string, C c LENGTH 255, N n LENGTH 32, P and NUMERIC p LENGTH 16 DECIMALS 7,
    "! X x LENGTH 255, XSEQUENCE xstring, TABLE and STANDARD TABLE string_table. For a typing that
    "! is not generic, generic is abap_false and the other fields stay empty.
    "! @parameter typing | Typing of the parameter, e.g. ANY or C
    "! @parameter result | Label for call (the text after as) and an empty data object
    "! @raising zcx_tzm_unsupported | Generic typing without a substitute type
    CLASS-METHODS substitute
      IMPORTING
        typing        TYPE string
      RETURNING
        VALUE(result) TYPE ty_substitute
      RAISING
        zcx_tzm_unsupported.
  PRIVATE SECTION.
    TYPES:
      BEGIN OF ty_param,
        name     TYPE string,
        kind     TYPE i,
        typing   TYPE string,
        dbfield  TYPE string,
        optional TYPE abap_bool,
        refclass TYPE abap_bool,
        line_of  TYPE abap_bool,
        table_of TYPE abap_bool,
      END OF ty_param,
      ty_params TYPE STANDARD TABLE OF ty_param WITH EMPTY KEY,
      BEGIN OF ty_slot,
        name      TYPE string,
        kind      TYPE i,
        data      TYPE REF TO data,
        before    TYPE REF TO data,
        has_input TYPE abap_bool,
        raw       TYPE string,
        label     TYPE string,
        is_out    TYPE abap_bool,
      END OF ty_slot,
      ty_slots TYPE STANDARD TABLE OF ty_slot WITH EMPTY KEY,
      BEGIN OF ty_signature,
        params     TYPE ty_params,
        exceptions TYPE string_table,
        class_exc  TYPE abap_bool,
      END OF ty_signature.
    CONSTANTS:
      kind_exporting TYPE i VALUE 10,
      kind_importing TYPE i VALUE 20,
      kind_tables    TYPE i VALUE 30,
      kind_changing  TYPE i VALUE 40.
    METHODS read_signature
      IMPORTING
        function      TYPE string
      RETURNING
        VALUE(result) TYPE ty_signature
      RAISING
        zcx_tzm_unsupported.
    METHODS build_slots
      IMPORTING
        api           TYPE zcl_tzm_catalog=>ty_api
        variant       TYPE zcl_tzm_cases=>ty_variant
        params        TYPE ty_params
      RETURNING
        VALUE(result) TYPE ty_slots
      RAISING
        zcx_tzm_unsupported.
    METHODS check_names
      IMPORTING
        api    TYPE zcl_tzm_catalog=>ty_api
        params TYPE ty_params
      RAISING
        zcx_tzm_unsupported.
    METHODS create_slot_data
      IMPORTING
        param    TYPE ty_param
        override TYPE string
      CHANGING
        slot     TYPE ty_slot
      RAISING
        zcx_tzm_unsupported.
    METHODS call_text
      IMPORTING
        function      TYPE string
        slots         TYPE ty_slots
      RETURNING
        VALUE(result) TYPE string.
    METHODS literal_of
      IMPORTING
        slot          TYPE ty_slot
      RETURNING
        VALUE(result) TYPE string.
    METHODS kind_text
      IMPORTING
        kind          TYPE i
        slots         TYPE ty_slots
      RETURNING
        VALUE(result) TYPE string.
    METHODS slot_text
      IMPORTING
        slot          TYPE ty_slot
      RETURNING
        VALUE(result) TYPE string.
    METHODS fill_inputs
      EXPORTING
        error TYPE REF TO cx_root
      CHANGING
        slots TYPE ty_slots.
    METHODS collect_outputs
      IMPORTING
        slots  TYPE ty_slots
      CHANGING
        result TYPE zif_tzm_types=>ty_result.
ENDCLASS.



CLASS zcl_tzm_fm_adapter IMPLEMENTATION.

  METHOD substitute.
    DATA text TYPE string.
    DATA numeric TYPE p LENGTH 16 DECIMALS 7.
    DATA chars TYPE c LENGTH 255.
    DATA digits TYPE n LENGTH 32.
    DATA bytes TYPE x LENGTH 255.
    DATA lines TYPE string_table.
    DATA bin TYPE xstring.
    result-generic = abap_true.
    CASE typing.
      WHEN `ANY` OR `DATA` OR `SIMPLE` OR `CLIKE` OR `CSEQUENCE`.
        result-label = `string`.
        CREATE DATA result-data LIKE text.
      WHEN `C`.
        result-label = `c LENGTH 255`.
        CREATE DATA result-data LIKE chars.
      WHEN `N`.
        result-label = `n LENGTH 32`.
        CREATE DATA result-data LIKE digits.
      WHEN `P` OR `NUMERIC`.
        result-label = `p LENGTH 16 DECIMALS 7`.
        CREATE DATA result-data LIKE numeric.
      WHEN `X`.
        result-label = `x LENGTH 255`.
        CREATE DATA result-data LIKE bytes.
      WHEN `XSEQUENCE`.
        result-label = `xstring`.
        CREATE DATA result-data LIKE bin.
      WHEN `TABLE` OR `STANDARD TABLE`.
        result-label = `string_table`.
        CREATE DATA result-data LIKE lines.
      WHEN `INDEX TABLE` OR `ANY TABLE` OR `SORTED TABLE` OR `HASHED TABLE` OR `OBJECT`
          OR `DECFLOAT` OR `STRUCTURE`.
        RAISE EXCEPTION TYPE zcx_tzm_unsupported
          EXPORTING
            reason = |generic typing { typing } has no substitute type|.
      WHEN OTHERS.
        result-generic = abap_false.
    ENDCASE.
  ENDMETHOD.


  METHOD read_signature.
    DATA imports TYPE STANDARD TABLE OF rsimp WITH EMPTY KEY.
    DATA exports TYPE STANDARD TABLE OF rsexp WITH EMPTY KEY.
    DATA changings TYPE STANDARD TABLE OF rscha WITH EMPTY KEY.
    DATA tables TYPE STANDARD TABLE OF rstbl WITH EMPTY KEY.
    DATA exceptions TYPE STANDARD TABLE OF rsexc WITH EMPTY KEY.
    DATA docu TYPE STANDARD TABLE OF rsfdo WITH EMPTY KEY.
    DATA global TYPE c LENGTH 1.
    DATA exception_classes TYPE c LENGTH 1.
    DATA name TYPE rs38l_fnam.
    DATA imp TYPE rsimp.
    DATA exp TYPE rsexp.
    DATA cha TYPE rscha.
    DATA tbl TYPE rstbl.
    DATA exc TYPE rsexc.
    name = function.
    CALL FUNCTION 'FUNCTION_IMPORT_INTERFACE'
      EXPORTING
        funcname           = name
      IMPORTING
        global_flag        = global
        exception_classes  = exception_classes
      TABLES
        exception_list     = exceptions
        export_parameter   = exports
        import_parameter   = imports
        changing_parameter = changings
        tables_parameter   = tables
        p_docu             = docu
      EXCEPTIONS
        error_message      = 1
        function_not_found = 2
        invalid_name       = 3
        OTHERS             = 4.
    IF sy-subrc <> 0.
      RAISE EXCEPTION TYPE zcx_tzm_unsupported
        EXPORTING
          reason = |interface of { function } cannot be read|.
    ENDIF.
    result-class_exc = xsdbool( exception_classes IS NOT INITIAL ).
    LOOP AT imports INTO imp.
      APPEND VALUE #( name     = imp-parameter
                      kind     = kind_exporting
                      typing   = imp-typ
                      dbfield  = imp-dbfield
                      optional = imp-optional
                      refclass = imp-ref_class
                      line_of  = imp-line_of
                      table_of = imp-table_of ) TO result-params.
    ENDLOOP.
    LOOP AT exports INTO exp.
      APPEND VALUE #( name     = exp-parameter
                      kind     = kind_importing
                      typing   = exp-typ
                      dbfield  = exp-dbfield
                      refclass = exp-ref_class
                      line_of  = exp-line_of
                      table_of = exp-table_of ) TO result-params.
    ENDLOOP.
    LOOP AT changings INTO cha.
      APPEND VALUE #( name     = cha-parameter
                      kind     = kind_changing
                      typing   = cha-typ
                      dbfield  = cha-dbfield
                      optional = cha-optional
                      refclass = cha-ref_class
                      line_of  = cha-line_of
                      table_of = cha-table_of ) TO result-params.
    ENDLOOP.
    LOOP AT tables INTO tbl.
      APPEND VALUE #( name     = tbl-parameter
                      kind     = kind_tables
                      typing   = tbl-typ
                      dbfield  = tbl-dbstruct
                      optional = tbl-optional ) TO result-params.
    ENDLOOP.
    LOOP AT exceptions INTO exc.
      APPEND CONV string( exc-exception ) TO result-exceptions.
    ENDLOOP.
  ENDMETHOD.


  METHOD check_names.
    DATA input TYPE zcl_tzm_catalog=>ty_param.
    DATA output TYPE string.
    LOOP AT api-in INTO input.
      IF NOT line_exists( params[ name = input-name kind = kind_exporting ] )
          AND NOT line_exists( params[ name = input-name kind = kind_changing ] )
          AND NOT line_exists( params[ name = input-name kind = kind_tables ] ).
        RAISE EXCEPTION TYPE zcx_tzm_unsupported
          EXPORTING
            reason = |input { input-name } is not a parameter of { api-object }|.
      ENDIF.
    ENDLOOP.
    LOOP AT api-out INTO output.
      IF NOT line_exists( params[ name = output kind = kind_importing ] )
          AND NOT line_exists( params[ name = output kind = kind_changing ] ).
        RAISE EXCEPTION TYPE zcx_tzm_unsupported
          EXPORTING
            reason = |output { output } is not an exporting or changing parameter of { api-object }|.
      ENDIF.
    ENDLOOP.
  ENDMETHOD.


  METHOD create_slot_data.
    DATA descr TYPE REF TO cl_abap_typedescr.
    DATA table_descr TYPE REF TO cl_abap_tabledescr.
    DATA data_descr TYPE REF TO cl_abap_datadescr.
    DATA structure TYPE string.
    IF override IS NOT INITIAL.
      " The catalogue names the type a developer would pass (types of the entry)
      TRY.
          CREATE DATA slot-data TYPE (override).
        CATCH cx_root.
          RAISE EXCEPTION TYPE zcx_tzm_unsupported
            EXPORTING
              reason = |type { override } of { param-name } cannot be created|.
      ENDTRY.
      slot-label = to_lower( override ).
      RETURN.
    ENDIF.
    IF param-refclass = abap_true OR param-line_of = abap_true OR param-table_of = abap_true.
      RAISE EXCEPTION TYPE zcx_tzm_unsupported
        EXPORTING
          reason = |typing of { param-name } is a reference, LINE OF or TABLE OF|.
    ENDIF.
    IF param-kind = kind_tables.
      IF param-typing IS INITIAL AND param-dbfield IS INITIAL.
        CREATE DATA slot-data TYPE string_table.
        slot-label = `string_table`.
        RETURN.
      ENDIF.
      structure = COND #( WHEN param-typing IS NOT INITIAL THEN param-typing ELSE param-dbfield ).
      TRY.
          descr = cl_abap_typedescr=>describe_by_name( structure ).
          table_descr = cl_abap_tabledescr=>create( p_line_type = CAST cl_abap_datadescr( descr ) ).
          CREATE DATA slot-data TYPE HANDLE table_descr.
        CATCH cx_root.
          RAISE EXCEPTION TYPE zcx_tzm_unsupported
            EXPORTING
              reason = |table type of { param-name } cannot be created|.
      ENDTRY.
      RETURN.
    ENDIF.
    IF param-dbfield IS NOT INITIAL.
      TRY.
          descr = cl_abap_typedescr=>describe_by_name( param-dbfield ).
          data_descr = CAST #( descr ).
          CREATE DATA slot-data TYPE HANDLE data_descr.
        CATCH cx_root.
          RAISE EXCEPTION TYPE zcx_tzm_unsupported
            EXPORTING
              reason = |type { param-dbfield } of { param-name } cannot be created|.
      ENDTRY.
      RETURN.
    ENDIF.
    DATA(typing) = COND string( WHEN param-typing IS INITIAL THEN `ANY` ELSE param-typing ).
    DATA(generic) = substitute( typing ).
    IF generic-generic = abap_true.
      slot-label = generic-label.
      slot-data = generic-data.
      RETURN.
    ENDIF.
    TRY.
        CREATE DATA slot-data TYPE (typing).
      CATCH cx_root.
        RAISE EXCEPTION TYPE zcx_tzm_unsupported
          EXPORTING
            reason = |type { typing } of { param-name } cannot be created|.
    ENDTRY.
  ENDMETHOD.


  METHOD build_slots.
    DATA input TYPE zcl_tzm_catalog=>ty_param.
    DATA slot TYPE ty_slot.
    DATA has_input TYPE abap_bool.
    DATA is_out TYPE abap_bool.
    DATA raw TYPE string.

    FIELD-SYMBOLS <target> TYPE any.
    check_names( api    = api
                 params = params ).
    LOOP AT params ASSIGNING FIELD-SYMBOL(<param>).
      CLEAR: input, slot, has_input, is_out, raw.
      IF <param>-kind <> kind_importing.
        READ TABLE api-in WITH KEY name = <param>-name INTO input.
        IF sy-subrc = 0.
          IF input-const IS NOT INITIAL.
            has_input = abap_true.
            raw = input-const.
          ELSEIF input-role IS NOT INITIAL AND zcl_tzm_adapter_kit=>has_role( variant = variant
                                                                              name    = input-role ) = abap_true.
            has_input = abap_true.
            raw = zcl_tzm_adapter_kit=>role( variant = variant
                                             name    = input-role ).
          ENDIF.
        ENDIF.
      ENDIF.
      IF <param>-kind = kind_importing OR <param>-kind = kind_changing.
        is_out = xsdbool( line_exists( api-out[ table_line = <param>-name ] ) ).
      ENDIF.
      IF has_input = abap_false AND is_out = abap_false.
        CONTINUE.
      ENDIF.
      slot = VALUE #( name      = <param>-name
                      kind      = <param>-kind
                      has_input = has_input
                      raw       = raw
                      is_out    = is_out ).
      create_slot_data( EXPORTING param    = <param>
                                  override = VALUE #( api-types[ name = <param>-name ]-type OPTIONAL )
                        CHANGING  slot     = slot ).
      IF is_out = abap_true.
        ASSIGN slot-data->* TO <target>.
        IF cl_abap_typedescr=>describe_by_data( <target> )->kind <> cl_abap_typedescr=>kind_elem.
          RAISE EXCEPTION TYPE zcx_tzm_unsupported
            EXPORTING
              reason = |output { <param>-name } is not elementary|.
        ENDIF.
        IF has_input = abap_false.
          zcl_tzm_probe=>fill_sentinel( CHANGING target = <target> ).
        ENDIF.
      ENDIF.
      APPEND slot TO result.
    ENDLOOP.
  ENDMETHOD.


  METHOD literal_of.
    FIELD-SYMBOLS <data> TYPE any.
    ASSIGN slot-data->* TO <data>.
    DATA(descr) = cl_abap_typedescr=>describe_by_data( <data> ).
    CASE descr->type_kind.
      WHEN cl_abap_typedescr=>typekind_string.
        result = zcl_tzm_adapter_kit=>literal( value     = slot-raw
                                               as_string = abap_true ).
      WHEN cl_abap_typedescr=>typekind_int OR cl_abap_typedescr=>typekind_int1
          OR cl_abap_typedescr=>typekind_int2 OR cl_abap_typedescr=>typekind_packed
          OR cl_abap_typedescr=>typekind_float OR cl_abap_typedescr=>typekind_decfloat16
          OR cl_abap_typedescr=>typekind_decfloat34.
        result = slot-raw.
      WHEN OTHERS.
        result = zcl_tzm_adapter_kit=>literal( slot-raw ).
    ENDCASE.
  ENDMETHOD.


  METHOD call_text.
    DATA kind TYPE i.
    DATA(kinds) = VALUE int4_table( ( kind_exporting ) ( kind_changing ) ( kind_tables ) ( kind_importing ) ).
    result = |CALL FUNCTION { zcl_tzm_adapter_kit=>literal( function ) }|.
    LOOP AT kinds INTO kind.
      result = result && kind_text( kind  = kind
                                    slots = slots ).
    ENDLOOP.
  ENDMETHOD.


  METHOD kind_text.
    DATA parts TYPE string_table.

    LOOP AT slots ASSIGNING FIELD-SYMBOL(<slot>) WHERE kind = kind
                                     AND ( has_input = abap_true OR kind = kind_importing ).
      APPEND slot_text( <slot> ) TO parts.
    ENDLOOP.
    IF parts IS INITIAL.
      RETURN.
    ENDIF.
    result = | { SWITCH string( kind
                                WHEN kind_exporting THEN `EXPORTING`
                                WHEN kind_changing THEN `CHANGING`
                                WHEN kind_tables THEN `TABLES`
                                ELSE `IMPORTING` ) } { concat_lines_of( table = parts
                                                                        sep   = ` ` ) }|.
  ENDMETHOD.


  METHOD slot_text.
    DATA(text) = `...`.
    IF slot-kind <> kind_importing.
      text = literal_of( slot ).
      IF slot-label IS NOT INITIAL.
        text = |{ text } (as { slot-label })|.
      ENDIF.
    ENDIF.
    result = |{ to_lower( slot-name ) } = { text }|.
  ENDMETHOD.


  METHOD fill_inputs.
    FIELD-SYMBOLS <data> TYPE any.
    FIELD-SYMBOLS <before> TYPE any.
    FIELD-SYMBOLS <lines> TYPE STANDARD TABLE.
    FIELD-SYMBOLS <line> TYPE any.
    DATA before TYPE REF TO data.
    TRY.
        LOOP AT slots ASSIGNING FIELD-SYMBOL(<slot>) WHERE has_input = abap_true.
          ASSIGN <slot>-data->* TO <data>.
          IF <slot>-kind = kind_tables.
            ASSIGN <data> TO <lines>.
            APPEND INITIAL LINE TO <lines> ASSIGNING <line>.
            <line> = <slot>-raw.
          ELSE.
            <data> = <slot>-raw.
          ENDIF.
          IF <slot>-kind = kind_changing AND <slot>-is_out = abap_true.
            CREATE DATA before LIKE <data>.
            <slot>-before = before.
            ASSIGN before->* TO <before>.
            <before> = <data>.
          ENDIF.
        ENDLOOP.
      CATCH cx_root INTO error.
    ENDTRY.
  ENDMETHOD.


  METHOD collect_outputs.
    FIELD-SYMBOLS <data> TYPE any.
    FIELD-SYMBOLS <before> TYPE any.

    LOOP AT slots ASSIGNING FIELD-SYMBOL(<slot>) WHERE is_out = abap_true.
      ASSIGN <slot>-data->* TO <data>.
      IF <slot>-before IS BOUND.
        ASSIGN <slot>-before->* TO <before>.
        IF <data> = <before>.
          APPEND <slot>-name TO result-unchanged.
        ELSE.
          INSERT VALUE #( name  = <slot>-name
                          value = zcl_tzm_probe=>to_text( <data> ) ) INTO TABLE result-outputs.
        ENDIF.
      ELSE.
        zcl_tzm_adapter_kit=>target( EXPORTING name   = <slot>-name
                                               target = <data>
                                     CHANGING  result = result ).
      ENDIF.
    ENDLOOP.
  ENDMETHOD.


  METHOD zif_tzm_adapter~run.
    DATA parameters TYPE abap_func_parmbind_tab.
    DATA exceptions TYPE abap_func_excpbind_tab.
    DATA signature TYPE ty_signature.
    DATA slots TYPE ty_slots.
    DATA raised TYPE abap_func_excpbind.

    DATA exception_name TYPE string.
    DATA input_error TYPE REF TO cx_root.
    DATA error TYPE REF TO cx_root.
    result = zcl_tzm_adapter_kit=>start( api     = api
                                         variant = variant ).
    DATA(function) = to_upper( COND string( WHEN api-object IS NOT INITIAL THEN api-object ELSE api-member ) ).
    TRY.
        signature = read_signature( function ).
        slots = build_slots( api     = api
                             variant = variant
                             params  = signature-params ).
      CATCH zcx_tzm_unsupported INTO DATA(unsupported).
        result-call = |CALL FUNCTION { zcl_tzm_adapter_kit=>literal( function ) } (unsupported)|.
        zcl_tzm_adapter_kit=>exception( EXPORTING error  = unsupported
                                        CHANGING  result = result ).
        RETURN.
    ENDTRY.
    result-call = call_text( function = function
                             slots    = slots ).
    fill_inputs( IMPORTING error = input_error
                 CHANGING  slots = slots ).
    IF input_error IS BOUND.
      result-call = |{ result-call } (input conversion)|.
      zcl_tzm_adapter_kit=>exception( EXPORTING error  = input_error
                                      CHANGING  result = result ).
      RETURN.
    ENDIF.
    LOOP AT slots ASSIGNING FIELD-SYMBOL(<slot>).
      INSERT VALUE #( name  = <slot>-name
                      kind  = <slot>-kind
                      value = <slot>-data ) INTO TABLE parameters.
    ENDLOOP.
    IF signature-class_exc = abap_false.
      LOOP AT signature-exceptions INTO exception_name.
        INSERT VALUE #( name  = exception_name
                        value = sy-tabix ) INTO TABLE exceptions.
      ENDLOOP.
      INSERT VALUE #( name  = `ERROR_MESSAGE`
                      value = 98 ) INTO TABLE exceptions.
      INSERT VALUE #( name  = `OTHERS`
                      value = 97 ) INTO TABLE exceptions.
    ENDIF.
    CLEAR: sy-msgid, sy-msgty, sy-msgno, sy-msgv1, sy-msgv2, sy-msgv3, sy-msgv4.
    TRY.
        sy-subrc = zcl_tzm_adapter_kit=>subrc_unset.
        IF signature-class_exc = abap_true.
          CALL FUNCTION function PARAMETER-TABLE parameters.
        ELSE.
          CALL FUNCTION function PARAMETER-TABLE parameters EXCEPTION-TABLE exceptions.
        ENDIF.
        DATA(subrc) = sy-subrc.
        DATA(msg) = zcl_tzm_probe=>message_of_sy( ).
        zcl_tzm_adapter_kit=>subrc( EXPORTING subrc  = subrc
                                    CHANGING  result = result ).
        IF subrc <> 0 AND subrc <> zcl_tzm_adapter_kit=>subrc_unset.
          READ TABLE exceptions WITH KEY value = subrc INTO raised.
          IF sy-subrc = 0.
            result-fm_exception = raised-name.
          ENDIF.
          IF msg-id IS NOT INITIAL.
            result-has_message = abap_true.
            result-message = msg.
          ENDIF.
        ENDIF.
      CATCH cx_root INTO error.
        zcl_tzm_adapter_kit=>exception( EXPORTING error  = error
                                        CHANGING  result = result ).
    ENDTRY.
    collect_outputs( EXPORTING slots  = slots
                     CHANGING  result = result ).
  ENDMETHOD.

ENDCLASS.
