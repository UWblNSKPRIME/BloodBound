// P1a-4 C ABI shim: real OpenGL entry points for the live title frame. The command model,
// call order and shader sources stay in blood (application/StarRenderer_opengl.cpp:10-68,
// 107-135, 366-420, 805-809, 1211-1240, 1300-1336); this file only resolves GL 2+ procs
// through wglGetProcAddress and issues the calls. Owner-only path: P14_LIVE_GL=1.

#if defined(_WIN32)

#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <GL/gl.h>
#include <stdarg.h>
#include <stddef.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#ifndef GL_CLAMP_TO_EDGE
#define GL_CLAMP_TO_EDGE 0x812F
#endif
#ifndef GL_TEXTURE0
#define GL_TEXTURE0 0x84C0
#endif
#ifndef GL_ARRAY_BUFFER
#define GL_ARRAY_BUFFER 0x8892
#endif
#ifndef GL_DYNAMIC_DRAW
#define GL_DYNAMIC_DRAW 0x88E8
#endif
#ifndef GL_VERTEX_SHADER
#define GL_VERTEX_SHADER 0x8B31
#endif
#ifndef GL_FRAGMENT_SHADER
#define GL_FRAGMENT_SHADER 0x8B30
#endif
#ifndef GL_COMPILE_STATUS
#define GL_COMPILE_STATUS 0x8B81
#endif
#ifndef GL_LINK_STATUS
#define GL_LINK_STATUS 0x8B82
#endif

#define P14_TXT 1024

static char g_error[P14_TXT];
static int g_loaded;

typedef char P14Char;
typedef ptrdiff_t P14Sizeiptr;

typedef GLuint(APIENTRY *P14CreateShader)(GLenum);
typedef void(APIENTRY *P14ShaderSource)(GLuint, GLsizei, const P14Char *const *, const GLint *);
typedef void(APIENTRY *P14CompileShader)(GLuint);
typedef void(APIENTRY *P14GetShaderiv)(GLuint, GLenum, GLint *);
typedef void(APIENTRY *P14GetShaderInfoLog)(GLuint, GLsizei, GLsizei *, P14Char *);
typedef GLuint(APIENTRY *P14CreateProgram)(void);
typedef void(APIENTRY *P14AttachShader)(GLuint, GLuint);
typedef void(APIENTRY *P14LinkProgram)(GLuint);
typedef void(APIENTRY *P14GetProgramiv)(GLuint, GLenum, GLint *);
typedef void(APIENTRY *P14GetProgramInfoLog)(GLuint, GLsizei, GLsizei *, P14Char *);
typedef void(APIENTRY *P14UseProgram)(GLuint);
typedef GLint(APIENTRY *P14GetUniformLocation)(GLuint, const P14Char *);
typedef void(APIENTRY *P14Uniform1i)(GLint, GLint);
typedef void(APIENTRY *P14Uniform2f)(GLint, GLfloat, GLfloat);
typedef void(APIENTRY *P14UniformMatrix3fv)(GLint, GLsizei, GLboolean, const GLfloat *);
typedef void(APIENTRY *P14ActiveTexture)(GLenum);
typedef void(APIENTRY *P14GenerateMipmap)(GLenum);
typedef void(APIENTRY *P14GenVertexArrays)(GLsizei, GLuint *);
typedef void(APIENTRY *P14BindVertexArray)(GLuint);
typedef void(APIENTRY *P14GenBuffers)(GLsizei, GLuint *);
typedef void(APIENTRY *P14BindBuffer)(GLenum, GLuint);
typedef void(APIENTRY *P14BufferData)(GLenum, P14Sizeiptr, const void *, GLenum);
typedef void(APIENTRY *P14EnableVertexAttribArray)(GLuint);
typedef void(APIENTRY *P14VertexAttribPointer)(GLuint, GLint, GLenum, GLboolean, GLsizei, const void *);
typedef void(APIENTRY *P14VertexAttribIPointer)(GLuint, GLint, GLenum, GLsizei, const void *);
typedef GLint(APIENTRY *P14GetAttribLocation)(GLuint, const P14Char *);

static P14CreateShader p_create_shader;
static P14ShaderSource p_shader_source;
static P14CompileShader p_compile_shader;
static P14GetShaderiv p_get_shaderiv;
static P14GetShaderInfoLog p_get_shader_log;
static P14CreateProgram p_create_program;
static P14AttachShader p_attach_shader;
static P14LinkProgram p_link_program;
static P14GetProgramiv p_get_programiv;
static P14GetProgramInfoLog p_get_program_log;
static P14UseProgram p_use_program;
static P14GetUniformLocation p_get_uniform;
static P14Uniform1i p_uniform1i;
static P14Uniform2f p_uniform2f;
static P14UniformMatrix3fv p_uniform_matrix3fv;
static P14ActiveTexture p_active_texture;
static P14GenVertexArrays p_gen_vertex_arrays;
static P14BindVertexArray p_bind_vertex_array;
static P14GenBuffers p_gen_buffers;
static P14BindBuffer p_bind_buffer;
static P14BufferData p_buffer_data;
static P14EnableVertexAttribArray p_enable_attrib;
static P14VertexAttribPointer p_attrib_pointer;
static P14VertexAttribIPointer p_attrib_ip_pointer;
static P14GetAttribLocation p_get_attrib_location;

static void p14_settext(const char *fmt, ...) {
    va_list ap;
    va_start(ap, fmt);
    vsnprintf(g_error, sizeof(g_error), fmt, ap);
    va_end(ap);
    g_error[sizeof(g_error) - 1] = 0;
}

static void *p14_proc(const char *name) {
    void *p = (void *)wglGetProcAddress(name);
    if (p == NULL || p == (void *)1 || p == (void *)2 || p == (void *)3 || p == (void *)-1) {
        HMODULE m = GetModuleHandleA("opengl32.dll");
        p = m ? (void *)GetProcAddress(m, name) : NULL;
    }
    return p;
}

static int p14_take(void **slot, const char *name) {
    void *p = p14_proc(name);
    *slot = p;
    return p != NULL;
}

int32_t p14_gl_load(void) {
    int n = 0;
    g_error[0] = 0;
    n += p14_take((void **)&p_create_shader, "glCreateShader");
    n += p14_take((void **)&p_shader_source, "glShaderSource");
    n += p14_take((void **)&p_compile_shader, "glCompileShader");
    n += p14_take((void **)&p_get_shaderiv, "glGetShaderiv");
    n += p14_take((void **)&p_get_shader_log, "glGetShaderInfoLog");
    n += p14_take((void **)&p_create_program, "glCreateProgram");
    n += p14_take((void **)&p_attach_shader, "glAttachShader");
    n += p14_take((void **)&p_link_program, "glLinkProgram");
    n += p14_take((void **)&p_get_programiv, "glGetProgramiv");
    n += p14_take((void **)&p_get_program_log, "glGetProgramInfoLog");
    n += p14_take((void **)&p_use_program, "glUseProgram");
    n += p14_take((void **)&p_get_uniform, "glGetUniformLocation");
    n += p14_take((void **)&p_uniform1i, "glUniform1i");
    n += p14_take((void **)&p_uniform2f, "glUniform2f");
    n += p14_take((void **)&p_uniform_matrix3fv, "glUniformMatrix3fv");
    n += p14_take((void **)&p_active_texture, "glActiveTexture");
    n += p14_take((void **)&p_gen_vertex_arrays, "glGenVertexArrays");
    n += p14_take((void **)&p_bind_vertex_array, "glBindVertexArray");
    n += p14_take((void **)&p_gen_buffers, "glGenBuffers");
    n += p14_take((void **)&p_bind_buffer, "glBindBuffer");
    n += p14_take((void **)&p_buffer_data, "glBufferData");
    n += p14_take((void **)&p_enable_attrib, "glEnableVertexAttribArray");
    n += p14_take((void **)&p_attrib_pointer, "glVertexAttribPointer");
    n += p14_take((void **)&p_attrib_ip_pointer, "glVertexAttribIPointer");
    n += p14_take((void **)&p_get_attrib_location, "glGetAttribLocation");
    g_loaded = (n == 24);
    if (!g_loaded) p14_settext("loaded %d of 24 GL procs", n);
    return g_loaded ? 1 : 0;
}

int32_t p14_gl_loaded(void) { return g_loaded; }
const char *p14_gl_error(void) { return g_error; }

typedef struct {
    float x, y, u, v;
    unsigned char r, g, b, a;
    int data;
} P14Vert;

static GLuint g_program;
static GLuint g_vao;
static GLuint g_vbo;
static GLint g_loc_pos = -1;
static GLint g_loc_color = -1;
static GLint g_loc_uv = -1;
static GLint g_loc_data = -1;
static GLint g_loc_screen = -1;
static GLint g_loc_transform = -1;
static GLint g_loc_tex = -1;
static GLint g_loc_tex_size = -1;
static P14Vert g_verts[8];

static GLuint p14_compile(GLenum type, const char *src, const char *tag) {
    GLuint s = p_create_shader(type);
    if (!s) {
        p14_settext("glCreateShader(%s) failed", tag);
        return 0;
    }
    p_shader_source(s, 1, &src, NULL);
    p_compile_shader(s);
    GLint ok = 0;
    p_get_shaderiv(s, GL_COMPILE_STATUS, &ok);
    if (!ok) {
        char log[512];
        log[0] = 0;
        p_get_shader_log(s, (GLsizei)sizeof(log) - 1, NULL, log);
        p14_settext("%s shader compile failed: %s", tag, log);
        return 0;
    }
    return s;
}

uint64_t p14_gl_program(const char *vertex, size_t vertex_len, const char *fragment, size_t fragment_len) {
    g_error[0] = 0;
    if (!g_loaded) {
        p14_settext("GL procs not loaded");
        return 0ULL;
    }
    char *vs = (char *)malloc(vertex_len + 1u);
    char *fs = (char *)malloc(fragment_len + 1u);
    if (!vs || !fs) {
        p14_settext("out of memory");
        return 0ULL;
    }
    memcpy(vs, vertex, vertex_len);
    vs[vertex_len] = 0;
    memcpy(fs, fragment, fragment_len);
    fs[fragment_len] = 0;
    GLuint v = p14_compile(GL_VERTEX_SHADER, vs, "vertex");
    GLuint f = v ? p14_compile(GL_FRAGMENT_SHADER, fs, "fragment") : 0;
    free(vs);
    free(fs);
    if (!v || !f) return 0ULL;
    GLuint p = p_create_program();
    p_attach_shader(p, v);
    p_attach_shader(p, f);
    p_link_program(p);
    GLint ok = 0;
    p_get_programiv(p, GL_LINK_STATUS, &ok);
    if (!ok) {
        char log[512];
        log[0] = 0;
        p_get_program_log(p, (GLsizei)sizeof(log) - 1, NULL, log);
        p14_settext("program link failed: %s", log);
        return 0ULL;
    }
    g_program = p;
    p_use_program(p);
    g_loc_pos = p_get_attrib_location(p, "vertexPosition");
    g_loc_color = p_get_attrib_location(p, "vertexColor");
    g_loc_uv = p_get_attrib_location(p, "vertexTextureCoordinate");
    g_loc_data = p_get_attrib_location(p, "vertexData");
    g_loc_screen = p_get_uniform(p, "screenSize");
    g_loc_transform = p_get_uniform(p, "vertexTransform");
    g_loc_tex = p_get_uniform(p, "texture0");
    g_loc_tex_size = p_get_uniform(p, "textureSize0");
    if (g_loc_screen < 0 || g_loc_transform < 0 || g_loc_tex < 0 || g_loc_tex_size < 0) {
        p14_settext("missing uniform locations screen=%d transform=%d tex=%d texSize=%d", g_loc_screen, g_loc_transform, g_loc_tex, g_loc_tex_size);
        return 0ULL;
    }
    p_gen_vertex_arrays(1, &g_vao);
    p_gen_buffers(1, &g_vbo);
    p_bind_vertex_array(g_vao);
    p_bind_buffer(GL_ARRAY_BUFFER, g_vbo);
    p_buffer_data(GL_ARRAY_BUFFER, (P14Sizeiptr)(sizeof(P14Vert) * 8u), NULL, GL_DYNAMIC_DRAW);
    if (g_loc_pos >= 0) {
        p_enable_attrib((GLuint)g_loc_pos);
        p_attrib_pointer((GLuint)g_loc_pos, 2, GL_FLOAT, GL_FALSE, (GLsizei)sizeof(P14Vert), (const void *)offsetof(P14Vert, x));
    }
    if (g_loc_uv >= 0) {
        p_enable_attrib((GLuint)g_loc_uv);
        p_attrib_pointer((GLuint)g_loc_uv, 2, GL_FLOAT, GL_FALSE, (GLsizei)sizeof(P14Vert), (const void *)offsetof(P14Vert, u));
    }
    if (g_loc_color >= 0) {
        p_enable_attrib((GLuint)g_loc_color);
        p_attrib_pointer((GLuint)g_loc_color, 4, GL_UNSIGNED_BYTE, GL_TRUE, (GLsizei)sizeof(P14Vert), (const void *)offsetof(P14Vert, r));
    }
    if (g_loc_data >= 0) {
        p_enable_attrib((GLuint)g_loc_data);
        p_attrib_ip_pointer((GLuint)g_loc_data, 1, GL_INT, (GLsizei)sizeof(P14Vert), (const void *)offsetof(P14Vert, data));
    }
    return (uint64_t)p;
}

void p14_gl_uniform_screen(uint64_t program, int32_t w, int32_t h) {
    p_use_program((GLuint)program);
    p_uniform1i(g_loc_tex, 0);
    if (g_loc_screen >= 0) p_uniform2f(g_loc_screen, (GLfloat)w, (GLfloat)h);
}

void p14_gl_begin(int32_t w, int32_t h) {
    glViewport(0, 0, (GLsizei)w, (GLsizei)h);
    glClearColor(0.0f, 0.0f, 0.0f, 1.0f);
    glClear(GL_COLOR_BUFFER_BIT);
    glEnable(GL_BLEND);
    glBlendFunc(GL_SRC_ALPHA, GL_ONE_MINUS_SRC_ALPHA);
    glDisable(GL_DEPTH_TEST);
}

uint64_t p14_gl_upload_rgba(uint64_t id, int32_t w, int32_t h, const uint8_t *rgba, size_t len, int32_t wrap, int32_t filter) {
    g_error[0] = 0;
    if (len < (size_t)w * (size_t)h * 4u) {
        p14_settext("rgba length %llu < %d", (unsigned long long)len, (int)(w * h * 4));
        return 0ULL;
    }
    GLuint t = 0;
    glGenTextures(1, &t);
    if (!t) {
        p14_settext("glGenTextures failed");
        return 0ULL;
    }
    glBindTexture(GL_TEXTURE_2D, t);
    glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_WRAP_S, (GLint)(wrap == 0 ? GL_CLAMP_TO_EDGE : GL_REPEAT));
    glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_WRAP_T, (GLint)(wrap == 0 ? GL_CLAMP_TO_EDGE : GL_REPEAT));
    glTexParameterf(GL_TEXTURE_2D, GL_TEXTURE_MIN_FILTER, (GLfloat)(filter == 0 ? GL_NEAREST : GL_LINEAR));
    glTexParameterf(GL_TEXTURE_2D, GL_TEXTURE_MAG_FILTER, (GLfloat)(filter == 0 ? GL_NEAREST : GL_LINEAR));
    glPixelStorei(GL_UNPACK_ALIGNMENT, 1);
    glTexImage2D(GL_TEXTURE_2D, 0, GL_RGBA, w, h, 0, GL_RGBA, GL_UNSIGNED_BYTE, rgba);
    return (uint64_t)t;
}

void p14_gl_vertex(int32_t i, float x, float y, float u, float v, int32_t r, int32_t g, int32_t b, int32_t a) {
    if (i < 0 || i >= 8) return;
    P14Vert *p = &g_verts[i];
    p->x = x;
    p->y = y;
    p->u = u;
    p->v = v;
    p->r = (unsigned char)(r < 0 ? 0 : (r > 255 ? 255 : r));
    p->g = (unsigned char)(g < 0 ? 0 : (g > 255 ? 255 : g));
    p->b = (unsigned char)(b < 0 ? 0 : (b > 255 ? 255 : b));
    p->a = (unsigned char)(a < 0 ? 0 : (a > 255 ? 255 : a));
    p->data = 0;
}

void p14_gl_draw(uint64_t tex, int32_t tex_w, int32_t tex_h, int32_t count, float m0, float m1, float m2, float m3, float m4, float m5, float m6, float m7, float m8) {
    if (!g_program) return;
    if (count > 8) count = 8;
    p_use_program(g_program);
    float m[9];
    m[0] = m0; m[1] = m1; m[2] = m2;
    m[3] = m3; m[4] = m4; m[5] = m5;
    m[6] = m6; m[7] = m7; m[8] = m8;
    if (g_loc_transform >= 0) p_uniform_matrix3fv(g_loc_transform, 1, GL_TRUE, m);
    if (g_loc_tex_size >= 0) p_uniform2f(g_loc_tex_size, (GLfloat)tex_w, (GLfloat)tex_h);
    p_active_texture(GL_TEXTURE0);
    glBindTexture(GL_TEXTURE_2D, (GLuint)tex);
    p_uniform1i(g_loc_tex, 0);
    p_bind_vertex_array(g_vao);
    p_bind_buffer(GL_ARRAY_BUFFER, g_vbo);
    p_buffer_data(GL_ARRAY_BUFFER, (P14Sizeiptr)(sizeof(P14Vert) * (size_t)count), g_verts, GL_DYNAMIC_DRAW);
    glDrawArrays(GL_TRIANGLES, 0, count);
}

uint64_t p14_gl_checksum(int32_t x, int32_t y, int32_t w, int32_t h) {
    if (w <= 0 || h <= 0 || (long long)w * (long long)h > 4000000LL) return 0ULL;
    size_t n = (size_t)w * (size_t)h * 4u;
    unsigned char *buf = (unsigned char *)malloc(n);
    if (!buf) return 0ULL;
    glFinish();
    glReadBuffer(GL_BACK);
    glPixelStorei(GL_PACK_ALIGNMENT, 1);
    glReadPixels(x, y, (GLsizei)w, (GLsizei)h, GL_RGBA, GL_UNSIGNED_BYTE, buf);
    unsigned long long hsh = 1469598103934665603ULL;
    size_t i = 0;
    while (i < n) {
        hsh = (hsh ^ (unsigned long long)buf[i]) * 1099511628211ULL;
        ++i;
    }
    free(buf);
    return (uint64_t)hsh;
}

#else

#include <stdint.h>
int32_t p14_gl_load(void) { return 0; }
int32_t p14_gl_loaded(void) { return 0; }
const char *p14_gl_error(void) { return "P1a-4 live GL is Windows-only"; }
uint64_t p14_gl_program(const char *v, unsigned long long vl, const char *f, unsigned long long fl) { return 0ULL; }
void p14_gl_uniform_screen(uint64_t p, int32_t w, int32_t h) {}
void p14_gl_begin(int32_t w, int32_t h) {}
uint64_t p14_gl_upload_rgba(uint64_t id, int32_t w, int32_t h, const unsigned char *rgba, unsigned long long len, int32_t wrap, int32_t filter) { return 0ULL; }
void p14_gl_vertex(int32_t i, float x, float y, float u, float v, int32_t r, int32_t g, int32_t b, int32_t a) {}
void p14_gl_draw(uint64_t tex, int32_t tw, int32_t th, int32_t count, float m0, float m1, float m2, float m3, float m4, float m5, float m6, float m7, float m8) {}
uint64_t p14_gl_checksum(int32_t x, int32_t y, int32_t w, int32_t h) { return 0ULL; }

#endif
