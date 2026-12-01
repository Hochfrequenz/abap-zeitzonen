CLASS zcl_tzm_json DEFINITION PUBLIC FINAL CREATE PRIVATE.
  PUBLIC SECTION.
    " Canonical JSON and digest of measurement results, byte-identical to canonicalJson and
    " resultsDigest in tools/checksum.mjs (the contract is in its header comment):
    " object keys sorted by UTF-16 code units, no whitespace, strings escape only U+0000-U+001F,
    " quote and backslash (short forms \b \f \n \r \t, else \u00xx in lower case), integers in decimal.
    "! The value as a JSON string literal.
    "! @parameter value | Any text
    "! @parameter json | Quoted and escaped
    CLASS-METHODS string
      IMPORTING
        value       TYPE string
      RETURNING
        VALUE(json) TYPE string.
    "! A node tree as canonical JSON.
    "! @parameter value | Root node
    "! @parameter json | Canonical JSON
    CLASS-METHODS node
      IMPORTING
        value       TYPE REF TO zcl_tzm_json_node
      RETURNING
        VALUE(json) TYPE string.
    "! One result as a canonical JSON object; optional keys only when set (see zif_tzm_types).
    "! @parameter value | Result
    "! @parameter json | Canonical JSON object
    CLASS-METHODS result
      IMPORTING
        value       TYPE zif_tzm_types=>ty_result
      RETURNING
        VALUE(json) TYPE string.
    "! Reads one result back from the text that result( ) writes: the inverse of result( ).
    "! @parameter json | JSON object of one result
    "! @parameter result | The result
    "! @raising cx_sxml_parse_error | Not valid JSON
    CLASS-METHODS parse_result
      IMPORTING
        json          TYPE string
      RETURNING
        VALUE(result) TYPE zif_tzm_types=>ty_result
      RAISING
        cx_sxml_parse_error.
    "! The results as a canonical JSON array, the text the digest covers.
    "! @parameter value | Results, order kept
    "! @parameter json | Canonical JSON array
    CLASS-METHODS results
      IMPORTING
        value       TYPE zif_tzm_types=>ty_results
      RETURNING
        VALUE(json) TYPE string.
    "! SHA-256 over the UTF-8 bytes of the text, lower-case hex. A lone surrogate cannot be
    "! encoded: the conversion error is passed on, never a digest of replaced characters.
    "! @parameter json | Canonical JSON
    "! @parameter hex | Digest, 64 lower-case hex digits
    "! @raising cx_abap_message_digest | Hashing failed
    "! @raising cx_sy_conversion_codepage | The text is not valid UTF-16 (lone surrogate)
    CLASS-METHODS digest
      IMPORTING
        json       TYPE string
      RETURNING
        VALUE(hex) TYPE string
      RAISING
        cx_abap_message_digest
        cx_sy_conversion_codepage.
    "! The part file: header, then each result canonical on a line of its own, then the digest of
    "! the results. Only results are canonical; the line breaks keep diffs of part files readable.
    "! @parameter header | Run, part, of, and system, apis, absent, zones as JSON text
    "! @parameter results | Results of this part
    "! @parameter text | Content of data/laeufe/run/part.json
    "! @raising cx_abap_message_digest | Hashing failed
    "! @raising cx_sy_conversion_codepage | A result is not valid UTF-16 (lone surrogate)
    CLASS-METHODS part
      IMPORTING
        header      TYPE zif_tzm_types=>ty_part_header
        results     TYPE zif_tzm_types=>ty_results
      RETURNING
        VALUE(text) TYPE string
      RAISING
        cx_abap_message_digest
        cx_sy_conversion_codepage.
    "! Builds the escape table for U+0000-U+001F.
    CLASS-METHODS class_constructor.
  PRIVATE SECTION.
    TYPES:
      BEGIN OF ty_escape,
        char TYPE string,
        text TYPE string,
      END OF ty_escape,
      ty_escapes TYPE STANDARD TABLE OF ty_escape WITH EMPTY KEY,
      ty_byte    TYPE x LENGTH 1.
    " U+0000-U+001F with their escapes, and those characters plus quote and backslash.
    CLASS-DATA escapes TYPE ty_escapes.
    CLASS-DATA specials TYPE string.
    TYPES:
      BEGIN OF ty_open,
        kind TYPE string,
        name TYPE string,
        text TYPE string,
      END OF ty_open,
      ty_stack TYPE STANDARD TABLE OF ty_open WITH EMPTY KEY.
    CLASS-METHODS read_node
      IMPORTING
        node   TYPE REF TO if_sxml_node
      CHANGING
        stack  TYPE ty_stack
        result TYPE zif_tzm_types=>ty_result.
    CLASS-METHODS open_element
      IMPORTING
        node   TYPE REF TO if_sxml_open_element
      CHANGING
        stack  TYPE ty_stack
        result TYPE zif_tzm_types=>ty_result.
    CLASS-METHODS add_text
      IMPORTING
        text  TYPE string
      CHANGING
        stack TYPE ty_stack.
    CLASS-METHODS close_element
      CHANGING
        stack  TYPE ty_stack
        result TYPE zif_tzm_types=>ty_result.
    CLASS-METHODS put
      IMPORTING
        parent TYPE string
        name   TYPE string
        value  TYPE string
      CHANGING
        result TYPE zif_tzm_types=>ty_result.
    CLASS-METHODS result_lines
      IMPORTING
        value        TYPE zif_tzm_types=>ty_results
      RETURNING
        VALUE(lines) TYPE string_table.
ENDCLASS.



CLASS zcl_tzm_json IMPLEMENTATION.
  METHOD class_constructor.
    DATA(controls) = cl_abap_codepage=>convert_from(
      source   = CONV xstring( '000102030405060708090A0B0C0D0E0F101112131415161718191A1B1C1D1E1F' )
      codepage = `UTF-8` ).
    escapes = VALUE #( FOR code = 0 UNTIL code > 31
                       ( char = substring( val = controls
                                           off = code
                                           len = 1 )
                         text = SWITCH #( code
                                          WHEN 8 THEN `\b`
                                          WHEN 9 THEN `\t`
                                          WHEN 10 THEN `\n`
                                          WHEN 12 THEN `\f`
                                          WHEN 13 THEN `\r`
                                          ELSE `\u00` && to_lower( |{ CONV ty_byte( code ) }| ) ) ) ).
    specials = controls && `"\`.
  ENDMETHOD.

  METHOD string.
    IF value NA specials.
      json = `"` && value && `"`.
      RETURN.
    ENDIF.
    " Backslash first, so the backslashes of the other escapes stay single.
    DATA(text) = replace( val  = value
                          sub  = `\`
                          with = `\\`
                          occ  = 0 ).
    text = replace( val  = text
                    sub  = `"`
                    with = `\"`
                    occ  = 0 ).
    text = REDUCE #( INIT escaped = text
                     FOR escape IN escapes
                     NEXT escaped = replace( val  = escaped
                                             sub  = escape-char
                                             with = escape-text
                                             occ  = 0 ) ).
    json = `"` && text && `"`.
  ENDMETHOD.

  METHOD node.
    DATA(children) = value->children( ).
    CASE value->kind( ).
      WHEN zcl_tzm_json_node=>kinds-string.
        json = string( value->value( ) ).
      WHEN zcl_tzm_json_node=>kinds-array.
        json = `[` && concat_lines_of( table = VALUE string_table( FOR element IN children ( node( element-node ) ) )
                                       sep   = `,` ) && `]`.
      WHEN zcl_tzm_json_node=>kinds-object.
        " Binary comparison of strings: UTF-16 code units, as the JavaScript sort.
        SORT children BY name.
        json = `{` && concat_lines_of( table = VALUE string_table( FOR member IN children
                                                                   ( string( member-name ) && `:`
                                                                     && node( member-node ) ) )
                                       sep   = `,` ) && `}`.
      WHEN OTHERS.
        json = value->value( ).
    ENDCASE.
  ENDMETHOD.

  METHOD result.
    DATA output TYPE zif_tzm_types=>ty_output.
    DATA target TYPE string.
    DATA(object) = zcl_tzm_json_node=>object( ).
    object->add( name = `api`
                 node = zcl_tzm_json_node=>string( value-api ) ).
    object->add( name = `case`
                 node = zcl_tzm_json_node=>string( value-case_id ) ).
    object->add( name = `variant`
                 node = zcl_tzm_json_node=>string( value-variant ) ).
    object->add( name = `call`
                 node = zcl_tzm_json_node=>string( value-call ) ).
    object->add( name = `outcome`
                 node = zcl_tzm_json_node=>string( value-outcome ) ).
    DATA(outputs) = zcl_tzm_json_node=>object( ).
    LOOP AT value-outputs INTO output.
      outputs->add( name = output-name
                    node = zcl_tzm_json_node=>string( output-value ) ).
    ENDLOOP.
    object->add( name = `outputs`
                 node = outputs ).
    DATA(unchanged) = zcl_tzm_json_node=>array( ).
    LOOP AT value-unchanged INTO target.
      unchanged->add( zcl_tzm_json_node=>string( target ) ).
    ENDLOOP.
    object->add( name = `unchanged`
                 node = unchanged ).
    IF value-has_subrc = abap_true.
      object->add( name = `sy_subrc`
                   node = zcl_tzm_json_node=>int( CONV #( value-sy_subrc ) ) ).
    ENDIF.
    IF value-fm_exception IS NOT INITIAL.
      object->add( name = `fm_exception`
                   node = zcl_tzm_json_node=>string( value-fm_exception ) ).
    ENDIF.
    IF value-has_exception = abap_true.
      object->add( name = `exception`
                   node = zcl_tzm_json_node=>object(
                            )->add( name = `class`
                                    node = zcl_tzm_json_node=>string( value-exception-class )
                            )->add( name = `textid`
                                    node = zcl_tzm_json_node=>string( value-exception-textid ) ) ).
    ENDIF.
    IF value-has_message = abap_true.
      object->add( name = `message`
                   node = zcl_tzm_json_node=>object(
                            )->add( name = `id`
                                    node = zcl_tzm_json_node=>string( value-message-id )
                            )->add( name = `number`
                                    node = zcl_tzm_json_node=>string( value-message-number )
                            )->add( name = `type`
                                    node = zcl_tzm_json_node=>string( value-message-type ) ) ).
    ENDIF.
    IF value-dump IS NOT INITIAL.
      object->add( name = `dump`
                   node = zcl_tzm_json_node=>string( value-dump ) ).
    ENDIF.
    json = node( object ).
  ENDMETHOD.

  METHOD parse_result.
    DATA stack TYPE ty_stack.
    DATA node TYPE REF TO if_sxml_node.
    DATA(reader) = cl_sxml_string_reader=>create( cl_abap_codepage=>convert_to( json ) ).
    DO.
      node = reader->read_next_node( ).
      IF node IS NOT BOUND.
        EXIT.
      ENDIF.
      read_node( EXPORTING node   = node
                 CHANGING  stack  = stack
                           result = result ).
    ENDDO.
  ENDMETHOD.

  METHOD read_node.
    CASE node->type.
      WHEN if_sxml_node=>co_nt_element_open.
        open_element( EXPORTING node   = CAST #( node )
                      CHANGING  stack  = stack
                                result = result ).
      WHEN if_sxml_node=>co_nt_value.
        add_text( EXPORTING text  = CAST if_sxml_value_node( node )->get_value( )
                  CHANGING  stack = stack ).
      WHEN if_sxml_node=>co_nt_element_close.
        close_element( CHANGING stack  = stack
                                result = result ).
    ENDCASE.
  ENDMETHOD.

  METHOD open_element.
    DATA(depth) = lines( stack ).
    DATA(attribute) = node->get_attribute_value( `name` ).
    DATA(name) = COND string( WHEN attribute IS BOUND THEN attribute->get_value( ) ).
    APPEND VALUE #( kind = node->qname-name
                    name = name ) TO stack.
    result-has_exception = xsdbool( result-has_exception = abap_true OR ( name = `exception` AND depth = 1 ) ).
    result-has_message = xsdbool( result-has_message = abap_true OR ( name = `message` AND depth = 1 ) ).
  ENDMETHOD.

  METHOD add_text.
    DATA(depth) = lines( stack ).
    stack[ depth ]-text = stack[ depth ]-text && text.
  ENDMETHOD.

  METHOD close_element.
    DATA(depth) = lines( stack ).
    DATA(closed) = stack[ depth ].
    DELETE stack INDEX depth.
    IF closed-kind = `str` OR closed-kind = `num`.
      put( EXPORTING parent = COND #( WHEN depth > 1 THEN stack[ depth - 1 ]-name )
                     name   = closed-name
                     value  = closed-text
           CHANGING  result = result ).
    ENDIF.
  ENDMETHOD.

  METHOD put.
    CASE parent.
      WHEN `outputs`.
        INSERT VALUE #( name  = name
                        value = value ) INTO TABLE result-outputs.
      WHEN `unchanged`.
        APPEND value TO result-unchanged.
      WHEN `exception`.
        IF name = `class`.
          result-exception-class = value.
        ELSE.
          result-exception-textid = value.
        ENDIF.
      WHEN `message`.
        CASE name.
          WHEN `id`.
            result-message-id = value.
          WHEN `number`.
            result-message-number = value.
          WHEN OTHERS.
            result-message-type = value.
        ENDCASE.
      WHEN OTHERS.
        CASE name.
          WHEN `api`.
            result-api = value.
          WHEN `case`.
            result-case_id = value.
          WHEN `variant`.
            result-variant = value.
          WHEN `call`.
            result-call = value.
          WHEN `outcome`.
            result-outcome = value.
          WHEN `fm_exception`.
            result-fm_exception = value.
          WHEN `dump`.
            result-dump = value.
          WHEN `sy_subrc`.
            result-has_subrc = abap_true.
            result-sy_subrc = value.
        ENDCASE.
    ENDCASE.
  ENDMETHOD.

  METHOD results.
    json = `[` && concat_lines_of( table = result_lines( value )
                                   sep   = `,` ) && `]`.
  ENDMETHOD.

  METHOD result_lines.
    lines = VALUE #( FOR entry IN value ( result( entry ) ) ).
  ENDMETHOD.

  METHOD digest.
    cl_abap_message_digest=>calculate_hash_for_raw(
      EXPORTING
        if_algorithm  = `SHA256`
        if_data       = cl_abap_codepage=>convert_to( source   = json
                                                      codepage = `UTF-8` )
      IMPORTING
        ef_hashstring = DATA(hash) ).
    hex = to_lower( hash ).
  ENDMETHOD.

  METHOD part.
    DATA(newline) = cl_abap_char_utilities=>newline.
    DATA(lines) = result_lines( results ).
    DATA(separator) = `,` && newline.
    DATA(body) = COND string( WHEN lines IS NOT INITIAL
                              THEN concat_lines_of( table = lines
                                                    sep   = separator ) && newline ).
    text = `{"schema":1,"run":` && string( header-run )
        && `,"part":` && |{ header-part }|
        && `,"of":` && |{ header-of }|
        && `,"system":` && header-system
        && `,"apis":` && COND string( WHEN header-apis IS INITIAL THEN `[]` ELSE header-apis )
        && `,"absent":` && COND string( WHEN header-absent IS INITIAL THEN `[]` ELSE header-absent )
        && `,"zones":` && COND string( WHEN header-zones IS INITIAL THEN `{}` ELSE header-zones )
        && `,"results":[` && newline && body
        && `],"digest":"` && digest( `[` && concat_lines_of( table = lines
                                                             sep   = `,` ) && `]` ) && `"}`.
  ENDMETHOD.
ENDCLASS.
