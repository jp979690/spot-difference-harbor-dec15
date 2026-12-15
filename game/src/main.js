// main.js — Harborlight game state, input, timer and scoring.
// Click (or keyboard-mark) a difference on either painting;
// found differences ring in gold on both panels, the counter
// of how many remain is always on screen, hints pulse a
// shrinking ring around one unfound difference.

import { LEVELS, DIFFS, drawScene, PANEL_W, PANEL_H } from "./scenes.js";
import { playFound, playWrong, playHint, playWin, playLose, toggleMute, isMuted } from "./audio.js";

const left = document.getElementById("left");
const right = document.getElementById("right");
const els = {
  levelName: document.getElementById("level-name"),
  counter: document.getElementById("counter"),
  remaining: document.getElementById("remaining"),
  score: document.getElementById("score"),
  clock: document.getElementById("clock"),
  bar: document.getElementById("timer-bar"),
  message: document.getElementById("message"),
  hints: document.getElementById("hints-left"),
  overlay: document.getElementById("overlay"),
  overlayTitle: document.getElementById("overlay-title"),
  overlayText: document.getElementById("overlay-text"),
  overlayBtn: document.getElementById("overlay-btn"),
};

const state = {
  level: 0,
  found: new Set(),
  score: 0,
  hints: 3,
  secondsLeft: LEVELS[0].seconds,
  playing: false,
  combo: 0,
  hintId: null,
  hintUntil: 0,
  cursor: { x: PANEL_W / 2, y: PANEL_H / 2, show: false },
  marks: [], // {x, y, until, good} transient click ripples
  lastTick: null,
};

function level() { return LEVELS[state.level]; }
function total() { return level().diffs.length; }
function remaining() { return total() - state.found.size; }

function fmtClock(s) {
  s = Math.max(0, Math.ceil(s));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function syncHud() {
  els.levelName.textContent = level().name;
  els.counter.textContent = `${state.found.size} / ${total()}`;
  els.remaining.textContent = String(remaining());
  els.score.textContent = String(state.score);
  els.clock.textContent = fmtClock(state.secondsLeft);
  els.hints.textContent = String(state.hints);
  const frac = Math.max(0, state.secondsLeft / level().seconds);
  els.bar.style.width = `${frac * 100}%`;
  els.bar.classList.toggle("low", frac < 0.25);
  document.querySelectorAll(".level-btn").forEach((b) => {
    b.classList.toggle("active", Number(b.dataset.level) === state.level);
  });
}

function say(text) { els.message.textContent = text; }

function startLevel(index, keepScore = true) {
  state.level = index;
  state.found = new Set();
  state.hints = 3;
  state.secondsLeft = level().seconds;
  state.playing = true;
  state.combo = 0;
  state.hintId = null;
  state.marks = [];
  if (!keepScore) state.score = 0;
  els.overlay.hidden = true;
  say(`Find all ${total()} differences before the light fades. Wrong clicks cost 5 seconds.`);
  syncHud();
}

function ring(ctx, x, y, r, color, width = 4) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(x, y, r + 3.5, 0, Math.PI * 2); ctx.stroke();
}

function draw(now) {
  const applied = new Set(level().diffs);
  for (const [canvas, set] of [[left, new Set()], [right, applied]]) {
    const ctx = canvas.getContext("2d");
    drawScene(ctx, level(), set);
    for (const id of state.found) {
      const d = DIFFS[id];
      ring(ctx, d.x, d.y, d.r * 0.82, "#ffb52e", 5);
      // Gold check badge at the ring's top right.
      const bx = d.x + d.r * 0.62, by = d.y - d.r * 0.62;
      ctx.fillStyle = "#ffb52e";
      ctx.beginPath(); ctx.arc(bx, by, 11, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#5d3a08"; ctx.lineWidth = 2.6; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(bx - 5, by); ctx.lineTo(bx - 1, by + 4); ctx.lineTo(bx + 6, by - 5);
      ctx.stroke();
    }
    if (state.hintId && now < state.hintUntil) {
      const d = DIFFS[state.hintId];
      const t = 1 - (state.hintUntil - now) / 1600;
      const r = d.r * (2.1 - 1.25 * t);
      ring(ctx, d.x, d.y, r, `rgba(90,200,255,${0.95 - t * 0.4})`, 4);
    }
    for (const m of state.marks) {
      if (now > m.until) continue;
      const t = 1 - (m.until - now) / 450;
      ring(ctx, m.x, m.y, 8 + 26 * t, m.good ? "#7dd87d" : "#e05252", 3);
    }
    if (state.cursor.show) {
      ring(ctx, state.cursor.x, state.cursor.y, 26, "#ffffff", 2.5);
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(state.cursor.x - 34, state.cursor.y); ctx.lineTo(state.cursor.x - 12, state.cursor.y);
      ctx.moveTo(state.cursor.x + 12, state.cursor.y); ctx.lineTo(state.cursor.x + 34, state.cursor.y);
      ctx.moveTo(state.cursor.x, state.cursor.y - 34); ctx.lineTo(state.cursor.x, state.cursor.y - 12);
      ctx.moveTo(state.cursor.x, state.cursor.y + 12); ctx.lineTo(state.cursor.x, state.cursor.y + 34);
      ctx.stroke();
    }
  }
}

function endLevel(won) {
  state.playing = false;
  if (won) {
    const bonus = Math.ceil(state.secondsLeft) * 5 + state.hints * 50;
    state.score += bonus;
    playWin();
    const last = state.level === LEVELS.length - 1;
    els.overlayTitle.textContent = last ? "🏆 Harbor mastered!" : "🎉 Level complete!";
    els.overlayText.textContent =
      `All ${total()} differences found with ${fmtClock(state.secondsLeft)} to spare. ` +
      `Time and hint bonus +${bonus}. Score ${state.score}.`;
    els.overlayBtn.textContent = last ? "Play again from Dawn" : `Next: ${LEVELS[state.level + 1].name} →`;
    els.overlayBtn.onclick = () => startLevel(last ? 0 : state.level + 1, !last);
  } else {
    playLose();
    const missed = level().diffs.filter((id) => !state.found.has(id));
    els.overlayTitle.textContent = "🌫 The light faded…";
    els.overlayText.textContent =
      `${remaining()} still hiding: ${missed.map((id) => DIFFS[id].label).join("; ")}.`;
    els.overlayBtn.textContent = "Try this level again";
    els.overlayBtn.onclick = () => startLevel(state.level);
  }
  els.overlay.hidden = false;
  syncHud();
}

function mark(x, y) {
  if (!state.playing) return;
  let best = null, bestDist = Infinity;
  for (const id of level().diffs) {
    if (state.found.has(id)) continue;
    const d = DIFFS[id];
    const dist = Math.hypot(x - d.x, y - d.y);
    if (dist < d.r && dist < bestDist) { best = id; bestDist = dist; }
  }
  const now = performance.now();
  if (best) {
    state.found.add(best);
    state.combo += 1;
    const gained = 100 + (state.combo - 1) * 25;
    state.score += gained;
    state.marks.push({ x: DIFFS[best].x, y: DIFFS[best].y, until: now + 450, good: true });
    if (state.hintId === best) state.hintId = null;
    playFound(state.combo);
    say(remaining() > 0
      ? `Found: ${DIFFS[best].label}! +${gained}${state.combo > 1 ? ` (combo x${state.combo})` : ""} · ${remaining()} remaining.`
      : `Found: ${DIFFS[best].label}! That was the last one.`);
    syncHud();
    if (remaining() === 0) endLevel(true);
  } else {
    state.combo = 0;
    state.secondsLeft = Math.max(0, state.secondsLeft - 5);
    state.score = Math.max(0, state.score - 20);
    state.marks.push({ x, y, until: now + 450, good: false });
    playWrong();
    for (const c of [left, right]) {
      c.classList.remove("shake");
      void c.offsetWidth;
      c.classList.add("shake");
    }
    say(`No difference there — 5 seconds gone. ${remaining()} remaining.`);
    syncHud();
    if (state.secondsLeft <= 0) endLevel(false);
  }
}

function canvasPos(event, canvas) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - r.left) * (PANEL_W / r.width),
    y: (event.clientY - r.top) * (PANEL_H / r.height),
  };
}

for (const canvas of [left, right]) {
  canvas.addEventListener("click", (e) => {
    const p = canvasPos(e, canvas);
    state.cursor = { x: p.x, y: p.y, show: false };
    mark(p.x, p.y);
  });
}

function useHint() {
  if (!state.playing || state.hints <= 0) {
    if (state.hints <= 0) say("No hints left this level — trust your eyes.");
    return;
  }
  const unfound = level().diffs.filter((id) => !state.found.has(id));
  if (!unfound.length) return;
  state.hints -= 1;
  state.score = Math.max(0, state.score - 30);
  state.hintId = unfound[Math.floor(Math.random() * unfound.length)];
  state.hintUntil = performance.now() + 1600;
  playHint();
  say(`Hint: look where the blue ring closes. ${remaining()} remaining.`);
  syncHud();
}

document.getElementById("hint-btn").addEventListener("click", useHint);
document.getElementById("restart-btn").addEventListener("click", () => startLevel(state.level));
document.getElementById("sound-btn").addEventListener("click", (e) => {
  e.target.textContent = toggleMute() ? "🔇 Sound off" : "🔊 Sound on";
});
document.querySelectorAll(".level-btn").forEach((b) => {
  b.addEventListener("click", () => startLevel(Number(b.dataset.level)));
});

window.addEventListener("keydown", (e) => {
  const step = e.shiftKey ? 28 : 12;
  const moves = {
    ArrowLeft: [-step, 0], ArrowRight: [step, 0],
    ArrowUp: [0, -step], ArrowDown: [0, step],
  };
  if (moves[e.key]) {
    state.cursor.show = true;
    state.cursor.x = Math.min(PANEL_W - 8, Math.max(8, state.cursor.x + moves[e.key][0]));
    state.cursor.y = Math.min(PANEL_H - 8, Math.max(8, state.cursor.y + moves[e.key][1]));
    e.preventDefault();
  } else if (e.key === "Enter" || e.key === " ") {
    if (state.cursor.show) { mark(state.cursor.x, state.cursor.y); e.preventDefault(); }
  } else if (e.key === "h" || e.key === "H") useHint();
  else if (e.key === "r" || e.key === "R") startLevel(state.level);
  else if (["1", "2", "3"].includes(e.key)) startLevel(Number(e.key) - 1);
});

function loop(now) {
  if (state.lastTick == null) state.lastTick = now;
  const dt = (now - state.lastTick) / 1000;
  state.lastTick = now;
  if (state.playing && !shotMode) {
    state.secondsLeft -= dt;
    if (state.secondsLeft <= 0) {
      state.secondsLeft = 0;
      syncHud();
      endLevel(false);
    } else if (Math.ceil(state.secondsLeft) !== Math.ceil(state.secondsLeft + dt)) {
      syncHud();
    }
  }
  draw(now);
  requestAnimationFrame(loop);
}

// Screenshot mode for the maker's own shots: ?shot=play|noon|dusk|win
// pre-marks some differences and freezes the clock, so a still
// frame shows markers, several unfound, and the counter.
const params = new URLSearchParams(location.search);
const shotMode = params.has("shot");
function setupShot(kind) {
  if (kind === "noon") startLevel(1);
  else if (kind === "dusk") startLevel(2);
  else startLevel(0);
  const ids = level().diffs;
  const preFound = kind === "win" ? ids.length : Math.min(3, ids.length - 2);
  for (let i = 0; i < preFound; i++) state.found.add(ids[i]);
  state.score = preFound * 125;
  state.secondsLeft = level().seconds * 0.62;
  if (kind === "win") {
    state.playing = false;
    els.overlayTitle.textContent = "🎉 Level complete!";
    els.overlayText.textContent =
      `All ${total()} differences found with ${fmtClock(state.secondsLeft)} to spare. Score ${state.score + 420}.`;
    els.overlayBtn.textContent = `Next: ${LEVELS[1].name} →`;
    els.overlay.hidden = false;
  } else {
    say(`Found ${state.found.size} so far — ${remaining()} differences still hiding.`);
  }
  syncHud();
}

if (shotMode) setupShot(params.get("shot"));
else startLevel(0, false);
requestAnimationFrame(loop);
