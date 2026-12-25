const studyModes = {
  source: { title: "Задачи из PDF", bank: sourceExercises, action: "Показать решение" },
  recall: { title: "Теория по конспектам", bank: courseRecall, action: "Показать ответ" }
};

function studyKey(id, mode, label) {
  return [mode, id, label].join("/");
}

function studyCount(mode) {
  return course.reduce((total, topic) => total + (studyModes[mode].bank[topic.id]?.length ?? 0), 0);
}

function studyView(topicId, requestedMode) {
  const mode = Object.hasOwn(studyModes, requestedMode) ? requestedMode : "source";
  const { title, bank, action } = studyModes[mode];
  const topic = course.find(entry => entry.id === topicId);
  const tabs = el("nav", { class: "row heading", "aria-label": "Виды самостоятельной работы" },
    ...Object.entries(studyModes).map(([id, entry]) => el("a", {
      href: "#study/" + (topic?.id ?? "all") + "/" + id,
      class: "btn" + (mode === id ? " primary" : ""), "aria-current": mode === id ? "page" : null
    }, entry.title)));
  if (!topic) {
    return [heading(title, mode === "source"
      ? "Условия из конспектов со страницами и номерами. Решения открываются по запросу."
      : "Вопросы для устного ответа по определениям, теоремам и доказательствам."),
    tabs, el("div", { class: "grid topics" }, ...course.map(entry => {
      const exercises = bank[entry.id] ?? [];
      const done = exercises.filter(task => state.studyDone.includes(studyKey(entry.id, mode, task.label))).length;
      return el("article", { class: "panel topic-card" }, el("span", { class: "meta" }, "Глава " + entry.number),
        el("h3", {}, entry.title), el("p", { class: "meta" }, done + " из " + exercises.length + " отмечено"),
        link("Открыть задания", "#study/" + entry.id + "/" + mode));
    }))];
  }

  const exercises = bank[topic.id] ?? [];
  const stack = el("div", { class: "study-stack" });
  const counter = el("p", { class: "meta", "aria-live": "polite" });
  const searchStatus = el("p", { class: "meta", "aria-live": "polite", hidden: true });
  const search = el("input", { type: "search", placeholder: mode === "source" ? "Например, 7.2.13" : "Например, производная",
    oninput: () => {
      const query = search.value.trim().toLocaleLowerCase("ru");
      let found = 0;
      exercises.forEach((task, index) => {
        const matches = (task.label + " " + task.prompt).toLocaleLowerCase("ru").includes(query);
        stack.children[index].hidden = !matches;
        if (matches) found++;
      });
      searchStatus.hidden = !query;
      searchStatus.textContent = found ? "Найдено: " + found : "По этому запросу заданий нет.";
    }
  });
  function updateCount() {
    const done = exercises.filter(task => state.studyDone.includes(studyKey(topic.id, mode, task.label))).length;
    counter.textContent = done + " из " + exercises.length + " отмечено";
  }
  updateCount();
  for (const task of exercises) {
    const key = studyKey(topic.id, mode, task.label);
    const marked = state.studyDone.includes(key);
    const status = el("span", { class: "read-mark", hidden: !marked, "aria-label": "Выполнено" }, "✓");
    const check = button(marked ? "Снять отметку" : "Отметить выполненным", event => {
      const position = state.studyDone.indexOf(key);
      if (position === -1) state.studyDone.push(key);
      else state.studyDone.splice(position, 1);
      status.hidden = position !== -1;
      event.currentTarget.textContent = position === -1 ? "Снять отметку" : "Отметить выполненным";
      save();
      updateCount();
    });
    const label = task.page ? "PDF № " + topic.number + " · стр. " + task.page + " · " + task.label : "Вопрос " + task.label;
    const graph = topic.id === "graphs" && mode === "source" ? el("img", { class: "solution-graph",
      src: "figures/source/" + task.label.slice(2) + ".png", alt: "График функции из упражнения " + task.label,
      width: 760, height: 394, loading: "lazy", decoding: "async" }) : null;
    stack.append(el("article", { class: "panel study-task" },
      el("header", { class: "row spread" }, el("span", { class: "meta" }, label), status),
      el("h2", {}, task.prompt),
      el("details", {}, el("summary", {}, action),
        mode === "source" ? solution({ steps: task.steps, answers: [task.answer] })
          : el("div", { class: "recall-answer" }, el("p", {}, task.answer),
            task.steps.length ? el("ol", {}, ...task.steps.map(step => el("li", {}, step))) : null),
        graph, row(check))));
  }
  return [el("div", { class: "chapter-breadcrumb row" },
    link("← Все темы", "#study/all/" + mode), link("Конспект главы", "#notes/mat/" + topic.id), counter),
    heading(topic.title, mode === "source" ? "Сначала реши самостоятельно, затем сверь ход решения." : "Сформулируй ответ своими словами, затем сравни."),
    tabs, el("label", { class: "field study-search" }, mode === "source" ? "Поиск по номеру или условию" : "Поиск по вопросу", search),
    searchStatus, stack];
}
