# M15 - Direction, GameTimer, SlidingWindow

Source: StarGameTypes.hpp:16-41, StarGameTimers.hpp/.cpp:7-116. tick=approach to 0 returns ready; wrapTick resets on ready; percent timer/time or 0; SlidingWindow processUpdate pre-increments index, rescans min/max/avg (max init 0 quirk). No C++ AI engine (Lua); behavior-tree deferred.
