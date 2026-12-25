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
lerp=4; cubic/catmul на линейных данных =15 и концы f1/f2; hermite/quintic в 0.5 =4; sinEase(0)=f0; getBound2: (2.5->2,3,.5), (3.0->2,3,1.0), Wrap(-0.5->3,0,.5); listInterpolate2 в 1.5 =15, в 3.0 =30.# M03b — Интерполяция: Bound4, обратные и параметрические (StarInterpolation :249-450)

## Перенесено
- getBound4 :262-327 (anchor i1, четыре краевых случая, offset относительно сдвинутого i1: краевые значения -1/+1/+2); верность индексов для extent>=4 (ниже 4 оригинал имеет UB/OOB, только <=1 отсечён :264 — в Blood не воспроизводим OOB, вызывающие обязаны extent>=4 для listInterpolate4).
- listInterpolate4 :344-356 поверх Vec<f64> с Cubic4-весами (Catmul4-веса эквивалентны по значениям, другая ассоциация).
- inverseLinearInterpolateLower/Upper :366-415: окно поиска [1, n-1) как в оригинале (последний элемент не кандидат сверху), dist==0 -> Lower ipos / Upper ipos+1.
- parametricInterpolate2 :418-432 (всегда Lower внутри); lerpWithLimit :38-43 поднят до (has_limit,limit) вместо Maybe (полный Maybe — M04).

## Проверка векторов саб-агента
Карта M03 от саб-агента сверена с кодом; вектор t=50 на [0,10,20,100] не взят в тесты (пересчёт по :371-382 даёт сегмент [20,100] -> 2.375, не 5.0 из карты).

## Тесты
Bound4 Clamp 2.5->{1,2,3,4,.5}, 0->{0,1,2,3,-1}; Wrap 0->{4,0,1,2,0}; inverseLower 15->1.5, 5->0.5, -5->-0.5; dup Lower 1.0/Upper 2.0; parametric=150; lerpWithLimit >лимит->f1, ==лимит->lerp; listInterpolate4(2.5)=25.