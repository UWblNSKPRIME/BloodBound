// P1a-2 C ABI shim: dynamic SDL3.dll loader (LoadLibraryExW + GetProcAddress) and the
// Win32/WGL fallback adapter. Loader policy (search order, diagnostics, GL version probe)
// stays in blood; this file only performs the OS calls and exposes sdl3_* / p1a2_* symbols.
// Originals: application/StarMainApplication_sdl.cpp:440-605 (SDL startup), 640-664, 783-797
// (shutdown); wiki/m23g-window-gpu-backend.md (exe dir -> PATH -> Steam dir, Win32/WGL fallback).

#if defined(_WIN32)

#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <stdarg.h>
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>

#define P1A2_TXT 1024

static char g_open_error[P1A2_TXT];
static char g_missing[4096];
static char g_loaded_path[P1A2_TXT];
static char g_sdl_error[P1A2_TXT];
static char g_driver[128];
static char g_exe_dir[P1A2_TXT];
static char g_wgl_error[P1A2_TXT];

static void p1a2_settext(char *dst, size_t cap, const char *fmt, ...) {
    va_list ap;
    va_start(ap, fmt);
    vsnprintf(dst, cap, fmt, ap);
    va_end(ap);
    dst[cap - 1] = 0;
}

static bool p1a2_wide_from_utf8(const char *s, wchar_t *out, int cap) {
    int n = MultiByteToWideChar(CP_UTF8, 0, s, -1, out, cap);
    if (n <= 0) {
        out[0] = 0;
        return false;
    }
    return true;
}

static void p1a2_utf8_from_wide(const wchar_t *w, char *out, int cap) {
    int n = WideCharToMultiByte(CP_UTF8, 0, w, -1, out, cap, NULL, NULL);
    if (n <= 0) out[0] = 0;
    out[cap - 1] = 0;
}

// ---------------- SDL3 dynamic function table ----------------

typedef bool(__cdecl *P1a2SdlInit)(unsigned int);
typedef void(__cdecl *P1a2SdlQuit)(void);
typedef const char *(__cdecl *P1a2SdlGetError)(void);
typedef const char *(__cdecl *P1a2SdlVideoDriver)(void);
typedef void *(__cdecl *P1a2SdlCreateWindow)(const char *, int, int, unsigned long long);
typedef void(__cdecl *P1a2SdlDestroyWindow)(void *);
typedef bool(__cdecl *P1a2SdlGlSetAttribute)(int, int);
typedef void *(__cdecl *P1a2SdlGlCreateContext)(void *);
typedef bool(__cdecl *P1a2SdlGlMakeCurrent)(void *, void *);
typedef bool(__cdecl *P1a2SdlGlSetSwapInterval)(int);
typedef bool(__cdecl *P1a2SdlGlSwapWindow)(void *);
typedef bool(__cdecl *P1a2SdlGlDestroyContext)(void *);

static P1a2SdlInit g_init;
static P1a2SdlQuit g_quit;
static P1a2SdlGetError g_get_error;
static P1a2SdlVideoDriver g_video_driver;
static P1a2SdlCreateWindow g_create_window;
static P1a2SdlDestroyWindow g_destroy_window;
static P1a2SdlGlSetAttribute g_gl_set_attribute;
static P1a2SdlGlCreateContext g_gl_create_context;
static P1a2SdlGlMakeCurrent g_gl_make_current;
static P1a2SdlGlSetSwapInterval g_gl_set_swap_interval;
static P1a2SdlGlSwapWindow g_gl_swap_window;
static P1a2SdlGlDestroyContext g_gl_destroy_context;

static void p1a2_sdl_clear_table(void) {
    g_init = NULL;
    g_quit = NULL;
    g_get_error = NULL;
    g_video_driver = NULL;
    g_create_window = NULL;
    g_destroy_window = NULL;
    g_gl_set_attribute = NULL;
    g_gl_create_context = NULL;
    g_gl_make_current = NULL;
    g_gl_set_swap_interval = NULL;
    g_gl_swap_window = NULL;
    g_gl_destroy_context = NULL;
}

static void p1a2_capture_sdl_error(void) {
    if (g_get_error) {
        const char *e = g_get_error();
        p1a2_settext(g_sdl_error, sizeof(g_sdl_error), "%s", e ? e : "(no SDL_GetError)");
    } else {
        p1a2_settext(g_sdl_error, sizeof(g_sdl_error), "(SDL_GetError unresolved)");
    }
}

uint64_t sdl3_exe_dir(void) {
    wchar_t wbuf[P1A2_TXT];
    DWORD n = GetModuleFileNameW(NULL, wbuf, (DWORD)(sizeof(wbuf) / sizeof(wbuf[0])));
    if (n == 0 || n >= P1A2_TXT) {
        g_exe_dir[0] = 0;
        return (uint64_t)(uintptr_t)g_exe_dir;
    }
    wbuf[n] = 0;
    for (DWORD i = n; i > 0; --i) {
        if (wbuf[i - 1] == L'\\' || wbuf[i - 1] == L'/') {
            wbuf[i - 1] = 0;
            break;
        }
    }
    p1a2_utf8_from_wide(wbuf, g_exe_dir, (int)sizeof(g_exe_dir));
    return (uint64_t)(uintptr_t)g_exe_dir;
}

uint64_t sdl3_open(const char *path) {
    g_open_error[0] = 0;
    if (!path || !path[0]) {
        p1a2_settext(g_open_error, sizeof(g_open_error), "empty candidate path");
        return 0ULL;
    }
    wchar_t wpath[P1A2_TXT];
    if (!p1a2_wide_from_utf8(path, wpath, (int)(sizeof(wpath) / sizeof(wpath[0])))) {
        p1a2_settext(g_open_error, sizeof(g_open_error), "GetLastError=%lu (path not UTF-8)", (unsigned long)GetLastError());
        return 0ULL;
    }
    DWORD flags = (strchr(path, '\\') || strchr(path, '/')) ? LOAD_WITH_ALTERED_SEARCH_PATH : 0u;
    SetLastError(0);
    HMODULE mod = LoadLibraryExW(wpath, NULL, flags);
    if (!mod) {
        p1a2_settext(g_open_error, sizeof(g_open_error), "GetLastError=%lu", (unsigned long)GetLastError());
        return 0ULL;
    }
    p1a2_sdl_clear_table();
    wchar_t wgot[P1A2_TXT];
    DWORD n = GetModuleFileNameW(mod, wgot, (DWORD)(sizeof(wgot) / sizeof(wgot[0])));
    if (n == 0 || n >= P1A2_TXT) {
        g_loaded_path[0] = 0;
    } else {
        wgot[n] = 0;
        p1a2_utf8_from_wide(wgot, g_loaded_path, (int)sizeof(g_loaded_path));
    }
    return (uint64_t)(uintptr_t)mod;
}

void sdl3_close(uint64_t handle) {
    p1a2_sdl_clear_table();
    if (handle != 0ULL) {
        FreeLibrary((HMODULE)(uintptr_t)handle);
    }
}

static int p1a2_take(void **slot, HMODULE mod, const char *name, char *miss, size_t cap, int *count) {
    void *p = (void *)GetProcAddress(mod, name);
    *slot = p;
    if (!p) {
        size_t cur = strlen(miss);
        snprintf(miss + cur, cap - cur, "%s%s", (*count) > 0 ? "," : "", name);
        *count += 1;
    }
    return p != NULL;
}

int32_t sdl3_resolve(uint64_t handle) {
    g_missing[0] = 0;
    if (handle == 0ULL) {
        p1a2_settext(g_missing, sizeof(g_missing), "no library handle");
        return -1;
    }
    HMODULE mod = (HMODULE)(uintptr_t)handle;
    int count = 0;
    p1a2_take((void **)&g_init, mod, "SDL_Init", g_missing, sizeof(g_missing), &count);
    p1a2_take((void **)&g_quit, mod, "SDL_Quit", g_missing, sizeof(g_missing), &count);
    p1a2_take((void **)&g_get_error, mod, "SDL_GetError", g_missing, sizeof(g_missing), &count);
    p1a2_take((void **)&g_video_driver, mod, "SDL_GetCurrentVideoDriver", g_missing, sizeof(g_missing), &count);
    p1a2_take((void **)&g_create_window, mod, "SDL_CreateWindow", g_missing, sizeof(g_missing), &count);
    p1a2_take((void **)&g_destroy_window, mod, "SDL_DestroyWindow", g_missing, sizeof(g_missing), &count);
    p1a2_take((void **)&g_gl_set_attribute, mod, "SDL_GL_SetAttribute", g_missing, sizeof(g_missing), &count);
    p1a2_take((void **)&g_gl_create_context, mod, "SDL_GL_CreateContext", g_missing, sizeof(g_missing), &count);
    p1a2_take((void **)&g_gl_make_current, mod, "SDL_GL_MakeCurrent", g_missing, sizeof(g_missing), &count);
    p1a2_take((void **)&g_gl_set_swap_interval, mod, "SDL_GL_SetSwapInterval", g_missing, sizeof(g_missing), &count);
    p1a2_take((void **)&g_gl_swap_window, mod, "SDL_GL_SwapWindow", g_missing, sizeof(g_missing), &count);
    p1a2_take((void **)&g_gl_destroy_context, mod, "SDL_GL_DestroyContext", g_missing, sizeof(g_missing), &count);
    return count;
}

const char *sdl3_missing(void) { return g_missing; }
const char *sdl3_loaded_path(void) { return g_loaded_path; }
const char *sdl3_open_error(void) { return g_open_error; }
const char *sdl3_get_error(void) { return g_sdl_error; }
const char *sdl3_video_driver(void) { return g_driver; }

int32_t sdl3_env_equals(const char *name, const char *value) {
    if (!name || !value) return 0;
    char buf[512];
    DWORD n = GetEnvironmentVariableA(name, buf, (DWORD)sizeof(buf));
    if (n == 0 || n >= (DWORD)sizeof(buf)) return 0;
    return _stricmp(buf, value) == 0 ? 1 : 0;
}

int32_t sdl3_init_video(void) {
    g_driver[0] = 0;
    g_sdl_error[0] = 0;
    if (!g_init) {
        p1a2_settext(g_sdl_error, sizeof(g_sdl_error), "SDL_Init unresolved");
        return 0;
    }
    if (!g_init(0x00000020u)) {
        p1a2_capture_sdl_error();
        return 0;
    }
    if (g_video_driver) {
        const char *d = g_video_driver();
        p1a2_settext(g_driver, sizeof(g_driver), "%s", d ? d : "");
    }
    return 1;
}

void sdl3_quit(void) {
    g_driver[0] = 0;
    if (g_quit) g_quit();
}

uint64_t sdl3_create_window(const char *title, int32_t w, int32_t h, uint64_t flags) {
    g_sdl_error[0] = 0;
    if (!g_create_window) {
        p1a2_settext(g_sdl_error, sizeof(g_sdl_error), "SDL_CreateWindow unresolved");
        return 0ULL;
    }
    void *win = g_create_window(title ? title : "Starbound", (int)w, (int)h, (unsigned long long)flags);
    if (!win) p1a2_capture_sdl_error();
    return (uint64_t)(uintptr_t)win;
}

void sdl3_destroy_window(uint64_t win) {
    if (g_destroy_window && win != 0ULL) g_destroy_window((void *)(uintptr_t)win);
}

int32_t sdl3_gl_set_attribute(int32_t attr, int32_t value) {
    if (!g_gl_set_attribute) return 0;
    return g_gl_set_attribute((int)attr, (int)value) ? 1 : 0;
}

uint64_t sdl3_gl_create_context(uint64_t win) {
    g_sdl_error[0] = 0;
    if (!g_gl_create_context || win == 0ULL) {
        p1a2_settext(g_sdl_error, sizeof(g_sdl_error), "SDL_GL_CreateContext unresolved");
        return 0ULL;
    }
    void *ctx = g_gl_create_context((void *)(uintptr_t)win);
    if (!ctx) p1a2_capture_sdl_error();
    return (uint64_t)(uintptr_t)ctx;
}

int32_t sdl3_gl_make_current(uint64_t win, uint64_t ctx) {
    if (!g_gl_make_current) return 0;
    return g_gl_make_current((void *)(uintptr_t)win, (void *)(uintptr_t)ctx) ? 1 : 0;
}

int32_t sdl3_gl_set_swap_interval(int32_t interval) {
    if (!g_gl_set_swap_interval) return 0;
    return g_gl_set_swap_interval((int)interval) ? 1 : 0;
}

int32_t sdl3_gl_swap_window(uint64_t win) {
    g_sdl_error[0] = 0;
    if (!g_gl_swap_window || win == 0ULL) {
        p1a2_settext(g_sdl_error, sizeof(g_sdl_error), "SDL_GL_SwapWindow unresolved");
        return 0;
    }
    int ok = g_gl_swap_window((void *)(uintptr_t)win) ? 1 : 0;
    if (!ok) p1a2_capture_sdl_error();
    return ok;
}

void sdl3_gl_destroy_context(uint64_t ctx) {
    if (g_gl_destroy_context && ctx != 0ULL) g_gl_destroy_context((void *)(uintptr_t)ctx);
}

// ---------------- Win32/WGL fallback adapter ----------------

static HWND g_wgl_hwnd;
static HDC g_wgl_dc;
static HGLRC g_wgl_ctx;
static HINSTANCE g_wgl_inst;
static int g_wgl_major;
static int g_wgl_minor;

typedef HGLRC(WINAPI *P1a2WglCreateContextAttribs)(HDC, HGLRC, const int *);

#define P1A2_WGL_CONTEXT_MAJOR_VERSION_ARB 0x2091
#define P1A2_WGL_CONTEXT_MINOR_VERSION_ARB 0x2092
#define P1A2_WGL_CONTEXT_FLAGS_ARB 0x2094
#define P1A2_WGL_CONTEXT_PROFILE_MASK_ARB 0x9126
#define P1A2_WGL_CONTEXT_CORE_PROFILE_BIT_ARB 0x00000001
#define P1A2_WGL_CONTEXT_FORWARD_COMPATIBLE_BIT_ARB 0x00000002

int32_t p1a2_wgl_open(const char *title, int32_t w, int32_t h) {
    g_wgl_error[0] = 0;
    g_wgl_major = -1;
    g_wgl_minor = -1;
    g_wgl_inst = GetModuleHandleW(NULL);
    WNDCLASSW wc;
    memset(&wc, 0, sizeof(wc));
    wc.style = CS_OWNDC;
    wc.lpfnWndProc = DefWindowProcW;
    wc.hInstance = g_wgl_inst;
    wc.lpszClassName = L"BloodBoundWin32Wgl";
    if (!RegisterClassW(&wc) && GetLastError() != ERROR_CLASS_ALREADY_EXISTS) {
        p1a2_settext(g_wgl_error, sizeof(g_wgl_error), "RegisterClassW failed GetLastError=%lu", (unsigned long)GetLastError());
        return 2;
    }
    wchar_t wtitle[256];
    if (!p1a2_wide_from_utf8(title ? title : "Starbound", wtitle, 256)) wtitle[0] = 0;
    g_wgl_hwnd = CreateWindowExW(0, wc.lpszClassName, wtitle, WS_OVERLAPPEDWINDOW, CW_USEDEFAULT, CW_USEDEFAULT,
                                 (int)(w > 0 ? w : 800), (int)(h > 0 ? h : 600), NULL, NULL, g_wgl_inst, NULL);
    if (!g_wgl_hwnd) {
        p1a2_settext(g_wgl_error, sizeof(g_wgl_error), "CreateWindowExW failed GetLastError=%lu", (unsigned long)GetLastError());
        return 3;
    }
    ShowWindow(g_wgl_hwnd, SW_SHOWNOACTIVATE);
    UpdateWindow(g_wgl_hwnd);
    g_wgl_dc = GetDC(g_wgl_hwnd);
    if (!g_wgl_dc) {
        p1a2_settext(g_wgl_error, sizeof(g_wgl_error), "GetDC failed");
        return 4;
    }
    PIXELFORMATDESCRIPTOR pfd;
    memset(&pfd, 0, sizeof(pfd));
    pfd.nSize = sizeof(pfd);
    pfd.nVersion = 1;
    pfd.dwFlags = PFD_DRAW_TO_WINDOW | PFD_SUPPORT_OPENGL | PFD_DOUBLEBUFFER;
    pfd.iPixelType = PFD_TYPE_RGBA;
    pfd.cColorBits = 32;
    pfd.cAlphaBits = 8;
    pfd.cDepthBits = 24;
    pfd.cStencilBits = 8;
    pfd.iLayerType = PFD_MAIN_PLANE;
    int pf = ChoosePixelFormat(g_wgl_dc, &pfd);
    if (!pf || !SetPixelFormat(g_wgl_dc, pf, &pfd)) {
        p1a2_settext(g_wgl_error, sizeof(g_wgl_error), "Choose/SetPixelFormat failed pf=%d GetLastError=%lu", pf, (unsigned long)GetLastError());
        return 5;
    }
    HGLRC legacy = wglCreateContext(g_wgl_dc);
    if (!legacy) {
        p1a2_settext(g_wgl_error, sizeof(g_wgl_error), "wglCreateContext failed GetLastError=%lu", (unsigned long)GetLastError());
        return 6;
    }
    if (!wglMakeCurrent(g_wgl_dc, legacy)) {
        p1a2_settext(g_wgl_error, sizeof(g_wgl_error), "wglMakeCurrent failed GetLastError=%lu", (unsigned long)GetLastError());
        wglDeleteContext(legacy);
        return 7;
    }
    P1a2WglCreateContextAttribs create_attribs =
        (P1a2WglCreateContextAttribs)(void *)wglGetProcAddress("wglCreateContextAttribsARB");
    static const int versions[][2] = {{4, 6}, {4, 5}, {4, 4}, {4, 3}, {4, 2}, {4, 1}, {4, 0}, {3, 3}, {3, 2}, {3, 1}};
    HGLRC ctx = NULL;
    if (create_attribs) {
        for (int i = 0; i < 10; ++i) {
            int attribs[] = {P1A2_WGL_CONTEXT_MAJOR_VERSION_ARB, versions[i][0],
                             P1A2_WGL_CONTEXT_MINOR_VERSION_ARB, versions[i][1],
                             P1A2_WGL_CONTEXT_PROFILE_MASK_ARB, P1A2_WGL_CONTEXT_CORE_PROFILE_BIT_ARB,
                             P1A2_WGL_CONTEXT_FLAGS_ARB, P1A2_WGL_CONTEXT_FORWARD_COMPATIBLE_BIT_ARB, 0};
            HGLRC c = create_attribs(g_wgl_dc, NULL, attribs);
            if (c) {
                ctx = c;
                g_wgl_major = versions[i][0];
                g_wgl_minor = versions[i][1];
                break;
            }
        }
    }
    if (ctx) {
        wglMakeCurrent(NULL, NULL);
        if (!wglMakeCurrent(g_wgl_dc, ctx)) {
            p1a2_settext(g_wgl_error, sizeof(g_wgl_error), "wglMakeCurrent(core) failed GetLastError=%lu", (unsigned long)GetLastError());
            wglDeleteContext(ctx);
            wglDeleteContext(legacy);
            return 8;
        }
        wglDeleteContext(legacy);
    } else {
        ctx = legacy;
    }
    g_wgl_ctx = ctx;
    return 0;
}

int32_t p1a2_wgl_major(void) { return g_wgl_major; }
int32_t p1a2_wgl_minor(void) { return g_wgl_minor; }

int32_t p1a2_wgl_swap(void) {
    if (!g_wgl_dc) return 0;
    return SwapBuffers(g_wgl_dc) ? 1 : 0;
}

void p1a2_wgl_destroy(void) {
    if (g_wgl_ctx) {
        wglMakeCurrent(NULL, NULL);
        wglDeleteContext(g_wgl_ctx);
        g_wgl_ctx = NULL;
    }
    if (g_wgl_dc && g_wgl_hwnd) {
        ReleaseDC(g_wgl_hwnd, g_wgl_dc);
        g_wgl_dc = NULL;
    }
    if (g_wgl_hwnd) {
        DestroyWindow(g_wgl_hwnd);
        g_wgl_hwnd = NULL;
    }
    if (g_wgl_inst) {
        UnregisterClassW(L"BloodBoundWin32Wgl", g_wgl_inst);
    }
}

const char *p1a2_wgl_error(void) { return g_wgl_error; }

#else

#include <stdint.h>
#include <stdlib.h>
#include <string.h>

uint64_t sdl3_exe_dir(void) { return 0ULL; }
uint64_t sdl3_open(const char *path) { (void)path; return 0ULL; }
void sdl3_close(uint64_t handle) { (void)handle; }
int32_t sdl3_resolve(uint64_t handle) { (void)handle; return -1; }
const char *sdl3_missing(void) { return "SDL3 loader is Windows-only"; }
const char *sdl3_loaded_path(void) { return ""; }
const char *sdl3_open_error(void) { return "SDL3 loader is Windows-only"; }
const char *sdl3_get_error(void) { return "SDL3 loader is Windows-only"; }
const char *sdl3_video_driver(void) { return ""; }
int32_t sdl3_env_equals(const char *name, const char *value) { return (name && value && getenv(name) && strcmp(getenv(name), value) == 0) ? 1 : 0; }
int32_t sdl3_init_video(void) { return 0; }
void sdl3_quit(void) {}
uint64_t sdl3_create_window(const char *title, int32_t w, int32_t h, uint64_t flags) { (void)title; (void)w; (void)h; (void)flags; return 0ULL; }
void sdl3_destroy_window(uint64_t win) { (void)win; }
int32_t sdl3_gl_set_attribute(int32_t attr, int32_t value) { (void)attr; (void)value; return 0; }
uint64_t sdl3_gl_create_context(uint64_t win) { (void)win; return 0ULL; }
int32_t sdl3_gl_make_current(uint64_t win, uint64_t ctx) { (void)win; (void)ctx; return 0; }
int32_t sdl3_gl_set_swap_interval(int32_t interval) { (void)interval; return 0; }
int32_t sdl3_gl_swap_window(uint64_t win) { (void)win; return 0; }
void sdl3_gl_destroy_context(uint64_t ctx) { (void)ctx; }
int32_t p1a2_wgl_open(const char *title, int32_t w, int32_t h) { (void)title; (void)w; (void)h; return 2; }
int32_t p1a2_wgl_major(void) { return -1; }
int32_t p1a2_wgl_minor(void) { return -1; }
int32_t p1a2_wgl_swap(void) { return 0; }
void p1a2_wgl_destroy(void) {}
const char *p1a2_wgl_error(void) { return "Win32/WGL is Windows-only"; }

#endif
