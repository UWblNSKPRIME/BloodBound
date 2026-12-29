/* Thin C ABI over the original Lua 5.3.6 (OpenStarbound source/extern/lua). */
#ifndef LUA53_SHIM_H
#define LUA53_SHIM_H

#include <stddef.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

typedef int64_t (*lua53_fn_i64)(int64_t a, int64_t b, int64_t c);

const char *lua53_version(void);
void *lua53_new_state(void);
void lua53_close_state(void *L);

int lua53_dostring(void *L, const char *code, size_t len, const char *chunk, char *err, size_t errcap);
int lua53_dofile(void *L, const char *path, char *err, size_t errcap);
int lua53_set_string(void *L, const char *name, const char *value, size_t len);
int lua53_set_i64(void *L, const char *name, int64_t value);
int64_t lua53_call_i64(void *L, const char *name, int64_t a, int64_t b, int64_t c, char *err, size_t errcap);
int lua53_register_i64(void *L, const char *name, lua53_fn_i64 fn, char *err, size_t errcap);

/* Patch coroutine driver. The script defines `_bb_co`, a suspended Lua coroutine.
   lua53_patch_start loads and runs the script (0 ok, 1 error with text in err).
   lua53_patch_step resumes `_bb_co`: kind 0 = first resume, 1 = answer string, 2 = host error string.
   Returns 0 finished (out = result), 1 yielded (op/arg), 2 Lua/host error (out = message), -1 no coroutine.
   `need` gets the byte size (with NUL) of the largest pending string.
   lua53_patch_fetch copies the pending op/arg/out as NUL-terminated text. */
int lua53_patch_start(void *L, const char *script, size_t len, const char *chunk, char *err, size_t errcap);
int lua53_patch_step(void *L, int kind, const char *answer, size_t answer_len, uint64_t *need);
int lua53_patch_fetch(void *L, char *op, size_t opcap, char *arg, size_t argcap, char *out, size_t outcap);

#ifdef __cplusplus
}
#endif

#endif
