# M03 — Интерполяция (StarInterpolation, часть A)

Оригинал: `OpenStarbound/source/core/StarInterpolation.hpp` (452 строки).
Часть A: скалярные формулы, весовые операторы (2 и 4), getBound2, listInterpolate2.

## Перенесено
- lerp :33-35 в исходной ассоциации f0*(1-o)+f1*o; step :45-50 / halfStep :53-58 (равенство -> b).
- cubic4 :61-67 по кодовой форме (вложенная скобка), не по комментарию; catmulRom4 :70-74; hermite2 :77-79; quintic2 :82-84.
- angleLerp :22-24 через M01 angleDiff; sinEase :27-30 через f64 sin.
- Веса: Linear/Step/Sin/Hermite2/Quintic2 :87-144 -> weights2_f64(kind); Cubic4 :149-175 и Catmul4 :180-199 -> weights_*_f64 с linearExtrapolate-ветками.
- getBound2 :202-246 как enumerated режимы 0=Clamp/1=Extrapolate/2=Wrap; квирк: в Clamp на последнем индексе offset==1.0 при продублированном индексе.
- listInterpolate2 :330-345 поверх Vec<f64>: пустой -> 0, единичный -> элемент.

## Отложено в M03b
- getBound4/listInterpolate4 :249-356, inverseLinearInterpolateLower/Upper :366-411, parametricInterpolate2/4 :418-450, lerpWithLimit (нужен Maybe из M04).

## Тесты
lerp=4; cubic/catmul на линейных данных =15 и концы f1/f2; hermite/quintic в 0.5 =4; sinEase(0)=f0; getBound2: (2.5->2,3,.5), (3.0->2,3,1.0), Wrap(-0.5->3,0,.5); listInterpolate2 в 1.5 =15, в 3.0 =30.