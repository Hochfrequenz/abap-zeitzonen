CLASS zcl_tzm_system DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    " The system block and the zone rows of a part file, read from the repository metadata,
    " the component versions (CVERS), the system time zone (TTZCU), the CET rows of the
    " zone tables (TTZ*) and a profile parameter. No system id, client or host name.
    INTERFACES zif_tzm_system.
  PRIVATE SECTION.
    METHODS kernel
      RETURNING
        VALUE(result) TYPE string.
    METHODS database
      RETURNING
        VALUE(result) TYPE string.
    METHODS row
      IMPORTING
        data          TYPE any
      RETURNING
        VALUE(result) TYPE REF TO zcl_tzm_json_node.
    METHODS rows
      IMPORTING
        table         TYPE ANY TABLE
      RETURNING
        VALUE(result) TYPE REF TO zcl_tzm_json_node.
ENDCLASS.



CLASS zcl_tzm_system IMPLEMENTATION.

  METHOD zif_tzm_system~is_s4.
    result = xsdbool( sy-saprl >= `751` ).
  ENDMETHOD.


  METHOD kernel.
    DATA release TYPE thllines-thline.
    DATA patch TYPE thllines-thline.
    CALL FUNCTION 'TH_SAPREL4'
      IMPORTING
        kern_rel        = release
        kern_patchlevel = patch
      EXCEPTIONS
        OTHERS          = 1.
    IF sy-subrc = 0.
      result = |{ condense( release ) } PL { condense( patch ) }|.
    ENDIF.
  ENDMETHOD.


  METHOD database.
    DATA info TYPE dbrelinfo.
    result = COND #( WHEN sy-dbsys = `ADABAS D` THEN `MaxDB` ELSE |{ sy-dbsys }| ).
    CALL FUNCTION 'DB_DBRELINFO'
      IMPORTING
        dbinfo = info
      EXCEPTIONS
        OTHERS = 1.
    IF sy-subrc = 0 AND info-srvrel IS NOT INITIAL.
      result = |{ result } { condense( info-srvrel ) }|.
    ENDIF.
  ENDMETHOD.


  METHOD zif_tzm_system~block.
    DATA parameter TYPE string.
    DATA release TYPE string.
    DATA system_zone TYPE ttzcu-tzonesys.
    SELECT SINGLE release, extrelease FROM cvers WHERE component = 'SAP_BASIS' INTO @DATA(basis).
    IF sy-subrc = 0.
      release = |SAP_BASIS { condense( basis-release ) } SP { condense( basis-extrelease ) }|.
    ENDIF.
    SELECT SINGLE component FROM cvers WHERE component = 'S4CORE' INTO @DATA(s4core).
    IF sy-subrc <> 0.
      CLEAR s4core.
    ENDIF.
    DATA(product) = COND string( WHEN s4core IS INITIAL THEN `ERP` ELSE `S/4HANA` ).
    SELECT SINGLE tzonesys FROM ttzcu INTO @system_zone.
    IF sy-subrc <> 0.
      CLEAR system_zone.
    ENDIF.
    cl_spfl_profile_parameter=>get_value( EXPORTING name  = 'zdate/DSTswitch_contloctime'
                                          IMPORTING value = parameter ).
    result = VALUE #( product      = product
                      release      = release
                      kernel       = kernel( )
                      db           = database( )
                      date         = |{ sy-datum DATE = ISO }|
                      tzone_system = system_zone
                      user_tzone   = sy-zonlo
                      dst_param    = parameter ).
  ENDMETHOD.


  METHOD row.
    DATA component TYPE abap_componentdescr.
    FIELD-SYMBOLS <value> TYPE any.
    result = zcl_tzm_json_node=>object( ).
    DATA(descr) = CAST cl_abap_structdescr( cl_abap_typedescr=>describe_by_data( data ) ).
    LOOP AT descr->get_components( ) INTO component.
      ASSIGN COMPONENT component-name OF STRUCTURE data TO <value>.
      IF sy-subrc = 0.
        " Key fields are padded with blanks to their length; the page shows them without.
        result->add( name = to_lower( component-name )
                     node = zcl_tzm_json_node=>string( replace( val   = zcl_tzm_probe=>to_text( <value> )
                                                                regex = ` +$`
                                                                with  = `` ) ) ).
      ENDIF.
    ENDLOOP.
  ENDMETHOD.


  METHOD rows.
    FIELD-SYMBOLS <line> TYPE any.
    result = zcl_tzm_json_node=>array( ).
    LOOP AT table ASSIGNING <line>.
      result->add( row( <line> ) ).
    ENDLOOP.
  ENDMETHOD.


  METHOD zif_tzm_system~zones.
    SELECT SINGLE tzone, zonerule, dstrule, flagactive FROM ttzz WHERE tzone = 'CET' INTO @DATA(ttzz).
    IF sy-subrc <> 0.
      RETURN.
    ENDIF.
    SELECT SINGLE zonerule, utcdiff, utcsign, flagactive FROM ttzr
      WHERE zonerule = @ttzz-zonerule INTO @DATA(ttzr).
    IF sy-subrc <> 0.
      CLEAR ttzr.
    ENDIF.
    SELECT dstrule, dstdiff, flagactive FROM ttzd
      WHERE dstrule = @ttzz-dstrule ORDER BY dstrule INTO TABLE @DATA(ttzd).
    IF sy-subrc <> 0.
      CLEAR ttzd.
    ENDIF.
    SELECT dstrule, yearact, datefrom, timefrom, dateto, timeto FROM ttzdf
      WHERE dstrule = @ttzz-dstrule AND yearact BETWEEN '1979' AND '2100'
      ORDER BY dstrule, yearact INTO TABLE @DATA(ttzdf).
    IF sy-subrc <> 0.
      CLEAR ttzdf.
    ENDIF.
    SELECT dstrule, yearfrom, monthfrom, weekdfrom, weekdcfrom, timefrom, monthto, weekdto, weekdcto, timeto
      FROM ttzdv WHERE dstrule = @ttzz-dstrule ORDER BY dstrule, yearfrom INTO TABLE @DATA(ttzdv).
    IF sy-subrc <> 0.
      CLEAR ttzdv.
    ENDIF.
    DATA(zone) = zcl_tzm_json_node=>object( ).
    zone->add( name = `ttzz`
               node = row( ttzz ) ).
    zone->add( name = `ttzr`
               node = row( ttzr ) ).
    zone->add( name = `ttzd`
               node = rows( ttzd ) ).
    zone->add( name = `ttzdf`
               node = rows( ttzdf ) ).
    zone->add( name = `ttzdv`
               node = rows( ttzdv ) ).
    result = zcl_tzm_json=>node( zcl_tzm_json_node=>object( )->add( name = `CET`
                                                                    node = zone ) ).
  ENDMETHOD.

ENDCLASS.
