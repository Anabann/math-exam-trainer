"use strict";

const subjects = [
  { id: "mat", title: "Математический анализ", short: "Матанализ", raw: mathTopics },
  { id: "linear", title: "Линейная алгебра и аналитическая геометрия", short: "Линал и геометрия", raw: linearTopics }
];
const activity = { theory: "Теория", practice: "Задачи" };
const modes = { now: "Проверять по одному", end: "Проверять в конце" };
const levels = { easy: "Базовый", medium: "Средний", exam: "Экзаменационный" };
const chapters = { sequence: mathChapters.sequence, ...linearChapters, ...courseChapters };
const extraPractice = { ...practiceMat, ...practiceLinear };
const figures = {
  shifts: [1010, 465, "Графики двух парабол с отмеченными вершинами (0, 0) и (2, −3).",
    "Сдвиг графика на две единицы вправо и три вниз переводит вершину из $(0,0)$ в $(2,-3)$."],
  jumps: [1010, 395, "График с выколотой точкой и график со скачком между двумя горизонтальными участками.",
    "Слева предел существует и отличается от значения функции. Справа левый и правый пределы различны."],
  tangent: [1010, 445, "Парабола, секущая между точками с абсциссами 1 и 3 и параллельная касательная при x равном 2.",
    "Для $y=x^2$ на $[1,3]$ наклон секущей и наклон касательной при $x=2$ равны $4$."],
  asymptotes: [1010, 465, "Две ветви рациональной функции по разные стороны вертикальной асимптоты, также показана наклонная асимптота.",
    "При $x\\to1$ ветви уходят вдоль прямой $x=1$. На бесконечности они приближаются к $y=x+1$."],
  area: [1010, 448, "Закрашенная область между прямой y равным x и параболой y равным x в квадрате от 0 до 1.",
    "Высота вертикального сечения равна $x-x^2$. Её интеграл даёт площадь закрашенной области."],
  roots: [1010, 455, "Три корня кубического уравнения на единичной окружности образуют равносторонний треугольник.",
    "Корни $w^3=-1$ имеют модуль $1$ и углы $\\frac{\\pi}{3}$, $\\pi$ и $\\frac{5\\pi}{3}$."],
  conics: [1080, 372, "Эллипс, гипербола и парабола на координатных осях. У каждой кривой отмечены фокусы.",
    "У эллипса и гиперболы по два фокуса. У параболы один фокус и директриса, показанная пунктиром."],
  surfaces: [1110, 680, "Схемы эллипсоида, однополостного и двуполостного гиперболоидов, конуса, эллиптического и гиперболического параболоидов.",
    "Сравни сечения. У однополостного гиперболоида есть сечение на любой высоте, у двуполостного между двумя полостями остаётся промежуток. У конуса самая узкая часть стягивается в вершину."]
};
const questionBank = new Map();
const legacyTopics = subjects.flatMap(subject => subject.raw.map(raw => {
  const [id, title, reference, theory, practice] = raw;
  const topic = { id, subject, title, reference };
  topic.questions = { theory, practice };
  for (const [kind, questions] of Object.entries(topic.questions)) {
    topic.questions[kind] = questions.map(([prompt, ...body], index) => {
      const key = [id, kind, index + 1].join("-");
      const question = { key, topic, prompt, answers: body.slice(0, 4), explanation: body[4] };
      if (kind === "practice") {
        question.level = index === 0 ? "easy" : "medium";
        question.steps = [practiceSetup[id][index], question.explanation];
      }
      questionBank.set(key, question);
      return question;
    });
  }
  for (const [source, level, prompt, answers, steps] of extraPractice[id]) {
    const key = id + "-practice-extra-" + source.replace(/~$/, "");
    const credit = source.startsWith("+") ? "Дополнительная задача"
      : (source.endsWith("~") ? "По Лунгу № " : "Лунгу № ") + source.replace(/~$/, "");
    const question = { key, topic, prompt, answers, steps, level, credit };
    topic.questions.practice.push(question);
    questionBank.set(key, question);
  }
  return topic;
}));
const topicBank = new Map(legacyTopics.map(topic => [topic.id, topic]));
const course = courseOrder.map((id, index) => {
  const [title, source, description, pages] = courseTopics[id];
  const topic = topicBank.get(id) ?? { id, subject: subjects[0], questions: { theory: [], practice: [] } };
  Object.assign(topic, { title, source, description, pages, number: index + 1, reference: "Конспект " + (index + 1) });
  topicBank.set(id, topic);
  for (const [questionIndex, item] of courseQuestions[id].entries()) {
    const [type, prompt, ...body] = item.split("\n").map(line => line.trim());
    const key = id + "-course-" + (questionIndex + 1);
    const question = { key, topic, prompt, answers: body.slice(0, 4) };
    if (type === "theory") {
      question.explanation = body[4];
      topic.questions.theory.push(question);
    } else {
      question.level = type;
      question.steps = body.slice(4);
      topic.questions.practice.push(question);
    }
    questionBank.set(key, question);
  }
  return topic;
});
for (const [topicId, keys] of Object.entries(courseQuestionMoves)) {
  const target = topicBank.get(topicId);
  for (const key of keys) {
    const question = questionBank.get(key);
    const kind = question.level ? "practice" : "theory";
    const source = question.topic.questions[kind];
    source.splice(source.indexOf(question), 1);
    target.questions[kind].push(question);
    question.topic = target;
  }
}
const linearCourse = legacyTopics.filter(topic => topic.subject.id === "linear");
const main = document.querySelector("main");
const storageStatus = document.querySelector("#storage-status");
const storageKey = "vector.math-exam-trainer.v1";
let state = { history: [], active: null, read: [], mode: "now", studyDone: [] };

try {
  const saved = localStorage.getItem(storageKey);
  if (saved) {
    const parsed = JSON.parse(saved);
    state = { ...state, ...parsed };
  }
} catch {
  storageStatus.textContent = "Сохранение в браузере недоступно";
}

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
    storageStatus.textContent = "Прогресс сохраняется в этом браузере";
  } catch {
    storageStatus.textContent = "Прогресс этой сессии не сохранится после закрытия";
  }
}

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (value === false || value == null) continue;
    if (name.startsWith("on")) node.addEventListener(name.slice(2), value);
    else node.setAttribute(name, value === true ? "" : value);
  }
  node.append(...children.flat().filter(child => child !== null && child !== undefined));
  return node;
}

const link = (text, href, style = "") => el("a", { href, class: "btn " + style }, text);
const button = (text, action, style = "", extra = {}) =>
  el("button", { type: "button", onclick: action, class: "btn " + style, ...extra }, text);
const row = (...children) => el("div", { class: "row" }, ...children);
const heading = (title, description) => el("header", { class: "heading" },
  el("h1", {}, title), description ? el("p", {}, description) : null);
const progressBar = (value, max, title) =>
  el("progress", { value, max: Math.max(1, max), "aria-label": title });
const plural = (number, forms) => {
  const unit = number % 10;
  const tens = number % 100;
  if (unit === 1 && tens !== 11) return forms[0];
  if (unit >= 2 && unit <= 4 && (tens < 12 || tens > 14)) return forms[1];
  return forms[2];
};

function topicList(subjectId) {
  if (subjectId === "mat") return course;
  if (subjectId === "linear") return linearCourse;
  return [...course, ...linearCourse];
}

function solvedKeys() {
  return new Set(state.history.flatMap(attempt => attempt.questions
    .filter(key => attempt.answers[key] === 0)));
}

function home() {
  const plot = plotCanvas("Площадь под графиком y = x² от 0 до 1");
  drawCoursePlot(plot, { fill: true });
  const solved = solvedKeys();
  const practiceCount = course.reduce((total, topic) => total + topic.questions.practice.length, 0);
  const read = course.filter(topic => state.read.includes(topic.id)).length;
  const next = course.find(topic => !state.read.includes(topic.id));
  const nextLink = next ? "#notes/mat/" + next.id : "#notes/mat";
  const hero = el("section", { class: "hero" },
    el("div", { class: "hero-body" },
      el("p", { class: "eyebrow" }, "Первый семестр"),
      el("h1", {}, "Математический ", el("em", {}, "анализ")),
      el("p", { class: "hero-summary" }, "Теория в порядке PDF, исходные упражнения с пошаговыми решениями и вопросы для устной подготовки."),
      row(link(read > 0 && next ? "Продолжить курс →" : next ? "Открыть первую главу →" : "К конспектам →", nextLink, "primary"),
        link(state.active ? "Продолжить тест" : "Задачи из PDF", state.active ? "#quiz" : "#study/all/source"))),
    el("figure", { class: "hero-art" }, plot,
      el("figcaption", {}, el("span", {}, "Площадь под графиком"), el("span", {}, String.raw`$\int_0^1 x^2\,dx=\frac13$`))),
    el("div", { class: "hero-stats" },
      el("span", {}, el("strong", {}, String(course.length)), " глав семестра"),
      el("span", {}, el("strong", {}, String(practiceCount + studyCount("source"))), " задач с разбором"),
      el("span", {}, el("strong", {}, read + "/" + course.length), " прочитано")));
  return [hero,
    el("section", { class: "section course-section" },
      el("div", { class: "heading row spread" }, el("h2", {}, "Программа семестра"),
        row(link("Устные вопросы", "#study/all/recall"),
          link("Экзаменационный тест", "#train/mat/all/practice/exam", "exam-link"))),
      ...courseGroups.map(group => curriculumGroup(group, solved))),
    el("aside", { class: "other-subject row spread" }, el("h2", {}, "Линейная алгебра и аналитическая геометрия"),
      row(link("Конспекты", "#notes/linear"), link("Тренировка", "#train/linear/all/practice")))];
}

function curriculumGroup(group, solved) {
  const topics = group.ids.map(id => topicBank.get(id));
  return el("section", { class: "course-group" },
    el("header", { class: "group-heading" }, el("span", { class: "group-symbol", "aria-hidden": "true" }, group.symbol),
      el("h3", {}, group.title)),
    el("ol", { class: "course-list", start: topics[0].number }, ...topics.map(topic => {
      const read = state.read.includes(topic.id);
      const questions = topic.questions.practice;
      const done = questions.filter(question => solved.has(question.key)).length;
      return el("li", { class: "course-row" },
        el("span", { class: "chapter-number", "aria-label": "Глава " + topic.number }, String(topic.number).padStart(2, "0")),
        el("a", { class: "lesson-link", href: "#notes/mat/" + topic.id },
          el("strong", {}, topic.title), el("span", {}, topic.description)),
        el("div", { class: "lesson-actions" },
          read ? el("span", { class: "read-mark", role: "img", "aria-label": "Прочитано", title: "Прочитано" }, "✓") : null,
          link(done ? "Тест · " + done + "/" + questions.length : "Тест", "#train/mat/" + topic.id + "/practice"),
          link("Из PDF · " + (sourceExercises[topic.id]?.length ?? 0), "#study/" + topic.id + "/source")));
    })));
}

function selectField(text, selected, options, onChange) {
  const select = el("select", { "aria-label": text, onchange: event => onChange(event.target.value) },
    ...options.map(([value, label]) => el("option", { value, selected: selected === value }, label)));
  return el("label", { class: "field" }, text, select);
}

const subjectOptions = [["all", "Оба предмета"], ...subjects.map(subject => [subject.id, subject.title])];

function articleBody(topic) {
  const sections = [];
  const body = [];
  for (const paragraph of chapters[topic.id].trim().split(/\n\s*\n/)) {
    if (paragraph.startsWith("## ")) {
      const [title, pages] = paragraph.slice(3).split(" | ");
      const id = "part-" + (sections.length + 1);
      sections.push({ title, id });
      body.push(el("h2", { id, tabindex: "-1" }, title,
        pages ? el("span", { class: "chapter-page-ref" }, "PDF · с. " + pages) : null));
    } else if (paragraph.startsWith("@@ ")) {
      const [label, ...lines] = paragraph.slice(3).split("\n");
      body.push(el("div", { class: "theory-block" },
        el("strong", {}, label), el("p", {}, lines.join(" "))));
    } else if (paragraph.startsWith("@figure ")) {
      const name = paragraph.slice(8);
      if (name === "riemann" || name === "polar") {
        body.push(name === "riemann" ? riemannFigure() : polarFigure());
        continue;
      }
      const [width, height, alt, caption] = figures[name];
      const src = "figures/" + name + ".png";
      body.push(el("figure", { class: "chapter-figure" },
        el("a", { href: src, target: "_blank", rel: "noopener", "aria-label": "Увеличить рисунок. " + alt },
          el("img", { src, width, height, alt, loading: "lazy", decoding: "async" })),
        el("figcaption", {}, caption)));
    } else if (paragraph.startsWith("$$")) {
      body.push(el("div", { class: "display-formula" }, paragraph));
    } else {
      body.push(el("p", {}, paragraph));
    }
  }
  const contents = el("nav", { class: "chapter-contents", "aria-label": "Содержание главы" },
    el("strong", {}, "В этой главе"), el("ul", {}, ...sections.map(({ title, id }) =>
      el("li", {}, el("button", { type: "button", onclick: () => {
        const target = document.getElementById(id);
        target.focus({ preventScroll: true });
        target.scrollIntoView({ block: "start" });
      } }, title)))));
  return el("div", { class: "chapter-layout" }, contents, el("article", { class: "chapter-prose" }, ...body));
}

function notesView(subjectId, topicId) {
  const topic = topicBank.get(topicId);
  if (topic) {
    const previous = course[topic.number - 2];
    const next = course[topic.number];
    const hasRead = state.read.includes(topic.id);
    const mark = button(hasRead ? "✓ Прочитано" : "Отметить прочитанным", event => {
      if (!state.read.includes(topic.id)) {
        state.read.push(topic.id);
        save();
      }
      event.currentTarget.textContent = "✓ Прочитано";
      event.currentTarget.disabled = true;
    }, "", { disabled: hasRead });
    return [el("section", { class: "chapter-page" },
      el("div", { class: "chapter-breadcrumb row" }, link("← К конспектам", "#notes/" + topic.subject.id),
        topic.number ? el("span", { class: "eyebrow" }, "Глава " + topic.number + " из " + course.length) : null),
      heading(topic.title, topic.number ? topic.description : topic.subject.short + " · " + topic.reference),
      topic.source ? el("p", { class: "source-note" },
        "По конспекту № " + topic.number + " «" + topic.source + "» · " + topic.pages + " стр.") : null,
      topic.number ? el("nav", { class: "row heading", "aria-label": "Упражнения к главе" },
        link("Задачи из PDF · " + sourceExercises[topic.id].length, "#study/" + topic.id + "/source"),
        link("Устные вопросы · " + courseRecall[topic.id].length, "#study/" + topic.id + "/recall")) : null,
      articleBody(topic),
      topic.id === "limits" ? el("p", { class: "source-note" },
        "Дополнительная тема курса ", el("a", { href: "#notes/mat/sequence" }, "«Числовые последовательности»")) : null,
      el("div", { class: "row chapter-actions" },
        link("Проверить теорию", "#train/" + topic.subject.id + "/" + topic.id + "/theory", "primary"),
        link("Решить задачи", "#train/" + topic.subject.id + "/" + topic.id + "/practice"),
        mark),
      topic.number ? el("nav", { class: "chapter-neighbors row spread", "aria-label": "Соседние главы" },
        previous ? link("← " + previous.title, "#notes/mat/" + previous.id) : el("span"),
        next ? link(next.title + " →", "#notes/mat/" + next.id) : null) : null)];
  }
  const subject = subjectId === "linear" ? "linear" : "mat";
  const subjectsNav = el("nav", { class: "row heading", "aria-label": "Конспекты по предметам" },
    ...subjects.map(entry => el("a", { class: "btn" + (entry.id === subject ? " primary" : ""),
      href: "#notes/" + entry.id, "aria-current": entry.id === subject ? "page" : null }, entry.short)));
  if (subject === "mat") {
    const solved = solvedKeys();
    return [heading("Конспекты по матанализу", "14 глав в порядке семестра."), subjectsNav,
      el("div", { class: "course-section" }, ...courseGroups.map(group => curriculumGroup(group, solved)))];
  }
  const cards = linearCourse.map(entry =>
    el("article", { class: "panel topic-card " + entry.subject.id },
      el("span", { class: "meta" }, entry.reference),
      el("h3", {}, entry.title),
      row(link("Читать", "#notes/" + entry.subject.id + "/" + entry.id),
        state.read.includes(entry.id) ? el("span", { class: "pill mint" }, "Прочитано") : null)));
  return [heading("Линейная алгебра и аналитическая геометрия"), subjectsNav,
    el("div", { class: "grid topics" }, ...cards)];
}

function shuffle(values) {
  const result = [...values];
  for (let last = result.length - 1; last > 0; last--) {
    const next = Math.floor(Math.random() * (last + 1));
    [result[last], result[next]] = [result[next], result[last]];
  }
  return result;
}

function newAttempt(keys, config) {
  const order = shuffle(keys);
  state.active = {
    ...config,
    syllabus: 2,
    id: Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8),
    questions: order,
    choices: Object.fromEntries(order.map(key => [key, shuffle([0, 1, 2, 3])])),
    answers: {},
    checked: {},
    index: 0
  };
  state.mode = config.mode;
  save();
  location.hash = "#quiz";
}

function trainView(subjectId, topicId, kind, level) {
  const config = {
    subject: subjectOptions.some(([id]) => id === subjectId) ? subjectId : "mat",
    topic: topicBank.has(topicId) ? topicId : "all",
    kind: Object.hasOwn(activity, kind) ? kind : "theory",
    mode: state.mode,
    level: Object.hasOwn(levels, level) ? level : "all",
    limit: topicBank.has(topicId) ? "all" : "10"
  };
  const form = el("div", { class: "panel config" });
  const pdfTraining = link("Задачи из PDF", "#study/all/source");
  const oralTraining = link("Устные вопросы", "#study/all/recall");
  function update(focusName) {
    const topics = config.topic === "sequence" && config.subject !== "linear"
      ? [...topicList(config.subject), topicBank.get("sequence")] : topicList(config.subject);
    if (!topics.some(topic => topic.id === config.topic)) config.topic = "all";
    const studyTopic = courseOrder.includes(config.topic) ? config.topic : "all";
    pdfTraining.href = "#study/" + studyTopic + "/source";
    oralTraining.href = "#study/" + studyTopic + "/recall";
    pdfTraining.textContent = "Задачи из PDF · " + (sourceExercises[studyTopic]?.length ?? studyCount("source"));
    oralTraining.textContent = "Устные вопросы · " + (courseRecall[studyTopic]?.length ?? studyCount("recall"));
    const pool = topics.filter(topic => config.topic === "all" || config.topic === topic.id)
      .flatMap(topic => topic.questions[config.kind])
      .filter(question => config.kind === "theory" || config.level === "all" || question.level === config.level);
    const keys = pool.map(question => question.key);
    const counts = [5, 10, 20].filter(count => count < keys.length)
      .map(count => [String(count), String(count)]);
    counts.push(["all", "Все (" + keys.length + ")"]);
    if (!counts.some(([value]) => value === config.limit)) {
      config.limit = counts.length > 1 ? counts[counts.length - 2][0] : "all";
    }
    const set = name => value => {
      config[name] = value;
      update(name);
    };
    const fields = el("div", { class: "fields" },
      selectField("Предмет", config.subject, subjectOptions, set("subject")),
      selectField("Тема", config.topic, [["all", "Все темы"], ...topics.map(topic => [topic.id, topic.title])], set("topic")),
      selectField("Тип теста", config.kind, Object.entries(activity), set("kind")),
      config.kind === "practice" ? selectField("Сложность", config.level, [["all", "Любая"], ...Object.entries(levels)], set("level")) : null,
      selectField("Количество заданий", config.limit, counts, set("limit")));
    if (focusName) {
      const names = config.kind === "practice" ? ["subject", "topic", "kind", "level", "limit"] : ["subject", "topic", "kind", "limit"];
      const position = names.indexOf(focusName);
      fields.querySelectorAll("select")[position]?.setAttribute("data-return-focus", "");
    }
    const checkMode = (value, description) => el("label", { class: "radio-card" },
      el("input", { type: "radio", name: "mode", value, checked: config.mode === value, onchange: () => {
        config.mode = value;
        state.mode = value;
        save();
      } }), el("span", {}, el("strong", {}, modes[value]), el("br"), el("span", { class: "meta" }, description)));
    const start = button(state.active ? "Начать вместо текущего" : "Начать тест", () => {
      const chosen = shuffle(keys).slice(0, config.limit === "all" ? keys.length : Number(config.limit));
      newAttempt(chosen, { subject: config.subject, topic: config.topic, kind: config.kind, mode: config.mode, level: config.level });
    }, "primary", { disabled: keys.length === 0 });
    form.replaceChildren(fields,
      el("fieldset", {}, el("legend", {}, "Проверка ответов"),
        el("div", { class: "grid cols" },
          checkMode("now", "Проверка и объяснение после каждого задания."),
          checkMode("end", "До сдачи можно возвращаться и менять ответы."))),
      row(start, el("span", { class: "meta", role: "status" }, keys.length ? "Доступно заданий: " + keys.length : "Для этих настроек заданий нет."),
        state.active ? link("Продолжить текущий тест", "#quiz") : null),
      state.active ? el("p", { class: "meta" }, "Новый тест заменит незавершённый. Результаты завершённых тестов сохранятся.") : null);
    form.querySelector("[data-return-focus]")?.focus();
  }
  update();
  return [heading("Тест с вариантами ответа"),
    el("nav", { class: "row heading", "aria-label": "Формат тренировки" }, pdfTraining, oralTraining), form];
}

function completedCount(attempt) {
  const answered = attempt.mode === "now" ? attempt.checked : attempt.answers;
  return attempt.questions.filter(key => Object.hasOwn(answered, key)).length;
}

function finish(attempt) {
  if (completedCount(attempt) !== attempt.questions.length) return;
  const { id, questions, answers, subject, topic, kind, mode, level, syllabus } = attempt;
  state.history.unshift({ id, questions, answers, subject, topic, kind, mode, level, syllabus, date: new Date().toISOString() });
  state.active = null;
  save();
  location.hash = "#result/" + id;
}

function exerciseTags(question) {
  if (!question.level) return null;
  return row(el("span", { class: "pill level-" + question.level }, levels[question.level]),
    question.credit ? el("span", { class: "meta" }, question.credit) : null);
}

function solution(question) {
  if (!question.steps) return el("p", {}, question.explanation);
  return el("div", { class: "solution" },
    el("h2", {}, "Решение по шагам"),
    el("ol", {}, ...question.steps.map(step => el("li", {}, step))),
    el("p", { class: "solution-answer" }, el("strong", {}, "Ответ "), question.answers[0]));
}

function attemptRoute(attempt) {
  return ["#train", attempt.subject, attempt.topic, attempt.kind, attempt.level ?? "all"].join("/");
}

function quizView() {
  const attempt = state.active;
  if (!attempt) return [heading("Текущего теста нет"), link("Выбрать тест", "#train", "primary")];
  const key = attempt.questions[attempt.index];
  const question = questionBank.get(key);
  const locked = attempt.checked[key] === true;
  const last = attempt.index === attempt.questions.length - 1;
  const selected = attempt.answers[key];
  const count = completedCount(attempt);
  const total = attempt.questions.length;
  const move = index => {
    attempt.index = index;
    save();
    render("question");
  };
  const action = attempt.mode === "now" && !locked
    ? button("Проверить", () => {
      if (!Object.hasOwn(attempt.answers, key)) return;
      attempt.checked[key] = true;
      save();
      render("feedback");
    }, "primary", { disabled: selected === undefined })
    : last
      ? button("Завершить тест", () => finish(attempt), "primary", { disabled: count < total })
      : button("Далее →", () => move(attempt.index + 1), "primary");
  const choices = attempt.choices[key].map(index => {
    const style = locked ? (index === 0 ? " correct" : index === selected ? " wrong" : "") : "";
    return el("label", { class: "choice" + style },
      el("input", { type: "radio", name: "answer", value: index, disabled: locked, checked: index === selected,
        onchange: () => {
          attempt.answers[key] = index;
          save();
          if (attempt.mode === "now") action.disabled = false;
          else {
            const currentCount = completedCount(attempt);
            meter.value = currentCount;
            label.textContent = currentCount + " из " + total + " отвечено";
            navigation.children[attempt.index].classList.add("answered");
            if (last) action.disabled = currentCount < total;
            if (remaining) remaining.hidden = currentCount === total;
          }
        } }), el("span", { class: "choice-content" }, question.answers[index]));
  });
  const meter = progressBar(count, total, "Прогресс текущего теста");
  const label = el("span", { class: "meta", "aria-live": "polite" }, count + " из " + total + (attempt.mode === "now" ? " проверено" : " отвечено"));
  const navigation = attempt.mode === "end" ? row(...attempt.questions.map((entry, index) => el("button", {
    type: "button", class: "step" + (Object.hasOwn(attempt.answers, entry) ? " answered" : ""),
    "aria-label": "К заданию " + (index + 1), "aria-current": index === attempt.index ? "step" : null, onclick: () => move(index)
  }, String(index + 1)))) : null;
  const feedback = locked ? el("div", {
    class: "feedback" + (selected === 0 ? "" : " wrong"), id: "feedback", tabindex: "-1", role: "status"
  }, el("strong", {}, selected === 0 ? "Верно" : question.steps ? "Есть ошибка" : "Правильный ответ — " + question.answers[0]),
  solution(question)) : null;
  const remaining = attempt.mode === "end" && last ? el("p", { class: "meta", hidden: count === total },
    "Чтобы завершить тест, ответь на оставшиеся задания.") : null;
  return [el("section", { class: "quiz-wrap" },
    el("div", { class: "row spread heading" }, link("← К настройкам теста", attemptRoute(attempt)), label),
    meter,
    el("article", { class: "panel quiz" },
      el("div", { class: "row spread" }, el("span", { class: "pill" }, question.topic.title),
        el("span", { class: "meta" }, activity[attempt.kind] + " · " + (attempt.index + 1) + " / " + total)),
      exerciseTags(question),
      el("h1", { id: "question", tabindex: "-1" }, question.prompt),
      el("fieldset", { "aria-labelledby": "question" }, el("div", { class: "choices" }, ...choices)),
      feedback,
      navigation,
      remaining,
      el("div", { class: "row spread" },
        attempt.mode === "end" && attempt.index > 0 ? button("← Назад", () => move(attempt.index - 1)) : el("span"),
        action)))];
}

function attemptTitle(attempt) {
  if (!attempt.syllabus && attempt.subject === "mat") {
    const legacy = mathTopics.find(([id]) => id === attempt.topic);
    if (legacy) return legacy[1];
  }
  return topicBank.get(attempt.topic)?.title
    ?? subjects.find(subject => subject.id === attempt.subject)?.short
    ?? "Оба предмета";
}

function score(attempt) {
  return attempt.questions.filter(key => attempt.answers[key] === 0).length;
}

function resultView(id) {
  const attempt = state.history.find(entry => entry.id === id);
  if (!attempt) return [heading("Результат недоступен"), link("К прогрессу", "#progress")];
  const correct = score(attempt);
  const mistakes = attempt.questions.filter(key => attempt.answers[key] !== 0);
  const review = attempt.questions.map((key, index) => {
    const question = questionBank.get(key);
    const answer = attempt.answers[key];
    const valid = answer === 0;
    return el("details", { open: !valid },
      el("summary", {}, (index + 1) + ". " + (valid ? "Верно · " : "Ошибка · ") + question.prompt),
      el("div", { class: "meta" }, "Твой ответ — " + (question.answers[answer] ?? "пропуск")),
      el("div", {}, el("strong", {}, "Правильный ответ — "), question.answers[0]),
      exerciseTags(question),
      question.steps ? solution(question) : el("div", {}, question.explanation),
      el("div", {}, link("Конспект темы", "#notes/" + question.topic.subject.id + "/" + question.topic.id)));
  });
  return [el("section", { class: "quiz-wrap" },
    heading("Результат теста", attemptTitle(attempt) + " · " + activity[attempt.kind]),
    el("div", { class: "panel note" },
      el("h2", {}, correct + " из " + attempt.questions.length + " верно"),
      progressBar(correct, attempt.questions.length, "Доля правильных ответов"),
      row(link("Выбрать новый тест", attemptRoute(attempt), "primary"),
        mistakes.length && !state.active ? button("Повторить ошибки", () => {
          newAttempt(mistakes, { subject: attempt.subject, topic: attempt.topic, kind: attempt.kind, mode: attempt.mode, level: attempt.level });
        }) : null)),
    el("div", { class: "reviews" }, el("h2", {}, "Разбор заданий"), ...review))];
}

function progressView() {
  const solved = solvedKeys();
  const courseRead = course.filter(topic => state.read.includes(topic.id)).length;
  const courseKeys = course.flatMap(topic => [...topic.questions.theory, ...topic.questions.practice].map(question => question.key));
  const courseDone = courseKeys.filter(key => solved.has(key)).length;
  const stats = [[courseRead + " / " + course.length, "Главы по матанализу"], [courseDone + " / " + courseKeys.length, "Задания по матанализу решены"],
    [state.studyDone.length + " / " + (studyCount("source") + studyCount("recall")), "Самостоятельные задания"],
    [state.history.length, "Завершённые тесты"]];
  const bySubject = subjects.map(subject => {
    const topics = topicList(subject.id);
    const keys = topics.flatMap(topic => [...topic.questions.theory, ...topic.questions.practice].map(question => question.key));
    const done = keys.filter(key => solved.has(key)).length;
    const count = topics.filter(topic => state.read.includes(topic.id)).length;
    return el("div", { class: "panel note" }, el("h3", {}, subject.title),
      el("p", { class: "meta" }, done + " из " + keys.length + " заданий решено верно · " + count + " " +
        plural(count, ["конспект прочитан", "конспекта прочитано", "конспектов прочитано"])),
      progressBar(done, keys.length, "Прогресс по предмету " + subject.short));
  });
  const history = state.history.map(attempt => el("div", { class: "row spread history-item" },
    el("div", {}, el("strong", {}, attemptTitle(attempt) + " · " + activity[attempt.kind]),
      el("p", { class: "meta" }, new Date(attempt.date).toLocaleDateString("ru-RU") + " · " + score(attempt) + " / " + attempt.questions.length)),
    link("Открыть разбор", "#result/" + attempt.id)));
  return [heading("Прогресс", "История, прочитанные конспекты и незавершённый тест сохраняются в этом браузере."),
    el("div", { class: "stats" }, ...stats.map(([value, label]) => el("div", { class: "panel stat" }, el("strong", {}, String(value)), label))),
    el("section", { class: "section grid cols", "aria-label": "Прогресс по предметам" }, ...bySubject),
    state.active ? el("section", { class: "section panel note" }, el("h2", {}, "Незавершённый тест"),
      el("p", {}, attemptTitle(state.active) + " · " + completedCount(state.active) + " из " + state.active.questions.length), row(link("Продолжить", "#quiz", "primary"))) : null,
    el("section", { class: "section" }, el("div", { class: "heading" }, el("h2", {}, "История тестов")),
      el("div", { class: "panel" }, ...(history.length ? history : [el("p", { class: "muted" }, "Здесь появятся результаты завершённых тестов.")])) )];
}

function render(focusId) {
  const [page = "home", a, b, c, d] = (location.hash.slice(1) || "home").split("/");
  const views = { home, notes: notesView, train: trainView, study: studyView, quiz: quizView, result: resultView, progress: progressView };
  const view = Object.hasOwn(views, page) ? views[page] : home;
  const section = ["quiz", "result", "study"].includes(page) ? "train" : page;
  document.querySelectorAll("[data-nav]").forEach(anchor => {
    if (anchor.dataset.nav === section) anchor.setAttribute("aria-current", "page");
    else anchor.removeAttribute("aria-current");
  });
  main.dataset.page = page;
  main.replaceChildren(...view(a, b, c, d).filter(Boolean));
  if (typeof renderMathInElement === "function") {
    renderMathInElement(main, {
      delimiters: [
        { left: "$$", right: "$$", display: true },
        { left: "$", right: "$", display: false }
      ],
      output: "htmlAndMathml",
      throwOnError: false,
      strict: "ignore"
    });
  }
  if (focusId) document.getElementById(focusId)?.focus();
}

window.addEventListener("hashchange", () => {
  if (location.hash === "#content") {
    main.focus();
    return;
  }
  render();
  window.scrollTo(0, 0);
  main.focus({ preventScroll: true });
});
render();
