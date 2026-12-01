INTERFACE zif_tzm_system PUBLIC.
  " What the runner needs to know about the system it runs on. Never a system id, client or host.
  TYPES:
    BEGIN OF ty_block,
      product      TYPE string,
      release      TYPE string,
      kernel       TYPE string,
      db           TYPE string,
      date         TYPE string,
      tzone_system TYPE string,
      user_tzone   TYPE string,
      dst_param    TYPE string,
    END OF ty_block.
  "! Whether this is an S/4 system (SAP_BASIS 751 or higher), else R/3.
  "! @parameter result | abap_true for S/4
  METHODS is_s4
    RETURNING
      VALUE(result) TYPE abap_bool.
  "! The system block of a part file.
  "! @parameter result | Product, release, kernel, database, date and time zone settings
  METHODS block
    RETURNING
      VALUE(result) TYPE ty_block.
  "! The zones object of part 1 as JSON text: the CET rows of the zone tables.
  "! @parameter result | JSON object
  METHODS zones
    RETURNING
      VALUE(result) TYPE string.
ENDINTERFACE.
