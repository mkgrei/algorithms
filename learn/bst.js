/* Lesson driver: BST insert/search, replaying the BST class from
   algorithms/tree/bst/bst.py. Each operation is traced into comparison
   steps, then played back onto the ds-flow tree — this script only toggles
   design-system hooks (data-variant, badges, timeline items); all styling
   is the system's CSS. */

"use strict";

const CODE = {
  insert: {
    label: "algorithms/tree/bst/bst.py · BST.insert",
    lines: [
      "def insert(self, data):",
      "    if self.root:",
      "        return self.recur_insert(self.root, data)",
      "    else:",
      "        self.root = Node(data)",
      "        return True",
      "",
      "def recur_insert(self, root, data):",
      "    if root.data == data:      # The data is already there",
      "        return False",
      "    elif data < root.data:     # Go to left root",
      "        if root.left:          # If left root is a node",
      "            return self.recur_insert(root.left, data)",
      "        else:                  # left root is a None",
      "            root.left = Node(data)",
      "            return True",
      "    else:                      # Go to right root",
      "        if root.right:         # If right root is a node",
      "            return self.recur_insert(root.right, data)",
      "        else:",
      "            root.right = Node(data)",
      "            return True",
    ],
  },
  search: {
    label: "algorithms/tree/bst/bst.py · BST.search",
    lines: [
      "def search(self, data):",
      "    return self.recur_search(self.root, data)",
      "",
      "def recur_search(self, root, data):",
      "    if root is None:",
      "        return False",
      "    if root.data == data:",
      "        return True",
      "    elif data > root.data:     # Go to right root",
      "        return self.recur_search(root.right, data)",
      "    else:                      # Go to left root",
      "        return self.recur_search(root.left, data)",
    ],
  },
};

let root = null;
let playing = false;

// ---- BST core ------------------------------------------------------------

function insertTrace(val) {
  const steps = [];
  if (!root) {
    steps.push({ kind: "insert", node: val, path: [], line: 5, title: `Insert ${val} as root`,
      note: `The tree is empty — self.root = Node(${val}).` });
    return steps;
  }
  const path = [];
  let node = root;
  for (;;) {
    path.push(node.val);
    if (val === node.val) {
      steps.push({ kind: "duplicate", node: node.val, path: [...path], line: 10,
        title: `${val} already exists`,
        note: `root.data == data — recur_insert returns False; the tree keeps unique values.` });
      return steps;
    }
    const goLeft = val < node.val;
    steps.push({ kind: "compare", node: node.val, path: [...path], line: goLeft ? 13 : 19,
      title: `${val} ${goLeft ? "<" : ">"} ${node.val} → go ${goLeft ? "left" : "right"}`,
      note: `Recurse into the ${goLeft ? "left" : "right"} subtree of ${node.val}.` });
    const next = goLeft ? node.left : node.right;
    if (!next) {
      steps.push({ kind: "insert", node: val, parent: node.val, dir: goLeft ? "left" : "right",
        path: [...path], line: goLeft ? 15 : 21, title: `Insert ${val}`,
        note: `The ${goLeft ? "left" : "right"} child of ${node.val} is None — root.${goLeft ? "left" : "right"} = Node(${val}).` });
      return steps;
    }
    node = next;
  }
}

function searchTrace(val) {
  const steps = [];
  const path = [];
  let node = root;
  while (node) {
    path.push(node.val);
    if (val === node.val) {
      steps.push({ kind: "found", node: node.val, path: [...path], line: 8, title: `Found ${val}`,
        note: `root.data == data after ${path.length} comparison${path.length > 1 ? "s" : ""} — return True.` });
      return steps;
    }
    const goLeft = val < node.val;
    steps.push({ kind: "compare", node: node.val, path: [...path], line: goLeft ? 12 : 10,
      title: `${val} ${goLeft ? "<" : ">"} ${node.val} → go ${goLeft ? "left" : "right"}`,
      note: `Not it — recurse into the ${goLeft ? "left" : "right"} subtree.` });
    node = goLeft ? node.left : node.right;
  }
  steps.push({ kind: "missing", node: path[path.length - 1] ?? null, path: [...path], line: 6,
    title: `${val} is not in the tree`,
    note: path.length ? `Recursed into a None child after ${path.length} comparison${path.length > 1 ? "s" : ""} — return False.`
                      : "The tree is empty — return False." });
  return steps;
}

function applyInsert(val) {
  const make = (v) => ({ val: v, left: null, right: null });
  if (!root) { root = make(val); return; }
  let node = root;
  for (;;) {
    if (val === node.val) return;
    const key = val < node.val ? "left" : "right";
    if (!node[key]) { node[key] = make(val); return; }
    node = node[key];
  }
}

const count = (n) => (n ? 1 + count(n.left) + count(n.right) : 0);
const height = (n) => (n ? 1 + Math.max(height(n.left), height(n.right)) : -1);
const inorder = (n, out = []) => {
  if (n) { inorder(n.left, out); out.push(n.val); inorder(n.right, out); }
  return out;
};

// ---- Rendering -----------------------------------------------------------

const $ = (id) => document.getElementById(id);

function badge(text, variant) {
  const b = document.createElement("span");
  b.className = "ds-badge";
  if (variant) b.dataset.variant = variant;
  b.textContent = text;
  return b;
}

function renderTree() {
  const board = $("tree-board");
  if (!root) {
    board.innerHTML = '<div class="board-empty">Empty tree — insert a value to plant the root.</div>';
    return;
  }
  const item = (node, dir) => {
    const li = document.createElement("li");
    li.className = "ds-flow-item";
    const box = document.createElement("div");
    box.className = "ds-flow-node";
    box.dataset.val = node.val;
    if (dir) box.append(badge(dir === "left" ? "L" : "R"), " ");
    box.append(String(node.val));
    li.append(box);
    const kids = [node.left && item(node.left, "left"), node.right && item(node.right, "right")].filter(Boolean);
    if (kids.length) {
      const ul = document.createElement("ul");
      ul.className = "ds-flow";
      ul.append(...kids);
      li.append(ul);
    }
    return li;
  };
  const ul = document.createElement("ul");
  ul.className = "ds-flow";
  ul.append(item(root, null));
  board.replaceChildren(ul);
}

function renderStats(cmp) {
  $("stat-nodes").textContent = count(root);
  $("stat-height").textContent = root ? height(root) : "—";
  $("stat-cmp").firstChild.textContent = cmp ?? "—";
  const values = inorder(root);
  $("inorder-badges").replaceChildren(
    ...(values.length ? values.map((v) => badge(v)) : [badge("empty")]),
  );
}

function renderCode(op, activeLine) {
  const src = CODE[op];
  $("code-label").textContent = src.label;
  $("code-body").replaceChildren(
    ...src.lines.map((text, i) => {
      const span = document.createElement("span");
      span.className = "code-line";
      span.textContent = text || " ";
      if (i + 1 === activeLine) {
        span.classList.add("ds-mark");
        span.dataset.variant = "warning";
      }
      return span;
    }),
  );
}

function markTree(step, isLast) {
  const variantFor = (val) => {
    if (isLast) {
      if (step.kind === "insert" && val === step.node) return "success";
      if (step.kind === "found" && val === step.node) return "success";
      if ((step.kind === "missing" || step.kind === "duplicate") && val === step.node) return "danger";
    }
    if (val === step.node && step.kind === "compare") return "warning";
    if (step.path.includes(val)) return "info";
    return null;
  };
  for (const box of document.querySelectorAll(".ds-flow-node[data-val]")) {
    const v = variantFor(Number(box.dataset.val));
    if (v) box.dataset.variant = v;
    else delete box.dataset.variant;
  }
}

const LOG_VARIANT = { compare: null, insert: "success", found: "success", duplicate: "warning", missing: "danger" };
const logEntries = [];

function pushLog(step) {
  logEntries.unshift(step);
  logEntries.length = Math.min(logEntries.length, 7);
  $("step-log").replaceChildren(
    ...logEntries.map((s) => {
      const li = document.createElement("li");
      li.className = "ds-timeline-item";
      if (LOG_VARIANT[s.kind]) li.dataset.variant = LOG_VARIANT[s.kind];
      const time = document.createElement("time");
      time.className = "ds-timeline-time";
      time.textContent = s.op;
      const title = document.createElement("div");
      title.className = "ds-timeline-title";
      title.textContent = s.title;
      li.append(time, title);
      return li;
    }),
  );
}

function note(variant, title, body) {
  $("op-note").dataset.variant = variant;
  $("op-note-title").textContent = title;
  $("op-note-body").textContent = body;
}

// ---- Playback ------------------------------------------------------------

function setBusy(busy) {
  playing = busy;
  for (const id of ["btn-insert", "btn-search", "btn-random", "btn-sample", "btn-clear"])
    $(id).disabled = busy;
}

function play(op, steps, done) {
  setBusy(true);
  let i = 0;
  const NOTE_VARIANT = { compare: "info", insert: "success", found: "success", duplicate: "warning", missing: "danger" };
  const tick = () => {
    const step = steps[i];
    const isLast = i === steps.length - 1;
    if (isLast && step.kind === "insert") {
      applyInsert(step.node);
      renderTree();
    }
    renderCode(op, step.line);
    markTree(step, isLast);
    note(NOTE_VARIANT[step.kind], step.title, step.note);
    pushLog({ ...step, op });
    i++;
    if (i < steps.length) setTimeout(tick, 750);
    else setTimeout(() => { setBusy(false); done?.(steps); }, 400);
  };
  tick();
}

function readValue() {
  const v = Number($("value-input").value);
  if (!Number.isInteger(v) || v < 0 || v > 99) {
    note("danger", "Invalid value", "Enter an integer between 0 and 99.");
    return null;
  }
  return v;
}

// ---- Controls ------------------------------------------------------------

$("btn-insert").addEventListener("click", () => {
  if (playing) return;
  const v = readValue();
  if (v === null) return;
  play("insert", insertTrace(v), (steps) => renderStats(steps.length));
});

$("btn-search").addEventListener("click", () => {
  if (playing) return;
  const v = readValue();
  if (v === null) return;
  play("search", searchTrace(v), (steps) => renderStats(steps.length));
});

$("btn-random").addEventListener("click", () => {
  if (playing) return;
  const existing = new Set(inorder(root));
  const queue = [];
  while (queue.length < 3 && existing.size + queue.length < 100) {
    const v = Math.floor(Math.random() * 100);
    if (!existing.has(v) && !queue.includes(v)) queue.push(v);
  }
  const next = () => {
    const v = queue.shift();
    if (v === undefined) return;
    $("value-input").value = v;
    play("insert", insertTrace(v), (steps) => {
      renderStats(steps.length);
      if (queue.length) setTimeout(next, 500);
    });
  };
  next();
});

$("btn-sample").addEventListener("click", () => {
  if (playing) return;
  root = null;
  for (const v of [8, 3, 10, 1, 6, 14, 4, 7, 13]) applyInsert(v);
  renderTree();
  renderStats(null);
  note("success", "Sample tree loaded", "9 nodes, height 3. Try searching 7 (three comparisons) and 5 (dead end).");
});

$("btn-clear").addEventListener("click", () => {
  if (playing) return;
  root = null;
  renderTree();
  renderStats(null);
  note("info", "Cleared", "Insert values in sorted order (1, 2, 3, …) to see the worst case degenerate into a list.");
});

const toggle = $("theme-toggle");
const media = matchMedia("(prefers-color-scheme: dark)");
toggle.checked = media.matches;
toggle.addEventListener("change", () => {
  document.documentElement.dataset.theme = toggle.checked ? "dark" : "light";
});

renderTree();
renderStats(null);
renderCode("insert", null);
