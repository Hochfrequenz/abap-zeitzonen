" The examples of tools/test/abap-inputs.test.mjs (applies). The catalogue test class
" additionally pins check against applies() for every API of the catalogue.
CLASS ltcl_applies DEFINITION FINAL FOR TESTING RISK LEVEL HARMLESS DURATION SHORT.
  PRIVATE SECTION.
    METHODS local_needs_local_input FOR TESTING.
    METHODS utc_needs_utc_input FOR TESTING.
    METHODS query_only_for_its_query FOR TESTING.
    METHODS query_variant_needs_query FOR TESTING.
    METHODS cases_limit_the_api FOR TESTING.
    METHODS required_dst_is_a_need FOR TESTING.
    METHODS variant
      IMPORTING
        of_case       TYPE string
        named         TYPE string
      RETURNING
        VALUE(result) TYPE zcl_tzm_cases=>ty_variant.
ENDCLASS.



CLASS ltcl_applies IMPLEMENTATION.
  METHOD local_needs_local_input.
    cl_abap_unit_assert=>assert_false( zcl_tzm_applies=>check(
      api     = VALUE #( id = `l2u` needs = VALUE #( ( `local_date` ) ( `local_time` ) ) )
      variant = variant( of_case = `historisch` named = `1985-sommer` ) ) ).
    cl_abap_unit_assert=>assert_true( zcl_tzm_applies=>check(
      api     = VALUE #( id = `l2u` needs = VALUE #( ( `local_date` ) ( `local_time` ) ) )
      variant = variant( of_case = `winter` named = `zeitpunkt` ) ) ).
  ENDMETHOD.

  METHOD utc_needs_utc_input.
    cl_abap_unit_assert=>assert_true( zcl_tzm_applies=>check(
      api     = VALUE #( id = `u2l` needs = VALUE #( ( `utc_timestamp` ) ) )
      variant = variant( of_case = `winter` named = `zeitpunkt` ) ) ).
    cl_abap_unit_assert=>assert_false( zcl_tzm_applies=>check(
      api     = VALUE #( id = `u2l` needs = VALUE #( ( `utc_timestamp` ) ) )
      variant = variant( of_case = `he-doppelt-1` named = `ohne-offset` ) ) ).
  ENDMETHOD.

  METHOD query_only_for_its_query.
    cl_abap_unit_assert=>assert_true( zcl_tzm_applies=>check(
      api     = VALUE #( id = `q` query = `now` )
      variant = variant( of_case = `umgebung-jetzt` named = `jetzt` ) ) ).
    cl_abap_unit_assert=>assert_false( zcl_tzm_applies=>check(
      api     = VALUE #( id = `q` query = `now` )
      variant = variant( of_case = `umgebung-systemzone` named = `systemzone` ) ) ).
    cl_abap_unit_assert=>assert_false( zcl_tzm_applies=>check(
      api     = VALUE #( id = `q` query = `now` )
      variant = variant( of_case = `winter` named = `zeitpunkt` ) ) ).
  ENDMETHOD.

  METHOD query_variant_needs_query.
    cl_abap_unit_assert=>assert_false( zcl_tzm_applies=>check(
      api     = VALUE #( id = `tz` cases = VALUE #( ( `umgebung-jetzt` ) ( `zone` ) ) )
      variant = variant( of_case = `umgebung-jetzt` named = `jetzt` ) ) ).
  ENDMETHOD.

  METHOD cases_limit_the_api.
    cl_abap_unit_assert=>assert_true( zcl_tzm_applies=>check(
      api     = VALUE #( id = `c` cases = VALUE #( ( `zone` ) ) )
      variant = variant( of_case = `zone` named = `klein` ) ) ).
    cl_abap_unit_assert=>assert_false( zcl_tzm_applies=>check(
      api     = VALUE #( id = `c` cases = VALUE #( ( `zone` ) ) )
      variant = variant( of_case = `winter` named = `zeitpunkt` ) ) ).
  ENDMETHOD.

  METHOD required_dst_is_a_need.
    cl_abap_unit_assert=>assert_true( zcl_tzm_applies=>check(
      api     = VALUE #( id = `r` needs = VALUE #( ( `local_date` ) ( `local_time` ) ( `dst` ) ) )
      variant = variant( of_case = `daylight` named = `doppelt-x` ) ) ).
    cl_abap_unit_assert=>assert_false( zcl_tzm_applies=>check(
      api     = VALUE #( id = `r` needs = VALUE #( ( `local_date` ) ( `local_time` ) ( `dst` ) ) )
      variant = variant( of_case = `he-doppelt-1` named = `ohne-offset` ) ) ).
  ENDMETHOD.

  METHOD variant.
    result = REDUCE #( INIT found = VALUE zcl_tzm_cases=>ty_variant( )
                       FOR row IN zcl_tzm_cases=>all( ) WHERE ( case_id = of_case AND variant_id = named )
                       NEXT found = row ).
    cl_abap_unit_assert=>assert_not_initial( result ).
  ENDMETHOD.
ENDCLASS.
