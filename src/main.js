import "./style.css";
import OpenAI from "openai";

const display = document.getElementById("display");
const resultEl = document.getElementById("result");
const logEl = document.getElementById("log");

// ======== YOUR API KEY ========
const OPENAI_API_KEY =
  "sk-proj-..."; // put your key here
// ==============================

const openai = new OpenAI({
  apiKey: OPENAI_API_KEY,
  dangerouslyAllowBrowser: true,
});

function addLog(msg) {
  const t = new Date().toLocaleTimeString();
  logEl.innerHTML = `<div>[${t}] ${msg}</div>` + logEl.innerHTML;
}

function clearDisplay() {
  display.value = "";
  resultEl.textContent = "Result: —";
}

function preprocessExpression(expr) {
  return expr.replace(/\^/g, "**");
}

function localEval(expr) {
  const map = {
    "sin(": "Math.sin(",
    "cos(": "Math.cos(",
    "tan(": "Math.tan(",
    "log(": "Math.log(",
    "exp(": "Math.exp(",
    "pow(": "Math.pow(",
    "sqrt(": "Math.sqrt(",
    "abs(": "Math.abs(",
    "floor(": "Math.floor(",
    "ceil(": "Math.ceil(",
    PI: "Math.PI",
    E: "Math.E",
  };
  let s = preprocessExpression(expr);
  for (const k in map) s = s.split(k).join(map[k]);
  return Function('"use strict"; return (' + s + ")")();
}

// ======= BUTTONS =======
document.querySelectorAll(".buttons button[data-value]").forEach((btn) => {
  btn.addEventListener("click", () => {
    display.value += btn.dataset.value;
  });
});
document.getElementById("clearBtn").addEventListener("click", clearDisplay);
document
  .getElementById("equalsBtn")
  .addEventListener("click", evaluateExpression);

display.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    document.getElementById("equalsBtn").click();
  }
});

// ======= OpenAI eval using official client =======
async function openaiEval(expression) {
  const systemPrompt = `
You are a precise calculator assistant. Evaluate math expressions strictly.
Allowed functions: sin, cos, tan, log, exp, pow, PI, E, sqrt, abs, floor, ceil.
Respond ONLY with numeric result.`;

  const userPrompt = `Evaluate: ${expression}\nReturn ONLY the numeric result.`;

  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini-2024-07-18",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    temperature: 0,
  });

  return completion.choices[0].message.content.trim().split("\n")[0];
}

// ======= Evaluate expression =======
async function evaluateExpression() {
  const expr = display.value.trim();
  if (!expr) return;

  const mode = document.querySelector('input[name="mode"]:checked').value;
  addLog(`Evaluating: ${expr} (mode: ${mode})`);

  if (mode === "local") {
    try {
      const val = localEval(expr);
      resultEl.textContent = "Result: " + val;
      addLog("Local result: " + val);
    } catch (e) {
      resultEl.textContent = "Error!";
      addLog("Local error: " + e.message);
    }
  } else {
    try {
      resultEl.textContent = "...";
      const val = await openaiEval(expr);
      resultEl.textContent = "Result: " + val;
      addLog("OpenAI result: " + val);
    } catch (e) {
      resultEl.textContent = "Error!";
      addLog("OpenAI error: " + e.message);
    }
  }
}
