/* ==========================================================================
   Chop Interactive Terminal REPL (site/repl.js)
   - Everything is Chop: pure-Chop REPL prelude matching `repl.ch`
     (`help()`, `vars()`, `type_of(expr)`, `load(file)`, `clear()`, `reset()`, `quit()`)
   - Option A zsh-style grey inline typeahead with Up/Down suggestion cycling,
     Right/End accept, Alt+Right next-word accept, and Tab completion strip
   - Backed by real persistent `chop::session::Session` in WebAssembly
   ========================================================================== */

(function () {
  "use strict";

  const CTL_PREFIX = "__CHOP_REPL_CTL__:";

  const PRELUDE_NAMES = new Set([
    "help",
    "type_of",
    "vars",
    "clear",
    "reset",
    "quit",
    "load",
  ]);

  // Mirrors `REPL_PRELUDE` defined in `repl.ch` — evaluated inside the real Chop session!
  const REPL_PRELUDE = `help := () => {
    stdout "Chop Interactive REPL — everything is Chop:"
    stdout "  help()          Show this help message"
    stdout "  vars()          List your currently defined bindings"
    stdout "  type_of(expr)   Return the runtime type of any expression"
    stdout "  load(file)      Load and evaluate a Chop file into this session"
    stdout "  clear()         Clear the terminal screen (same as Ctrl-L)"
    stdout "  reset()         Reset session state (runs RAII ~ destructors)"
    stdout "  quit()          End the REPL session (or press Ctrl-D)"
    stdout ""
    stdout "Typeahead & Keys:"
    stdout "  Right / End     Accept grey continuation (Alt+Right: next word)"
    stdout "  Up / Down       Cycle suggestions while typing · History on empty line"
    stdout "  Tab             Accept / list all completions · 4 spaces at line start"
    stdout "  Esc             Dismiss suggestion · Enter submits only what you typed"
    stdout "  Ctrl-A / E      Start / end of line · Alt-B / F word navigation"
    stdout "  Ctrl-W / K / U  Delete word / to end / to start · Ctrl-L clear · Ctrl-C cancel"
}
type_of := v => match v {
    _: bool => "bool"
    _: i32 => "i32"
    _: f32 => "f32"
    _: string => "string"
    _ => {
        meta := $v
        match meta {
            f: { arity: i32 } => s"function/\${f.arity}"
            _ => "object"
        }
    }
}
vars  := () => { stdout "__CHOP_REPL_CTL__:vars" }
clear := () => { stdout "__CHOP_REPL_CTL__:clear" }
reset := () => { stdout "__CHOP_REPL_CTL__:reset" }
quit  := () => { stdout "__CHOP_REPL_CTL__:quit" }
load  := path => { stdout s"__CHOP_REPL_CTL__:load:\${path}" }`;

  const VIRTUAL_FILES = {
    "math.ch": `// Virtual module — try: load("math.ch")  or  m := $import ./math.ch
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
    "shapes.ch": `// Objects & conditional geometry — try: load("shapes.ch")
Circle :+ r => { kind :+ "circle", r :+ r }
Rect   :+ (w, h) => { kind :+ "rect", w :+ w, h :+ h }

area :+ s => {
    if s.kind == "circle" {
        3.141592653589793 * s.r * s.r
    } else {
        s.w * s.h
    }
}`,
    "counter.ch": `// Stateful object with RAII destructor — try: load("counter.ch") then reset()
Counter :+ start => {
    n := heap(start)
    inc :+ step => { n <- n + step; n + 0 }
    get :+ () => n + 0
    ~ :+ () => { stdout s"[Counter dropped at \${n + 0}]" }
}`,
  };

  const STD_IMPORT_PATHS = [
    "std/text/json.ch",
    "std/text/str.ch",
    "std/text/html.ch",
    "std/collections/list.ch",
    "std/collections/dict.ch",
    "std/core/scope.ch",
    "std/core/bytes.ch",
    "std/core/hash.ch",
    "std/dev/display.ch",
    "std/async/tasks.ch",
    "std/net/http.ch",
  ];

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
      title: "Object + type_of() + vars()",
      tag: "Inspect",
      lines: [
        'pt := { alpha :+ 10, beta :+ 25, label :+ "origin" }',
        "type_of(pt)",
        "vars()",
      ],
    },
    {
      title: "RAII Destructor (~) + reset()",
      tag: "RAII",
      lines: [
        'guard := { ~ :+ () => { stdout "RAII destructor ran!" } }',
        "reset()",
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
      title: 'Load Module (load("counter.ch"))',
      tag: "load()",
      lines: [
        'load("counter.ch")',
        "ctr := Counter(10)",
        "ctr.inc(5)",
      ],
    },
  ];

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

  function nextWordChunk(suffix) {
    if (!suffix) return "";
    // Consume leading non-word punctuation/whitespace + one word, or one punctuation run
    const m = suffix.match(/^([^A-Za-z0-9_]*[A-Za-z0-9_]+|[^A-Za-z0-9_]+)/);
    return m ? m[0] : suffix;
  }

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
    const activePromptEl = document.getElementById("repl-active-prompt");
    const inputEl = document.getElementById("repl-input");
    const ghostLayerEl = document.getElementById("repl-ghost-layer");
    const ghostTypedEl = document.getElementById("repl-ghost-typed");
    const ghostSuffixEl = document.getElementById("repl-ghost-suffix");
    const ghostBadgeEl = document.getElementById("repl-ghost-badge");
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
    let browsingHistory = false;
    let draft = "";
    let transcriptLines = [];

    // Option A inline typeahead state
    let suggestions = []; // Array<{ fullLine, suffix, label, kind }>
    let suggIdx = 0;
    let ghostDismissed = false;
    let completionsOpen = false;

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
        inputEl.placeholder = "Press Enter or call reset() to start a new session...";
      } else if (pendingLines.length > 0) {
        inputEl.placeholder = "";
      } else {
        inputEl.placeholder = cellNum === 1 ? "Type Chop code or help()..." : "";
      }
      refreshTypeahead(false);
    }

    function scrollTermBottom() {
      termEl.scrollTop = termEl.scrollHeight;
    }

    function syncGhostScroll() {
      if (ghostLayerEl) {
        ghostLayerEl.scrollLeft = inputEl.scrollLeft;
      }
    }

    function hideCompletions() {
      completionsOpen = false;
      if (!completionsEl) return;
      completionsEl.hidden = true;
      completionsEl.innerHTML = "";
    }

    function renderCompletionsStrip() {
      if (!completionsEl) return;
      if (!completionsOpen || suggestions.length <= 1) {
        completionsEl.hidden = true;
        completionsEl.innerHTML = "";
        return;
      }
      completionsEl.hidden = false;
      completionsEl.innerHTML = suggestions
        .map(
          (item, idx) =>
            `<button type="button" class="repl-comp-item${idx === suggIdx ? " is-active" : ""}" data-comp-idx="${idx}">${escHtml(item.label)}</button>`
        )
        .join("");
      completionsEl.querySelectorAll("[data-comp-idx]").forEach((btn) => {
        btn.addEventListener("mousedown", (ev) => {
          ev.preventDefault();
          const i = Number(btn.getAttribute("data-comp-idx"));
          if (suggestions[i]) {
            acceptSuggestion(suggestions[i]);
          }
        });
      });
      scrollTermBottom();
    }

    function formatPreludeCompletion(name) {
      if (
        name === "help" ||
        name === "vars" ||
        name === "clear" ||
        name === "reset" ||
        name === "quit"
      ) {
        return `${name}()`;
      }
      if (name === "type_of") return "type_of(";
      return name;
    }

    function computeSuggestions(line) {
      if (!line || !line.trim() || ended || !session) return [];
      const out = [];
      const seen = new Set();

      function pushCand(fullLine, label, kind) {
        if (!fullLine || !fullLine.startsWith(line) || fullLine.length <= line.length) return;
        if (seen.has(fullLine)) return;
        seen.add(fullLine);
        out.push({
          fullLine,
          suffix: fullLine.slice(line.length),
          label: label || fullLine,
          kind,
        });
      }

      // 1. Most-recent matching command history (zsh-autosuggestions priority)
      for (let i = history.length - 1; i >= 0; i--) {
        const h = history[i];
        if (h.startsWith(line) && h.length > line.length) {
          pushCand(h, h, "history");
        }
      }

      // 2. Contextual arguments: load("...") and $import ...
      const loadArgMatch = line.match(/^(.*load\(\s*")([^"]*)$/);
      if (loadArgMatch) {
        const pre = loadArgMatch[1];
        const pfx = loadArgMatch[2];
        Object.keys(VIRTUAL_FILES).forEach((fname) => {
          if (fname.startsWith(pfx)) {
            pushCand(`${pre}${fname}")`, `load("${fname}")`, "file");
          }
        });
      }

      const importMatch = line.match(/^(.*\$import\s+)([^\s]*)$/);
      if (importMatch) {
        const pre = importMatch[1];
        const pfx = importMatch[2];
        const allPaths = STD_IMPORT_PATHS.concat(
          Object.keys(VIRTUAL_FILES).map((f) => `./${f}`)
        );
        allPaths.forEach((p) => {
          if (p.startsWith(pfx)) {
            pushCand(`${pre}${p}`, p, "import");
          }
        });
      }

      // 3. Live Chop session identifier / obj.field / prelude / keyword completions
      const tokMatch = line.match(/([A-Za-z_$][A-Za-z0-9_.]*)$/);
      if (tokMatch) {
        const token = tokMatch[1];
        const beforeTok = line.slice(0, line.length - token.length);
        let cands = [];
        try {
          cands = JSON.parse(session.complete_json(token));
        } catch (_) {
          cands = [];
        }

        // Order: user vars & obj.fields first, then prelude helpers, then keywords
        const userSet = new Set(getUserVars().map((v) => v.name));
        cands.sort((a, b) => {
          const score = (x) => {
            if (x.includes(".")) return 0;
            if (userSet.has(x)) return 1;
            if (PRELUDE_NAMES.has(x)) return 2;
            return 3;
          };
          const d = score(a) - score(b);
          return d !== 0 ? d : a.localeCompare(b);
        });

        cands.forEach((c) => {
          if (c === "load") {
            Object.keys(VIRTUAL_FILES).forEach((fname) => {
              pushCand(`${beforeTok}load("${fname}")`, `load("${fname}")`, "prelude");
            });
            return;
          }
          const formatted = PRELUDE_NAMES.has(c) ? formatPreludeCompletion(c) : c;
          pushCand(`${beforeTok}${formatted}`, formatted, PRELUDE_NAMES.has(c) ? "prelude" : "symbol");
        });
      }

      return out.slice(0, 14);
    }

    function renderGhost() {
      if (!ghostTypedEl || !ghostSuffixEl || !ghostBadgeEl) return;
      const val = inputEl.value;
      const atEnd =
        inputEl.selectionStart === val.length && inputEl.selectionEnd === val.length;

      if (ghostDismissed || !atEnd || !suggestions.length || !val) {
        ghostTypedEl.textContent = "";
        ghostSuffixEl.textContent = "";
        ghostBadgeEl.textContent = "";
        return;
      }

      const active = suggestions[suggIdx] || suggestions[0];
      ghostTypedEl.textContent = val;
      ghostSuffixEl.textContent = active.suffix;
      ghostBadgeEl.textContent =
        suggestions.length > 1
          ? `[${suggIdx + 1}/${suggestions.length} · ↑↓ · →]`
          : "";
      syncGhostScroll();
    }

    function refreshTypeahead(keepDismissed) {
      if (!keepDismissed) ghostDismissed = false;
      suggestions = computeSuggestions(inputEl.value);
      suggIdx = 0;
      if (suggestions.length <= 1) completionsOpen = false;
      renderGhost();
      renderCompletionsStrip();
    }

    function acceptSuggestion(item) {
      if (!item) return;
      inputEl.value = item.fullLine;
      const len = inputEl.value.length;
      inputEl.setSelectionRange(len, len);
      browsingHistory = false;
      hideCompletions();
      refreshTypeahead(false);
      inputEl.focus();
    }

    function acceptNextWord() {
      if (ghostDismissed || !suggestions.length) return false;
      const val = inputEl.value;
      if (inputEl.selectionStart !== val.length || inputEl.selectionEnd !== val.length) {
        return false;
      }
      const active = suggestions[suggIdx] || suggestions[0];
      const chunk = nextWordChunk(active.suffix);
      if (!chunk) return false;
      inputEl.value = val + chunk;
      const len = inputEl.value.length;
      inputEl.setSelectionRange(len, len);
      browsingHistory = false;
      // Preserve current target suggestion index if still valid
      const prevFull = active.fullLine;
      suggestions = computeSuggestions(inputEl.value);
      const keepIdx = suggestions.findIndex((s) => s.fullLine === prevFull);
      suggIdx = keepIdx >= 0 ? keepIdx : 0;
      renderGhost();
      renderCompletionsStrip();
      return true;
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
      const clean = text.endsWith("\n") ? text.slice(0, -1) : text;
      clean.split("\n").forEach((ln) => appendLine(cls, ln));
    }

    function printBanner() {
      appendLine(
        "repl-banner",
        "Chop Interactive REPL — call help() for commands, quit() or Ctrl-D to exit."
      );
    }

    function getUserVars() {
      if (!session || ended) return [];
      try {
        const all = JSON.parse(session.vars_json());
        return all.filter((v) => !(PRELUDE_NAMES.has(v.name) && v.type_name === "function"));
      } catch (_) {
        return [];
      }
    }

    function refreshVarsSidebar() {
      if (!varsListEl || !varCountEl) return;
      if (!session || ended) {
        varCountEl.textContent = "0";
        varsListEl.innerHTML = `<div class="repl-vars-empty">${ended ? "(session ended)" : "(no bindings yet)"}</div>`;
        return;
      }
      const vars = getUserVars();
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

    function seedPrelude() {
      if (!session) return;
      try {
        session.eval_json(REPL_PRELUDE);
      } catch (_) {}
    }

    function isComplete(src) {
      if (wasmMod && typeof wasmMod.chop_is_input_complete === "function") {
        return wasmMod.chop_is_input_complete(src);
      }
      return fallbackIsComplete(src);
    }

    function clearScreen() {
      logEl.innerHTML = "";
      transcriptLines = [];
      hideCompletions();
      scrollTermBottom();
    }

    function performReset() {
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
      seedPrelude();
      ended = false;
      pendingLines = [];
      cellNum = 1;
      appendLine("repl-meta", "Session reset.");
      updateTimingBadge(null);
      refreshVarsSidebar();
      syncPrompt();
    }

    function performQuit() {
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
        "[Session ended — press Enter or call reset() to start a new Chop REPL session]"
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
      seedPrelude();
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

    function runSnippet(code) {
      if (!session) return false;
      let res;
      try {
        res = JSON.parse(session.eval_json(code));
      } catch (err) {
        appendLine("repl-err", `Error: ${err && err.message ? err.message : err}`);
        return false;
      }

      let didReset = false;
      let didQuit = false;
      const pendingLoads = [];

      if (res.stdout) {
        const clean = res.stdout.endsWith("\n") ? res.stdout.slice(0, -1) : res.stdout;
        clean.split("\n").forEach((ln) => {
          if (ln.startsWith(CTL_PREFIX)) {
            const cmd = ln.slice(CTL_PREFIX.length);
            if (cmd === "vars") {
              const uvars = getUserVars();
              if (!uvars.length) {
                appendLine("repl-meta", "(no bindings)");
              } else {
                uvars.forEach((v) => {
                  appendLine("repl-stdout", `${v.name}: ${v.type_name} = ${v.repr}`);
                });
              }
            } else if (cmd === "clear") {
              clearScreen();
            } else if (cmd === "reset") {
              performReset();
              didReset = true;
            } else if (cmd === "quit") {
              performQuit();
              didQuit = true;
            } else if (cmd.startsWith("load:")) {
              pendingLoads.push(cmd.slice(5));
            }
          } else {
            appendLine("repl-stdout", ln);
          }
        });
      }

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
      if (!didReset && !didQuit) {
        cellNum += 1;
        updateTimingBadge(res.elapsed_ms);
        refreshVarsSidebar();
      }

      for (const fpath of pendingLoads) {
        const cleanName = fpath.trim().replace(/^\.\//, "");
        if (!cleanName) {
          appendLine(
            "repl-meta",
            `Available virtual files: ${Object.keys(VIRTUAL_FILES).join(", ")}`
          );
          continue;
        }
        const src = VIRTUAL_FILES[cleanName];
        if (!src) {
          appendLine(
            "repl-err",
            `Error: failed to read '${fpath}': file not found (available: ${Object.keys(VIRTUAL_FILES).join(", ")})`
          );
          continue;
        }
        runSnippet(src);
      }

      return true;
    }

    function submitLine(rawLine, forceContinue) {
      hideCompletions();
      browsingHistory = false;
      const line = String(rawLine == null ? "" : rawLine);

      if (ended) {
        const t = line.trim();
        if (t === "" || t === "reset()") {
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

      if (!isCont && !forceContinue && trimmed.length === 0) {
        syncPrompt();
        return;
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
      browsingHistory = false;
      refreshTypeahead(false);
    }

    function stepHistoryUp() {
      if (!history.length || histIdx <= 0) return;
      if (!browsingHistory) {
        draft = inputEl.value;
        browsingHistory = true;
      }
      histIdx -= 1;
      inputEl.value = history[histIdx];
      const len = inputEl.value.length;
      inputEl.setSelectionRange(len, len);
      hideCompletions();
      refreshTypeahead(false);
    }

    function stepHistoryDown() {
      if (!browsingHistory || histIdx >= history.length) return;
      histIdx += 1;
      if (histIdx === history.length) {
        inputEl.value = draft;
        browsingHistory = false;
      } else {
        inputEl.value = history[histIdx];
      }
      const len = inputEl.value.length;
      inputEl.setSelectionRange(len, len);
      hideCompletions();
      refreshTypeahead(false);
    }

    function cycleSuggestion(delta) {
      if (suggestions.length <= 1) return false;
      ghostDismissed = false;
      suggIdx = (suggIdx + delta + suggestions.length) % suggestions.length;
      renderGhost();
      renderCompletionsStrip();
      return true;
    }

    // Input & caret movement listeners keep inline grey ghost pixel-aligned
    inputEl.addEventListener("input", () => {
      browsingHistory = false;
      histIdx = history.length;
      refreshTypeahead(false);
    });
    inputEl.addEventListener("scroll", syncGhostScroll);
    inputEl.addEventListener("click", renderGhost);
    inputEl.addEventListener("keyup", (e) => {
      if (
        e.key === "ArrowLeft" ||
        e.key === "ArrowRight" ||
        e.key === "Home" ||
        e.key === "End"
      ) {
        renderGhost();
      }
    });

    // Option A typeahead + authentic repl.ch readline keybindings
    inputEl.addEventListener("keydown", (e) => {
      const val = inputEl.value;
      const cur = inputEl.selectionStart ?? val.length;
      const atEnd = cur === val.length && (inputEl.selectionEnd ?? val.length) === val.length;
      const hasGhost = !ghostDismissed && atEnd && suggestions.length > 0 && val.length > 0;

      // Enter / Shift+Enter — NEVER auto-accepts grey ghost!
      if (e.key === "Enter") {
        e.preventDefault();
        const typed = inputEl.value;
        inputEl.value = "";
        suggestions = [];
        renderGhost();
        submitLine(typed, e.shiftKey);
        return;
      }

      // Escape — dismiss grey ghost & completion strip cleanly
      if (e.key === "Escape") {
        if (hasGhost || completionsOpen) {
          e.preventDefault();
          ghostDismissed = true;
          hideCompletions();
          renderGhost();
        }
        return;
      }

      // Right Arrow / End at end of line — accept grey suggestion (Alt/Ctrl+Right: next word)
      if (e.key === "ArrowRight" && hasGhost) {
        if (e.altKey || e.ctrlKey) {
          e.preventDefault();
          acceptNextWord();
          return;
        }
        if (!e.metaKey && !e.shiftKey) {
          e.preventDefault();
          acceptSuggestion(suggestions[suggIdx] || suggestions[0]);
          return;
        }
      }
      if (e.key === "End" && hasGhost && !e.shiftKey) {
        e.preventDefault();
        acceptSuggestion(suggestions[suggIdx] || suggestions[0]);
        return;
      }

      // Option A Up / Down:
      // - While typing a prefix with >1 suggestions (and not browsing history), cycle suggestions!
      // - Otherwise (empty line, browsing history, or <=1 suggestion), walk command history!
      if (e.key === "ArrowUp") {
        e.preventDefault();
        if (!browsingHistory && val.length > 0 && suggestions.length > 1) {
          cycleSuggestion(-1);
        } else {
          stepHistoryUp();
        }
        return;
      }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (!browsingHistory && val.length > 0 && suggestions.length > 1) {
          cycleSuggestion(1);
        } else {
          stepHistoryDown();
        }
        return;
      }

      // Tab: indent 4 spaces at leading whitespace, accept single match, or open/cycle completion strip
      if (e.key === "Tab") {
        e.preventDefault();
        const before = val.slice(0, cur);
        if (/^\s*$/.test(before)) {
          insertAtCursor("    ");
          hideCompletions();
          return;
        }
        if (atEnd && suggestions.length === 1) {
          acceptSuggestion(suggestions[0]);
          return;
        }
        if (atEnd && suggestions.length > 1) {
          if (!completionsOpen) {
            ghostDismissed = false;
            completionsOpen = true;
            renderGhost();
            renderCompletionsStrip();
          } else {
            cycleSuggestion(e.shiftKey ? -1 : 1);
          }
          return;
        }
        insertAtCursor("    ");
        return;
      }

      // Ctrl keybindings (exact repl.ch parity)
      if (e.ctrlKey && !e.metaKey && !e.altKey) {
        const k = e.key.toLowerCase();

        if (k === "c") {
          const sel = window.getSelection();
          if (sel && String(sel).length > 0) return;
          if (inputEl.selectionStart !== inputEl.selectionEnd) return;
          e.preventDefault();
          const promptCls = pendingLines.length > 0 ? "repl-prompt-cont" : "repl-prompt-in";
          appendLine("repl-in", val + "^C", promptCls, currentPromptText());
          pendingLines = [];
          inputEl.value = "";
          browsingHistory = false;
          hideCompletions();
          syncPrompt();
          return;
        }
        if (k === "d") {
          e.preventDefault();
          if (val.length === 0) {
            if (pendingLines.length > 0) {
              const buf = pendingLines.join("\n");
              pendingLines = [];
              runSnippet(buf);
            }
            performQuit();
          } else if (cur < val.length) {
            inputEl.value = val.slice(0, cur) + val.slice(cur + 1);
            inputEl.setSelectionRange(cur, cur);
            refreshTypeahead(false);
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
          if (!browsingHistory && val.length > 0 && suggestions.length > 1) {
            cycleSuggestion(-1);
          } else {
            stepHistoryUp();
          }
          return;
        }
        if (k === "n") {
          e.preventDefault();
          if (!browsingHistory && val.length > 0 && suggestions.length > 1) {
            cycleSuggestion(1);
          } else {
            stepHistoryDown();
          }
          return;
        }
        if (k === "a") {
          e.preventDefault();
          inputEl.setSelectionRange(0, 0);
          renderGhost();
          return;
        }
        if (k === "e") {
          e.preventDefault();
          if (hasGhost) {
            acceptSuggestion(suggestions[suggIdx] || suggestions[0]);
          } else {
            inputEl.setSelectionRange(val.length, val.length);
            renderGhost();
          }
          return;
        }
        if (k === "b") {
          e.preventDefault();
          const p = Math.max(0, cur - 1);
          inputEl.setSelectionRange(p, p);
          renderGhost();
          return;
        }
        if (k === "f") {
          e.preventDefault();
          if (hasGhost) {
            acceptSuggestion(suggestions[suggIdx] || suggestions[0]);
          } else {
            const p = Math.min(val.length, cur + 1);
            inputEl.setSelectionRange(p, p);
            renderGhost();
          }
          return;
        }
        if (k === "k") {
          e.preventDefault();
          inputEl.value = val.slice(0, cur);
          inputEl.setSelectionRange(cur, cur);
          refreshTypeahead(false);
          return;
        }
        if (k === "u") {
          e.preventDefault();
          inputEl.value = val.slice(cur);
          inputEl.setSelectionRange(0, 0);
          browsingHistory = false;
          refreshTypeahead(false);
          return;
        }
        if (k === "w") {
          e.preventDefault();
          const tgt = deletePrevWsWordPos(val, cur);
          inputEl.value = val.slice(0, tgt) + val.slice(cur);
          inputEl.setSelectionRange(tgt, tgt);
          refreshTypeahead(false);
          return;
        }
      }

      // Alt word navigation / deletion (exact repl.ch parity)
      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        const k = e.key.toLowerCase();
        if (k === "b") {
          e.preventDefault();
          const nc = moveWordLeft(val, cur);
          inputEl.setSelectionRange(nc, nc);
          renderGhost();
          return;
        }
        if (k === "f") {
          e.preventDefault();
          if (hasGhost) {
            acceptNextWord();
          } else {
            const nc = moveWordRight(val, cur);
            inputEl.setSelectionRange(nc, nc);
            renderGhost();
          }
          return;
        }
        if (k === "d") {
          e.preventDefault();
          const tgt = moveWordRight(val, cur);
          inputEl.value = val.slice(0, cur) + val.slice(tgt);
          inputEl.setSelectionRange(cur, cur);
          refreshTypeahead(false);
          return;
        }
        if (e.key === "Backspace") {
          e.preventDefault();
          const tgt = deletePrevWsWordPos(val, cur);
          inputEl.value = val.slice(0, tgt) + val.slice(cur);
          inputEl.setSelectionRange(tgt, tgt);
          refreshTypeahead(false);
          return;
        }
      }
    });

    // Multi-line paste support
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
        if (idx < lines.length - 1 || full.length > 0) {
          submitLine(full, false);
        }
      });
    });

    // Clicking terminal focuses input unless selecting text
    termEl.addEventListener("mouseup", () => {
      const sel = window.getSelection();
      if (sel && String(sel).length > 0) return;
      if (!inputEl.disabled) inputEl.focus();
    });

    // Toolbar buttons — all invoke real Chop functions!
    const helpBtn = document.getElementById("repl-help-btn");
    const varsBtn = document.getElementById("repl-vars-btn");
    const clearBtn = document.getElementById("repl-clear-btn");
    const resetBtn = document.getElementById("repl-reset-btn");
    const copyBtn = document.getElementById("repl-copy-btn");

    if (helpBtn) helpBtn.addEventListener("click", () => { submitLine("help()", false); inputEl.focus(); });
    if (varsBtn) varsBtn.addEventListener("click", () => { submitLine("vars()", false); inputEl.focus(); });
    if (clearBtn) clearBtn.addEventListener("click", () => { submitLine("clear()", false); inputEl.focus(); });
    if (resetBtn) resetBtn.addEventListener("click", () => { submitLine("reset()", false); inputEl.focus(); });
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

    // Sidebar Quick-Try Snippets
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

    // Sidebar Virtual Files
    if (vfilesEl) {
      vfilesEl.innerHTML = Object.keys(VIRTUAL_FILES)
        .map(
          (fname) => `
          <button type="button" class="repl-vfile-btn" data-load-file="${escHtml(fname)}" title='Run load("${escHtml(fname)}")'>
            <code>${escHtml(fname)}</code>
            <span>load() &rarr;</span>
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
          submitLine(`load("${fname}")`, false);
          inputEl.focus();
        });
      });
    }

    // Boot WebAssembly ChopReplSession + seed pure-Chop prelude
    (async () => {
      try {
        const mod = await import("./wasm/chop_wasm.js");
        await mod.default();
        wasmMod = mod;
        session = new mod.ChopReplSession(JSON.stringify(VIRTUAL_FILES));
        seedPrelude();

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
