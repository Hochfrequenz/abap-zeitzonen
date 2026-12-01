CLASS zcl_tzm_run_5 DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    " Part 5 of 6 of a measurement run on the real catalogue; the output is the part file.
    INTERFACES if_oo_adt_classrun.
ENDCLASS.



CLASS zcl_tzm_run_5 IMPLEMENTATION.

  METHOD if_oo_adt_classrun~main.
    out->write( NEW zcl_tzm_runner( source   = NEW zcl_tzm_source_data( )
                                    executor = NEW zcl_tzm_exec_rfc( )
                                    system   = NEW zcl_tzm_system( ) )->run_part( part = 5
                                                                                  of   = 6 ) ).
  ENDMETHOD.

ENDCLASS.
