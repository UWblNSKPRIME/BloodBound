# M07b — StarImage (no PNG)

Source: StarImage.hpp/.cpp REA ses_d5320182bffeO9V3Yu4ydBMMzk.

Formats 0=RGB24 1=RGBA32 2=BGR24 3=BGRA32 4=RGB_F 5=RGBA_F, bpp 3/4/3/4/12/16 (StarImage.hpp:166-198). Row-major, (0,0) bottom-left, offset y*w*bpp+x*bpp (:27-28,302,330). reset same size+format early-out no zeroing (StarImage.cpp:250-280, tested). set/get vec4 OOB orig throws -> here None / unchanged img (documented divergence). 3bpp alpha dropped on write, 255 on read; float write byte/255, read clamp(x*255) truncating via float_to_byte_f32 (338-423). getrgb/setrgb swap R<->B for BGR (426-446, tested vs image_test.cpp:8-13). setF/getF raw float, RGB_F alpha 1.0 (448-491). clamp empty -> (0,0,0,0), clampF empty -> (0,0,0,1) (493-519, tested). fill/fillRect clips silently (282-336). subImage OOB -> None (521-542). copyInto clip, float->F path, equal raw, diff byte via rgb (544-564). drawInto byte integer src-over src*c/255, over=srcM+dstM*(255-srcA)/255 (585-601; test src(255,0,0,128) over dst(0,0,255,255)->(128,0,127,255)); float premultiplied (566-584). convert = new+copyInto (604-608).

Deferred: PNG/libpng IO (25-198,610-673), StarImageScaling, StarImageProcessing, forEachPixel templates.

Gate: test 24/24, check ok, build ok.
