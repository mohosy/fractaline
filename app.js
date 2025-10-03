const presetEl = document.getElementById("preset");
const itersEl = document.getElementById("iters");
const angleEl = document.getElementById("angle");
const stepEl = document.getElementById("step");
const buildBtn = document.getElementById("build");
const animateBtn = document.getElementById("animate");
const statusEl = document.getElementById("status");
const metricsEl = document.getElementById("metrics");
const canvas = document.getElementById("stage");
const ctx = canvas.getContext("2d");

let commands = "";
let drawIndex = 0;
let animating = false;

function presetConfig(name) {
  if (name === "fern") {
    return { axiom: "X", rules: { X: "F+[[X]-X]-F[-FX]+X", F: "FF" }, angle: 25, step: 5, start: -90 };
  }
  if (name === "snow") {
    return { axiom: "F--F--F", rules: { F: "F+F--F+F" }, angle: 60, step: 6, start: 0 };
  }
  if (name === "dragon") {
    return { axiom: "FX", rules: { X: "X+YF+", Y: "-FX-Y" }, angle: 90, step: 8, start: 0 };
  }
  return { axiom: "F", rules: { F: "FF-[-F+F+F]+[+F-F-F]" }, angle: 22, step: 7, start: -90 };
}

function expandLSystem(axiom, rules, iterations) {
  let current = axiom;
  for (let i = 0; i < iterations; i += 1) {
    let next = "";
    for (const ch of current) next += rules[ch] || ch;
    current = next;
  }
  return current;
}

function clearStage() {
  ctx.fillStyle = "#050d1a";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function execute(limit = Infinity) {
  const stack = [];
  let x = canvas.width * 0.5;
  let y = canvas.height - 32;
  let heading = Number(angleEl.dataset.startAngle || -90);
  const step = Number(stepEl.value);
  const angle = Number(angleEl.value);

  ctx.lineCap = "round";

  for (let i = 0; i < Math.min(commands.length, limit); i += 1) {
    const ch = commands[i];
    if (ch === "F" || ch === "G") {
      const nx = x + Math.cos((heading * Math.PI) / 180) * step;
      const ny = y + Math.sin((heading * Math.PI) / 180) * step;
      const hue = 170 + (i / Math.max(1, commands.length)) * 130;
      ctx.strokeStyle = `hsla(${hue}, 92%, 68%, 0.95)`;
      ctx.lineWidth = 1.4 + (1 - i / Math.max(1, commands.length)) * 1.7;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(nx, ny);
      ctx.stroke();
      x = nx;
      y = ny;
    } else if (ch === "+") {
      heading += angle;
    } else if (ch === "-") {
      heading -= angle;
    } else if (ch === "[") {
      stack.push({ x, y, heading });
    } else if (ch === "]") {
      const state = stack.pop();
      if (state) {
        x = state.x;
        y = state.y;
        heading = state.heading;
      }
    }
  }
}

function rebuild() {
  const cfg = presetConfig(presetEl.value);
  if (!angleEl.dataset.locked) angleEl.value = cfg.angle;
  if (!stepEl.dataset.locked) stepEl.value = cfg.step;
  angleEl.dataset.startAngle = String(cfg.start);

  commands = expandLSystem(cfg.axiom, cfg.rules, Number(itersEl.value));
  drawIndex = 0;
  animating = false;
  animateBtn.textContent = "Animate";

  clearStage();
  execute();

  metricsEl.innerHTML = [
    `Preset: ${presetEl.value}`,
    `Iterations: ${itersEl.value}`,
    `Angle: ${angleEl.value} deg`,
    `Step: ${stepEl.value}`,
    `Commands: ${commands.length}`,
  ]
    .map((x) => `<span class="pill">${x}</span>`)
    .join("");

  statusEl.textContent = "Built";
}

function animateFrame() {
  if (!animating) return;
  requestAnimationFrame(animateFrame);

  drawIndex += Math.max(1, Math.floor(commands.length / 260));
  clearStage();
  execute(drawIndex);

  if (drawIndex >= commands.length) {
    animating = false;
    animateBtn.textContent = "Animate";
    statusEl.textContent = "Animation Complete";
  }
}

buildBtn.addEventListener("click", rebuild);
animateBtn.addEventListener("click", () => {
  if (!commands.length) rebuild();
  animating = !animating;
  animateBtn.textContent = animating ? "Stop" : "Animate";
  statusEl.textContent = animating ? "Animating" : "Paused";
  if (animating) {
    drawIndex = 0;
    animateFrame();
  } else {
    clearStage();
    execute();
  }
});

presetEl.addEventListener("input", () => {
  angleEl.dataset.locked = "";
  stepEl.dataset.locked = "";
  rebuild();
});

[angleEl, stepEl, itersEl].forEach((el) => {
  el.addEventListener("input", () => {
    if (el === angleEl || el === stepEl) el.dataset.locked = "1";
    rebuild();
  });
});

rebuild();
