/* The thinnest N-API face for glass-switch.swift. N-API only, so the same binary
   loads in any Electron version. */
#include <node_api.h>
#include <stdint.h>

void ds_glass_attach(void *view, void (*pick)(int32_t));
void ds_glass_place(double x, double y, double w, double h, int32_t selected, int32_t dark, int32_t hidden);

void ds_glass_poke(int32_t side, int32_t down);
void ds_warm_open_panel(void);

static napi_threadsafe_function on_pick;

/* AppKit events are not inside a JS scope: queue the call instead of making it. */
static void picked(int32_t side) {
  if (on_pick) napi_call_threadsafe_function(on_pick, (void *)(intptr_t)(side + 1), napi_tsfn_nonblocking);
}

static void call_js(napi_env env, napi_value fn, void *ctx, void *data) {
  napi_value arg, self;
  if (!env) return;
  napi_get_undefined(env, &self);
  napi_create_int32(env, (int32_t)(intptr_t)data - 1, &arg);
  napi_call_function(env, self, fn, 1, &arg, NULL);
}

/* attach(win.getNativeWindowHandle(), onPick) */
static napi_value attach(napi_env env, napi_callback_info info) {
  size_t argc = 2, len = 0;
  napi_value argv[2], name;
  void *data = NULL;
  napi_get_cb_info(env, info, &argc, argv, NULL, NULL);
  if (argc < 2 || napi_get_buffer_info(env, argv[0], &data, &len) != napi_ok || len < sizeof(void *)) return NULL;
  if (on_pick) napi_release_threadsafe_function(on_pick, napi_tsfn_release);
  napi_create_string_utf8(env, "ds-glass", NAPI_AUTO_LENGTH, &name);
  napi_create_threadsafe_function(env, argv[1], NULL, name, 0, 1, NULL, NULL, NULL, call_js, &on_pick);
  napi_unref_threadsafe_function(env, on_pick);
  ds_glass_attach(*(void **)data, picked);
  return NULL;
}

static napi_value place(napi_env env, napi_callback_info info) {
  size_t argc = 7;
  napi_value argv[7];
  double v[7] = {0};
  napi_get_cb_info(env, info, &argc, argv, NULL, NULL);
  for (size_t i = 0; i < argc && i < 7; i++) napi_get_value_double(env, argv[i], &v[i]);
  ds_glass_place(v[0], v[1], v[2], v[3], (int32_t)v[4], (int32_t)v[5], (int32_t)v[6]);
  return NULL;
}

static napi_value poke(napi_env env, napi_callback_info info) {
  size_t argc = 2;
  napi_value argv[2];
  int32_t side = 0, down = 0;
  napi_get_cb_info(env, info, &argc, argv, NULL, NULL);
  napi_get_value_int32(env, argv[0], &side);
  napi_get_value_int32(env, argv[1], &down);
  ds_glass_poke(side, down);
  return NULL;
}

static napi_value warm_open_panel(napi_env env, napi_callback_info info) {
  ds_warm_open_panel();
  return NULL;
}

NAPI_MODULE_INIT() {
  napi_property_descriptor props[] = {
    {"attach", NULL, attach, NULL, NULL, NULL, napi_default, NULL},
    {"place", NULL, place, NULL, NULL, NULL, napi_default, NULL},
    {"poke", NULL, poke, NULL, NULL, NULL, napi_default, NULL},
    {"warmOpenPanel", NULL, warm_open_panel, NULL, NULL, NULL, napi_default, NULL},
  };
  napi_define_properties(env, exports, 4, props);
  return exports;
}
