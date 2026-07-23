/* Lesson driver: replays algorithms/graph/traversal.py (bfs_traverse /
   dfs_traverse) as a precomputed trace of line-by-line snapshots. This script only moves
   state onto design-system hooks (data-variant, data-faded, badges, timeline
   items) — all styling stays in the system's CSS. */

"use strict";

// The classic six-node example graph these functions shipped with (a dict of
// sets in the original module); neighbours sorted for reproducibility.
const GRAPH = {
  A: ["B", "C", "F"],
  B: ["A", "D", "E"],
  C: ["A", "F"],
  D: ["B"],
  E: ["B", "F"],
  F: ["A", "C", "E"],
};

const SOURCES = {
  bfs: {
    label: "algorithms/graph/traversal.py · bfs_traverse",
    list: "queue",
    lines: [
      "def bfs_traverse(graph, start):",
      '    """',
      "    Traversal by breadth first search.",
      '    """',
      "    visited, queue = set(), [start]",
      "    while queue:",
      "        node = queue.pop(0)",
      "        if node not in visited:",
      "            visited.add(node)",
      "            for next_node in graph[node]:",
      "                if next_node not in visited:",
      "                    queue.append(next_node)",
      "    return visited",
    ],
  },
  dfs: {
    label: "algorithms/graph/traversal.py · dfs_traverse",
    list: "stack",
    lines: [
      "def dfs_traverse(graph, start):",
      '    """',
      "    Traversal by depth first search.",
      '    """',
      "    visited, stack = set(), [start]",
      "    while stack:",
      "        node = stack.pop()",
      "        if node not in visited:",
      "            visited.add(node)",
      "            for next_node in graph[node]:",
      "                if next_node not in visited:",
      "                    stack.append(next_node)",
      "    return visited",
    ],
  },
};

// Mirror the Python exactly (note: the guard checks `visited` only, so a
// node can sit in the frontier more than once — that is part of the lesson).
function buildTrace(mode, start) {
  const list = SOURCES[mode].list;
  const steps = [];
  const visited = [];
  const frontier = [start];
  const snap = (extra) =>
    steps.push({ frontier: [...frontier], visited: [...visited], current: null, edge: null, ...extra });

  snap({ line: 5, kind: "init", title: "Initialise",
    note: `visited = {} and ${list} = [${start}] — only the start node is pending.` });

  while (frontier.length) {
    const node = mode === "bfs" ? frontier.shift() : frontier.pop();
    snap({ line: 7, kind: "pop", current: node, title: `Pop ${node}`,
      note: `${list}.pop(${mode === "bfs" ? "0" : ""}) takes ${node} from the ${mode === "bfs" ? "front" : "back"} of the ${list}.` });
    if (!visited.includes(node)) {
      visited.push(node);
      snap({ line: 9, kind: "visit", current: node, title: `Visit ${node}`,
        note: `${node} is new — add it to the visited set.` });
      for (const next of GRAPH[node]) {
        if (!visited.includes(next)) {
          frontier.push(next);
          snap({ line: 12, kind: "push", current: node, edge: node < next ? `${node}-${next}` : `${next}-${node}`,
            title: `Push ${next}`,
            note: `Neighbour ${next} of ${node} is unvisited — append it to the ${list}.` });
        } else {
          snap({ line: 11, kind: "skip", current: node, edge: node < next ? `${node}-${next}` : `${next}-${node}`,
            title: `Skip ${next}`,
            note: `Neighbour ${next} of ${node} is already visited — nothing to do.` });
        }
      }
    } else {
      snap({ line: 8, kind: "discard", current: node, title: `Discard ${node}`,
        note: `${node} was pushed twice and already visited — drop it and loop.` });
    }
  }
  snap({ line: 13, kind: "done", title: "Done",
    note: `The ${list} is empty. visited = {${visited.join(", ")}} — order matters, membership is the result.` });
  return steps;
}

// ---- DOM wiring ----------------------------------------------------------

const $ = (id) => document.getElementById(id);
const nodesEls = [...document.querySelectorAll(".ds-graph-node")];
const edgeEls = [...document.querySelectorAll(".ds-graph-edge")];

let mode = "bfs";
let start = "A";
let trace = buildTrace(mode, start);
let cursor = 0; // number of steps executed; snapshot shown is trace[cursor - 1]
let timer = null;

const NOTE_VARIANT = { init: "info", pop: "info", visit: "success", push: "info", skip: "info", discard: "warning", done: "success" };

function renderCode() {
  const src = SOURCES[mode];
  $("code-label").textContent = src.label;
  $("code-body").replaceChildren(
    ...src.lines.map((text, i) => {
      const span = document.createElement("span");
      span.className = "code-line";
      span.dataset.line = i + 1;
      span.textContent = text || " ";
      return span;
    }),
  );
}

function badge(text, variant) {
  const b = document.createElement("span");
  b.className = "ds-badge";
  if (variant) b.dataset.variant = variant;
  b.textContent = text;
  return b;
}

function render() {
  const step = cursor > 0 ? trace[cursor - 1] : null;
  const frontier = step ? step.frontier : [];
  const visited = step ? step.visited : [];
  const current = step ? step.current : null;

  // Graph: node variants + edge fading around the current node.
  for (const el of nodesEls) {
    const id = el.dataset.id;
    if (id === current) el.dataset.variant = "warning";
    else if (visited.includes(id)) el.dataset.variant = "success";
    else if (frontier.includes(id)) el.dataset.variant = "info";
    else delete el.dataset.variant;
  }
  for (const el of edgeEls) {
    const touches = current && el.dataset.edge.split("-").includes(current);
    if (current && !touches) el.dataset.faded = "";
    else delete el.dataset.faded;
    if (step && step.edge === el.dataset.edge) el.dataset.kind = "back"; // dashed = the edge being examined
    else delete el.dataset.kind;
  }

  // State panel.
  $("stat-step").textContent = cursor;
  $("stat-visited").firstChild.textContent = visited.length;
  $("frontier-badges").replaceChildren(
    ...(frontier.length ? frontier.map((n) => badge(n, "info")) : [badge("empty")]),
  );
  $("visited-badges").replaceChildren(
    ...(visited.length ? visited.map((n) => badge(n, "success")) : [badge("empty")]),
  );
  $("current-badge").replaceChildren(current ? badge(current, "warning") : badge("—"));

  // Progress + callout.
  const progress = $("run-progress");
  progress.max = trace.length;
  progress.value = cursor;
  const note = $("step-note");
  if (step) {
    note.dataset.variant = NOTE_VARIANT[step.kind];
    $("step-note-title").textContent = `${cursor}/${trace.length} · ${step.title}`;
    $("step-note-body").innerHTML = step.note;
  } else {
    note.dataset.variant = "info";
    $("step-note-title").textContent = "Ready";
    $("step-note-body").innerHTML = "Press <strong>Step</strong> to execute the first line.";
  }

  // Code highlight.
  for (const line of document.querySelectorAll(".code-line")) {
    if (step && Number(line.dataset.line) === step.line) {
      line.classList.add("ds-mark");
      line.dataset.variant = "warning";
    } else {
      line.classList.remove("ds-mark");
      delete line.dataset.variant;
    }
  }

  // Step log: newest first, capped so the card stays scannable.
  const VISIBLE = 7;
  $("step-log").replaceChildren(
    ...trace.slice(Math.max(0, cursor - VISIBLE), cursor).reverse().map((s, idx) => {
      const li = document.createElement("li");
      li.className = "ds-timeline-item";
      const v = NOTE_VARIANT[s.kind];
      if (v !== "info") li.dataset.variant = v;
      const time = document.createElement("time");
      time.className = "ds-timeline-time";
      time.textContent = `#${cursor - idx}`;
      const title = document.createElement("div");
      title.className = "ds-timeline-title";
      title.textContent = s.title;
      li.append(time, title);
      return li;
    }),
  );

  $("btn-step").disabled = cursor >= trace.length;
  $("btn-back").disabled = cursor === 0;
  if (cursor >= trace.length) stopPlay();
}

function rebuild() {
  stopPlay();
  trace = buildTrace(mode, start);
  cursor = 0;
  $("frontier-label").textContent =
    mode === "bfs" ? "queue — pop from the left" : "stack — pop from the right";
  renderCode();
  render();
}

function stopPlay() {
  if (timer) clearInterval(timer);
  timer = null;
  $("btn-play").textContent = "Play ▶▶";
}

$("btn-step").addEventListener("click", () => { if (cursor < trace.length) { cursor++; render(); } });
$("btn-back").addEventListener("click", () => { if (cursor > 0) { cursor--; render(); } });
$("btn-reset").addEventListener("click", rebuild);
$("btn-play").addEventListener("click", () => {
  if (timer) return stopPlay();
  if (cursor >= trace.length) cursor = 0;
  $("btn-play").textContent = "Pause ⏸";
  timer = setInterval(() => {
    if (cursor < trace.length) { cursor++; render(); } else stopPlay();
  }, 700);
});
for (const radio of document.querySelectorAll("input[name=algo]")) {
  radio.addEventListener("change", () => { mode = radio.value; rebuild(); });
}
$("start-node").addEventListener("change", (e) => { start = e.target.value; rebuild(); });

const toggle = $("theme-toggle");
const media = matchMedia("(prefers-color-scheme: dark)");
toggle.checked = media.matches;
toggle.addEventListener("change", () => {
  document.documentElement.dataset.theme = toggle.checked ? "dark" : "light";
});

rebuild();
