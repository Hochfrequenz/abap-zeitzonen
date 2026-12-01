CLASS zcl_tzm_amdp DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    " The HANA SQL functions UTCTOLOCAL and LOCALTOUTC, once with the time zone data set 'sap'
    " (the time zone tables of the system) and once with 'platform' (the HANA installation).
    " Time stamps go in and out as text YYYYMMDDHHMMSS.
    INTERFACES if_amdp_marker_hdb.
    "! UTCTOLOCAL with the data set sap.
    "! @parameter utc | UTC time stamp as text
    "! @parameter zone | Time zone
    "! @parameter local | Local time stamp as text
    CLASS-METHODS utc_to_local_sap
      IMPORTING
        VALUE(utc)   TYPE char14
        VALUE(zone)  TYPE char6
      EXPORTING
        VALUE(local) TYPE char14.
    "! UTCTOLOCAL with the data set platform.
    "! @parameter utc | UTC time stamp as text
    "! @parameter zone | Time zone
    "! @parameter local | Local time stamp as text
    CLASS-METHODS utc_to_local_platform
      IMPORTING
        VALUE(utc)   TYPE char14
        VALUE(zone)  TYPE char6
      EXPORTING
        VALUE(local) TYPE char14.
    "! LOCALTOUTC with the data set sap.
    "! @parameter local | Local time stamp as text
    "! @parameter zone | Time zone
    "! @parameter utc | UTC time stamp as text
    CLASS-METHODS local_to_utc_sap
      IMPORTING
        VALUE(local) TYPE char14
        VALUE(zone)  TYPE char6
      EXPORTING
        VALUE(utc)   TYPE char14.
    "! LOCALTOUTC with the data set platform.
    "! @parameter local | Local time stamp as text
    "! @parameter zone | Time zone
    "! @parameter utc | UTC time stamp as text
    CLASS-METHODS local_to_utc_platform
      IMPORTING
        VALUE(local) TYPE char14
        VALUE(zone)  TYPE char6
      EXPORTING
        VALUE(utc)   TYPE char14.
ENDCLASS.



CLASS zcl_tzm_amdp IMPLEMENTATION.

  METHOD utc_to_local_sap BY DATABASE PROCEDURE FOR HDB LANGUAGE SQLSCRIPT OPTIONS READ-ONLY.
    select to_varchar(utctolocal(to_timestamp(:utc, 'YYYYMMDDHH24MISS'), :zone, 'sap'), 'YYYYMMDDHH24MISS')
      into local from dummy;
  ENDMETHOD.


  METHOD utc_to_local_platform BY DATABASE PROCEDURE FOR HDB LANGUAGE SQLSCRIPT OPTIONS READ-ONLY.
    select to_varchar(utctolocal(to_timestamp(:utc, 'YYYYMMDDHH24MISS'), :zone, 'platform'), 'YYYYMMDDHH24MISS')
      into local from dummy;
  ENDMETHOD.


  METHOD local_to_utc_sap BY DATABASE PROCEDURE FOR HDB LANGUAGE SQLSCRIPT OPTIONS READ-ONLY.
    select to_varchar(localtoutc(to_timestamp(:local, 'YYYYMMDDHH24MISS'), :zone, 'sap'), 'YYYYMMDDHH24MISS')
      into utc from dummy;
  ENDMETHOD.


  METHOD local_to_utc_platform BY DATABASE PROCEDURE FOR HDB LANGUAGE SQLSCRIPT OPTIONS READ-ONLY.
    select to_varchar(localtoutc(to_timestamp(:local, 'YYYYMMDDHH24MISS'), :zone, 'platform'), 'YYYYMMDDHH24MISS')
      into utc from dummy;
  ENDMETHOD.

ENDCLASS.
