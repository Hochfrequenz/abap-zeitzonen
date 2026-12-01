" The runner with the test catalogue: spreading over parts, absent APIs, not-applicable and
" exception results, the key set of the system block. The recorder replaces the RFC executor, so
" no dump is possible here; the dump isolation is probed with ZCL_TZM_RUN_TEST.
CLASS ltcl_system DEFINITION FINAL FOR TESTING.
  PUBLIC SECTION.
    INTERFACES zif_tzm_system.
    METHODS constructor
      IMPORTING
        s4 TYPE abap_bool.
  PRIVATE SECTION.
    DATA s4 TYPE abap_bool.
ENDCLASS.

CLASS ltcl_system IMPLEMENTATION.

  METHOD constructor.
    me->s4 = s4.
  ENDMETHOD.


  METHOD zif_tzm_system~is_s4.
    result = s4.
  ENDMETHOD.


  METHOD zif_tzm_system~block.
    result = VALUE #( product      = `ERP`
                      release      = `SAP_BASIS 750 SP 0001`
                      kernel       = `753 PL 1`
                      db           = `MaxDB`
                      date         = `2026-11-26`
                      tzone_system = `CET`
                      user_tzone   = `CET`
                      dst_param    = `on` ).
  ENDMETHOD.


  METHOD zif_tzm_system~zones.
    result = `{"CET":{"ttzz":{"tzone":"CET"}}}`.
  ENDMETHOD.

ENDCLASS.


CLASS ltcl_recorder DEFINITION FINAL FOR TESTING.
  PUBLIC SECTION.
    INTERFACES zif_tzm_executor.
    METHODS calls
      RETURNING
        VALUE(result) TYPE string_table.
    METHODS closes
      RETURNING
        VALUE(result) TYPE i.
  PRIVATE SECTION.
    DATA recorded TYPE string_table.
    DATA closed TYPE i.
ENDCLASS.

CLASS ltcl_recorder IMPLEMENTATION.

  METHOD zif_tzm_executor~execute.
    APPEND |{ api-id }/{ variant-case_id }/{ variant-variant_id }| TO recorded.
    result = VALUE #( api     = api-id
                      case_id = variant-case_id
                      variant = variant-variant_id
                      call    = `recorded`
                      outcome = `value` ).
  ENDMETHOD.


  METHOD zif_tzm_executor~close.
    closed = closed + 1.
  ENDMETHOD.


  METHOD calls.
    result = recorded.
  ENDMETHOD.


  METHOD closes.
    result = closed.
  ENDMETHOD.

ENDCLASS.


CLASS ltcl_runner DEFINITION FINAL FOR TESTING RISK LEVEL HARMLESS DURATION SHORT.
  PRIVATE SECTION.
    METHODS parts_are_spread_in_turn FOR TESTING.
    METHODS closes_by_the_rule FOR TESTING.
    METHODS absent_on_r3 FOR TESTING.
    METHODS absent_on_s4 FOR TESTING.
    METHODS part_1_only_absent_and_zones FOR TESTING.
    METHODS not_applicable_has_no_call FOR TESTING.
    METHODS exception_is_a_result FOR TESTING.
    METHODS system_block_keys FOR TESTING.
    METHODS real_system_block FOR TESTING.
    METHODS real_zones FOR TESTING.
    METHODS run_name_follows_system FOR TESTING.
    METHODS parse_result_is_the_inverse FOR TESTING RAISING cx_sxml_parse_error.
    METHODS utf8
      IMPORTING
        hex           TYPE xstring
      RETURNING
        VALUE(result) TYPE string.
    METHODS absent_segment
      IMPORTING
        text          TYPE string
      RETURNING
        VALUE(result) TYPE string.
    METHODS part_text
      IMPORTING
        s4            TYPE abap_bool
        executor      TYPE REF TO zif_tzm_executor
        part          TYPE i
        of            TYPE i
      RETURNING
        VALUE(result) TYPE string.
    METHODS runner
      IMPORTING
        s4            TYPE abap_bool
        executor      TYPE REF TO zif_tzm_executor
      RETURNING
        VALUE(result) TYPE REF TO zcl_tzm_runner.
ENDCLASS.

CLASS ltcl_runner IMPLEMENTATION.

  METHOD runner.
    result = NEW zcl_tzm_runner( source   = NEW zcl_tzm_source_test( with_dump = abap_false )
                                 executor = executor
                                 system   = NEW ltcl_system( s4 ) ).
  ENDMETHOD.


  METHOD part_text.
    result = runner( s4       = s4
                     executor = executor )->run_part( part = part
                                                      of   = of ).
  ENDMETHOD.


  METHOD absent_segment.
    result = match( val   = text
                    regex = `"absent":\[.*\],"zones"` ).
  ENDMETHOD.


  METHOD parts_are_spread_in_turn.
    DATA(recorder_1) = NEW ltcl_recorder( ).
    DATA(recorder_2) = NEW ltcl_recorder( ).
    part_text( s4       = abap_false
               executor = recorder_1
               part     = 1
               of       = 2 ).
    part_text( s4       = abap_false
               executor = recorder_2
               part     = 2
               of       = 2 ).
    " Present on R/3, sorted: test_only_r3, test_raise, test_value. Part 1 gets positions 0 and 2.
    " Variants in catalogue order; ohne-zeit lacks local_time and is not called.
    cl_abap_unit_assert=>assert_equals( act = recorder_1->calls( )
                                        exp = VALUE string_table(
                                          ( `test_only_r3/winter/zeitpunkt` )
                                          ( `test_only_r3/sommer/zeitpunkt` )
                                          ( `test_only_r3/sommer/spaet` )
                                          ( `test_value/winter/zeitpunkt` )
                                          ( `test_value/sommer/zeitpunkt` )
                                          ( `test_value/sommer/spaet` ) ) ).
    cl_abap_unit_assert=>assert_equals( act = recorder_2->calls( )
                                        exp = VALUE string_table(
                                          ( `test_raise/winter/zeitpunkt` )
                                          ( `test_raise/sommer/zeitpunkt` )
                                          ( `test_raise/sommer/spaet` ) ) ).
  ENDMETHOD.


  METHOD closes_by_the_rule.
    DATA(recorder) = NEW ltcl_recorder( ).
    part_text( s4       = abap_false
               executor = recorder
               part     = 1
               of       = 2 ).
    cl_abap_unit_assert=>assert_equals( act = recorder->closes( )
                                        exp = COND i( WHEN zcl_tzm_runner=>close_per = `call`
                                                      THEN lines( recorder->calls( ) )
                                                      ELSE 2 ) ).
  ENDMETHOD.


  METHOD absent_on_r3.
    DATA(text) = part_text( s4       = abap_false
                            executor = NEW ltcl_recorder( )
                            part     = 1
                            of       = 1 ).
    DATA(absent) = absent_segment( text ).
    cl_abap_unit_assert=>assert_char_cp( act = absent
                                         exp = `*"id":"test_only_s4"*` ).
    cl_abap_unit_assert=>assert_char_cp( act = absent
                                         exp = `*"id":"test_no_function"*` ).
    cl_abap_unit_assert=>assert_char_cp( act = absent
                                         exp = `*"id":"test_no_method"*` ).
    cl_abap_unit_assert=>assert_char_cp( act = absent
                                         exp = `*"id":"test_no_adapter"*` ).
    cl_abap_unit_assert=>assert_char_np( act = absent
                                         exp = `*test_only_r3*` ).
    cl_abap_unit_assert=>assert_char_np( act = absent
                                         exp = `*test_value*` ).
  ENDMETHOD.


  METHOD absent_on_s4.
    DATA(text) = part_text( s4       = abap_true
                            executor = NEW ltcl_recorder( )
                            part     = 1
                            of       = 1 ).
    DATA(absent) = absent_segment( text ).
    cl_abap_unit_assert=>assert_char_cp( act = absent
                                         exp = `*"id":"test_only_r3"*` ).
    cl_abap_unit_assert=>assert_char_np( act = absent
                                         exp = `*test_only_s4*` ).
  ENDMETHOD.


  METHOD part_1_only_absent_and_zones.
    DATA(first) = part_text( s4       = abap_false
                             executor = NEW ltcl_recorder( )
                             part     = 1
                             of       = 2 ).
    DATA(second) = part_text( s4       = abap_false
                              executor = NEW ltcl_recorder( )
                              part     = 2
                              of       = 2 ).
    cl_abap_unit_assert=>assert_char_cp( act = first
                                         exp = `*"zones":{"CET":{"ttzz":{"tzone":"CET"}}}*` ).
    cl_abap_unit_assert=>assert_char_cp( act = second
                                         exp = `*"absent":[],"zones":{},"results":[*` ).
  ENDMETHOD.


  METHOD not_applicable_has_no_call.
    DATA(text) = part_text( s4       = abap_false
                            executor = NEW zcl_tzm_exec_local( )
                            part     = 1
                            of       = 1 ).
    " test_value does not run for winter/ohne-zeit (no local_time): no call, call is a dash.
    cl_abap_unit_assert=>assert_char_cp( act = text
                                         exp = `*"api":"test_value","call":"-","case":"winter",`
                                                 && `"outcome":"not-applicable"*` ).
    cl_abap_unit_assert=>assert_char_cp( act = text
                                         exp = `*"api":"test_value","call":"TEST_VALUE","case":"winter",`
                                                 && `"outcome":"value","outputs":{"value":"fixed"}*` ).
  ENDMETHOD.


  METHOD exception_is_a_result.
    DATA(text) = part_text( s4       = abap_false
                            executor = NEW zcl_tzm_exec_local( )
                            part     = 1
                            of       = 1 ).
    cl_abap_unit_assert=>assert_char_cp( act = text
                                         exp = `*"api":"test_raise","call":"TEST_RAISE","case":"winter",`
                                                 && `"exception":{"class":"CX_SY_ZERODIVIDE"*"outcome":"exception"*` ).
  ENDMETHOD.


  METHOD system_block_keys.
    DATA keys TYPE string_table.
    DATA match TYPE match_result.
    DATA(json) = zcl_tzm_runner=>system_json( NEW ltcl_system( abap_false )->zif_tzm_system~block( ) ).
    FIND ALL OCCURRENCES OF REGEX `"([a-z_]+)":` IN json RESULTS DATA(found).
    IF sy-subrc <> 0.
      cl_abap_unit_assert=>fail( `no keys` ).
    ENDIF.
    LOOP AT found INTO match.
      APPEND substring( val = json
                        off = match-submatches[ 1 ]-offset
                        len = match-submatches[ 1 ]-length ) TO keys.
    ENDLOOP.
    " No system id, client, host or user key.
    cl_abap_unit_assert=>assert_equals( act = keys
                                        exp = VALUE string_table( ( `date` ) ( `db` ) ( `dst_param` )
                                                                  ( `kernel` ) ( `product` ) ( `release` )
                                                                  ( `tzone_system` ) ( `user_tzone` ) ) ).
  ENDMETHOD.


  METHOD real_system_block.
    DATA(block) = NEW zcl_tzm_system( )->zif_tzm_system~block( ).
    cl_abap_unit_assert=>assert_true( xsdbool( block-product = `ERP` OR block-product = `S/4HANA` ) ).
    cl_abap_unit_assert=>assert_char_cp( act = block-release
                                         exp = `SAP_BASIS * SP *` ).
    cl_abap_unit_assert=>assert_not_initial( block-kernel ).
    cl_abap_unit_assert=>assert_not_initial( block-db ).
    cl_abap_unit_assert=>assert_equals( act = block-date
                                        exp = |{ sy-datum DATE = ISO }| ).
    cl_abap_unit_assert=>assert_equals( act = block-user_tzone
                                        exp = CONV string( sy-zonlo ) ).
    cl_abap_unit_assert=>assert_equals( act = block-tzone_system
                                        exp = `CET` ).
    DATA(all_values) = |{ block-product }{ block-release }{ block-kernel }{ block-db }{ block-date }|
                    && |{ block-tzone_system }{ block-user_tzone }{ block-dst_param }|.
    cl_abap_unit_assert=>assert_char_np( act = all_values
                                         exp = |*{ sy-sysid }*| ).
    cl_abap_unit_assert=>assert_char_np( act = all_values
                                         exp = |*{ sy-host }*| ).
    cl_abap_unit_assert=>assert_equals( act = NEW zcl_tzm_system( )->zif_tzm_system~is_s4( )
                                        exp = xsdbool( sy-saprl >= `751` ) ).
  ENDMETHOD.


  METHOD real_zones.
    DATA(zones) = NEW zcl_tzm_system( )->zif_tzm_system~zones( ).
    cl_abap_unit_assert=>assert_char_cp( act = zones
                                         exp = `{"CET":{"ttzd":[*],"ttzdf":[*],"ttzdv":[*],`
                                                 && `"ttzr":{*"utcdiff":"010000"*},"ttzz":{*"tzone":"CET"*}}}` ).
    cl_abap_unit_assert=>assert_char_np( act = zones
                                         exp = `*  "*` ).
    cl_abap_unit_assert=>assert_char_np( act = zones
                                         exp = `*client*` ).
  ENDMETHOD.


  METHOD run_name_follows_system.
    DATA(r3) = part_text( s4       = abap_false
                          executor = NEW ltcl_recorder( )
                          part     = 1
                          of       = 1 ).
    DATA(s4) = part_text( s4       = abap_true
                          executor = NEW ltcl_recorder( )
                          part     = 1
                          of       = 1 ).
    cl_abap_unit_assert=>assert_char_cp( act = r3
                                         exp = `{"schema":1,"run":"r3","part":1,"of":1,"system":{*` ).
    cl_abap_unit_assert=>assert_char_cp( act = s4
                                         exp = `{"schema":1,"run":"s4","part":1,"of":1,"system":{*` ).
  ENDMETHOD.


  METHOD utf8.
    result = cl_abap_codepage=>convert_from( source   = hex
                                             codepage = `UTF-8` ).
  ENDMETHOD.


  METHOD parse_result_is_the_inverse.
    DATA expected TYPE zif_tzm_types=>ty_result.
    DATA(special) = utf8( `E282AC22E280A8` ).
    DATA(results) = VALUE zif_tzm_types=>ty_results(
      ( api       = `a`
        case_id   = `c`
        variant   = `v`
        call      = `CALL 'x' "y" \ z`
        outcome   = `value`
        outputs   = VALUE #( ( name = `T` value = `20260115110000` )
                             ( name = `E` value = `` )
                             ( name = `S` value = `a"b\c` && cl_abap_char_utilities=>newline && special ) )
        unchanged = VALUE #( ( `X` ) ( `Y` ) )
        has_subrc = abap_true
        sy_subrc  = 0 )
      ( api          = `a`
        case_id      = `c`
        variant      = `w`
        call         = `-`
        outcome      = `sy-subrc`
        has_subrc    = abap_true
        sy_subrc     = 4
        fm_exception = `NOT_FOUND`
        has_message  = abap_true
        message      = VALUE #( id = `TZ` number = `012` type = `E` ) )
      ( api           = `a`
        case_id       = `c`
        variant       = `x`
        call          = `-`
        outcome       = `exception`
        has_exception = abap_true
        exception     = VALUE #( class = `CX_SY_ZERODIVIDE` ) )
      ( api           = `a`
        case_id       = `c`
        variant       = `y`
        call          = `-`
        outcome       = `exception`
        has_exception = abap_true
        has_message   = abap_true
        exception     = VALUE #( class = `CX_T100` textid = `SY/530` )
        message       = VALUE #( id = `SY` number = `530` type = `E` ) )
      ( api     = `a`
        case_id = `c`
        variant = `z`
        call    = `-`
        outcome = `dump`
        dump    = `ASSERTION_FAILED` )
      ( api     = `a`
        case_id = `c`
        variant = `n`
        call    = `-`
        outcome = `not-applicable` ) ).
    LOOP AT results INTO expected.
      cl_abap_unit_assert=>assert_equals( act = zcl_tzm_json=>parse_result( zcl_tzm_json=>result( expected ) )
                                          exp = expected ).
    ENDLOOP.
  ENDMETHOD.

ENDCLASS.
