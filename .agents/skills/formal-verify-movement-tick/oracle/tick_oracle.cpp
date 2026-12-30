// C++ reference oracle for one no-collision MovementController::tickMaster step.
// Transcribed from the read-only original:
//   OpenStarbound/source/game/StarMovementController.cpp:477-696 (tickMaster)
//   OpenStarbound/source/game/StarMovementController.cpp:342-376 (setPosition/setVelocity)
//   OpenStarbound/source/game/StarMovementController.cpp:1119-1122 (gravity)
//   OpenStarbound/source/base/StarWorldGeometry.hpp:121,157-185,210-215,224-227
// Uses the original Star::WorldGeometry class (unmodified header) for limit/diff,
// so the Y clamp bound is the original `std::nextafter(m_size[1], 0.0f)` call.
// Input line (23 whitespace fields; floats are 8-digit hex f32 bit patterns):
//   W H dt world_g liq posx posy velx vely surfVelx surfVely surfPosx surfPosy
//   resting rest_ticks surface slotx sloty collisionEnabled gravityEnabled gravityMult restDuration maxStep
// Output line: posx_bits posy_bits rest_ticks resting(0/1)
// Scope: no collision geometry (blocks/moving polygons absent), friction disabled,
// liquidBuoyancy = airBuoyancy = 0, speedLimit = none (see SKILL.md).

#include "base/StarWorldGeometry.hpp"
#include "core/StarMathCommon.hpp"

#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstring>

using Star::Vec2F;

static float fb(uint32_t u) { float f; std::memcpy(&f, &u, 4); return f; }
static uint32_t bb(float f) { uint32_t u; std::memcpy(&u, &f, 4); return u; }

int main() {
  unsigned W, H;
  unsigned u_dt, u_g, u_liq, u_px, u_py, u_vx, u_vy, u_svx, u_svy, u_spx, u_spy, u_sx, u_sy, u_gm, u_ms;
  int resting_i, surface_i, coll_i, gr_i, rest_dur;
  long long rest_ticks;
  while (std::scanf("%u %u %x %x %x %x %x %x %x %x %x %x %x %d %lld %d %x %x %d %d %x %d %x",
                    &W, &H, &u_dt, &u_g, &u_liq, &u_px, &u_py, &u_vx, &u_vy, &u_svx, &u_svy,
                    &u_spx, &u_spy, &resting_i, &rest_ticks, &surface_i, &u_sx, &u_sy,
                    &coll_i, &gr_i, &u_gm, &rest_dur, &u_ms) == 23) {
    Star::WorldGeometry g(W, H);
    float dt = fb(u_dt), world_g = fb(u_g), liq = fb(u_liq);
    Vec2F pos(fb(u_px), fb(u_py));
    Vec2F vel(fb(u_vx), fb(u_vy));
    Vec2F surfVel(fb(u_svx), fb(u_svy));
    Vec2F surfPos(fb(u_spx), fb(u_spy));
    bool resting = resting_i != 0;
    long long restTicks = rest_ticks;
    bool surface = surface_i != 0;
    Vec2F slotPos(fb(u_sx), fb(u_sy));
    bool gravityEnabled = gr_i != 0;
    float gravityMult = fb(u_gm);
    float maxStep = fb(u_ms);
    (void)coll_i;

    bool zeroG = !gravityEnabled || gravityMult == 0.0f || world_g == 0.0f;

    auto setPosition = [&](Vec2F p) {
      Vec2F lim = g.limit(p);
      if (lim[0] != pos[0] || lim[1] != pos[1]) resting = false;
      pos = lim;
    };
    auto setVelocity = [&](Vec2F v) {
      if ((vel - v).magnitude() > 0.0001) resting = false;
      vel = v;
    };

    if (surface) {
      Vec2F delta = g.diff(slotPos, surfPos);
      setPosition(pos + delta);
      Vec2F newSV = delta / dt;
      setVelocity(vel - surfVel + newSV);
      surfVel = newSV;
    } else {
      surfPos = Vec2F(0.0f, 0.0f);
      surfVel = Vec2F(0.0f, 0.0f);
    }

    if (resting) {
      restTicks -= 1;
      if (restTicks < 0) resting = false;
    }

    Vec2F rel = resting ? Vec2F(0.0f, 0.0f) : vel;
    Vec2F originalMovement = rel * dt;
    if (surface) rel = rel - surfVel;

    Vec2F correction(0.0f, 0.0f);
    unsigned steps;
    if (maxStep > 0.0f)
      steps = (unsigned)(std::floor(vmag(rel) * dt / maxStep) + 1);
    else
      steps = 1;
    if (resting) steps = 0;

    for (unsigned i = 0; i < steps; ++i) {
      float dtSteps = dt / (float)steps;
      Vec2F movement = rel * dtSteps;
      setPosition(pos + movement);
      surfVel = Vec2F(0.0f, 0.0f);
    }

    bool sticking = false;
    Vec2F newVelocity = rel + surfVel;
    surfPos = Vec2F(0.0f, 0.0f);
    surfVel = Vec2F(0.0f, 0.0f);

    float buoyancy = 0.0f * liq + 0.0f * (1.0f - liq);
    float gravity = world_g * gravityMult * (1.0f - buoyancy);
    if (!zeroG && !sticking) {
      Vec2F env(0.0f, 0.0f);
      env[1] -= gravity * dt;
      newVelocity += env;
    }

    if (!resting && !sticking && std::fabs(originalMovement[0]) < 0.0001 &&
        originalMovement[1] * gravity <= 0.0 &&
        std::fabs(originalMovement[1] + correction[1]) < 0.0001) {
      resting = true;
      restTicks = rest_dur;
    }

    setVelocity(newVelocity);

    std::printf("%08x %08x %lld %d\n", bb(pos[0]), bb(pos[1]), restTicks, resting ? 1 : 0);
  }
  return 0;
}
