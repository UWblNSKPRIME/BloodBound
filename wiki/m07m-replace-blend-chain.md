# M07m Replace-blend chain (E41)

Source: game/StarImageProcessing.cpp:413-426 (replaceColors small-rect
path), :484-524 (applyBlend bounding box), :777-834 (replaceSettles,
replaceKeysAreKeysOf, processReplaceBlendChain), :861-863 (hook after a
per-pixel run ending in ColorReplace).

## Ported
- imgop_replace_settles(op): no replace_to value is also a replace_from
  key (cpp:778-784).
- imgop_replace_keys_subset(prev, next): every next key is a prev key
  (cpp:786-792).
- imgop_replace_in_rect(img, op, rect): replaceColors limited to a rect
  (the <1024-pixel scalar path; result-identical to the bitmap path for
  the same rect).
- imgop_apply_blend_box(img, op, names, imgs): applyBlend restricted to
  the union bounding box of resolved blend images (cpp:498-504),
  returning (image, rect). Outside the box the original converts to
  float and back, which is the identity on bytes; inside it is the same
  multiply/screen computation as M07i imgop_apply_blend.
- imgop_replace_blend_chain(img, ops, start, first_replace, names, imgs):
  after a settling replace, consumes consecutive blends, unions their
  rects, and when the next op is a replace whose keys are a subset of
  the current replace's keys and which settles, applies it only inside
  the union rect and repeats (cpp:798-834). Gates: 4bpp image, next op
  is blend, first replace settles.
- imgop_apply_list_opt: replay loop of processImageOperationList that
  invokes the chain after any per-pixel run ending in a replace
  (cpp:861-863). The crop-shrink and scale fast paths remain in
  M07i imgop_apply_optimized; plain imgop_apply_list/_refs are unchanged.

## Test
" M07m replace blend chain": settles/subset helpers, rect replace
(inside replaced, outside untouched), and an end-to-end
replace -> blend (offset box x=1) -> replace sequence asserted
pixel-equal between imgop_apply_list_opt and the naive
imgop_apply_list_refs.

## Deferred
RecentColors 256-entry memo (performance only) — still open.
