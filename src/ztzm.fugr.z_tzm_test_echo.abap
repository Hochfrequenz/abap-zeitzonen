FUNCTION z_tzm_test_echo.
*"----------------------------------------------------------------------
*"*"Local Interface:
*"  IMPORTING
*"     VALUE(IV_STRING) TYPE  STRING
*"     VALUE(IV_DATE) TYPE  D
*"     VALUE(IV_TIME) TYPE  T
*"     VALUE(IV_INT) TYPE  I
*"     VALUE(IV_ZONE) TYPE  TZNZONE
*"     VALUE(IV_STAMP) TYPE  TIMESTAMP
*"     VALUE(IV_ANY) TYPE  ANY
*"     VALUE(IV_C) TYPE  C
*"     VALUE(IV_N) TYPE  N
*"     VALUE(IV_OPT) TYPE  STRING OPTIONAL
*"     VALUE(IV_MODE) TYPE  STRING OPTIONAL
*"  EXPORTING
*"     REFERENCE(EV_STRING) TYPE  STRING
*"     REFERENCE(EV_DATE) TYPE  D
*"     REFERENCE(EV_TIME) TYPE  T
*"     REFERENCE(EV_INT) TYPE  I
*"     REFERENCE(EV_ZONE) TYPE  TZNZONE
*"     REFERENCE(EV_STAMP) TYPE  TIMESTAMP
*"     REFERENCE(EV_ANY_TEXT) TYPE  STRING
*"     REFERENCE(EV_C_TEXT) TYPE  STRING
*"     REFERENCE(EV_N_TEXT) TYPE  STRING
*"     REFERENCE(EV_OPT) TYPE  STRING
*"     REFERENCE(EV_UNTOUCHED) TYPE  STRING
*"     VALUE(EV_VALUE) TYPE  STRING
*"  CHANGING
*"     VALUE(CV_COUNT) TYPE  I
*"  EXCEPTIONS
*"      NOT_FOUND
*"      FAILED
*"----------------------------------------------------------------------

  " Test function module of the measurement package: echoes its inputs, raises on request.
  " Not part of the catalogue. iv_mode: EXCEPTION raises not_found, MESSAGE raises failed with a message,
  " KEEP returns without touching anything. The exporting parameters are passed by reference,
  " except ev_value (by value), which the module never sets.
  CASE iv_mode.
    WHEN `EXCEPTION`.
      RAISE not_found.
    WHEN `MESSAGE`.
      MESSAGE e001(00) WITH `echo` RAISING failed.
    WHEN `KEEP`.
      RETURN.
  ENDCASE.
  ev_string = iv_string.
  ev_date = iv_date.
  ev_time = iv_time.
  ev_int = iv_int.
  ev_zone = iv_zone.
  ev_stamp = iv_stamp.
  ev_any_text = iv_any.
  ev_c_text = iv_c.
  ev_n_text = iv_n.
  ev_opt = iv_opt.
  cv_count = cv_count + 1.
ENDFUNCTION.
