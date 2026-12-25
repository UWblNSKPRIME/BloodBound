# M07g — Color fused byte HSV variants

Источник: core/StarColor.cpp: byteToFloatTable (:435-443), bytesToHsv (:445-472), hsvToBytes (:475-506), shiftSaturationVec4B (:508-514), scaleValueVec4B (:516-522), hueShiftVec4B (:654-747). Закрывает пробел M07a («Fused byte variants ... M07c candidate»).

## Что портировано
- color_byte_table(v) = v * (1/255) f32 — тот же порядок операций, что и таблица оригинала.
- color_bytes_to_hsv(r,g,b): min/max/del, gray -> h=s=0, иначе s=del/max и hue по доминирующему каналу с ветками del_r/del_g/del_b и однократной нормализацией h в [0,1).
- color_hsv_to_bytes(h,s,v,a): s==0 -> серый; иначе var_h=h*6 (6->0), var_i=floor, var_1/2/3 и 6 секторов; каналы clamp+round*255 через существующий color_chan_byte; альфа — байт как есть.
- color_hue_shift_bytes — отдельная inline-копия оригинала: деление на 255 (не таблица), h+=hue и однократное h-=1 при h>=1 (не pfmod!); серый shortcut возвращает (c,c,c,a) без hsvToBytes.
- color_shift_saturation_bytes: s'=clamp(s+shift); color_scale_value_bytes: v'=clamp(v*multiply).

## Границы (документировано)
- Альфа в shift/scale в оригинале крутится через table[a] и обратно round(a*255) — проверено численно для всех 256 значений: тождество, байт пропускается напрямую.
- f32-арифметика повторяет оригинальные выражения включая порядок (vd=1/6, dmh=del*0.5, dmi=1/del).

## Тесты
M07g color fused byte hsv: hueShift красного на +1/3 -> зелёный; серый неизменно при любом hue (альфа 77 сохранена); shiftSaturation -0.5 -> (255,128,128); scaleValue x0.5 -> (128,0,0), x100 clamp -> (85,170,255) (hue синего канала 30/255..255-нормировка); bytesToHsv/hsvToBytes round-trip.
