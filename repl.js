/* ==========================================================================
   Chop Interactive Terminal REPL (site/repl.js)
   Mirrors `chop repl.ch` line-for-line using the real persistent
   `chop::session::Session` engine compiled into WebAssembly (`ChopReplSession`).
   ========================================================================== */

(function () {
  "use strict";

  const VIRTUAL_FILES = {
    "math.ch": `// Virtual module — load with \`:load math.ch\` or \`m := $import ./math.ch\`
fib :+ n => {
    if n <= 1 n else fib(n - 1) + fib(n - 2)
}

fact :+ n => {
    if n <= 1 1 else n * fact(n - 1)
}

gcd :+ (a, b) => {
    x := heap(a)
    y := heap(b)
    while y != 0 {
        t := x % y
        x <- y + 0
        y <- t
    }
    x + 0
}`,
    "shapes.ch": `// Objects & conditional geometry — try \`:load shapes.ch\`
Circle :+ r => { kind :+ "circle", r :+ r }
Rect   :+ (w, h) => { kind :+ "rect", w :+ w, h :+ h }

area :+ s => {
    if s.kind == "circle" {
        3.141592653589793 * s.r * s.r
    } else {
        s.w * s.h
    }
}`,
    "counter.ch": `// Stateful object with RAII destructor — try \`:load counter.ch\` then \`:reset\`
Counter :+ start => {
    n := heap(start)
    inc :+ step => { n <- n + step; n + 0 }
    get :+ () => n + 0
    ~ :+ () => { stdout s"[Counter dropped at \${n + 0}]" }
}`,
  };

  const QUICK_SNIPPETS = [
    {
      title: "Bindings & Closures",
      tag: "Basics",
      lines: [
        "x := 40",
        "add := (a, b) => a + b",
        "add(x, 2)",
      ],
    },
    {
      title: "Multiline Function",
      tag: "...:",
      lines: [
        "fib := n => {",
        "    if n <= 1 n else fib(n - 1) + fib(n - 2)",
        "}",
        "fib(10)",
      ],
    },
    {
      title: "Live heap() Mutation",
      tag: "State",
      lines: [
        "c := heap(1)",
        "c <- c + 4",
        "c + 0",
      ],
    },
    {
      title: "Object + :type + :vars",
      tag: "Inspect",
      lines: [
        'pt := { alpha :+ 10, beta :+ 25, label :+ "origin" }',
        ":type pt",
        ":vars",
      ],
    },
    {
      title: "RAII Destructor (~) + :reset",
      tag: "RAII",
      lines: [
        'guard := { ~ :+ () => { stdout "RAII destructor ran!" } }',
        ":reset",
      ],
    },
    {
      title: "Stdlib $import (json)",
      tag: "Stdlib",
      lines: [
        "json := $import std/text/json.ch",
        'json.stringify({ lang :+ "Chop", gc :+ false, fast :+ true })',
      ],
    },
    {
      title: "Compile Error Rollback",
      tag: "Safety",
      lines: [
        "safe := 99",
        "undefined_symbol + 1",
        "safe",
      ],
    },
    {
      title: "Load Module (:load)",
      tag: ":load",
      lines: [
        ":load counter.ch",
        "ctr := Counter(10)",
        "ctr.inc(5)",
      ],
    },
  ];

  const META_COMMANDS = [":help", ":vars", ":type", ":load", ":reset", ":clear", ":quit"];

  function isWordChar(ch) {
    if (!ch) return false;
    return /[A-Za-z0-9_]/.test(ch) || ch.charCodeAt(0) >= 128;
  }

  function moveWordLeft(s, pos) {
    let p = Math.max(0, Math.min(pos, s.length));
    while (p > 0 && !isWordChar(s[p - 1])) p--;
    while (p > 0 && isWordChar(s[p - 1])) p--;
    return p;
  }

  function moveWordRight(s, pos) {
    let p = Math.max(0, Math.min(pos, s.length));
    while (p < s.length && !isWordChar(s[p])) p++;
    while (p < s.length && isWordChar(s[p])) p++;
    return p;
  }

  function deletePrevWsWordPos(s, pos) {
    let p = Math.max(0, Math.min(pos, s.length));
    while (p > 0 && /\s/.test(s[p - 1])) p--;
    while (p > 0 && !/\s/.test(s[p - 1])) p--;
    return p;
  }

  function commonPrefix(list) {
    if (!list.length) return "";
    let pfx = list[0];
    for (let i = 1; i < list.length; i++) {
      let j = 0;
      const cur = list[i];
      while (j < pfx.length && j < cur.length && pfx[j] === cur[j]) j++;
      pfx = pfx.slice(0, j);
      if (!pfx) break;
    }
    return pfx;
  }

  // Fallback balanced-delimiter check if WASM isn't loaded yet
  function fallbackIsComplete(src) {
    let braces = 0, parens = 0, brackets = 0;
    let inStr = false, esc = false;
    for (let i = 0; i < src.length; i++) {
      const ch = src[i];
      if (inStr) {
        if (esc) esc = false;
        else if (ch === "\\") esc = true;
        else if (ch === '"') inStr = false;
        continue;
      }
      if (ch === "/" && src[i + 1] === "/") {
        while (i < src.length && src[i] !== "\n") i++;
        continue;
      }
      if (ch === '"') inStr = true;
      else if (ch === "{") braces++;
      else if (ch === "}") braces--;
      else if (ch === "(") parens++;
      else if (ch === ")") parens--;
      else if (ch === "[") brackets++;
      else if (ch === "]") brackets--;
    }
    return !inStr && braces <= 0 && parens <= 0 && brackets <= 0;
  }

  function escHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function initReplPage() {
    const termEl = document.getElementById("repl-term");
    const logEl = document.getElementById("repl-log");
    const promptRowEl = document.getElementById("repl-prompt-row");
    const activePromptEl = document.getElementById("repl-active-prompt");
    const inputEl = document.getElementById("repl-input");
    const completionsEl = document.getElementById("repl-completions");
    const statusEl = document.getElementById("repl-status");
    const timingEl = document.getElementById("repl-timing");
    const varsListEl = document.getElementById("repl-vars-list");
    const varCountEl = document.getElementById("repl-var-count");
    const snippetsEl = document.getElementById("repl-snippets");
    const vfilesEl = document.getElementById("repl-vfiles");

    if (!termEl || !logEl || !inputEl) return;

    let wasmMod = null;
    let session = null;
    let cellNum = 1;
    let pendingLines = [];
    let ended = false;
    let history = [];
    let histIdx = 0;
    let draft = "";
    let transcriptLines = [];

    function currentPromptText() {
      if (ended) return "(ended) ";
      if (pendingLines.length > 0) return "   ...: ";
      return `In [${cellNum}]: `;
    }

    function syncPrompt() {
      const p = currentPromptText();
      activePromptEl.textContent = p;
      activePromptEl.className = ended
        ? "repl-prompt-ended"
        : pendingLines.length > 0
        ? "repl-prompt-cont"
        : "repl-prompt-in";
      if (ended) {
        inputEl.placeholder = "Press Enter or type :reset to start a new session...";
      } else if (pendingLines.length > 0) {
        inputEl.placeholder = "";
      } else {
        inputEl.placeholder = cellNum === 1 ? "Type Chop code or :help..." : "";
      }
    }

    function scrollTermBottom() {
      termEl.scrollTop = termEl.scrollHeight;
    }

    function hideCompletions() {
      if (!completionsEl) return;
      completionsEl.hidden = true;
      completionsEl.innerHTML = "";
    }

    function showCompletions(items, onPick) {
      if (!completionsEl) return;
      if (!items.length) {
        hideCompletions();
        return;
      }
      completionsEl.hidden = false;
      completionsEl.innerHTML = items
        .map(
          (item) =>
            `<button type="button" class="repl-comp-item" data-comp="${escHtml(item)}">${escHtml(item)}</button>`
        )
        .join("");
      completionsEl.querySelectorAll("[data-comp]").forEach((btn) => {
        btn.addEventListener("mousedown", (ev) => {
          ev.preventDefault();
          onPick(btn.getAttribute("data-comp") || "");
        });
      });
      scrollTermBottom();
    }

    function appendLine(cls, text, prefixCls, prefixText) {
      const row = document.createElement("div");
      row.className = `repl-line ${cls || ""}`.trim();
      if (prefixText) {
        const pre = document.createElement("span");
        pre.className = prefixCls || "";
        pre.textContent = prefixText;
        row.appendChild(pre);
        const body = document.createElement("span");
        body.textContent = text;
        row.appendChild(body);
        transcriptLines.push(prefixText + text);
      } else {
        row.textContent = text;
        transcriptLines.push(text);
      }
      logEl.appendChild(row);
      scrollTermBottom();
    }

    function appendTextBlock(cls, text) {
      if (!text) return;
      // Preserve trailing newlines faithfully while avoiding an extra empty row at the end
      const clean = text.endsWith("\n") ? text.slice(0, -1) : text;
      const lines = clean.split("\n");
      lines.forEach((ln) => appendLine(cls, ln));
    }

    function printBanner() {
      appendLine(
        "repl-banner",
        "Chop Interactive REPL — type :help for commands, :quit or Ctrl-D to exit."
      );
    }

    function printHelp() {
      const helpLines = [
        "Commands:",
        "  :help          Show this help message",
        "  :vars          List currently defined bindings",
        "  :type <expr>   Evaluate <expr> and print its type",
        "  :load <file>   Load and execute a virtual Chop file (math.ch, shapes.ch, counter.ch)",
        "  :reset         Reset session state (runs RAII ~ destructors)",
        "  :clear         Clear terminal screen (same as Ctrl-L)",
        "  :quit, :q      End the current session (runs RAII ~ destructors)",
        "Keys:",
        "  Up / Down      Navigate command history (Ctrl-P / Ctrl-N)",
        "  Left / Right   Move cursor (Ctrl-Left/Right or Alt-B/F for words)",
        "  Home / End     Jump to start / end of line (Ctrl-A / Ctrl-E)",
        "  Tab            Complete bindings/obj.fields/:cmds or insert 4 spaces",
        "  Ctrl-W / K / U Delete word / to end / to start · Ctrl-L clear · Ctrl-C cancel",
      ];
      helpLines.forEach((ln) => appendLine("repl-meta", ln));
    }

    function refreshVarsSidebar() {
      if (!varsListEl || !varCountEl) return;
      if (!session || ended) {
        varCountEl.textContent = "0";
        varsListEl.innerHTML = `<div class="repl-vars-empty">${ended ? "(session ended)" : "(no bindings yet)"}</div>`;
        return;
      }
      let vars = [];
      try {
        vars = JSON.parse(session.vars_json());
      } catch (_) {
        vars = [];
      }
      varCountEl.textContent = String(vars.length);
      if (!vars.length) {
        varsListEl.innerHTML = `<div class="repl-vars-empty">(no bindings yet)</div>`;
        return;
      }
      varsListEl.innerHTML = vars
        .map(
          (v) => `
          <button type="button" class="repl-var-row" data-insert-var="${escHtml(v.name)}" title="Click to insert '${escHtml(v.name)}' at prompt">
            <span class="repl-var-head">
              <span class="repl-var-name">${escHtml(v.name)}</span>
              <span class="repl-var-type">${escHtml(v.type_name)}</span>
            </span>
            <span class="repl-var-repr">${escHtml(v.repr)}</span>
          </button>
        `
        )
        .join("");

      varsListEl.querySelectorAll("[data-insert-var]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const nm = btn.getAttribute("data-insert-var") || "";
          if (ended) startFreshSession(false);
          insertAtCursor(nm);
          inputEl.focus();
        });
      });
    }

    function updateTimingBadge(elapsedMs) {
      if (!timingEl) return;
      const doneCells = Math.max(0, cellNum - 1);
      const cellLabel = doneCells === 1 ? "1 cell" : `${doneCells} cells`;
      if (typeof elapsedMs === "number" && Number.isFinite(elapsedMs)) {
        const msStr = elapsedMs < 10 ? elapsedMs.toFixed(2) : elapsedMs.toFixed(1);
        timingEl.textContent = `${cellLabel} · ${msStr} ms`;
      } else {
        timingEl.textContent = `Session · ${cellLabel}`;
      }
    }

    function isComplete(src) {
      if (wasmMod && typeof wasmMod.chop_is_input_complete === "function") {
        return wasmMod.chop_is_input_complete(src);
      }
      return fallbackIsComplete(src);
    }

    function runSnippet(code) {
      if (!session) return false;
      let res;
      try {
        res = JSON.parse(session.eval_json(code));
      } catch (err) {
        appendLine("repl-err", `Error: ${err && err.message ? err.message : err}`);
        return false;
      }

      if (res.stdout) appendTextBlock("repl-stdout", res.stdout);
      if (res.stderr) appendTextBlock("repl-stderr", res.stderr);

      if (!res.ok) {
        appendLine("repl-err", `Error: ${res.error || "evaluation failed"}`);
        updateTimingBadge(res.elapsed_ms);
        refreshVarsSidebar();
        return false;
      }

      if (res.has_value) {
        appendLine("repl-out", res.value_str, "repl-prompt-out", `Out[${cellNum}]: `);
      }
      cellNum += 1;
      updateTimingBadge(res.elapsed_ms);
      refreshVarsSidebar();
      return true;
    }

    function handleReset() {
      if (!session) {
        startFreshSession(true);
        return;
      }
      try {
        const res = JSON.parse(session.reset_json());
        if (res.stdout) appendTextBlock("repl-stdout", res.stdout);
        if (res.stderr) appendTextBlock("repl-stderr", res.stderr);
        if (!res.ok && res.error) {
          appendLine("repl-err", `Error: ${res.error}`);
        }
      } catch (err) {
        appendLine("repl-err", `Error: ${err && err.message ? err.message : err}`);
      }
      ended = false;
      pendingLines = [];
      cellNum = 1;
      appendLine("repl-meta", "Session reset.");
      updateTimingBadge(null);
      refreshVarsSidebar();
      syncPrompt();
    }

    function handleQuit() {
      if (session && !ended) {
        try {
          const res = JSON.parse(session.close_json());
          if (res.stdout) appendTextBlock("repl-stdout", res.stdout);
          if (res.stderr) appendTextBlock("repl-stderr", res.stderr);
        } catch (_) {}
      }
      ended = true;
      pendingLines = [];
      appendLine(
        "repl-meta",
        "[Session ended — press Enter or type :reset to start a new Chop REPL session]"
      );
      refreshVarsSidebar();
      syncPrompt();
    }

    function startFreshSession(announce) {
      if (!wasmMod || typeof wasmMod.ChopReplSession !== "function") return;
      if (session) {
        try {
          session.free();
        } catch (_) {}
      }
      session = new wasmMod.ChopReplSession(JSON.stringify(VIRTUAL_FILES));
      ended = false;
      pendingLines = [];
      cellNum = 1;
      if (announce) {
        appendLine("repl-meta", "Started new Chop REPL session.");
      }
      updateTimingBadge(null);
      refreshVarsSidebar();
      syncPrompt();
    }

    function clearScreen() {
      logEl.innerHTML = "";
      transcriptLines = [];
      hideCompletions();
      scrollTermBottom();
    }

    function submitLine(rawLine, forceContinue) {
      hideCompletions();
      const line = String(rawLine == null ? "" : rawLine);

      if (ended) {
        const t = line.trim();
        if (t === "" || t === ":reset") {
          startFreshSession(true);
          return;
        }
        startFreshSession(true);
      }

      const isCont = pendingLines.length > 0;
      const promptTxt = currentPromptText();
      const promptCls = isCont ? "repl-prompt-cont" : "repl-prompt-in";
      appendLine("repl-in", line, promptCls, promptTxt);

      const trimmed = line.trim();
      if (trimmed.length > 0 && history[history.length - 1] !== line) {
        history.push(line);
      }
      histIdx = history.length;
      draft = "";

      if (!isCont && !forceContinue) {
        if (trimmed.length === 0) {
          syncPrompt();
          return;
        }
        if (trimmed === ":quit" || trimmed === ":q" || trimmed === ":exit") {
          handleQuit();
          return;
        }
        if (trimmed === ":help" || trimmed === ":h") {
          printHelp();
          syncPrompt();
          return;
        }
        if (trimmed === ":clear") {
          clearScreen();
          syncPrompt();
          return;
        }
        if (trimmed === ":vars") {
          let vars = [];
          try {
            vars = JSON.parse(session.vars_json());
          } catch (_) {}
          if (!vars.length) {
            appendLine("repl-meta", "(no bindings)");
          } else {
            vars.forEach((v) => {
              appendLine("repl-stdout", `${v.name}: ${v.type_name} = ${v.repr}`);
            });
          }
          syncPrompt();
          return;
        }
        if (trimmed === ":reset") {
          handleReset();
          return;
        }
        if (trimmed === ":type" || trimmed.startsWith(":type ")) {
          const expr = trimmed.slice(5).trim();
          if (!expr) {
            appendLine("repl-err", "Usage: :type <expr>");
            syncPrompt();
            return;
          }
          try {
            const tr = JSON.parse(session.eval_json(expr));
            if (tr.stdout) appendTextBlock("repl-stdout", tr.stdout);
            if (!tr.ok) {
              appendLine("repl-err", `Error: ${tr.error}`);
            } else {
              appendLine("repl-stdout", tr.type_name || "void");
            }
            refreshVarsSidebar();
          } catch (err) {
            appendLine("repl-err", `Error: ${err && err.message ? err.message : err}`);
          }
          syncPrompt();
          return;
        }
        if (trimmed === ":load" || trimmed.startsWith(":load ")) {
          const fpath = trimmed.slice(5).trim();
          if (!fpath) {
            appendLine(
              "repl-meta",
              `Available virtual files: ${Object.keys(VIRTUAL_FILES).join(", ")}`
            );
            syncPrompt();
            return;
          }
          const cleanName = fpath.replace(/^\.\//, "");
          const src = VIRTUAL_FILES[cleanName];
          if (!src) {
            appendLine(
              "repl-err",
              `Error: failed to read '${fpath}': file not found (available: ${Object.keys(VIRTUAL_FILES).join(", ")})`
            );
            syncPrompt();
            return;
          }
          runSnippet(src);
          syncPrompt();
          return;
        }
      }

      const nextBuf = isCont ? pendingLines.concat(line).join("\n") : line;
      if (!forceContinue && isComplete(nextBuf)) {
        pendingLines = [];
        runSnippet(nextBuf);
      } else {
        pendingLines.push(line);
      }
      syncPrompt();
    }

    function insertAtCursor(str) {
      const s = inputEl.value;
      const a = inputEl.selectionStart ?? s.length;
      const b = inputEl.selectionEnd ?? s.length;
      inputEl.value = s.slice(0, a) + str + s.slice(b);
      const pos = a + str.length;
      inputEl.setSelectionRange(pos, pos);
    }

    function handleTabCompletion() {
      const s = inputEl.value;
      const cur = inputEl.selectionStart ?? s.length;
      const before = s.slice(0, cur);

      // Indent with 4 spaces if only whitespace precedes cursor (matches repl.ch)
      if (/^\s*$/.test(before)) {
        insertAtCursor("    ");
        hideCompletions();
        return;
      }

      // Meta-command or :load filename completion (only on non-continuation lines)
      if (pendingLines.length === 0) {
        const loadMatch = before.match(/^(\s*:load\s+)([^\s]*)$/);
        if (loadMatch) {
          const pfx = loadMatch[2];
          const cands = Object.keys(VIRTUAL_FILES).filter((f) => f.startsWith(pfx));
          applyCompletions(before.length - pfx.length, cur, cands);
          return;
        }
        const metaMatch = before.match(/^\s*(:[a-z]*)$/);
        if (metaMatch) {
          const pfx = metaMatch[1];
          const cands = META_COMMANDS.filter((c) => c.startsWith(pfx));
          applyCompletions(before.length - pfx.length, cur, cands);
          return;
        }
      }

      // Live Chop session identifier / obj.field completion
      const tokMatch = before.match(/([A-Za-z_$][A-Za-z0-9_.]*)$/);
      if (!tokMatch || !session || ended) {
        insertAtCursor("    ");
        return;
      }
      const token = tokMatch[1];
      let cands = [];
      try {
        cands = JSON.parse(session.complete_json(token));
      } catch (_) {
        cands = [];
      }
      if (!cands.length) {
        hideCompletions();
        return;
      }
      applyCompletions(cur - token.length, cur, cands);
    }

    function applyCompletions(tokStart, tokEnd, cands) {
      if (!cands.length) {
        hideCompletions();
        return;
      }
      const s = inputEl.value;
      const curTok = s.slice(tokStart, tokEnd);
      if (cands.length === 1) {
        const pick = cands[0];
        inputEl.value = s.slice(0, tokStart) + pick + s.slice(tokEnd);
        const pos = tokStart + pick.length;
        inputEl.setSelectionRange(pos, pos);
        hideCompletions();
        return;
      }
      const lcp = commonPrefix(cands);
      if (lcp.length > curTok.length) {
        inputEl.value = s.slice(0, tokStart) + lcp + s.slice(tokEnd);
        const pos = tokStart + lcp.length;
        inputEl.setSelectionRange(pos, pos);
      }
      showCompletions(cands, (picked) => {
        const latest = inputEl.value;
        const endPos = inputEl.selectionStart ?? latest.length;
        inputEl.value = latest.slice(0, tokStart) + picked + latest.slice(endPos);
        const nextPos = tokStart + picked.length;
        inputEl.setSelectionRange(nextPos, nextPos);
        hideCompletions();
        inputEl.focus();
      });
    }

    function stepHistoryUp() {
      if (!history.length || histIdx <= 0) return;
      if (histIdx === history.length) {
        draft = inputEl.value;
      }
      histIdx -= 1;
      inputEl.value = history[histIdx];
      const len = inputEl.value.length;
      inputEl.setSelectionRange(len, len);
    }

    function stepHistoryDown() {
      if (histIdx >= history.length) return;
      histIdx += 1;
      inputEl.value = histIdx === history.length ? draft : history[histIdx];
      const len = inputEl.value.length;
      inputEl.setSelectionRange(len, len);
    }

    // Authentic repl.ch keybindings
    inputEl.addEventListener("keydown", (e) => {
      if (e.key !== "Tab") hideCompletions();

      // Enter / Shift+Enter
      if (e.key === "Enter") {
        e.preventDefault();
        const val = inputEl.value;
        inputEl.value = "";
        submitLine(val, e.shiftKey);
        return;
      }

      // Tab completion / 4-space indent
      if (e.key === "Tab") {
        e.preventDefault();
        handleTabCompletion();
        return;
      }

      // Up / Down arrows
      if (e.key === "ArrowUp") {
        e.preventDefault();
        stepHistoryUp();
        return;
      }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        stepHistoryDown();
        return;
      }

      // Ctrl keybindings (exact repl.ch parity)
      if (e.ctrlKey && !e.metaKey && !e.altKey) {
        const k = e.key.toLowerCase();
        const s = inputEl.value;
        const cur = inputEl.selectionStart ?? s.length;

        if (k === "c") {
          const sel = window.getSelection();
          if (sel && String(sel).length > 0) return; // allow browser copy
          if (inputEl.selectionStart !== inputEl.selectionEnd) return;
          e.preventDefault();
          const promptCls = pendingLines.length > 0 ? "repl-prompt-cont" : "repl-prompt-in";
          appendLine("repl-in", s + "^C", promptCls, currentPromptText());
          pendingLines = [];
          inputEl.value = "";
          syncPrompt();
          return;
        }
        if (k === "d") {
          e.preventDefault();
          if (s.length === 0) {
            if (pendingLines.length > 0) {
              const buf = pendingLines.join("\n");
              pendingLines = [];
              runSnippet(buf);
            }
            handleQuit();
          } else if (cur < s.length) {
            inputEl.value = s.slice(0, cur) + s.slice(cur + 1);
            inputEl.setSelectionRange(cur, cur);
          }
          return;
        }
        if (k === "l") {
          e.preventDefault();
          clearScreen();
          return;
        }
        if (k === "p") {
          e.preventDefault();
          stepHistoryUp();
          return;
        }
        if (k === "n") {
          e.preventDefault();
          stepHistoryDown();
          return;
        }
        if (k === "a") {
          e.preventDefault();
          inputEl.setSelectionRange(0, 0);
          return;
        }
        if (k === "e") {
          e.preventDefault();
          inputEl.setSelectionRange(s.length, s.length);
          return;
        }
        if (k === "b") {
          e.preventDefault();
          const p = Math.max(0, cur - 1);
          inputEl.setSelectionRange(p, p);
          return;
        }
        if (k === "f") {
          e.preventDefault();
          const p = Math.min(s.length, cur + 1);
          inputEl.setSelectionRange(p, p);
          return;
        }
        if (k === "k") {
          e.preventDefault();
          inputEl.value = s.slice(0, cur);
          inputEl.setSelectionRange(cur, cur);
          return;
        }
        if (k === "u") {
          e.preventDefault();
          inputEl.value = s.slice(cur);
          inputEl.setSelectionRange(0, 0);
          return;
        }
        if (k === "w") {
          e.preventDefault();
          const tgt = deletePrevWsWordPos(s, cur);
          inputEl.value = s.slice(0, tgt) + s.slice(cur);
          inputEl.setSelectionRange(tgt, tgt);
          return;
        }
      }

      // Alt word navigation / deletion (exact repl.ch parity)
      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        const k = e.key.toLowerCase();
        const s = inputEl.value;
        const cur = inputEl.selectionStart ?? s.length;
        if (k === "b") {
          e.preventDefault();
          const nc = moveWordLeft(s, cur);
          inputEl.setSelectionRange(nc, nc);
          return;
        }
        if (k === "f") {
          e.preventDefault();
          const nc = moveWordRight(s, cur);
          inputEl.setSelectionRange(nc, nc);
          return;
        }
        if (k === "d") {
          e.preventDefault();
          const tgt = moveWordRight(s, cur);
          inputEl.value = s.slice(0, cur) + s.slice(tgt);
          inputEl.setSelectionRange(cur, cur);
          return;
        }
        if (e.key === "Backspace") {
          e.preventDefault();
          const tgt = deletePrevWsWordPos(s, cur);
          inputEl.value = s.slice(0, tgt) + s.slice(cur);
          inputEl.setSelectionRange(tgt, tgt);
          return;
        }
      }
    });

    // Multi-line paste support (feeds lines sequentially just like a real TTY!)
    inputEl.addEventListener("paste", (e) => {
      const text = (e.clipboardData || window.clipboardData)?.getData("text");
      if (!text || !text.includes("\n")) return;
      e.preventDefault();
      const lines = text.replace(/\r\n/g, "\n").split("\n");
      const firstPrefix = inputEl.value.slice(0, inputEl.selectionStart ?? inputEl.value.length);
      const lastSuffix = inputEl.value.slice(inputEl.selectionEnd ?? inputEl.value.length);
      inputEl.value = "";
      lines.forEach((ln, idx) => {
        const full =
          (idx === 0 ? firstPrefix : "") + ln + (idx === lines.length - 1 ? lastSuffix : "");
        if (idx < lines.length - 1) {
          submitLine(full, false);
        } else if (full.length > 0) {
          submitLine(full, false);
        }
      });
    });

    // Clicking anywhere in the terminal focuses input unless user is highlighting text
    termEl.addEventListener("mouseup", () => {
      const sel = window.getSelection();
      if (sel && String(sel).length > 0) return;
      if (!inputEl.disabled) inputEl.focus();
    });

    // Toolbar buttons
    const helpBtn = document.getElementById("repl-help-btn");
    const varsBtn = document.getElementById("repl-vars-btn");
    const clearBtn = document.getElementById("repl-clear-btn");
    const resetBtn = document.getElementById("repl-reset-btn");
    const copyBtn = document.getElementById("repl-copy-btn");

    if (helpBtn) helpBtn.addEventListener("click", () => { submitLine(":help", false); inputEl.focus(); });
    if (varsBtn) varsBtn.addEventListener("click", () => { submitLine(":vars", false); inputEl.focus(); });
    if (clearBtn) clearBtn.addEventListener("click", () => { clearScreen(); inputEl.focus(); });
    if (resetBtn) resetBtn.addEventListener("click", () => { submitLine(":reset", false); inputEl.focus(); });
    if (copyBtn) {
      copyBtn.addEventListener("click", () => {
        if (!navigator.clipboard || !transcriptLines.length) return;
        navigator.clipboard.writeText(transcriptLines.join("\n")).then(() => {
          const prev = copyBtn.textContent;
          copyBtn.textContent = "Copied";
          copyBtn.classList.add("is-copied");
          setTimeout(() => {
            copyBtn.textContent = prev;
            copyBtn.classList.remove("is-copied");
          }, 1500);
        });
      });
    }

    // Render sidebar Quick-Try Snippets
    if (snippetsEl) {
      snippetsEl.innerHTML = QUICK_SNIPPETS.map(
        (sn, idx) => `
          <button type="button" class="pg-ex-btn repl-snip-btn" data-snip-idx="${idx}">
            <span class="pg-ex-title">${escHtml(sn.title)}</span>
            <span class="pg-ex-ms">${escHtml(sn.tag)}</span>
          </button>
        `
      ).join("");

      snippetsEl.querySelectorAll("[data-snip-idx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (!session) return;
          const sn = QUICK_SNIPPETS[Number(btn.getAttribute("data-snip-idx"))];
          if (!sn) return;
          if (ended) startFreshSession(true);
          pendingLines = [];
          inputEl.value = "";
          sn.lines.forEach((ln) => submitLine(ln, false));
          inputEl.focus();
        });
      });
    }

    // Render sidebar Virtual Files (:load)
    if (vfilesEl) {
      vfilesEl.innerHTML = Object.keys(VIRTUAL_FILES)
        .map(
          (fname) => `
          <button type="button" class="repl-vfile-btn" data-load-file="${escHtml(fname)}" title="Run :load ${escHtml(fname)}">
            <code>${escHtml(fname)}</code>
            <span>:load &rarr;</span>
          </button>
        `
        )
        .join("");

      vfilesEl.querySelectorAll("[data-load-file]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (!session) return;
          const fname = btn.getAttribute("data-load-file") || "";
          if (ended) startFreshSession(true);
          pendingLines = [];
          inputEl.value = "";
          submitLine(`:load ${fname}`, false);
          inputEl.focus();
        });
      });
    }

    // Boot WebAssembly ChopReplSession
    (async () => {
      try {
        const mod = await import("./wasm/chop_wasm.js");
        await mod.default();
        wasmMod = mod;
        session = new mod.ChopReplSession(JSON.stringify(VIRTUAL_FILES));

        if (statusEl) {
          statusEl.className = "pg-status";
          statusEl.textContent = "WASM · live";
        }
        updateTimingBadge(null);
        printBanner();
        inputEl.disabled = false;
        syncPrompt();
        refreshVarsSidebar();
        inputEl.focus();
      } catch (err) {
        if (statusEl) {
          statusEl.className = "pg-status is-err";
          statusEl.textContent = "WASM unavailable";
        }
        appendLine(
          "repl-err",
          `Failed to initialize Chop WebAssembly REPL: ${err && err.message ? err.message : err}`
        );
        appendLine(
          "repl-meta",
          "Serve this site over HTTP(S) so WebAssembly can load ./wasm/chop_wasm_bg.wasm."
        );
      }
    })();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initReplPage);
  } else {
    initReplPage();
  }
})();
