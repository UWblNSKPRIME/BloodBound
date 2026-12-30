// C++ oracle for verify-bloodbound contract checks.
// Includes the read-only original header (OpenStarbound/source/core/StarMathCommon.hpp)
// and prints tab-separated vectors: fn <TAB> arg... <TAB> result.
#include "StarMathCommon.hpp"
#include <cstdio>
#include <cstring>

static void print_i64(const char* fn, long long a, long long b, long long r) {
  printf("i64\t%s\t%lld\t%lld\t%lld\n", fn, a, b, r);
}
static void print_i64_3(const char* fn, long long a, long long b, long long c, long long r) {
  printf("i64\t%s\t%lld\t%lld\t%lld\t%lld\n", fn, a, b, c, r);
}
static void print_f64(const char* fn, double a, double b, double r) {
  printf("f64\t%s\t%.17g\t%.17g\t%.17g\n", fn, a, b, r);
}
static void print_f64_1(const char* fn, double a, double r) {
  printf("f64\t%s\t%.17g\t%.17g\n", fn, a, r);
}
static void print_f64_3(const char* fn, double a, double b, double c, double r) {
  printf("f64\t%s\t%.17g\t%.17g\t%.17g\t%.17g\n", fn, a, b, c, r);
}

int main() {
  print_i64("pmod_i64", -1, 10, Star::pmod<long long>(-1, 10));
  print_i64("pmod_i64", -11, 10, Star::pmod<long long>(-11, 10));
  print_i64("pmod_i64", 13, 10, Star::pmod<long long>(13, 10));
  print_i64("pmod_i64", 0, 10, Star::pmod<long long>(0, 10));
  print_f64("pfmod_f64", -1.0, 10.0, Star::pfmod(-1.0, 10.0));
  print_f64("pfmod_f64", -21.5, 10.0, Star::pfmod(-21.5, 10.0));
  print_f64("pfmod_f64", 7.0, 0.0, Star::pfmod(7.0, 0.0));
  print_i64_3("wrap_diff_i64", 9, 1, 10, Star::wrapDiff<long long>(9, 1, 10));
  print_i64_3("wrap_diff_i64", 1, 9, 10, Star::wrapDiff<long long>(1, 9, 10));
  print_i64_3("wrap_diff_i64", 10, 111, 100, Star::wrapDiff<long long>(10, 111, 100));
  print_i64_3("wrap_diff_i64", 0, 5, 10, Star::wrapDiff<long long>(0, 5, 10));
  print_i64_3("wrap_diff_i64", 5, 0, 10, Star::wrapDiff<long long>(5, 0, 10));
  print_f64_3("wrap_diff_f64", 9.0, 1.0, 10.0, Star::wrapDiffF<double>(9.0, 1.0, 10.0));
  print_f64_3("wrap_diff_f64", 0.0, 0.75, 1.0, Star::wrapDiffF<double>(0.0, 0.75, 1.0));
  print_f64("clamp_magnitude_f64", 5.0, 3.0, Star::clampMagnitude<double>(5.0, 3.0));
  print_f64("clamp_magnitude_f64", -5.0, 3.0, Star::clampMagnitude<double>(-5.0, 3.0));
  print_f64("clamp_magnitude_f64", 2.0, 3.0, Star::clampMagnitude<double>(2.0, 3.0));
  print_f64_1("constrain_angle_f64", 3.14159265358979323846, Star::constrainAngle<double>(3.14159265358979323846));
  print_f64_1("constrain_angle_f64", -3.14159265358979323846, Star::constrainAngle<double>(-3.14159265358979323846));
  print_f64_1("constrain_angle_f64", 0.0, Star::constrainAngle<double>(0.0));
  print_f64_1("constrain_angle_f64", 100.0, Star::constrainAngle<double>(100.0));
  print_f64_3("approach_f64", 10.0, 0.0, 3.0, Star::approach<double>(10.0, 0.0, 3.0));
  print_f64_3("approach_f64", 0.0, 10.0, 3.0, Star::approach<double>(0.0, 10.0, 3.0));
  print_f64_3("approach_f64", 5.0, 5.0, 3.0, Star::approach<double>(5.0, 5.0, 3.0));
  return 0;
}
