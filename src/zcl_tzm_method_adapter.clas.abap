CLASS zcl_tzm_method_adapter DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    " The generic adapter for static methods (catalogue call type method). It reads the signature
    " with cl_abap_classdescr, builds a data object for every parameter of the API entry and
    " calls the method dynamically; the class is the object and the method the member of the entry.
    " Instance and fluent APIs need a handwritten adapter instead
    INTERFACES zif_tzm_adapter.
  PRIVATE SECTION.
    TYPES:
      BEGIN OF ty_signature,
        descr  TYPE REF TO cl_abap_classdescr,
        method TYPE abap_methdescr,
      END OF ty_signature,
      BEGIN OF ty_slot,
        name      TYPE string,
        kind      TYPE c LENGTH 1,
        data      TYPE REF TO data,
        before    TYPE REF TO data,
        has_input TYPE abap_bool,
        raw       TYPE string,
        label     TYPE string,
        is_out    TYPE abap_bool,
      END OF ty_slot,
      ty_slots TYPE STANDARD TABLE OF ty_slot WITH EMPTY KEY.
    METHODS read_signature
      IMPORTING
        class         TYPE string
        method        TYPE string
      RETURNING
        VALUE(result) TYPE ty_signature
      RAISING
        zcx_tzm_unsupported.
    METHODS check_names
      IMPORTING
        api    TYPE zcl_tzm_catalog=>ty_api
        method TYPE abap_methdescr
      RAISING
        zcx_tzm_unsupported.
    METHODS build_slots
      IMPORTING
        api           TYPE zcl_tzm_catalog=>ty_api
        variant       TYPE zcl_tzm_cases=>ty_variant
        signature     TYPE ty_signature
      RETURNING
        VALUE(result) TYPE ty_slots
      RAISING
        zcx_tzm_unsupported.
    METHODS create_slot_data
      IMPORTING
        descr    TYPE REF TO cl_abap_classdescr
        method   TYPE string
        param    TYPE abap_parmdescr
        override TYPE string
      CHANGING
        slot     TYPE ty_slot
      RAISING
        zcx_tzm_unsupported.
    METHODS bind_kind
      IMPORTING
        parm_kind     TYPE abap_parmkind
      RETURNING
        VALUE(result) TYPE abap_parmkind.
    METHODS call_text
      IMPORTING
        class         TYPE string
        method        TYPE string
        slots         TYPE ty_slots
      RETURNING
        VALUE(result) TYPE string.
    METHODS kind_text
      IMPORTING
        kind          TYPE abap_parmkind
        slots         TYPE ty_slots
      RETURNING
        VALUE(result) TYPE string.
    METHODS slot_text
      IMPORTING
        slot          TYPE ty_slot
      RETURNING
        VALUE(result) TYPE string.
    METHODS literal_of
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



CLASS zcl_tzm_method_adapter IMPLEMENTATION.

  METHOD read_signature.
    DATA type TYPE REF TO cl_abap_typedescr.
    TRY.
        cl_abap_classdescr=>describe_by_name(
          EXPORTING
            p_name         = class
          RECEIVING
            p_descr_ref    = type
          EXCEPTIONS
            type_not_found = 1
            OTHERS         = 2 ).
        IF sy-subrc = 0.
          result-descr = CAST cl_abap_classdescr( type ).
        ENDIF.
      CATCH cx_root.
        CLEAR result-descr.
    ENDTRY.
    IF result-descr IS NOT BOUND.
      RAISE EXCEPTION TYPE zcx_tzm_unsupported
        EXPORTING
          reason = |{ class } is not a class|.
    ENDIF.
    READ TABLE result-descr->methods WITH KEY name = method INTO result-method.
    IF sy-subrc <> 0.
      RAISE EXCEPTION TYPE zcx_tzm_unsupported
        EXPORTING
          reason = |{ method } is not a method of { class }|.
    ENDIF.
    IF result-method-is_class <> abap_true.
      RAISE EXCEPTION TYPE zcx_tzm_unsupported
        EXPORTING
          reason = |{ method } of { class } is an instance method|.
    ENDIF.
    IF result-method-visibility <> cl_abap_objectdescr=>public.
      RAISE EXCEPTION TYPE zcx_tzm_unsupported
        EXPORTING
          reason = |{ method } of { class } is not public|.
    ENDIF.
  ENDMETHOD.


  METHOD check_names.
    DATA input TYPE zcl_tzm_catalog=>ty_param.
    DATA output TYPE string.
    LOOP AT api-in INTO input.
      IF NOT line_exists( method-parameters[ name = input-name parm_kind = cl_abap_objectdescr=>importing ] )
          AND NOT line_exists( method-parameters[ name = input-name parm_kind = cl_abap_objectdescr=>changing ] ).
        RAISE EXCEPTION TYPE zcx_tzm_unsupported
          EXPORTING
            reason = |input { input-name } is not an importing or changing parameter of { api-object }=>{ api-member }|.
      ENDIF.
    ENDLOOP.
    LOOP AT api-out INTO output.
      IF line_exists( method-parameters[ name = output parm_kind = cl_abap_objectdescr=>importing ] )
          OR NOT line_exists( method-parameters[ name = output ] ).
        RAISE EXCEPTION TYPE zcx_tzm_unsupported
          EXPORTING
            reason = |output { output } is not an exporting, changing or returning parameter of |
                  && |{ api-object }=>{ api-member }|.
      ENDIF.
    ENDLOOP.
  ENDMETHOD.


  METHOD bind_kind.
    " The method's importing parameter is the caller's exporting one and the other way round
    result = SWITCH #( parm_kind
                       WHEN cl_abap_objectdescr=>importing THEN cl_abap_objectdescr=>exporting
                       WHEN cl_abap_objectdescr=>exporting THEN cl_abap_objectdescr=>importing
                       WHEN cl_abap_objectdescr=>changing THEN cl_abap_objectdescr=>changing
                       ELSE cl_abap_objectdescr=>receiving ).
  ENDMETHOD.


  METHOD create_slot_data.
    DATA type TYPE REF TO cl_abap_datadescr.
    DATA generic TYPE zcl_tzm_fm_adapter=>ty_substitute.
    DATA typing TYPE string.
    DATA absolute TYPE string.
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
    TRY.
        type = descr->get_method_parameter_type( p_method_name    = method
                                                 p_parameter_name = param-name ).
      CATCH cx_root.
        RAISE EXCEPTION TYPE zcx_tzm_unsupported
          EXPORTING
            reason = |type of { param-name } cannot be read|.
    ENDTRY.
    IF type->kind <> cl_abap_typedescr=>kind_elem.
      RAISE EXCEPTION TYPE zcx_tzm_unsupported
        EXPORTING
          reason = |{ param-name } is a reference, table or structure|.
    ENDIF.
    absolute = type->absolute_name.
    IF absolute CP `\TYPE=*`.
      typing = substring( val = absolute
                          off = 6 ).
    ENDIF.
    IF typing IS NOT INITIAL
        AND ( type->length = 0 OR typing = `ANY` OR typing = `DATA` OR typing = `SIMPLE`
           OR typing = `CLIKE` OR typing = `CSEQUENCE` OR typing = `NUMERIC` OR typing = `XSEQUENCE` ).
      generic = zcl_tzm_fm_adapter=>substitute( typing ).
      IF generic-generic = abap_true.
        slot-label = generic-label.
        slot-data = generic-data.
        RETURN.
      ENDIF.
    ENDIF.
    CREATE DATA slot-data TYPE HANDLE type.
  ENDMETHOD.


  METHOD build_slots.
    DATA input TYPE zcl_tzm_catalog=>ty_param.
    DATA slot TYPE ty_slot.
    DATA has_input TYPE abap_bool.
    DATA is_out TYPE abap_bool.
    DATA raw TYPE string.

    FIELD-SYMBOLS <target> TYPE any.
    check_names( api    = api
                 method = signature-method ).
    LOOP AT signature-method-parameters ASSIGNING FIELD-SYMBOL(<param>).
      CLEAR: input, slot, has_input, is_out, raw.
      IF <param>-parm_kind = cl_abap_objectdescr=>importing OR <param>-parm_kind = cl_abap_objectdescr=>changing.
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
      IF <param>-parm_kind <> cl_abap_objectdescr=>importing.
        is_out = xsdbool( line_exists( api-out[ table_line = <param>-name ] ) ).
      ENDIF.
      IF has_input = abap_false AND is_out = abap_false.
        CONTINUE.
      ENDIF.
      slot = VALUE #( name      = <param>-name
                      kind      = bind_kind( <param>-parm_kind )
                      has_input = has_input
                      raw       = raw
                      is_out    = is_out ).
      create_slot_data( EXPORTING descr    = signature-descr
                                  method   = CONV #( signature-method-name )
                                  param    = <param>
                                  override = VALUE #( api-types[ name = <param>-name ]-type OPTIONAL )
                        CHANGING  slot     = slot ).
      IF is_out = abap_true AND has_input = abap_false.
        ASSIGN slot-data->* TO <target>.
        zcl_tzm_probe=>fill_sentinel( CHANGING target = <target> ).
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
    DATA kind TYPE abap_parmkind.
    DATA(kinds) = VALUE string_table( ( `E` ) ( `C` ) ( `I` ) ( `R` ) ).
    DATA text TYPE string.
    result = |CALL METHOD { class }=>{ method }|.
    LOOP AT kinds INTO text.
      kind = text.
      result = result && kind_text( kind  = kind
                                    slots = slots ).
    ENDLOOP.
  ENDMETHOD.


  METHOD kind_text.
    DATA parts TYPE string_table.
    DATA(is_result) = xsdbool( kind = cl_abap_objectdescr=>importing OR kind = cl_abap_objectdescr=>receiving ).

    LOOP AT slots ASSIGNING FIELD-SYMBOL(<slot>) WHERE kind = kind.
      IF <slot>-has_input = abap_true OR is_result = abap_true.
        APPEND slot_text( <slot> ) TO parts.
      ENDIF.
    ENDLOOP.
    IF parts IS INITIAL.
      RETURN.
    ENDIF.
    result = | { SWITCH string( kind
                                WHEN cl_abap_objectdescr=>exporting THEN `EXPORTING`
                                WHEN cl_abap_objectdescr=>changing THEN `CHANGING`
                                WHEN cl_abap_objectdescr=>receiving THEN `RECEIVING`
                                ELSE `IMPORTING` ) } { concat_lines_of( table = parts
                                                                        sep   = ` ` ) }|.
  ENDMETHOD.


  METHOD slot_text.
    DATA(text) = `...`.
    IF slot-has_input = abap_true.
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
    DATA before TYPE REF TO data.
    TRY.
        LOOP AT slots ASSIGNING FIELD-SYMBOL(<slot>) WHERE has_input = abap_true.
          ASSIGN <slot>-data->* TO <data>.
          <data> = <slot>-raw.
          IF <slot>-kind = cl_abap_objectdescr=>changing AND <slot>-is_out = abap_true.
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
    DATA parameters TYPE abap_parmbind_tab.
    DATA exceptions TYPE abap_excpbind_tab.
    DATA signature TYPE ty_signature.
    DATA slots TYPE ty_slots.
    DATA input_error TYPE REF TO cx_root.
    DATA error TYPE REF TO cx_root.
    result = zcl_tzm_adapter_kit=>start( api     = api
                                         variant = variant ).
    DATA(class) = to_upper( api-object ).
    DATA(name) = to_upper( api-member ).
    TRY.
        signature = read_signature( class  = class
                                    method = name ).
        slots = build_slots( api       = api
                             variant   = variant
                             signature = signature ).
      CATCH zcx_tzm_unsupported INTO DATA(unsupported).
        result-call = |CALL METHOD { class }=>{ name } (unsupported)|.
        zcl_tzm_adapter_kit=>exception( EXPORTING error  = unsupported
                                        CHANGING  result = result ).
        RETURN.
    ENDTRY.
    result-call = call_text( class  = class
                             method = name
                             slots  = slots ).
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
    INSERT VALUE #( name  = `OTHERS`
                    value = 97 ) INTO TABLE exceptions.
    CLEAR: sy-msgid, sy-msgty, sy-msgno, sy-msgv1, sy-msgv2, sy-msgv3, sy-msgv4.
    TRY.
        sy-subrc = zcl_tzm_adapter_kit=>subrc_unset.
        CALL METHOD (class)=>(name) PARAMETER-TABLE parameters EXCEPTION-TABLE exceptions.
        DATA(subrc) = sy-subrc.
        zcl_tzm_adapter_kit=>subrc( EXPORTING subrc  = subrc
                                    CHANGING  result = result ).
      CATCH cx_root INTO error.
        zcl_tzm_adapter_kit=>exception( EXPORTING error  = error
                                        CHANGING  result = result ).
    ENDTRY.
    collect_outputs( EXPORTING slots  = slots
                     CHANGING  result = result ).
  ENDMETHOD.

ENDCLASS.
