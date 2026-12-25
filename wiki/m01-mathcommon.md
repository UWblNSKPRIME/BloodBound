# M01 — Ядро-математика (StarMathCommon)

Оригинал: `OpenStarbound/source/core/StarMathCommon.hpp` (326 строк, прочитан полностью).
Методика REA: инвентаризация символов -> трассировка зависимостей -> порт с паритетом -> тесты.

## Что перенесено в BloodBound/main.blood (ns bloodbound)
- Константы double :13-17 -> PI, RAD2DEG, DEG2RAD (1/rad2deg вычислено), SQRT2, LOG2E.
- square/cube :115-122 (f64 и i64 варианты; Blood без generics-мономорфизации C++ шаблонов дает явные варианты).
- clamp :150-157 -> clamp_i64/f64, clamp_dynamic_*; clampMagnitude :140-147.
  Квирк оригинала: инвертированные границы clamp дают max-параметр (outer min) — сохранён.
- ipart/fpart/rfpart :125-137 через std floor (не trunc). rfpart(целое)==1.0, не 0.
- pmod :202-205, pfmod :209-214 (m==0 -> a), wrapDiff :222-233, wrapDiffF :237-248.
- intPow :160-173 (бинарное возведение, p>=0; отрицательный p в C++ — assert/UB, в порту не определён),
  isPowerOf2 :176-180, ceilPowerOf2 :182-192 (ceilPowerOf2(0)==0 через @overflow(wrap)),
  countSetBits :49-56.
- floatToByte :297-301 (усечение, не округление: 0.5->127), byteToFloat :304-306, randn :310-312, cycleIncrement :318-323.
- constrainAngle :259-264 / angleDiff :269-274 через % на f64 (аналог fmod), approach :279-287, approachAngle :292-294.

## Отложено (явно)
- nearEqual/nearZero/log2/sigmoid/ppow (:39-102, :195-197, :253-255): нужны epsilon/min_positive и exp/pow/log;
  в Blood есть f64 методы, но бит-паритет с C++ libm не доказан — вынести в M01b отдельным коммитом с таблицей расхождений.
- Скрытая зависимость оригинала: min/max берутся из StarConfig.hpp:38-39 через PCH, в заголовке не объявлены.

## Тесты (из формул оригинала)
- clamp(5,10,0)==0, clampDynamic==5, clampMagnitude(-7,3)==-3
- pmod/pfmod(-1,10)==9, pfmod(5,0)==5, wrapDiff(10,109,100)==1
- ipart(-1.25)==-2, fpart==0.75, rfpart==0.25, rfpart(2.0)==1.0
- ceilPowerOf2: 0->0, 1->1, 3->4, 5->8; intPow(2,10)==1024; floatToByte(0.5)==127

## Проверка
blood test (2 теста), blood check ok, lint: priv-хелперы во избежание unwired_export;
build --release --opt 2 собирает и запускает "bloodbound M01 ok".