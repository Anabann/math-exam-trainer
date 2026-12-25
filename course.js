const courseGroups = [
  { title: "Функции и пределы", symbol: "lim", ids: ["functions", "limits"] },
  { title: "Дифференциальное исчисление", symbol: "f′", ids: ["derivatives", "derivative-methods", "meanvalue", "graphs"] },
  { title: "Неопределённый интеграл", symbol: "∫", ids: ["indefinite", "parts", "rational", "irrational", "trig-integrals"] },
  { title: "Определённый и несобственный интегралы", symbol: "∫ₐᵇ", ids: ["definite", "improper", "applications"] }
];

const courseTopics = {
  functions: ["Функция", "Функция", "Область определения, свойства, обратная функция и композиция", 8],
  limits: ["Предел функции", "Предел функции", "Односторонние и замечательные пределы, сравнение бесконечно малых", 14],
  derivatives: ["Производная I", "Производная 1", "Определение, касательная, дифференцируемость и правила", 6],
  "derivative-methods": ["Производная II", "Производная 2", "Обратная, параметрическая и неявная функции, дифференциал", 3],
  meanvalue: ["Теоремы о среднем и правило Лопиталя", "Теоремы о среднем значении, Правило Лопиталя", "Ферма, Ролль, Коши, Лагранж и раскрытие неопределённостей", 7],
  graphs: ["Исследование функции", "Исследование ф-ции", "Монотонность, экстремумы, выпуклость и асимптоты", 12],
  indefinite: ["Первообразная и замена переменной", "Неопр. интеграл. Замена переменной", "Таблица первообразных, подведение под дифференциал", 7],
  parts: ["Интегрирование по частям", "Неопр. интеграл. Интегрирование по частям", "Выбор u и dv, повторное применение, возврат к исходному интегралу", 2],
  rational: ["Рациональные дроби", "Неопределённый интеграл. Рациональные функции", "Деление многочленов и разложение на простейшие дроби", 3],
  irrational: ["Иррациональные выражения", "Неопр. интеграл. Иррациональные выражения", "Рационализирующие подстановки, дифференциальный бином", 3],
  "trig-integrals": ["Тригонометрические интегралы", "Неопр. интеграл. Тригонометрические функции", "Степени, рациональные выражения от синуса и косинуса, подстановки", 5],
  definite: ["Определённый интеграл", "Определённый интеграл", "Суммы Римана, свойства, формула Ньютона–Лейбница", 8],
  improper: ["Несобственный интеграл", "Несобственный интеграл", "Два рода интегралов, сравнение, абсолютная сходимость", 4],
  applications: ["Приложения определённого интеграла", "Приложения определённого интеграла", "Площадь, объём, длина дуги и поверхность вращения", 8]
};

const courseOrder = courseGroups.flatMap(group => group.ids);

// Keep saved question keys and their answer order when a topic is split.
const courseQuestionMoves = {
  "derivative-methods": ["derivatives-theory-3", "derivatives-practice-3", "derivatives-practice-extra-7.2.10"],
  parts: ["indefinite-theory-2", "indefinite-practice-extra-8.2.21", "indefinite-practice-extra-8.2.27"],
  rational: ["indefinite-theory-3", "indefinite-practice-2", "indefinite-practice-extra-8.3.14"],
  irrational: ["indefinite-practice-4"],
  "trig-integrals": ["indefinite-practice-3", "indefinite-practice-extra-8.5.2"],
  applications: ["definite-theory-2", "definite-practice-2", "definite-practice-3", "definite-practice-extra-9.3.5",
    "definite-practice-extra-9.3.6", "definite-practice-extra-9.3.145", "definite-practice-extra-9.3.96"]
};
