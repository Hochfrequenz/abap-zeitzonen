" One test per vector of tools/test/fixtures/digest-vectors.json: the input is rebuilt as nodes,
" canonical text and digest must equal the vector. Non-ASCII text is built from UTF-8 hex at runtime
" (the source stays 7-bit ASCII). tools/test/abap-vectors.test.mjs checks that every digest of the
" vectors appears here and that the expected part( ) text below passes validatePart.
CLASS ltcl_json DEFINITION FINAL FOR TESTING RISK LEVEL HARMLESS DURATION SHORT.
  PRIVATE SECTION.
    METHODS vector_mixed FOR TESTING RAISING cx_abap_message_digest cx_sy_conversion_codepage.
    METHODS vector_control_chars FOR TESTING RAISING cx_abap_message_digest cx_sy_conversion_codepage.
    METHODS vector_short_escapes FOR TESTING RAISING cx_abap_message_digest cx_sy_conversion_codepage.
    METHODS vector_del_and_slash FOR TESTING RAISING cx_abap_message_digest cx_sy_conversion_codepage.
    METHODS vector_line_separators FOR TESTING RAISING cx_abap_message_digest cx_sy_conversion_codepage.
    METHODS vector_astral_value FOR TESTING RAISING cx_abap_message_digest cx_sy_conversion_codepage.
    METHODS vector_key_order_utf16 FOR TESTING RAISING cx_abap_message_digest cx_sy_conversion_codepage.
    METHODS vector_empty_and_nested FOR TESTING RAISING cx_abap_message_digest cx_sy_conversion_codepage.
    METHODS vector_integer_limits FOR TESTING RAISING cx_abap_message_digest cx_sy_conversion_codepage.
    METHODS lone_surrogate_is_refused FOR TESTING RAISING cx_abap_message_digest cx_sy_conversion_codepage.
    METHODS string_escapes_nul FOR TESTING.
    METHODS result_without_optionals FOR TESTING.
    METHODS results_are_comma_separated FOR TESTING.
    METHODS part_sample FOR TESTING RAISING cx_abap_message_digest cx_sy_conversion_codepage.
    METHODS check
      IMPORTING
        input     TYPE REF TO zcl_tzm_json_node
        canonical TYPE string
        digest    TYPE string
      RAISING
        cx_abap_message_digest
        cx_sy_conversion_codepage.
    METHODS member
      IMPORTING
        name          TYPE string
        node          TYPE REF TO zcl_tzm_json_node
      RETURNING
        VALUE(result) TYPE REF TO zcl_tzm_json_node.
    METHODS utf8
      IMPORTING
        hex           TYPE xstring
      RETURNING
        VALUE(result) TYPE string.
    METHODS api
      IMPORTING
        id            TYPE string
        name          TYPE string
        direction     TYPE string
      RETURNING
        VALUE(result) TYPE REF TO zcl_tzm_json_node.
ENDCLASS.



CLASS ltcl_json IMPLEMENTATION.
  METHOD vector_mixed.
    DATA(inner) = zcl_tzm_json_node=>object( ).
    inner->add( name = `b`
                node = zcl_tzm_json_node=>null( ) ).
    inner->add( name = `a`
                node = zcl_tzm_json_node=>bool( abap_true ) ).
    DATA(object) = zcl_tzm_json_node=>object( ).
    object->add( name = `z`
                 node = zcl_tzm_json_node=>string( `Gr` && utf8( 'C3BCC39F' ) && `e "q" \` ) ).
    object->add( name = `a`
                 node = zcl_tzm_json_node=>int( -3 ) ).
    object->add( name = `m`
                 node = zcl_tzm_json_node=>array( ) ).
    object->add( name = `k`
                 node = inner ).
    check( input     = zcl_tzm_json_node=>array( )->add( object )
           canonical = `[{"a":-3,"k":{"a":true,"b":null},"m":[],"z":"Gr` && utf8( 'C3BCC39F' ) && `e \"q\" \\"}]`
           digest    = `f7bf2b019ff6e47b757ae60de80a4b75d055bb1f24395491b27ac4509f516d5d` ).
  ENDMETHOD.

  METHOD vector_control_chars.
    check( input     = member( name = `s`
                               node = zcl_tzm_json_node=>string( utf8( '011A1F' ) ) )
           canonical = `[{"s":"\u0001\u001a\u001f"}]`
           digest    = `f362155a50fa194952e8f53ef36298ac2ccbb78c17cc4141b2e0d6b4974f8392` ).
  ENDMETHOD.

  METHOD vector_short_escapes.
    check( input     = member( name = `s`
                               node = zcl_tzm_json_node=>string( utf8( '080C0A0D090B' ) ) )
           canonical = `[{"s":"\b\f\n\r\t\u000b"}]`
           digest    = `f90b601d9723f5e6fb6cd749937a781f5450ba6fd9a7c8c5d128dabeec317662` ).
  ENDMETHOD.

  METHOD vector_del_and_slash.
    check( input     = member( name = `s`
                               node = zcl_tzm_json_node=>string( `a/b` && utf8( '7F' ) ) )
           canonical = `[{"s":"a/b` && utf8( '7F' ) && `"}]`
           digest    = `3cabfcd1916593eb55b17e2d175622f5d374b50d32d6ac396389d139aecd3356` ).
  ENDMETHOD.

  METHOD vector_line_separators.
    check( input     = member( name = `s`
                               node = zcl_tzm_json_node=>string( utf8( 'E280A8E280A9' ) ) )
           canonical = `[{"s":"` && utf8( 'E280A8E280A9' ) && `"}]`
           digest    = `74d24f9c39f216089342ae6b00f36d8cb46f51dac10c11cd8e1ed747bd420556` ).
  ENDMETHOD.

  METHOD vector_astral_value.
    " U+1F600 is the surrogate pair D83D DE00 in ABAP's UTF-16 strings.
    check( input     = member( name = `s`
                               node = zcl_tzm_json_node=>string( utf8( 'F09F9880' ) ) )
           canonical = `[{"s":"` && utf8( 'F09F9880' ) && `"}]`
           digest    = `de3a5bdceaa40ed16abf4c6577a0271e9c23f53b57f51623d6c960efbeb4d785` ).
  ENDMETHOD.

  METHOD vector_key_order_utf16.
    " U+FB01 sorts after U+1F600 in UTF-16 code units (D83D < FB01), before it in code points.
    DATA(object) = zcl_tzm_json_node=>object( ).
    object->add( name = utf8( 'EFAC81' )
                 node = zcl_tzm_json_node=>int( 1 ) ).
    object->add( name = utf8( 'F09F9880' )
                 node = zcl_tzm_json_node=>int( 2 ) ).
    check( input     = zcl_tzm_json_node=>array( )->add( object )
           canonical = `[{"` && utf8( 'F09F9880' ) && `":2,"` && utf8( 'EFAC81' ) && `":1}]`
           digest    = `80e8c4458ca2cb6d8ccb96fd7768b99742450bfbf2324989c5711c8fce072e6f` ).
  ENDMETHOD.

  METHOD vector_empty_and_nested.
    DATA(nested) = zcl_tzm_json_node=>array( ).
    nested->add( zcl_tzm_json_node=>array( ) ).
    nested->add( zcl_tzm_json_node=>array( )->add( zcl_tzm_json_node=>int( 1 )
      )->add( zcl_tzm_json_node=>array( )->add( zcl_tzm_json_node=>int( 2 ) ) ) ).
    DATA(input) = zcl_tzm_json_node=>array( ).
    input->add( zcl_tzm_json_node=>object( ) ).
    input->add( nested ).
    DATA(holder) = zcl_tzm_json_node=>object( ).
    holder->add( name = `a`
                 node = zcl_tzm_json_node=>object( ) ).
    input->add( holder ).
    check( input     = input
           canonical = `[{},[[],[1,[2]]],{"a":{}}]`
           digest    = `62883ff978dd7bbaa9215784c23b5d13a57d57e403f8d66a867b4811aac5d3c1` ).
  ENDMETHOD.

  METHOD vector_integer_limits.
    check( input     = zcl_tzm_json_node=>array( )->add( zcl_tzm_json_node=>int( 9007199254740991 )
                         )->add( zcl_tzm_json_node=>int( -9007199254740991 ) )
           canonical = `[9007199254740991,-9007199254740991]`
           digest    = `84bad60c1793654a7cdca854230af90af531ecc8f7656e2c7b2bd91890017b37` ).
  ENDMETHOD.

  METHOD lone_surrogate_is_refused.
    " Not representable in UTF-8: digest must raise instead of hashing a replacement character.
    DATA(lone) = cl_abap_conv_in_ce=>uccp( 'D83D' ).
    DATA(json) = zcl_tzm_json=>node( zcl_tzm_json_node=>string( `a` && lone ) ).
    DATA(refused) = abap_false.
    TRY.
        zcl_tzm_json=>digest( json ).
      CATCH cx_sy_conversion_codepage.
        refused = abap_true.
    ENDTRY.
    cl_abap_unit_assert=>assert_true( refused ).
  ENDMETHOD.

  METHOD string_escapes_nul.
    cl_abap_unit_assert=>assert_equals( act = zcl_tzm_json=>string( `a` && utf8( '00' ) )
                                        exp = `"a\u0000"` ).
  ENDMETHOD.

  METHOD result_without_optionals.
    " sy_subrc and message are filled but not flagged: both stay out.
    cl_abap_unit_assert=>assert_equals(
      act = zcl_tzm_json=>result( VALUE #( api      = `a`
                                           case_id  = `k`
                                           variant  = `v`
                                           call     = `c`
                                           outcome  = `value`
                                           sy_subrc = 4
                                           message  = VALUE #( id = `X` ) ) )
      exp = `{"api":"a","call":"c","case":"k","outcome":"value","outputs":{},"unchanged":[],"variant":"v"}` ).
  ENDMETHOD.

  METHOD results_are_comma_separated.
    cl_abap_unit_assert=>assert_equals( act = zcl_tzm_json=>results( VALUE #( ) )
                                        exp = `[]` ).
    cl_abap_unit_assert=>assert_equals(
      act = zcl_tzm_json=>results( VALUE #( ( api       = `a`
                                              outcome   = `value`
                                              unchanged = VALUE #( ( `X` ) ) )
                                            ( api     = `b`
                                              outcome = `value` ) ) )
      exp = `[{"api":"a","call":"","case":"","outcome":"value","outputs":{},"unchanged":["X"],"variant":""},`
         && `{"api":"b","call":"","case":"","outcome":"value","outputs":{},"unchanged":[],"variant":""}]` ).
  ENDMETHOD.

  METHOD part_sample.
    DATA(newline) = CONV string( cl_abap_char_utilities=>newline ).
    DATA(system) = zcl_tzm_json_node=>object( ).
    system->add( name = `product`
                 node = zcl_tzm_json_node=>string( `ERP` ) ).
    system->add( name = `release`
                 node = zcl_tzm_json_node=>string( `SAP_BASIS 750 SP 1` ) ).
    system->add( name = `kernel`
                 node = zcl_tzm_json_node=>string( `999 PL 1` ) ).
    system->add( name = `db`
                 node = zcl_tzm_json_node=>string( `MaxDB` ) ).
    system->add( name = `date`
                 node = zcl_tzm_json_node=>string( `2026-11-25` ) ).
    system->add( name = `tzone_system`
                 node = zcl_tzm_json_node=>string( `CET` ) ).
    system->add( name = `user_tzone`
                 node = zcl_tzm_json_node=>string( `CET` ) ).
    system->add( name = `dst_param`
                 node = zcl_tzm_json_node=>string( `on` ) ).
    DATA(apis) = zcl_tzm_json_node=>array( ).
    apis->add( api( id        = `a_value`
                    name      = `A_VALUE`
                    direction = `local-to-utc` ) ).
    apis->add( api( id        = `b_other`
                    name      = `B_OTHER`
                    direction = `utc-to-local` ) ).
    DATA(absent) = zcl_tzm_json_node=>array( ).
    absent->add( api( id        = `c_absent`
                      name      = `C_ABSENT`
                      direction = `lookup` ) ).
    DATA(header) = VALUE zif_tzm_types=>ty_part_header( run    = `probe-1`
                                                        part   = 1
                                                        of     = 2
                                                        system = zcl_tzm_json=>node( system )
                                                        apis   = zcl_tzm_json=>node( apis )
                                                        absent = zcl_tzm_json=>node( absent ) ).
    DATA(results) = VALUE zif_tzm_types=>ty_results(
      ( api       = `a_value`
        case_id   = `winter`
        variant   = `zeitpunkt`
        call      = `A_VALUE`
        outcome   = `value`
        outputs   = VALUE #( ( name  = `UTC`
                               value = `20260115110000` )
                             ( name  = `A`
                               value = `x"y\z` ) )
        unchanged = VALUE #( ( `DST` ) )
        has_subrc = abap_true
        sy_subrc  = 0 )
      ( api          = `a_value`
        case_id      = `winter`
        variant      = `other`
        call         = `A_VALUE`
        outcome      = `sy-subrc`
        has_subrc    = abap_true
        sy_subrc     = 1
        fm_exception = `CONVERSION_ERROR`
        has_message  = abap_true
        message      = VALUE #( id     = `TZ`
                                number = `012`
                                type   = `E` ) )
      ( api           = `b_other`
        case_id       = `winter`
        variant       = `zeitpunkt`
        call          = `B_OTHER`
        outcome       = `exception`
        has_exception = abap_true
        exception     = VALUE #( class = `CX_SY_ZERODIVIDE` ) )
      ( api     = `b_other`
        case_id = `winter`
        variant = `other`
        call    = `B_OTHER`
        outcome = `dump`
        dump    = `ASSERTION_FAILED` )
      ( api     = `b_other`
        case_id = `sommer`
        variant = `zeitpunkt`
        call    = `-`
        outcome = `not-applicable` ) ).

    " part-sample begin
    DATA(expected) = concat_lines_of( VALUE string_table(
      ( `{"schema":1,"run":"probe-1","part":1,"of":2,"system":{"date":"2026-11-25","db":"MaxDB","ds` )
      ( `t_param":"on","kernel":"999 PL 1","product":"ERP","release":"SAP_BASIS 750 SP 1","tzone_sy` )
      ( `stem":"CET","user_tzone":"CET"},"apis":[{"direction":"local-to-utc","id":"a_value","kind":` )
      ( `"function","name":"A_VALUE","package":"SZON","released_cloud":false},{"direction":"utc-to-` )
      ( `local","id":"b_other","kind":"function","name":"B_OTHER","package":"SZON","released_cloud"` )
      ( `:false}],"absent":[{"direction":"lookup","id":"c_absent","kind":"function","name":"C_ABSEN` )
      ( `T","package":"SZON","released_cloud":false}],"zones":{},"results":[` )
      ( newline )
      ( `{"api":"a_value","call":"A_VALUE","case":"winter","outcome":"value","outputs":{"A":"x\"y\\` )
      ( `z","UTC":"20260115110000"},"sy_subrc":0,"unchanged":["DST"],"variant":"zeitpunkt"},` )
      ( newline )
      ( `{"api":"a_value","call":"A_VALUE","case":"winter","fm_exception":"CONVERSION_ERROR","messa` )
      ( `ge":{"id":"TZ","number":"012","type":"E"},"outcome":"sy-subrc","outputs":{},"sy_subrc":1,"` )
      ( `unchanged":[],"variant":"other"},` )
      ( newline )
      ( `{"api":"b_other","call":"B_OTHER","case":"winter","exception":{"class":"CX_SY_ZERODIVIDE",` )
      ( `"textid":""},"outcome":"exception","outputs":{},"unchanged":[],"variant":"zeitpunkt"},` )
      ( newline )
      ( `{"api":"b_other","call":"B_OTHER","case":"winter","dump":"ASSERTION_FAILED","outcome":"dum` )
      ( `p","outputs":{},"unchanged":[],"variant":"other"},` )
      ( newline )
      ( `{"api":"b_other","call":"-","case":"sommer","outcome":"not-applicable","outputs":{},"uncha` )
      ( `nged":[],"variant":"zeitpunkt"}` )
      ( newline )
      ( `],"digest":"2359318f84c2c012860f107a97d2f8be4a6979058ab442f70705c260414d6fb4"}` ) ) ).
    " part-sample end

    cl_abap_unit_assert=>assert_equals( act = zcl_tzm_json=>part( header  = header
                                                                  results = results )
                                        exp = expected ).
  ENDMETHOD.

  METHOD check.
    DATA(json) = zcl_tzm_json=>node( input ).
    cl_abap_unit_assert=>assert_equals( act = json
                                        exp = canonical ).
    cl_abap_unit_assert=>assert_equals( act = zcl_tzm_json=>digest( json )
                                        exp = digest ).
  ENDMETHOD.

  METHOD member.
    " [ { name: node } ], the shape of most vectors.
    result = zcl_tzm_json_node=>array( )->add( zcl_tzm_json_node=>object( )->add( name = name
                                                                                  node = node ) ).
  ENDMETHOD.

  METHOD utf8.
    result = cl_abap_codepage=>convert_from( source   = hex
                                             codepage = `UTF-8` ).
  ENDMETHOD.

  METHOD api.
    result = zcl_tzm_json_node=>object( ).
    result->add( name = `id`
                 node = zcl_tzm_json_node=>string( id ) ).
    result->add( name = `name`
                 node = zcl_tzm_json_node=>string( name ) ).
    result->add( name = `kind`
                 node = zcl_tzm_json_node=>string( `function` ) ).
    result->add( name = `package`
                 node = zcl_tzm_json_node=>string( `SZON` ) ).
    result->add( name = `released_cloud`
                 node = zcl_tzm_json_node=>bool( abap_false ) ).
    result->add( name = `direction`
                 node = zcl_tzm_json_node=>string( direction ) ).
  ENDMETHOD.
ENDCLASS.
