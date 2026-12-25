# M15c — протокол декоратора behavior-tree (init/resume без корутин)

Источник: game/StarBehaviorState.cpp:239-275 (декоратор), :186-201 (общий сброс состояния), :295-351 (sequence/selector/parallel resume по индексу — порт уже совпадал).

## Что портировано
- BtNode.action у декоратора = индекс декоратор-функции (bt_node_decorator ставит action=-1; отсутствующая строка таблиц = legacy passthrough: init Running, on_success Success, on_failure Failure — обратная совместимость со старыми тестами).
- Таблицы preset: dec_init/dec_succ/dec_fail (Vec<i64> в BehaviorRunner и параметрами bt_run_node), коды статусов 0 Invalid/1 Success/2 Failure/3 Running(=yield).
- BtState получил поля phase/pending (инициализация декоратора только при пустом состоянии, cpp:242; init без dt).
- Алгоритм ветки kind==1 повторяет cpp:239-275: init может завершить без ребёнка (Success/Failure/Invalid -> возврат, состояние сброшено); цикл while Running: ребёнок с persistent child-state; терминальный статус ребёнка -> resume через dec_on_success/dec_on_failure; результат Running -> повторный запуск ребёнка в том же тике со свежим состоянием; ребёнок Running/Invalid -> декоратор Running с сохранённым состоянием (:267-268). Общий сброс при не-Running (:197-198) сохранён финалом bt_run_node.
- Расхождения (задокументированы): Lua-корутины заменены табличным протоколом (трансформация статуса — таблицы, а не скрипт); parallel в порту запускает всех детей (оригинал выходит досрочно при пороге, cpp:345-347; статусы совпадают, состояния детей могут расходиться) — осталось как есть.

## Тесты
test "M15c decorator protocol": инвертирующий декоратор поверх sequence [Running,Running,Success]: тики Running, Running, Failure; init=Failure -> декоратор Failure без запуска ребёнка (state пуст); on_failure инверсия Failure->Success.
