# M16u — PlayerInventory custom bar, action bar, swap-slot wiring (E221c) and audio device layer (E227c)

Appended to `main.blood` in the wave-4 integration commit.

## E221c — custom bar / action bar / swap slot (`main.blood` 144021–144992)

Originals: `game/StarPlayerInventory.cpp:553-580` (`shiftSwap`), `:583-614` (`clearSwap`), `:620-629` (`setSwapSlotItem`), `:658-733` (custom-bar slots, groups, selected action bar), `:735-776` (held items/slots), `:1094-1102` (`autoAddToCustomBar`); `game/StarItemBag.cpp:147-166` (`swapItems`); `StarMultiArray.hpp:290-304`, `StarArray.hpp:232-241` (bounds errors).

Also applied two edits to the E221b block: the `pinv_add_items` MaterialItem branch calls `pinv_material_primary_stack`, and `pinv_add_to_bags` calls the real `pinv_cbar_auto_add` (the no-op stub was removed). Report `coord/reports/E221-T1--orc-impl--r3.md`.

## E227c — compressed audio and audio asset producers (`main.blood` 144993–146201)

Originals: `StarAudio.hpp/.cpp` compressed streams, `StarAssets.cpp:645-679, 1406-1484, 1620-1639`, producers for the E227b `MainMixer` backend seam (`wiki/m11s-headless-audio-core.md`). Report `coord/reports/E227-T1--orc-impl--r5.md`.

## Gates (blood 0.0.28)

| Gate | Result |
|---|---|
| `blood check main.blood` | ok |
| targeted `bloodbound.E221c` / `bloodbound.E227c` | 8/8 · 5/5 |
| targeted `bloodbound.E221` | 23/23 |
| full suite | 645/645 passed, failed=0 |
| lint | 0 `: error lint` |
| release / preview | ok · `OK 102 sources` exit 0 |
