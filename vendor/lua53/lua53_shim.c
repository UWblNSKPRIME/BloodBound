#include "lua53_shim.h"

#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#include "lua.h"
#include "lauxlib.h"
#include "lualib.h"

static void copy_error(lua_State *L, char *err, size_t errcap) {
    if (!err || errcap == 0) return;
    size_t n = 0;
    const char *msg = lua_tolstring(L, -1, &n);
    if (!msg) {
        msg = luaL_typename(L, -1);
        n = strlen(msg);
    }
    if (n >= errcap) n = errcap - 1;
    memcpy(err, msg, n);
    err[n] = '\0';
}

const char *lua53_version(void) { return LUA_RELEASE; }

void *lua53_new_state(void) {
    lua_State *L = luaL_newstate();
    if (!L) return NULL;
    luaL_openlibs(L);
    return L;
}

void lua53_close_state(void *L) {
    if (L) lua_close((lua_State *)L);
}

int lua53_dostring(void *Lp, const char *code, size_t len, const char *chunk, char *err, size_t errcap) {
    lua_State *L = (lua_State *)Lp;
    if (err && errcap) err[0] = '\0';
    int status = luaL_loadbufferx(L, code, len, chunk ? chunk : "=chunk", NULL);
    if (status == LUA_OK) status = lua_pcall(L, 0, 0, 0);
    if (status != LUA_OK) {
        copy_error(L, err, errcap);
        lua_pop(L, 1);
        return 1;
    }
    return 0;
}

int lua53_dofile(void *Lp, const char *path, char *err, size_t errcap) {
    lua_State *L = (lua_State *)Lp;
    if (err && errcap) err[0] = '\0';
    int status = luaL_loadfilex(L, path, NULL);
    if (status == LUA_OK) status = lua_pcall(L, 0, 0, 0);
    if (status != LUA_OK) {
        copy_error(L, err, errcap);
        lua_pop(L, 1);
        return 1;
    }
    return 0;
}

int lua53_set_string(void *Lp, const char *name, const char *value, size_t len) {
    lua_State *L = (lua_State *)Lp;
    lua_pushlstring(L, value ? value : "", value ? len : 0);
    lua_setglobal(L, name);
    return 0;
}

int lua53_set_i64(void *Lp, const char *name, int64_t value) {
    lua_State *L = (lua_State *)Lp;
    lua_pushinteger(L, (lua_Integer)value);
    lua_setglobal(L, name);
    return 0;
}

static int trampoline_i64(lua_State *L) {
    lua53_fn_i64 fn = (lua53_fn_i64)lua_touserdata(L, lua_upvalueindex(1));
    lua_Integer a = 0, b = 0, c = 0;
    if (lua_gettop(L) >= 1) a = lua_tointegerx(L, 1, NULL);
    if (lua_gettop(L) >= 2) b = lua_tointegerx(L, 2, NULL);
    if (lua_gettop(L) >= 3) c = lua_tointegerx(L, 3, NULL);
    int64_t r = fn((int64_t)a, (int64_t)b, (int64_t)c);
    lua_pushinteger(L, (lua_Integer)r);
    return 1;
}

int lua53_register_i64(void *Lp, const char *name, lua53_fn_i64 fn, char *err, size_t errcap) {
    lua_State *L = (lua_State *)Lp;
    if (err && errcap) err[0] = '\0';
    lua_pushlightuserdata(L, (void *)fn);
    lua_pushcclosure(L, trampoline_i64, 1);
    lua_setglobal(L, name);
    return 0;
}

int64_t lua53_call_i64(void *Lp, const char *name, int64_t a, int64_t b, int64_t c, char *err, size_t errcap) {
    lua_State *L = (lua_State *)Lp;
    if (err && errcap) err[0] = '\0';
    lua_getglobal(L, name);
    if (!lua_isfunction(L, -1)) {
        if (err && errcap) snprintf(err, errcap, "global '%s' is not a function", name);
        lua_pop(L, 1);
        return 0;
    }
    lua_pushinteger(L, (lua_Integer)a);
    lua_pushinteger(L, (lua_Integer)b);
    lua_pushinteger(L, (lua_Integer)c);
    int status = lua_pcall(L, 3, 1, 0);
    if (status != LUA_OK) {
        copy_error(L, err, errcap);
        lua_pop(L, 1);
        return 0;
    }
    int64_t out = 0;
    if (lua_isinteger(L, -1)) out = (int64_t)lua_tointeger(L, -1);
    lua_pop(L, 1);
    return out;
}

/* Pending strings for the coroutine driver. One active patch per process; the
   buffers are replaced on every step. */
static char *g_op = NULL;
static char *g_arg = NULL;
static char *g_out = NULL;
static size_t g_oplen = 0, g_arglen = 0, g_outlen = 0;
static int g_ref = LUA_NOREF;

static void clear_pending(void) {
    free(g_op); free(g_arg); free(g_out);
    g_op = g_arg = g_out = NULL;
    g_oplen = g_arglen = g_outlen = 0;
}

static void set_pending(char **dst, size_t *dstlen, const char *src, size_t n) {
    free(*dst);
    *dst = (char *)malloc(n + 1);
    if (*dst) {
        if (n) memcpy(*dst, src, n);
        (*dst)[n] = '\0';
    }
    *dstlen = n;
}

int lua53_patch_start(void *Lp, const char *script, size_t len, const char *chunk, char *err, size_t errcap) {
    lua_State *L = (lua_State *)Lp;
    if (err && errcap) err[0] = '\0';
    clear_pending();
    if (g_ref != LUA_NOREF) {
        luaL_unref(L, LUA_REGISTRYINDEX, g_ref);
        g_ref = LUA_NOREF;
    }
    int status = luaL_loadbufferx(L, script, len, chunk ? chunk : "=patch", NULL);
    if (status == LUA_OK) status = lua_pcall(L, 0, 0, 0);
    if (status != LUA_OK) {
        copy_error(L, err, errcap);
        lua_pop(L, 1);
        return 1;
    }
    lua_getglobal(L, "_bb_co");
    if (!lua_isthread(L, -1)) {
        if (err && errcap) snprintf(err, errcap, "script did not define coroutine _bb_co");
        lua_pop(L, 1);
        return 1;
    }
    g_ref = luaL_ref(L, LUA_REGISTRYINDEX);
    return 0;
}

int lua53_patch_step(void *Lp, int kind, const char *answer, size_t answer_len, uint64_t *need) {
    lua_State *L = (lua_State *)Lp;
    if (need) *need = 0;
    if (g_ref == LUA_NOREF) return -1;
    clear_pending();
    lua_rawgeti(L, LUA_REGISTRYINDEX, g_ref);
    lua_State *co = lua_tothread(L, -1);
    if (!co) {
        lua_pop(L, 1);
        return -1;
    }
    int nargs = 0;
    if (kind == 1 || kind == 2) {
        lua_pushboolean(co, kind == 1 ? 1 : 0);
        lua_pushlstring(co, answer ? answer : "", answer ? answer_len : 0);
        nargs = 2;
    }
    int status = lua_resume(co, NULL, nargs);
    if (status == LUA_YIELD) {
        int n = lua_gettop(co);
        if (n >= 1) {
            size_t len = 0;
            const char *s = lua_tolstring(co, 1, &len);
            if (s) set_pending(&g_op, &g_oplen, s, len);
        }
        if (n >= 2) {
            size_t len = 0;
            const char *s = lua_tolstring(co, 2, &len);
            if (s) set_pending(&g_arg, &g_arglen, s, len);
        }
        lua_settop(co, 0);
        lua_pop(L, 1);
        if (need) {
            size_t m = g_oplen > g_arglen ? g_oplen : g_arglen;
            *need = (uint64_t)(m + 1);
        }
        return 1;
    }
    if (status == LUA_OK) {
        size_t len = 0;
        const char *s = lua_tolstring(co, -1, &len);
        if (!s) {
            s = "null";
            len = 4;
        }
        set_pending(&g_out, &g_outlen, s, len);
        lua_settop(co, 0);
        lua_pop(L, 1);
        luaL_unref(L, LUA_REGISTRYINDEX, g_ref);
        g_ref = LUA_NOREF;
        if (need) *need = (uint64_t)(g_outlen + 1);
        return 0;
    }
    size_t len = 0;
    const char *msg = lua_tolstring(co, -1, &len);
    if (!msg) {
        msg = "lua error";
        len = strlen(msg);
    }
    set_pending(&g_out, &g_outlen, msg, len);
    lua_settop(co, 0);
    lua_pop(L, 1);
    luaL_unref(L, LUA_REGISTRYINDEX, g_ref);
    g_ref = LUA_NOREF;
    if (need) *need = (uint64_t)(g_outlen + 1);
    return 2;
}

int lua53_patch_fetch(void *L, char *op, size_t opcap, char *arg, size_t argcap, char *out, size_t outcap) {
    (void)L;
    if (op && opcap) {
        size_t n = g_oplen < opcap - 1 ? g_oplen : opcap - 1;
        if (g_op && n) memcpy(op, g_op, n);
        op[n] = '\0';
    }
    if (arg && argcap) {
        size_t n = g_arglen < argcap - 1 ? g_arglen : argcap - 1;
        if (g_arg && n) memcpy(arg, g_arg, n);
        arg[n] = '\0';
    }
    if (out && outcap) {
        size_t n = g_outlen < outcap - 1 ? g_outlen : outcap - 1;
        if (g_out && n) memcpy(out, g_out, n);
        out[n] = '\0';
    }
    return 0;
}
