CLASS zcl_tzm_adapter_kit DEFINITION PUBLIC FINAL CREATE PRIVATE.
  PUBLIC SECTION.
    " What every adapter does around its one statement: read the input roles, write literals for
    " call, sort the targets into outputs and unchanged, record sy-subrc and exceptions.
    "! sy-subrc is set to this value right before the statement; still there afterwards means
    "! the statement does not set sy-subrc.
    CONSTANTS subrc_unset TYPE i VALUE 99.
    "! A result with api, case and variant filled and outcome value.
    "! @parameter api | Catalogue entry
    "! @parameter variant | Case variant
    "! @parameter result | Result to fill
    CLASS-METHODS start
      IMPORTING
        api           TYPE zcl_tzm_catalog=>ty_api
        variant       TYPE zcl_tzm_cases=>ty_variant
      RETURNING
        VALUE(result) TYPE zif_tzm_types=>ty_result.
    "! The value of an input role; empty when the variant does not have it.
    "! @parameter variant | Case variant
    "! @parameter name | Role name
    "! @parameter value | Role value
    CLASS-METHODS role
      IMPORTING
        variant      TYPE zcl_tzm_cases=>ty_variant
        name         TYPE string
      RETURNING
        VALUE(value) TYPE string.
    "! Whether the variant has the input role (also with an empty value).
    "! @parameter variant | Case variant
    "! @parameter name | Role name
    "! @parameter result | abap_true if present
    CLASS-METHODS has_role
      IMPORTING
        variant       TYPE zcl_tzm_cases=>ty_variant
        name          TYPE string
      RETURNING
        VALUE(result) TYPE abap_bool.
    "! A data object for the time zone: string if the role tz_type is string, else TZNZONE.
    "! @parameter variant | Case variant
    "! @parameter result | Reference to the empty zone field
    CLASS-METHODS zone_field
      IMPORTING
        variant       TYPE zcl_tzm_cases=>ty_variant
      RETURNING
        VALUE(result) TYPE REF TO data.
    "! A text as ABAP literal for call: 'text' for C and N fields, `text` for strings,
    "! quote characters doubled.
    "! @parameter value | Text
    "! @parameter as_string | abap_true for a backquoted string literal
    "! @parameter literal | Literal
    CLASS-METHODS literal
      IMPORTING
        value          TYPE string
        as_string      TYPE abap_bool DEFAULT abap_false
      RETURNING
        VALUE(literal) TYPE string.
    "! The literal of a zone field for call, backquoted if the field is a string.
    "! @parameter zone | Zone field
    "! @parameter literal | Literal
    CLASS-METHODS zone_literal
      IMPORTING
        zone           TYPE csequence
      RETURNING
        VALUE(literal) TYPE string.
    "! Puts a target into unchanged if it still holds its sentinel, else into outputs as text.
    "! @parameter name | Name of the target
    "! @parameter target | Target after the statement
    "! @parameter result | Result to fill
    CLASS-METHODS target
      IMPORTING
        name   TYPE string
        target TYPE any
      CHANGING
        result TYPE zif_tzm_types=>ty_result.
    "! Records sy-subrc unless it is still subrc_unset; a value other than 0 makes the outcome
    "! sy-subrc (as for function modules), outputs and unchanged are kept.
    "! @parameter subrc | sy-subrc right after the statement
    "! @parameter result | Result to fill
    CLASS-METHODS subrc
      IMPORTING
        subrc  TYPE i
      CHANGING
        result TYPE zif_tzm_types=>ty_result.
    "! Records a caught exception: outcome exception, class and text id.
    "! @parameter error | Caught exception
    "! @parameter result | Result to fill
    CLASS-METHODS exception
      IMPORTING
        error  TYPE REF TO cx_root
      CHANGING
        result TYPE zif_tzm_types=>ty_result.
ENDCLASS.



CLASS zcl_tzm_adapter_kit IMPLEMENTATION.

  METHOD start.
    result = VALUE #( api     = api-id
                      case_id = variant-case_id
                      variant = variant-variant_id
                      outcome = `value` ).
  ENDMETHOD.


  METHOD role.
    READ TABLE variant-roles WITH TABLE KEY name = name INTO DATA(line).
    IF sy-subrc = 0.
      value = line-value.
    ENDIF.
  ENDMETHOD.


  METHOD has_role.
    result = xsdbool( line_exists( variant-roles[ name = name ] ) ).
  ENDMETHOD.


  METHOD zone_field.
    IF role( variant = variant
             name    = `tz_type` ) = `string`.
      CREATE DATA result TYPE string.
    ELSE.
      CREATE DATA result TYPE tznzone.
    ENDIF.
  ENDMETHOD.


  METHOD literal.
    IF as_string = abap_true.
      literal = |`{ replace( val  = value
                             sub  = '`'
                             with = '``'
                             occ  = 0 ) }`|.
    ELSE.
      literal = |'{ replace( val  = value
                             sub  = `'`
                             with = `''`
                             occ  = 0 ) }'|.
    ENDIF.
  ENDMETHOD.


  METHOD zone_literal.
    DATA(descr) = cl_abap_typedescr=>describe_by_data( zone ).
    IF descr->type_kind = cl_abap_typedescr=>typekind_string.
      literal = literal( value     = zone
                         as_string = abap_true ).
    ELSE.
      literal = literal( |{ zone }| ).
    ENDIF.
  ENDMETHOD.


  METHOD target.
    IF zcl_tzm_probe=>is_sentinel( target ) = abap_true.
      APPEND name TO result-unchanged.
    ELSE.
      INSERT VALUE #( name  = name
                      value = zcl_tzm_probe=>to_text( target ) ) INTO TABLE result-outputs.
    ENDIF.
  ENDMETHOD.


  METHOD subrc.
    IF subrc = subrc_unset.
      RETURN.
    ENDIF.
    result-has_subrc = abap_true.
    result-sy_subrc = subrc.
    IF subrc <> 0.
      result-outcome = `sy-subrc`.
    ENDIF.
  ENDMETHOD.


  METHOD exception.
    result-outcome = `exception`.
    result-has_exception = abap_true.
    result-exception = zcl_tzm_probe=>exception_of( error ).
  ENDMETHOD.

ENDCLASS.
