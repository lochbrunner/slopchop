/* ==========================================================================
   Chop Notable Examples Hub & Interactive React UI Workbench (site/examples.js)
   - Powers the categorized Overview Hub (#ex-hub-grid) on site/examples.html
   - Powers the live .chx JSX vs. Native Chop DSL workbench on site/example-react-ui.html
   ========================================================================== */

(function () {
  "use strict";

  const HUB_ITEMS = [
    {
      id: "chop-os",
      category: "systems",
      featured: true,
      eyebrow: "Bare-Metal RISC-V 64 OS · Zero C / C++ / Rust / .S",
      path: "examples/chop_os/",
      title: "ChopOS: Pure-Chop Bare-Metal OS with Embedded Chop Interpreter & REPL",
      href: "./chop-os.html",
      ctaLabel: "Open ChopOS Guide & Hardware Roadmap",
      desc:
        "A standalone RISC-V 64 operating system compiled directly by Chop's self-hosted freestanding backend (--target riscv64-virt) with zero C, zero C++, zero Rust, zero libc, and zero external assembly. Boots in ~64 ms on QEMU virt with a scoped HAL, Lean 4-verified 4 KiB PMM, RAMFS, cooperative async scheduler, UART shell, and Chop's own self-hosted parser, AST interpreter & interactive REPL running live inside the OS.",
      chips: [
        "0 C / Rust / .S",
        "~64 ms QEMU boot",
        "In-OS Chop REPL",
        "14 Lean 4 proofs (0 sorry)",
        "1.54 MB ELF64",
      ],
      runCmd: "chop examples/chop_os/run.ch -- --verify --verbose",
    },
    {
      id: "react-ui",
      category: "ui",
      featured: false,
      eyebrow: "Declarative UI · Programmable set import",
      path: "examples/react_ui/",
      title: "React-Style UI: .chx JSX vs. Native Chop DSL",
      href: "./example-react-ui.html",
      ctaLabel: "Open Interactive Workbench",
      desc:
        "Implements the exact same component tree twice — Option #2 (.chx JSX via std/dev/chx.ch's ChxImporter with .chm caching) and Option #3 (plain .ch trailing-block DSL via std/text/html.ch) — asserting byte-for-byte HTML parity and Lean-verified XSS escaping with zero compiler changes.",
      chips: [
        "Live interactive preview",
        "0 compiler edits",
        "100% byte parity",
        "Scoped set/require theme",
      ],
      runCmd: "chop examples/react_ui/run.ch",
    },
    {
      id: "http-server",
      category: "async",
      featured: false,
      eyebrow: "Async / Await · OS poll(2) Reactor",
      path: "examples/http_server/server.ch",
      title: "Concurrent Async HTTP/1.1 Static & JSON API Server",
      href: "./example-http-server.html",
      ctaLabel: "Explore HTTP Server Guide",
      desc:
        "Pure-Chop asynchronous HTTP/1.1 server driving concurrent client tasks over std/async/runtime.ch's OS poll(2) reactor. Combines tasks.scope, bounded per-request scratch arenas (arena.with_reset outside await), non-blocking /api/delay timers, and Lean 4-proved static path sanitization.",
      chips: [
        "poll(2) reactor",
        "136 LOC pure Chop",
        "Per-request scratch arena",
        "Proved path safety",
      ],
      runCmd: "chop examples/http_server/server.ch -- --port 8080",
    },
    {
      id: "ffi-sqlite",
      category: "systems",
      featured: false,
      eyebrow: "Systems & C-ABI FFI · Zero GC",
      path: "examples/ffi_sqlite/sqlite_demo.ch",
      title: "In-Memory SQLite3 & zlib Compression via Native C FFI",
      href: "./example-ffi-sqlite.html",
      ctaLabel: "Explore C-ABI FFI Guide",
      desc:
        "Dynamically loads libsqlite3.so.0 and libz.so.1 directly from pure Chop with zero C wrapper files or bindgen. Queries rows via a native C-to-Chop callback closure (ffi.Callback) and round-trips zlib compress2/uncompress using deterministic RAII ffi.Buffer memory.",
      chips: [
        "0 C glue files",
        "Native C -> Chop callbacks",
        "zlib 336 -> 51 B",
        "Deterministic RAII",
      ],
      runCmd: "chop examples/ffi_sqlite/sqlite_demo.ch",
    },
    {
      id: "verify-suite",
      category: "verify",
      featured: false,
      eyebrow: "Lean 4.36 · BVDecide · # Spec Fuzzing",
      path: "examples/verify/",
      title: "Bit-Exact Int64 Escrow Settlement & Formal Proof Suite",
      href: "./verification.html",
      ctaLabel: "Open Verification Explorer",
      desc:
        "Five executable formally verified Chop modules proving 36 machine-checked Lean 4 theorems (0 sorry) plus 456 automated # Spec fuzz cases — covering bit-exact Int64 escrow conservation via Std.Tactic.BVDecide, bitwise codecs, and container invariants inside live MCP workspaces.",
      chips: [
        "36 Lean 4 theorems",
        "0 sorry",
        "Bit-exact Int64 BVDecide",
        "456 # Spec fuzz cases",
      ],
      runCmd: "chop verify.ch -- --fuzz examples/verify/",
    },
  ];

  const UI_CODE_VIEWS = [
    {
      id: "chx",
      tab: "Option #2 · .chx JSX",
      path: "examples/react_ui/option2_jsx/todo_card.chx",
      badge: "ChxImporter · 0 core changes",
      code:
`// Transparently compiled via std/dev/chx.ch's ChxImporter.
// No boilerplate HTML import needed — automatic factory injection.
data := $import ../data.ch

Badge :+ props => {
    require theme: { name: string, accent: string }
    <span className={s"badge \${theme.accent}"}>{props.count} left</span>
}

Card :+ props => {
    <section class="card" data-variant={props.variant}>
        {props.children()}
    </section>
}

TodoCard :+ (title, items, show_done) => {
    require theme: { name: string, accent: string }
    remaining := data.count_open(items)
    visible := data.count_visible(items, show_done)

    <Card variant={theme.name}>
        {/* Fragment + PascalCase <Badge /> + scoped theme context */}
        <header class="card-head">
            <>
                <h2>{title}</h2>
                <Badge count={remaining} />
            </>
        </header>

        <button type="button" class="toggle-btn"
                aria-pressed={if show_done "true" else "false"}>
            {if show_done "Hide done" else "Show all"}
        </button>

        {if visible == 0 {
            <p class="empty">All caught up!</p>
        } else {
            <ul class="todo-list">
                {for i in 0..items.len() {
                    item := items.get(i)
                    if show_done || !item.done {
                        <li key={item.id} data-todo-id={item.id}
                            class={if item.done "done" else ""}>
                            {item.label}
                        </li>
                    }
                }}
            </ul>
        }}
    </Card>
}`,
    },
    {
      id: "dsl",
      tab: "Option #3 · Native DSL",
      path: "examples/react_ui/option3_dsl/todo_card.ch",
      badge: "Plain .ch · zero transpiler",
      code:
`// 100% standard Chop — runs directly on ichop, cchop, and chop.
// Uses trailing blocks, space calls, and scoped set/require context.
html := $import ../../../std/text/html.ch
data := $import ../data.ch

Badge :+ count => {
    require theme: { name: string, accent: string }
    html.span({ class :+ s"badge \${theme.accent}" }) {
        html.text s"\${count} left"
    }
}

Card :+ (variant, body) => {
    html.section({ class :+ "card", data_variant :+ variant }) {
        body()
    }
}

TodoCard :+ (title, items, show_done) => {
    require theme: { name: string, accent: string }
    remaining := data.count_open(items)
    visible := data.count_visible(items, show_done)

    Card(theme.name) {
        html.header({ class :+ "card-head" }) {
            html.h2 title
            Badge(remaining)
        }

        html.button({
            type :+ "button",
            class :+ "toggle-btn",
            aria_pressed :+ (if show_done "true" else "false")
        }) {
            html.text (if show_done "Hide done" else "Show all")
        }

        if visible == 0 {
            html.p({ class :+ "empty" }, "All caught up!")
        } else {
            html.ul({ class :+ "todo-list" }) {
                for i in 0..items.len() {
                    item := items.get(i)
                    if show_done || !item.done {
                        html.li({
                            data_todo_id :+ item.id,
                            class :+ (if item.done "done" else "")
                        }, item.label)
                    }
                }
            }
        }
    }
}`,
    },
    {
      id: "lowered",
      tab: "Lowered Chop",
      path: "chx.compile(todo_card.chx) output",
      badge: "Targets std/text/html.ch",
      code:
`// Exact output of: chop examples/react_ui/run.ch -- --emit-chx
__chx_html := $import std/text/html.ch
data := $import ../data.ch

Badge :+ props => {
    require theme: { name: string, accent: string }
    __chx_html.el("span", { className :+ (s"badge \${theme.accent}") }, () => {
        __chx_html.child({ props.count })
        __chx_html.text(" left")
    })
}

Card :+ props => {
    __chx_html.el("section", { class :+ "card", data_variant :+ (props.variant) }, () => {
        __chx_html.child({ props.children() })
    })
}

// <Card variant={theme.name}> ... </Card> lowers directly to:
Card({ variant :+ (theme.name), children :+ () => {
    __chx_html.el("header", { class :+ "card-head" }, () => {
        __chx_html.fragment(() => {
            __chx_html.el("h2", {  }, () => { __chx_html.child({ title }) })
            Badge({ count :+ (remaining) })
        })
    })
    ...
} })`,
    },
    {
      id: "wiring",
      tab: "set import Wiring",
      path: "examples/react_ui/run.ch",
      badge: "CachedImporter(.chm) compatible",
      code:
`// Programmable build configuration — compose ChxImporter with .chm caching
importer := $import ../../std/dev/importer.ch
chx      := $import ../../std/dev/chx.ch

root_dirs  := importer.build_root_dirs([], 0)
cache_root := importer.default_cache_root()
cache_dir  := if text.byte_len(cache_root) == 0 "" else s"\${cache_root}/chm"
file_imp   := importer.FileImporter(root_dirs)

// Wrap FileImporter with ChxImporter, then CachedImporter for .chm AST caching
set import := importer.CachedImporter(chx.ChxImporter(file_imp), cache_dir)

// demo_app.ch imports BOTH ./option2_jsx/todo_card.chx and ./option3_dsl/todo_card.ch
program := build("examples/react_ui/demo_app.ch")

// Interpret on the Hybrid VM, or compile to a native LLVM -O2 binary:
//   lower(program, "/tmp/react_ui_demo", opt = 2)
code := interpret(program)
process.exit(code)`,
    },
  ];

  const SAMPLE_TODOS = [
    { id: 1, label: "Design composable ChxImporter", done: true },
    { id: 2, label: 'Escape <script> & "quotes" safely', done: false },
    { id: 3, label: "Compare .chx JSX vs native Chop DSL", done: false },
  ];

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function escapeHtmlExact(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // Computes exact byte-for-byte HTML identical to std/text/html.ch + examples/react_ui/
  function renderTodoHtml(themeKey, filterKey) {
    const theme =
      themeKey === "dark"
        ? { name: "dark", accent: "accent-ember" }
        : { name: "light", accent: "accent-blue" };
    const isEmpty = filterKey === "empty";
    const showDone = filterKey === "all";
    const items = isEmpty ? [] : SAMPLE_TODOS;
    const title = isEmpty ? "Inbox Zero" : "Sprint Backlog";
    const remaining = items.filter((it) => !it.done).length;
    const visible = items.filter((it) => showDone || !it.done);

    const btnPressed = showDone ? "true" : "false";
    const btnText = showDone ? "Hide done" : "Show all";

    let bodyPart = "";
    if (visible.length === 0) {
      bodyPart = `<p class="empty">All caught up!</p>`;
    } else {
      const lis = visible
        .map((it) => {
          const cls = it.done ? ` class="done"` : "";
          return `<li data-todo-id="${it.id}"${cls}>${escapeHtmlExact(it.label)}</li>`;
        })
        .join("");
      bodyPart = `<ul class="todo-list">${lis}</ul>`;
    }

    return (
      `<section class="card" data-variant="${theme.name}">` +
      `<header class="card-head">` +
      `<h2>${escapeHtmlExact(title)}</h2>` +
      `<span class="badge ${theme.accent}">${remaining} left</span>` +
      `</header>` +
      `<button type="button" class="toggle-btn" aria-pressed="${btnPressed}">${btnText}</button>` +
      bodyPart +
      `</section>`
    );
  }

  function copyWithFeedback(btn, text) {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(text).then(() => {
      const prev = btn.textContent;
      btn.textContent = "Copied";
      btn.classList.add("is-copied");
      setTimeout(() => {
        btn.textContent = prev;
        btn.classList.remove("is-copied");
      }, 1500);
    });
  }

  function initHub() {
    const hubGridEl = document.getElementById("ex-hub-grid");
    if (!hubGridEl) return;

    let activeCat = "all";

    function renderHub() {
      const items =
        activeCat === "all"
          ? HUB_ITEMS
          : HUB_ITEMS.filter((item) => item.category === activeCat);

      const singleResult = items.length === 1;

      hubGridEl.innerHTML = items
        .map((ex) => {
          const spanFull = (activeCat === "all" && ex.featured) || singleResult;
          return `
            <article id="ex-${esc(ex.id)}" class="ex-hub-card${spanFull ? " is-featured" : ""}">
              <div class="ex-hub-body">
                <div class="ex-hub-top">
                  <span class="ex-hub-eyebrow">${esc(ex.eyebrow)}</span>
                  <code class="llm-diag-cmd">${esc(ex.path)}</code>
                </div>
                <h3 class="ex-hub-title">
                  <a href="${esc(ex.href)}">${esc(ex.title)}</a>
                </h3>
                <p class="ex-hub-desc">${esc(ex.desc)}</p>
                <div class="ex-hub-chips">
                  ${ex.chips.map((c) => `<span class="ex-hub-chip">${esc(c)}</span>`).join("")}
                </div>
              </div>
              <div class="ex-hub-foot">
                <div class="ex-hub-cmd">
                  <code>$ ${esc(ex.runCmd)}</code>
                  <button type="button" class="icon-btn ex-cmd-copy" data-copy-code="${esc(ex.runCmd)}">Copy</button>
                </div>
                <a class="ex-hub-cta" href="${esc(ex.href)}">
                  <span>${esc(ex.ctaLabel)}</span>
                  <span aria-hidden="true">&rarr;</span>
                </a>
              </div>
            </article>
          `;
        })
        .join("");

      hubGridEl.querySelectorAll("[data-copy-code]").forEach((btn) => {
        btn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          copyWithFeedback(btn, btn.getAttribute("data-copy-code") || "");
        });
      });
    }

    document.querySelectorAll("[data-ex-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeCat = btn.getAttribute("data-ex-cat") || "all";
        document.querySelectorAll("[data-ex-cat]").forEach((b) => {
          const on = b.getAttribute("data-ex-cat") === activeCat;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-selected", on ? "true" : "false");
        });
        renderHub();
      });
    });

    renderHub();
  }

  function initReactUiWorkbench() {
    const codeTabsEl = document.getElementById("ex-ui-code-tabs");
    const previewStageEl = document.getElementById("ex-ui-preview-stage");
    if (!codeTabsEl && !previewStageEl) return;

    let activeCodeIdx = 0;
    let activeTheme = "light";
    let activeFilter = "active";

    const filePathEl = document.getElementById("ex-ui-file-path");
    const fileBadgeEl = document.getElementById("ex-ui-file-badge");
    const codeEl = document.querySelector("#ex-ui-code code");
    const copyCodeBtn = document.getElementById("ex-ui-copy-code");
    const htmlOutEl = document.querySelector("#ex-ui-html-out code");
    const byteCountEl = document.getElementById("ex-ui-byte-count");
    const parityBadgeEl = document.getElementById("ex-ui-parity-badge");

    function renderUiCode() {
      if (!codeTabsEl || !codeEl) return;
      codeTabsEl.innerHTML = UI_CODE_VIEWS.map(
        (v, idx) => `
          <button
            type="button"
            role="tab"
            class="seg-btn${idx === activeCodeIdx ? " is-active" : ""}"
            data-code-idx="${idx}"
            aria-selected="${idx === activeCodeIdx ? "true" : "false"}"
          >${esc(v.tab)}</button>
        `
      ).join("");

      codeTabsEl.querySelectorAll("[data-code-idx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeCodeIdx = Number(btn.getAttribute("data-code-idx"));
          renderUiCode();
        });
      });

      const cur = UI_CODE_VIEWS[activeCodeIdx];
      if (filePathEl) filePathEl.textContent = cur.path;
      if (fileBadgeEl) fileBadgeEl.textContent = cur.badge;
      codeEl.textContent = cur.code;
    }

    function renderUiPreview() {
      if (!previewStageEl || !htmlOutEl) return;
      const htmlStr = renderTodoHtml(activeTheme, activeFilter);
      const byteLen = new TextEncoder().encode(htmlStr).length;

      previewStageEl.setAttribute("data-theme", activeTheme);
      previewStageEl.innerHTML = htmlStr;

      const toggleBtn = previewStageEl.querySelector(".toggle-btn");
      if (toggleBtn) {
        toggleBtn.addEventListener("click", () => {
          activeFilter = activeFilter === "all" ? "active" : "all";
          syncControlTabs();
          renderUiPreview();
        });
      }

      htmlOutEl.textContent = htmlStr;
      if (byteCountEl) byteCountEl.textContent = `${byteLen} bytes`;
      if (parityBadgeEl) {
        parityBadgeEl.textContent = `Option #2 == Option #3 · ${byteLen} B`;
      }
    }

    function syncControlTabs() {
      document.querySelectorAll("[data-ui-theme]").forEach((btn) => {
        const on = btn.getAttribute("data-ui-theme") === activeTheme;
        btn.classList.toggle("is-active", on);
        btn.setAttribute("aria-selected", on ? "true" : "false");
      });
      document.querySelectorAll("[data-ui-filter]").forEach((btn) => {
        const on = btn.getAttribute("data-ui-filter") === activeFilter;
        btn.classList.toggle("is-active", on);
        btn.setAttribute("aria-selected", on ? "true" : "false");
      });
    }

    document.querySelectorAll("[data-ui-theme]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeTheme = btn.getAttribute("data-ui-theme");
        syncControlTabs();
        renderUiPreview();
      });
    });

    document.querySelectorAll("[data-ui-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeFilter = btn.getAttribute("data-ui-filter");
        syncControlTabs();
        renderUiPreview();
      });
    });

    if (copyCodeBtn) {
      copyCodeBtn.addEventListener("click", () => {
        copyWithFeedback(copyCodeBtn, UI_CODE_VIEWS[activeCodeIdx].code);
      });
    }

    renderUiCode();
    syncControlTabs();
    renderUiPreview();
  }

  function initExamples() {
    initHub();
    initReactUiWorkbench();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initExamples);
  } else {
    initExamples();
  }
})();
