CLASS zcl_tzm_run_test DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    " Probe run of the isolation: the test catalogue (including a short dump) in RFC sessions.
    INTERFACES if_oo_adt_classrun.
ENDCLASS.



CLASS zcl_tzm_run_test IMPLEMENTATION.

  METHOD if_oo_adt_classrun~main.
    out->write( NEW zcl_tzm_runner( source   = NEW zcl_tzm_source_test( )
                                    executor = NEW zcl_tzm_exec_rfc( )
                                    system   = NEW zcl_tzm_system( ) )->run_part( part = 1
                                                                                  of   = 1 ) ).
  ENDMETHOD.

ENDCLASS.
