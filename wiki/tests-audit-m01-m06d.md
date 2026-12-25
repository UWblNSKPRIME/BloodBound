# Аудит тестов M01–M06d

Метод: для каждой `priv fn` в `main.blood` проверялось наличие вызовов вне определения. Исходно: 224 функции, 38 без единого вызова (векторные арифметика/normalized/project/clamp, `clamp_dynamic_f64`, `wrap_diff_f64`, `approach_angle_f64`, `weights_catmul4_f64`, часть maybe/algorithm). Дописаны тесты: mathcommon coverage, vectors coverage, interpolation weights coverage, maybe coverage, algorithm coverage. После: 224/224 функций вызываются как минимум в одном тесте, 19/19 тестов зелёные.
