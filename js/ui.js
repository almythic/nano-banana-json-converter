/**
 * UI logic and event handlers for the Nano Banana JSON Converter.
 */

import { getDetLog, highlightJson } from "./utils.js";
import { parseA, parseB, parseC } from "./parsers.js";

// ─── DOM references ─────────────────────────────────────────────────

const promptEl = document.getElementById("prompt");
const schemaSelect = document.getElementById("schema-select");
const convertBtn = document.getElementById("convert-btn");
const btnLabel = document.getElementById("btn-label");
const jsonOut = document.getElementById("json-out");
const placeholder = document.getElementById("ph");
const copyBtn = document.getElementById("copy-btn");
const clearBtn = document.getElementById("clear-btn");
const progressFill = document.getElementById("progress");
const statusEl = document.getElementById("status");
const detTagsEl = document.getElementById("det-tags");

// ─── Status & progress helpers ──────────────────────────────────────

function setStatus(msg, type = "") {
  statusEl.textContent = msg;
  statusEl.className = type;
}

function setProgress(pct) {
  progressFill.style.width = pct + "%";
}

// ─── Detection tag rendering ────────────────────────────────────────

function resetDet() {
  detTagsEl.innerHTML = '<span class="tag default">waiting for input</span>';
}

function renderDet() {
  const log = getDetLog();
  const found = log.filter((d) => d.found).slice(0, 18);
  const missed = log.filter((d) => !d.found).slice(0, 6);
  const tags = [...found, ...missed];

  detTagsEl.innerHTML = tags.length
    ? tags
        .map(
          (d) =>
            `<span class="tag ${d.found ? "found" : "default"}">${d.label}</span>`
        )
        .join("")
    : '<span class="tag default">no fields detected</span>';
}

// ─── Schema selection helper ────────────────────────────────────────

function getParser() {
  const schema = schemaSelect.value;
  if (schema === "A") return parseA;
  if (schema === "C") return parseC;
  return parseB;
}

// ─── Core actions ───────────────────────────────────────────────────

function convert() {
  const raw = promptEl.value.trim();
  if (!raw) {
    setStatus("⚠ enter a description first", "err");
    return;
  }

  const parser = getParser();

  convertBtn.disabled = true;
  btnLabel.textContent = "Parsing…";
  setStatus("parsing…", "busy");
  setProgress(0);

  const steps = [10, 30, 55, 75, 90];
  steps.forEach((p, i) => setTimeout(() => setProgress(p), (i + 1) * 60));

  setTimeout(() => {
    try {
      const result = parser(raw);
      const json = JSON.stringify(result, null, 2);

      placeholder.classList.add("gone");
      jsonOut.innerHTML = highlightJson(json);
      copyBtn.disabled = false;
      renderDet();

      setProgress(100);
      setTimeout(() => setProgress(0), 600);
      setStatus(
        "✓ done — click copy json and paste into nano banana",
        "ok"
      );
    } catch (e) {
      setStatus("✗ parse error: " + e.message, "err");
      setProgress(0);
    } finally {
      convertBtn.disabled = false;
      btnLabel.textContent = "Convert to JSON";
    }
  }, 420);
}

function clearOut() {
  jsonOut.innerHTML = "";
  placeholder.classList.remove("gone");
  copyBtn.disabled = true;
  setProgress(0);
  setStatus("cleared.");
}

async function copyJson() {
  const text = jsonOut.textContent;
  if (!text) return;

  await navigator.clipboard.writeText(text);
  copyBtn.classList.add("copied");
  copyBtn.textContent = "✓ copied!";
  setTimeout(() => {
    copyBtn.classList.remove("copied");
    copyBtn.textContent = "copy json";
  }, 1800);
}

function loadExample(el) {
  promptEl.value = el.textContent.trim();
  promptEl.dispatchEvent(new Event("input"));
}

// ─── Event listeners ────────────────────────────────────────────────

convertBtn.addEventListener("click", convert);
clearBtn.addEventListener("click", clearOut);
copyBtn.addEventListener("click", copyJson);

promptEl.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && e.ctrlKey) convert();
});

let debTimer;
promptEl.addEventListener("input", () => {
  clearTimeout(debTimer);
  debTimer = setTimeout(() => {
    const v = promptEl.value.trim();
    if (!v) {
      resetDet();
      return;
    }
    getParser()(v);
    renderDet();
  }, 350);
});

document.querySelectorAll(".chip").forEach((chip) => {
  chip.addEventListener("click", () => loadExample(chip));
});
