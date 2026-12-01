CLASS zcl_tzm_json_node DEFINITION PUBLIC FINAL CREATE PRIVATE.
  PUBLIC SECTION.
    " One JSON value. ABAP structures cannot contain themselves, so nested JSON is a tree of
    " objects; ZCL_TZM_JSON=>node( ) writes it canonically.
    TYPES:
      BEGIN OF ty_child,
        name TYPE string,
        node TYPE REF TO zcl_tzm_json_node,
      END OF ty_child,
      ty_children TYPE STANDARD TABLE OF ty_child WITH EMPTY KEY,
      ty_kind     TYPE c LENGTH 1.
    CONSTANTS:
      BEGIN OF kinds,
        string TYPE ty_kind VALUE 's',
        int    TYPE ty_kind VALUE 'i',
        bool   TYPE ty_kind VALUE 'b',
        null   TYPE ty_kind VALUE 'n',
        array  TYPE ty_kind VALUE 'a',
        object TYPE ty_kind VALUE 'o',
      END OF kinds.

    "! A JSON string.
    "! @parameter value | Text, any characters
    "! @parameter result | New node
    CLASS-METHODS string
      IMPORTING
        value         TYPE string
      RETURNING
        VALUE(result) TYPE REF TO zcl_tzm_json_node.
    "! A JSON number; integers only, as the canonical form allows.
    "! @parameter value | Integer
    "! @parameter result | New node
    CLASS-METHODS int
      IMPORTING
        value         TYPE int8
      RETURNING
        VALUE(result) TYPE REF TO zcl_tzm_json_node.
    "! JSON true or false.
    "! @parameter value | abap_true or abap_false
    "! @parameter result | New node
    CLASS-METHODS bool
      IMPORTING
        value         TYPE abap_bool
      RETURNING
        VALUE(result) TYPE REF TO zcl_tzm_json_node.
    "! JSON null.
    "! @parameter result | New node
    CLASS-METHODS null
      RETURNING
        VALUE(result) TYPE REF TO zcl_tzm_json_node.
    "! An empty JSON array; fill it with add( ).
    "! @parameter result | New node
    CLASS-METHODS array
      RETURNING
        VALUE(result) TYPE REF TO zcl_tzm_json_node.
    "! An empty JSON object; fill it with add( ).
    "! @parameter result | New node
    CLASS-METHODS object
      RETURNING
        VALUE(result) TYPE REF TO zcl_tzm_json_node.
    "! Appends an element to an array or a member to an object.
    "! @parameter node | The element or member value
    "! @parameter name | Member name (objects only)
    "! @parameter result | This node, to chain further add( ) calls
    METHODS add
      IMPORTING
        node          TYPE REF TO zcl_tzm_json_node
        name          TYPE string OPTIONAL
      RETURNING
        VALUE(result) TYPE REF TO zcl_tzm_json_node.
    "! Kind of the value, one of kinds.
    "! @parameter result | Kind
    METHODS kind
      RETURNING
        VALUE(result) TYPE ty_kind.
    "! The value of a string, int or bool as JSON-ready text: the string itself (not yet escaped),
    "! the integer in decimal, true or false.
    "! @parameter result | Value text
    METHODS value
      RETURNING
        VALUE(result) TYPE string.
    "! Elements of an array or members of an object, in the order added.
    "! @parameter result | Children
    METHODS children
      RETURNING
        VALUE(result) TYPE ty_children.
    "! Use the factory methods; the class is CREATE PRIVATE.
    "! @parameter type | Kind
    "! @parameter text | Value text
    METHODS constructor
      IMPORTING
        type TYPE ty_kind
        text TYPE string OPTIONAL.
  PRIVATE SECTION.
    DATA type TYPE ty_kind.
    DATA text TYPE string.
    DATA members TYPE ty_children.
ENDCLASS.



CLASS zcl_tzm_json_node IMPLEMENTATION.
  METHOD constructor.
    me->type = type.
    me->text = text.
  ENDMETHOD.

  METHOD string.
    result = NEW #( type = kinds-string
                    text = value ).
  ENDMETHOD.

  METHOD int.
    result = NEW #( type = kinds-int
                    text = |{ value }| ).
  ENDMETHOD.

  METHOD bool.
    result = NEW #( type = kinds-bool
                    text = COND #( WHEN value = abap_true THEN `true` ELSE `false` ) ).
  ENDMETHOD.

  METHOD null.
    result = NEW #( type = kinds-null
                    text = `null` ).
  ENDMETHOD.

  METHOD array.
    result = NEW #( type = kinds-array ).
  ENDMETHOD.

  METHOD object.
    result = NEW #( type = kinds-object ).
  ENDMETHOD.

  METHOD add.
    APPEND VALUE #( name = name
                    node = node ) TO members.
    result = me.
  ENDMETHOD.

  METHOD kind.
    result = type.
  ENDMETHOD.

  METHOD value.
    result = text.
  ENDMETHOD.

  METHOD children.
    result = members.
  ENDMETHOD.
ENDCLASS.
