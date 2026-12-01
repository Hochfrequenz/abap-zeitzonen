" Each type kind: the sentinel has the expected text and is recognised; one changed character or
" digit is no longer the sentinel.
CLASS ltcl_probe DEFINITION FINAL FOR TESTING RISK LEVEL HARMLESS DURATION SHORT.
  PRIVATE SECTION.
    METHODS char FOR TESTING.
    METHODS text_string FOR TESTING.
    METHODS numc FOR TESTING.
    METHODS date_and_time FOR TESTING.
    METHODS packed_timestamps FOR TESTING.
    METHODS packed_short FOR TESTING.
    METHODS integers FOR TESTING.
    METHODS hex FOR TESTING.
    METHODS float FOR TESTING.
    METHODS decfloat FOR TESTING.
    METHODS utclong FOR TESTING.
    METHODS structure FOR TESTING.
    METHODS table FOR TESTING.
    METHODS to_text_as_sap_holds_it FOR TESTING.
    METHODS exception_without_t100 FOR TESTING.
    METHODS exception_with_t100 FOR TESTING.
    METHODS message_from_sy FOR TESTING.
    METHODS check
      IMPORTING
        expected TYPE string
      CHANGING
        target   TYPE any.
    METHODS text
      IMPORTING
        value    TYPE any
        expected TYPE string.
ENDCLASS.

CLASS ltcl_probe IMPLEMENTATION.

  METHOD check.
    zcl_tzm_probe=>fill_sentinel( CHANGING target = target ).
    text( value    = target
          expected = expected ).
    cl_abap_unit_assert=>assert_true( zcl_tzm_probe=>is_sentinel( target ) ).
  ENDMETHOD.

  METHOD text.
    cl_abap_unit_assert=>assert_equals( act = zcl_tzm_probe=>to_text( value )
                                        exp = expected ).
  ENDMETHOD.

  METHOD char.
    DATA value TYPE c LENGTH 6.
    check( EXPORTING expected = `444444` CHANGING target = value ).
    value+5(1) = '5'.
    cl_abap_unit_assert=>assert_false( zcl_tzm_probe=>is_sentinel( value ) ).
  ENDMETHOD.

  METHOD text_string.
    DATA value TYPE string.
    check( EXPORTING expected = `4040` CHANGING target = value ).
    value = `4041`.
    cl_abap_unit_assert=>assert_false( zcl_tzm_probe=>is_sentinel( value ) ).
  ENDMETHOD.

  METHOD numc.
    DATA value TYPE n LENGTH 4.
    check( EXPORTING expected = `4444` CHANGING target = value ).
    value = '4445'.
    cl_abap_unit_assert=>assert_false( zcl_tzm_probe=>is_sentinel( value ) ).
  ENDMETHOD.

  METHOD date_and_time.
    DATA day TYPE d.
    DATA time TYPE t.
    check( EXPORTING expected = `04040404` CHANGING target = day ).
    check( EXPORTING expected = `040404` CHANGING target = time ).
    day = '04040405'.
    time = '040405'.
    cl_abap_unit_assert=>assert_false( zcl_tzm_probe=>is_sentinel( day ) ).
    cl_abap_unit_assert=>assert_false( zcl_tzm_probe=>is_sentinel( time ) ).
  ENDMETHOD.

  METHOD packed_timestamps.
    DATA short TYPE timestamp.
    DATA long TYPE timestampl.
    check( EXPORTING expected = `40404040404040` CHANGING target = short ).
    check( EXPORTING expected = `40404040404040.4040404` CHANGING target = long ).
    short = short + 1.
    long = long + 1.
    cl_abap_unit_assert=>assert_false( zcl_tzm_probe=>is_sentinel( short ) ).
    cl_abap_unit_assert=>assert_false( zcl_tzm_probe=>is_sentinel( long ) ).
  ENDMETHOD.

  METHOD packed_short.
    DATA one TYPE p LENGTH 1 DECIMALS 0.
    DATA two TYPE p LENGTH 2 DECIMALS 1.
    check( EXPORTING expected = `4` CHANGING target = one ).
    check( EXPORTING expected = `40.4` CHANGING target = two ).
  ENDMETHOD.

  METHOD integers.
    DATA tiny TYPE int1.
    DATA small TYPE int2.
    DATA normal TYPE i.
    DATA big TYPE int8.
    check( EXPORTING expected = `44` CHANGING target = tiny ).
    check( EXPORTING expected = `-4040` CHANGING target = small ).
    check( EXPORTING expected = `-404040` CHANGING target = normal ).
    check( EXPORTING expected = `-404040` CHANGING target = big ).
    normal = normal + 1.
    cl_abap_unit_assert=>assert_false( zcl_tzm_probe=>is_sentinel( normal ) ).
  ENDMETHOD.

  METHOD hex.
    DATA fixed TYPE x LENGTH 3.
    DATA variable TYPE xstring.
    check( EXPORTING expected = `444444` CHANGING target = fixed ).
    check( EXPORTING expected = `4444` CHANGING target = variable ).
    fixed = '444445'.
    cl_abap_unit_assert=>assert_false( zcl_tzm_probe=>is_sentinel( fixed ) ).
  ENDMETHOD.

  METHOD float.
    DATA value TYPE f.
    zcl_tzm_probe=>fill_sentinel( CHANGING target = value ).
    cl_abap_unit_assert=>assert_equals( act = value
                                        exp = CONV f( `-4.04E-4` ) ).
    cl_abap_unit_assert=>assert_true( zcl_tzm_probe=>is_sentinel( value ) ).
    value = value * 2.
    cl_abap_unit_assert=>assert_false( zcl_tzm_probe=>is_sentinel( value ) ).
  ENDMETHOD.

  METHOD decfloat.
    DATA short TYPE decfloat16.
    DATA long TYPE decfloat34.
    check( EXPORTING expected = `-404.04` CHANGING target = short ).
    check( EXPORTING expected = `-404.04` CHANGING target = long ).
    long = long + 1.
    cl_abap_unit_assert=>assert_false( zcl_tzm_probe=>is_sentinel( long ) ).
  ENDMETHOD.

  METHOD utclong.
    " UTCLONG exists on S/4 only; on 7.50 the type is not found and there is nothing to test.
    DATA descr TYPE REF TO cl_abap_typedescr.
    DATA value TYPE REF TO data.
    cl_abap_typedescr=>describe_by_name(
      EXPORTING
        p_name         = 'UTCLONG'
      RECEIVING
        p_descr_ref    = descr
      EXCEPTIONS
        type_not_found = 1
        OTHERS         = 2 ).
    IF sy-subrc <> 0.
      RETURN.
    ENDIF.
    DATA(handle) = CAST cl_abap_datadescr( descr ).
    CREATE DATA value TYPE HANDLE handle.
    ASSIGN value->* TO FIELD-SYMBOL(<value>).
    check( EXPORTING expected = `4040-04-04T04:04:04.4040404` CHANGING target = <value> ).
    CLEAR <value>.
    cl_abap_unit_assert=>assert_false( zcl_tzm_probe=>is_sentinel( <value> ) ).
  ENDMETHOD.

  METHOD structure.
    DATA: BEGIN OF value,
            zone   TYPE c LENGTH 2,
            number TYPE i,
          END OF value.
    zcl_tzm_probe=>fill_sentinel( CHANGING target = value ).
    cl_abap_unit_assert=>assert_equals( act = value-zone
                                        exp = '44' ).
    cl_abap_unit_assert=>assert_equals( act = value-number
                                        exp = -404040 ).
    cl_abap_unit_assert=>assert_true( zcl_tzm_probe=>is_sentinel( value ) ).
    value-number = 0.
    cl_abap_unit_assert=>assert_false( zcl_tzm_probe=>is_sentinel( value ) ).
  ENDMETHOD.

  METHOD table.
    DATA value TYPE string_table.
    value = VALUE #( ( `a` ) ( `b` ) ).
    zcl_tzm_probe=>fill_sentinel( CHANGING target = value ).
    cl_abap_unit_assert=>assert_equals( act = value
                                        exp = VALUE string_table( ( `4040` ) ) ).
    cl_abap_unit_assert=>assert_true( zcl_tzm_probe=>is_sentinel( value ) ).
    APPEND `4040` TO value.
    cl_abap_unit_assert=>assert_false( zcl_tzm_probe=>is_sentinel( value ) ).
  ENDMETHOD.

  METHOD to_text_as_sap_holds_it.
    DATA short TYPE timestamp VALUE '20261025003000'.
    DATA long TYPE timestampl VALUE '20261025003000'.
    DATA day TYPE d VALUE '20260101'.
    DATA time TYPE t VALUE '000000'.
    DATA zone TYPE c LENGTH 6 VALUE 'CET'.
    DATA negative TYPE p LENGTH 8 DECIMALS 2 VALUE '-1234.5'.
    text( value    = short
          expected = `20261025003000` ).
    text( value    = long
          expected = `20261025003000.0000000` ).
    text( value    = day
          expected = `20260101` ).
    text( value    = time
          expected = `000000` ).
    text( value    = zone
          expected = `CET   ` ).
    text( value    = negative
          expected = `-1234.50` ).
  ENDMETHOD.

  METHOD exception_without_t100.
    DATA zero TYPE i.
    DATA result TYPE zif_tzm_types=>ty_exception.
    TRY.
        zero = 1 / zero.
      CATCH cx_sy_zerodivide INTO DATA(error).
        result = zcl_tzm_probe=>exception_of( error ).
    ENDTRY.
    cl_abap_unit_assert=>assert_equals( act = result-class
                                        exp = `CX_SY_ZERODIVIDE` ).
    cl_abap_unit_assert=>assert_true( xsdbool( matches( val   = result-textid
                                                        regex = `^[0-9A-F]{32}$` ) ) ).
  ENDMETHOD.

  METHOD exception_with_t100.
    " CX_DEMO_T100 (ABAP demo package) implements IF_T100_MESSAGE on both releases.
    DATA(error) = NEW cx_demo_t100( textid = VALUE scx_t100key( msgid = 'SY'
                                                                msgno = '530' ) ).
    DATA(result) = zcl_tzm_probe=>exception_of( error ).
    cl_abap_unit_assert=>assert_equals( act = result-class
                                        exp = `CX_DEMO_T100` ).
    cl_abap_unit_assert=>assert_equals( act = result-textid
                                        exp = `SY/530` ).
  ENDMETHOD.

  METHOD message_from_sy.
    MESSAGE e530(sy) INTO DATA(message) ##NEEDED.
    cl_abap_unit_assert=>assert_equals(
      act = zcl_tzm_probe=>message_of_sy( )
      exp = VALUE zif_tzm_types=>ty_message( id     = `SY`
                                             number = `530`
                                             type   = `E` ) ).
  ENDMETHOD.

ENDCLASS.
