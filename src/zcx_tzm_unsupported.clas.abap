CLASS zcx_tzm_unsupported DEFINITION PUBLIC INHERITING FROM cx_static_check FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    " The generic adapters raise this for an interface they cannot call: a typing without a
    " substitute type, a structured output, a parameter that is not in the signature.
    "! Why the interface is not supported, for the person reading the probe run.
    DATA reason TYPE string READ-ONLY.
    "! @parameter textid | Text id
    "! @parameter previous | Previous exception
    "! @parameter reason | Why the interface is not supported
    METHODS constructor
      IMPORTING
        textid   LIKE textid OPTIONAL
        previous LIKE previous OPTIONAL
        reason   TYPE string OPTIONAL.
ENDCLASS.



CLASS zcx_tzm_unsupported IMPLEMENTATION.

  METHOD constructor ##ADT_SUPPRESS_GENERATION.
    super->constructor( textid   = textid
                        previous = previous ).
    me->reason = reason.
  ENDMETHOD.

ENDCLASS.
