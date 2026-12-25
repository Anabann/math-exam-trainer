function plotCanvas(label) {
  return el("canvas", { class: "plot", width: 720, height: 390, role: "img", "aria-label": label });
}

function drawCoursePlot(canvas, { fill = false, divisions = 0 } = {}) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { width, height } = canvas;
  const originX = 88;
  const originY = 319;
  const x = t => originX + t * 477;
  const y = t => originY - t * 213;
  const line = (x1, y1, x2, y2) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  };
  ctx.fillStyle = "#111d48";
  ctx.fillRect(0, 0, width, height);
  ctx.lineWidth = 1;
  ctx.strokeStyle = "#31416e";
  for (let i = 0; i <= 12; i++) line(x(i / 10), 30, x(i / 10), 348);
  for (let i = 0; i <= 12; i++) line(58, y(i / 10), 659, y(i / 10));

  if (fill) {
    const grad = ctx.createLinearGradient(0, y(1), 0, originY);
    grad.addColorStop(0, "#4589f4b0");
    grad.addColorStop(1, "#4589f438");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x(0), y(0));
    for (let i = 0; i <= 100; i++) ctx.lineTo(x(i / 100), y((i / 100) ** 2));
    ctx.lineTo(x(1), y(0));
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#638ed8";
    line(x(1), y(1), x(1), y(0));
  }

  for (let i = 0; i < divisions; i++) {
    const right = (i + 1) / divisions;
    const left = i / divisions;
    const rectangle = [x(left), y(right ** 2), x(right) - x(left), originY - y(right ** 2)];
    ctx.fillStyle = "#4589f464";
    ctx.fillRect(...rectangle);
    ctx.strokeStyle = "#85b5ff";
    ctx.strokeRect(...rectangle);
  }

  ctx.strokeStyle = "#a9b8e4";
  line(58, originY, 665, originY);
  line(originX, 348, originX, 26);
  ctx.font = "22px Georgia";
  ctx.fillStyle = "#dde7ff";
  ctx.fillText("x", 673, originY + 5);
  ctx.fillText("y", originX - 18, 30);
  ctx.fillText("0", originX - 23, originY + 25);
  ctx.fillText("1", x(1) - 5, originY + 25);
  ctx.fillText("1", originX - 23, y(1) + 7);
  ctx.fillStyle = "#ddff91";
  ctx.fillText("y = x²", x(.76), y(.95));
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#ddff91";
  ctx.beginPath();
  ctx.moveTo(x(0), y(0));
  for (let i = 1; i <= 113; i++) ctx.lineTo(x(i / 100), y((i / 100) ** 2));
  ctx.stroke();
}

function riemannFigure() {
  const canvas = plotCanvas("Прямоугольники суммы Римана для y = x² на отрезке от 0 до 1");
  const output = el("output", { for: "riemann-divisions", "aria-live": "polite" });
  const slider = el("input", { id: "riemann-divisions", type: "range", min: 2, max: 32, value: 4, oninput: update });
  function update() {
    const n = Number(slider.value);
    const sum = (n + 1) * (2 * n + 1) / (6 * n ** 2);
    const rectangles = plural(n, ["прямоугольник", "прямоугольника", "прямоугольников"]);
    output.value = n + " " + rectangles + " · сумма " + sum.toLocaleString("ru-RU", { maximumFractionDigits: 4 });
    drawCoursePlot(canvas, { divisions: n });
  }
  update();
  return el("figure", { class: "chapter-figure interactive-figure" }, canvas,
    el("figcaption", {}, "Правые концы дают высоты прямоугольников. При измельчении разбиения сумма приближается к площади 1/3."),
    el("label", {}, "Число прямоугольников", slider), output);
}

function polarFigure() {
  const canvas = plotCanvas("Круг r = 2 cos θ и его полярный сектор между двумя лучами");
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#111d48";
    ctx.fillRect(0, 0, 720, 390);
    ctx.strokeStyle = "#8c9ecd";
    ctx.beginPath();
    ctx.moveTo(100, 195);
    ctx.lineTo(620, 195);
    ctx.moveTo(197, 34);
    ctx.lineTo(197, 356);
    ctx.stroke();
    ctx.fillStyle = "#6e9ff080";
    ctx.beginPath();
    ctx.moveTo(197, 195);
    for (let i = 0; i <= 100; i++) {
      const angle = 0.18 + i * 0.0065;
      const radius = 282 * Math.cos(angle);
      ctx.lineTo(197 + radius * Math.cos(angle), 195 - radius * Math.sin(angle));
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#aacaff";
    ctx.stroke();
    ctx.strokeStyle = "#ddff91";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(338, 195, 141, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.fillStyle = "#dde7ff";
    ctx.font = "25px Georgia";
    ctx.fillText("x", 630, 202);
    ctx.fillText("y", 177, 38);
    ctx.fillText("O", 169, 223);
    ctx.fillText("r = 2 cos θ", 494, 126);
  }
  return el("figure", { class: "chapter-figure" }, canvas,
    el("figcaption", {}, "Полярный сектор вырезают два луча из начала координат и дуга кривой."));
}
