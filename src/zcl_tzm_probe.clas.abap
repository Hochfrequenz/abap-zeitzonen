CLASS zcl_tzm_probe DEFINITION PUBLIC FINAL CREATE PRIVATE.
  PUBLIC SECTION.
    " Sentinels and result capture. Before a call every target gets a sentinel: a valid value that
    " no conversion of German times in 2024/2026 can produce. A target that still holds it after the
    " call was not touched by the API and goes to unchanged, never with the sentinel into outputs.
    "! Fills the target with the sentinel of its type: C full of 4, STRING 4040, N full of 4,
    "! D 04040404, T 040404, P 4040... before and after the decimal point (integer digits rounded
    "! down to an even count, so TIMESTAMP is 40404040404040), INT1 44, INT2 -4040, I and INT8
    "! -404040, X and XSTRING bytes 44, F -4.04E-4, DECFLOAT16/34 -404.04,
    "! UTCLONG 4040-04-04T04:04:04.4040404 (S/4 only); a structure per component, a table gets
    "! exactly one line of sentinels. Other types are left as they are.
    "! @parameter target | Field, structure or table
    CLASS-METHODS fill_sentinel
      CHANGING
        target TYPE any.
    "! Whether the target still holds its sentinel, compared with a freshly filled copy.
    "! @parameter target | Field, structure or table
    "! @parameter result | abap_true if unchanged since fill_sentinel
    CLASS-METHODS is_sentinel
      IMPORTING
        target        TYPE any
      RETURNING
        VALUE(result) TYPE abap_bool.
    "! An elementary value as text, as SAP holds it: P without thousands separator, all decimals,
    "! sign only when negative; C, N, D, T with their full length (trailing blanks kept);
    "! UTCLONG in ISO form; integers in decimal; X and XSTRING as upper-case hex.
    "! @parameter value | Elementary value
    "! @parameter text | Text form
    CLASS-METHODS to_text
      IMPORTING
        value       TYPE any
      RETURNING
        VALUE(text) TYPE string.
    "! Class and text id of an exception: the absolute class name without the \CLASS= prefix;
    "! the text id as msgid/msgno for T100 messages, else the OTR key in upper-case hex, else empty.
    "! @parameter error | Caught exception
    "! @parameter result | Class and text id
    CLASS-METHODS exception_of
      IMPORTING
        error         TYPE REF TO cx_root
      RETURNING
        VALUE(result) TYPE zif_tzm_types=>ty_exception.
    "! The message in sy-msgid, sy-msgno, sy-msgty; empty when sy-msgid is empty.
    "! @parameter result | Id, number and type
    CLASS-METHODS message_of_sy
      RETURNING
        VALUE(result) TYPE zif_tzm_types=>ty_message.
  PRIVATE SECTION.
    " cl_abap_typedescr=>typekind_utclong exists from 7.54 on; the core compiles on 7.50, so the
    " value is repeated here. On 7.50 no type has this kind.
    CONSTANTS typekind_utclong TYPE abap_typekind VALUE 'p'.
    CLASS-METHODS fill_element
      IMPORTING
        descr  TYPE REF TO cl_abap_elemdescr
      CHANGING
        target TYPE any.
    CLASS-METHODS packed
      IMPORTING
        descr       TYPE REF TO cl_abap_elemdescr
      RETURNING
        VALUE(text) TYPE string.
    CLASS-METHODS pattern
      IMPORTING
        digits      TYPE i
      RETURNING
        VALUE(text) TYPE string.
ENDCLASS.



CLASS zcl_tzm_probe IMPLEMENTATION.

  METHOD fill_sentinel.
    FIELD-SYMBOLS <table> TYPE ANY TABLE.
    DATA line TYPE REF TO data.
    DATA(descr) = cl_abap_typedescr=>describe_by_data( target ).
    CASE descr->kind.
      WHEN cl_abap_typedescr=>kind_elem.
        fill_element( EXPORTING descr  = CAST cl_abap_elemdescr( descr )
                      CHANGING  target = target ).
      WHEN cl_abap_typedescr=>kind_struct.
        DO.
          ASSIGN COMPONENT sy-index OF STRUCTURE target TO FIELD-SYMBOL(<component>).
          IF sy-subrc <> 0.
            EXIT.
          ENDIF.
          fill_sentinel( CHANGING target = <component> ).
        ENDDO.
      WHEN cl_abap_typedescr=>kind_table.
        ASSIGN target TO <table>.
        CLEAR <table>.
        CREATE DATA line LIKE LINE OF <table>.
        ASSIGN line->* TO FIELD-SYMBOL(<line>).
        fill_sentinel( CHANGING target = <line> ).
        INSERT <line> INTO TABLE <table>.
      WHEN OTHERS.
        RETURN.
    ENDCASE.
  ENDMETHOD.


  METHOD fill_element.
    CASE descr->type_kind.
      WHEN cl_abap_typedescr=>typekind_char OR cl_abap_typedescr=>typekind_num.
        target = repeat( val = `4`
                         occ = descr->length / cl_abap_char_utilities=>charsize ).
      WHEN cl_abap_typedescr=>typekind_string.
        target = `4040`.
      WHEN cl_abap_typedescr=>typekind_date.
        target = '04040404'.
      WHEN cl_abap_typedescr=>typekind_time.
        target = '040404'.
      WHEN cl_abap_typedescr=>typekind_packed.
        target = packed( descr ).
      WHEN cl_abap_typedescr=>typekind_int1.
        target = 44.
      WHEN cl_abap_typedescr=>typekind_int2.
        target = -4040.
      WHEN cl_abap_typedescr=>typekind_int OR cl_abap_typedescr=>typekind_int8.
        target = -404040.
      WHEN cl_abap_typedescr=>typekind_hex.
        target = repeat( val = `44`
                         occ = descr->length ).
      WHEN cl_abap_typedescr=>typekind_xstring.
        target = CONV xstring( '4444' ).
      WHEN cl_abap_typedescr=>typekind_float.
        target = `-4.04E-4`.
      WHEN cl_abap_typedescr=>typekind_decfloat16 OR cl_abap_typedescr=>typekind_decfloat34.
        target = `-404.04`.
      WHEN typekind_utclong.
        target = `4040-04-04T04:04:04.4040404`.
      WHEN OTHERS.
        RETURN.
    ENDCASE.
  ENDMETHOD.


  METHOD packed.
    " Integer digits rounded down to an even count (P(8) has 15 digits, TIMESTAMP gets 14),
    " so the pattern ends in 0; a short P never overflows.
    DATA(integers) = 2 * descr->length - 1 - descr->decimals.
    IF integers > 1 AND integers MOD 2 = 1.
      integers = integers - 1.
    ENDIF.
    text = pattern( integers ).
    IF descr->decimals > 0.
      text = |{ text }.{ pattern( descr->decimals ) }|.
    ENDIF.
  ENDMETHOD.


  METHOD pattern.
    DO digits TIMES.
      IF sy-index MOD 2 = 1.
        text = text && `4`.
      ELSE.
        text = text && `0`.
      ENDIF.
    ENDDO.
  ENDMETHOD.


  METHOD is_sentinel.
    DATA copy TYPE REF TO data.
    CREATE DATA copy LIKE target.
    ASSIGN copy->* TO FIELD-SYMBOL(<copy>).
    fill_sentinel( CHANGING target = <copy> ).
    result = xsdbool( <copy> = target ).
  ENDMETHOD.


  METHOD to_text.
    DATA(descr) = cl_abap_typedescr=>describe_by_data( value ).
    IF descr->kind <> cl_abap_typedescr=>kind_elem.
      RETURN.
    ENDIF.
    DATA(width) = descr->length / cl_abap_char_utilities=>charsize.
    CASE descr->type_kind.
      WHEN cl_abap_typedescr=>typekind_char OR cl_abap_typedescr=>typekind_num
          OR cl_abap_typedescr=>typekind_date OR cl_abap_typedescr=>typekind_time.
        text = |{ value WIDTH = width }|.
      WHEN typekind_utclong.
        " The conversion separates date and time with a blank; ISO 8601 uses T.
        text = value.
        REPLACE FIRST OCCURRENCE OF ` ` IN text WITH `T`.
      WHEN OTHERS.
        " P included: a template has no thousands separator, a leading minus and all decimals
        " (NUMBER = RAW cannot be applied to a generic value).
        text = |{ value }|.
    ENDCASE.
  ENDMETHOD.


  METHOD exception_of.
    DATA key TYPE scx_t100key.
    DATA(name) = cl_abap_classdescr=>get_class_name( error ).
    IF strlen( name ) > 7 AND substring( val = name
                                         len = 7 ) = `\CLASS=`.
      result-class = substring( val = name
                                off = 7 ).
    ELSE.
      result-class = name.
    ENDIF.
    IF error IS INSTANCE OF if_t100_message.
      key = CAST if_t100_message( error )->t100key.
      result-textid = |{ key-msgid }/{ key-msgno }|.
    ELSEIF error->textid IS NOT INITIAL.
      result-textid = |{ error->textid }|.
    ENDIF.
  ENDMETHOD.


  METHOD message_of_sy.
    IF sy-msgid IS INITIAL.
      RETURN.
    ENDIF.
    result = VALUE #( id = sy-msgid number = sy-msgno type = sy-msgty ).
  ENDMETHOD.

ENDCLASS.
