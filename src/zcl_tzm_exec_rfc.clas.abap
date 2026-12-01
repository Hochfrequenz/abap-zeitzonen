CLASS zcl_tzm_exec_rfc DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    " Runs every call in an RFC session of its own (CALL FUNCTION ... DESTINATION 'NONE'), so a
    " short dump ends only that session and that one measurement. The connection stays open
    " and keeps its state until close( ) ends it; the runner decides how often (c_close_per).
    INTERFACES zif_tzm_executor.
    CONSTANTS unknown_dump TYPE string VALUE `UNKNOWN`.
    "! The runtime error of the newest short dump of the current user since the time given,
    "! read from the header of the dump administration (SNAP_BEG), never from message texts.
    "! @parameter since_date | Date before the call
    "! @parameter since_time | Time before the call
    "! @parameter name | Runtime error name, UNKNOWN if there is none
    CLASS-METHODS dump_name
      IMPORTING
        since_date  TYPE d
        since_time  TYPE t
      RETURNING
        VALUE(name) TYPE string.
ENDCLASS.



CLASS zcl_tzm_exec_rfc IMPLEMENTATION.

  METHOD dump_name.
    DATA length TYPE i.
    DATA found TYPE string.
    name = unknown_dump.
    SELECT datum, uzeit, flist FROM snap_beg
      WHERE uname = @sy-uname AND datum >= @since_date AND seqno = '000'
      ORDER BY datum DESCENDING, uzeit DESCENDING
      INTO TABLE @DATA(dumps).
    IF sy-subrc <> 0.
      RETURN.
    ENDIF.
    DATA(dump) = dumps[ 1 ].
    IF |{ dump-datum }{ dump-uzeit }| < |{ since_date }{ since_time }|.
      RETURN.
    ENDIF.
    " FLIST starts with the runtime error as entry FC<length, three digits><text>.
    IF strlen( dump-flist ) > 5 AND dump-flist(2) = 'FC' AND dump-flist+2(3) CO '0123456789'.
      length = nmin( val1 = CONV i( dump-flist+2(3) )
                     val2 = strlen( dump-flist ) - 5 ).
      found = condense( substring( val = dump-flist
                                   off = 5
                                   len = length ) ).
      IF found IS NOT INITIAL.
        name = found.
      ENDIF.
    ENDIF.
  ENDMETHOD.


  METHOD zif_tzm_executor~execute.
    DATA json TYPE string.
    DATA msg TYPE c LENGTH 255.
    DATA(since_date) = sy-datum.
    DATA(since_time) = sy-uzeit.
    CALL FUNCTION 'Z_TZM_RUN_ONE' DESTINATION 'NONE'
      EXPORTING
        iv_source             = source
        iv_api                = api-id
        iv_case               = variant-case_id
        iv_variant            = variant-variant_id
      IMPORTING
        ev_result             = json
      EXCEPTIONS
        system_failure        = 1 MESSAGE msg
        communication_failure = 2 MESSAGE msg
        OTHERS                = 3.
    DATA(subrc) = sy-subrc.
    " What was attempted, as far as it is known: the arguments died with the session.
    DATA(call) = SWITCH string( api-call_type
                                WHEN `function` THEN |CALL FUNCTION '{ api-object }'|
                                WHEN `method` THEN |CALL METHOD { api-object }=>{ api-member }|
                                ELSE api-name ).
    IF subrc <> 0.
      result = VALUE #( api     = api-id
                        case_id = variant-case_id
                        variant = variant-variant_id
                        call    = call
                        outcome = `dump`
                        dump    = dump_name( since_date = since_date
                                             since_time = since_time ) ).
      RETURN.
    ENDIF.
    TRY.
        result = zcl_tzm_json=>parse_result( json ).
      CATCH cx_sxml_parse_error.
        result = VALUE #( api           = api-id
                          case_id       = variant-case_id
                          variant       = variant-variant_id
                          call          = call && ` (no readable result)`
                          outcome       = `exception`
                          has_exception = abap_true
                          exception     = VALUE #( class = `CX_SXML_PARSE_ERROR` ) ).
    ENDTRY.
  ENDMETHOD.


  METHOD zif_tzm_executor~close.
    CALL FUNCTION 'RFC_CONNECTION_CLOSE'
      EXPORTING
        destination = 'NONE'
      EXCEPTIONS
        OTHERS      = 1.
  ENDMETHOD.

ENDCLASS.
