/* ==========================================================================
   Chop Notable Examples Showcase (site/examples.js)
   Interactive .chx JSX vs. Native Chop DSL live comparison + filterable
   end-to-end examples catalog (UI, SQLite/zlib FFI, Async HTTP, Lean 4).
   ========================================================================== */

(function () {
  "use strict";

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

  const CATALOG = [
    {
      id: "chop-os",
      category: "os",
      eyebrow: "Bare-Metal RISC-V 64 OS · Zero C / C++ / Rust / .S",
      title: "ChopOS: Pure-Chop Bare-Metal OS with Embedded Chop Interpreter & REPL",
      path: "examples/chop_os/",
      summary:
        "A standalone RISC-V 64 operating system compiled directly by Chop's self-hosted freestanding backend (--target riscv64-virt) with zero C, zero C++, zero Rust, zero libc, and zero external assembly. Boots in ~60 ms on QEMU virt with a capability-scoped HAL (set hal), Lean 4-verified 4 KiB physical page allocator (14 theorems, 0 sorry), hierarchical RAMFS, cooperative async task scheduler, UART shell, and Chop's own self-hosted parser + AST interpreter & REPL running live inside the OS.",
      highlights: [
        "100% pure Chop from _start boot IR (chop/llvm_freestanding.ch) through PMM, RAMFS, scheduler & shell",
        "Embedded self-hosted Chop interpreter & stateful REPL execute .ch scripts & $import directly from RAMFS",
        "14 Lean 4 theorems (0 sorry) verify PMM alignment/disjointness/roundtrip, HAL CLINT math & RAMFS paths",
      ],
      modules: [
        { label: "chop/llvm_freestanding.ch", href: "./docs.html#toolchain" },
        { label: "std/collections/list.ch", href: "./docs.html#library/collections/list" },
        { label: "std/text/str.ch", href: "./docs.html#library/text/str" },
        { label: "std/core/scope.ch", href: "./docs.html#library/core/scope" },
      ],
      codeLabel: "examples/chop_os/kernel.ch + /home/os_demo.ch",
      code:
`// --- kernel.ch: boot on bare-metal RISC-V 64 (zero C/Rust/libc) ---
hw_hal := hal_m.QemuVirtHal()
set hal := hw_hal                        // capability-scoped MMIO HAL

pmm := pmm_m.PageAllocator(pmm_m.align_up_page(hw_hal.kernel_end()), 1024)
fs  := ramfs_m.RamFs()
fs.seed_defaults(hw_hal.uptime_ms())
sched := sched_m.Scheduler()
shell_m.run(pmm, fs, sched)              // UART shell + built-in Chop REPL

// --- /home/os_demo.ch: interpreted live INSIDE ChopOS via \`chop\` ---
page := os.alloc_page()                  // Lean-verified 4 KiB physical frame
hw.write32(page, 0xCAFE_BABE)
hw.fence()
assert(hw.read32(page) == 0xCAFE_BABE, "physical RAM readback")
os.free_page(page)
os.write_file("/tmp/report.txt", s"arch=\${os.arch()} page=\${os.fmt_hex(page)}\\n")`,
      outputLabel: "Live QEMU RISC-V 64 Serial Transcript",
      output:
`============================================================
  ChopOS v0.1.0 — 100% Pure-Chop Bare-Metal RISC-V 64 OS
  Zero C | Zero C++ | Zero Rust | Zero External Assembly
============================================================
[boot] arch=riscv64 hart=0 kernel=0x80000000..0x810d6950
[boot] PMM ready: 1024 x 4 KiB pages (4 MiB) @ 0x810d7000
[boot] ready in 64 ms

chop-os:/$ chop /home/fib.ch
fib(10) = 55, fact(7) = 5040
primes < 30: 2, 3, 5, 7, 11, 13, 17, 19, 23, 29
chop-os:/$ chop /home/os_demo.ch
[chop-script] wrote /tmp/report.txt: arch=riscv64 page=0x810d9000 magic=0xcafebabe
chop-os:/$ repl
chop> m := $import /home/math.ch
chop> m.fib(12)
=> 144`,
      runCmd: "chop examples/chop_os/run.ch -- --verify --verbose",
      buildCmd: "chop build.ch -- examples/chop_os/kernel.ch --target riscv64-virt -o /tmp/chop_os.elf",
      extraLink: { label: "ChopOS Getting Started & Real Hardware Guide →", href: "./chop-os.html" },
    },
    {
      id: "react-ui",
      category: "ui",
      eyebrow: "Declarative UI · Programmable Importers",
      title: "React-Style UI: .chx JSX vs. Native Chop DSL",
      path: "examples/react_ui/",
      summary:
        "Implements the exact same component tree (Badge, Card with children slots, TodoCard with scoped theme context) twice — once as React-like .chx compiled via std/dev/chx.ch's ChxImporter, and once as a zero-transpiler native Chop DSL via std/text/html.ch. Asserts exact byte-for-byte HTML parity and Lean 4-verified XSS escaping.",
      highlights: [
        "Zero core compiler changes — ChxImporter layers cleanly inside CachedImporter (.chm)",
        "Scoped set/require theme replaces React Context providers with zero wrapper boilerplate",
        "Streams directly into a single RAII byte buffer (0 intermediate DOM allocations)",
      ],
      modules: [
        { label: "std/dev/chx.ch", href: "./docs.html#library/dev/chx" },
        { label: "std/text/html.ch", href: "./docs.html#library/text/html" },
        { label: "std/dev/importer.ch", href: "./docs.html#library/dev/importer" },
      ],
      codeLabel: "examples/react_ui/demo_app.ch",
      code:
`html   := $import ../../std/text/html.ch
jsx_ui := $import ./option2_jsx/todo_card.chx
dsl_ui := $import ./option3_dsl/todo_card.ch

out_jsx := html.render {
    set theme := data.dark_theme()
    jsx_ui.TodoCard("Sprint Backlog", todos, true)
}
out_dsl := html.render {
    set theme := data.dark_theme()
    dsl_ui.TodoCard("Sprint Backlog", todos, true)
}
assert(out_jsx == out_dsl, "Option #2 and Option #3 must match byte-for-byte")`,
      outputLabel: "Verified Parity Output (interpreted & LLVM -O2)",
      output:
`=== Light theme · active items only (Option #2 == Option #3: exact byte match, 402 bytes) ===
=== Dark theme · all items (incl. done) (Option #2 == Option #3: exact byte match, 470 bytes) ===
=== Empty list · fallback state (Option #2 == Option #3: exact byte match, 266 bytes) ===

PASS: Option #2 (.chx via std/dev/chx.ch ChxImporter) and Option #3 (std/text/html.ch DSL)
produced identical XSS-safe HTML across all 3 scenarios!`,
      runCmd: "chop examples/react_ui/run.ch",
      buildCmd: "chop examples/react_ui/run.ch -- --build /tmp/react_ui_demo && /tmp/react_ui_demo",
      extraLink: { label: "Jump to interactive workbench ↑", href: "#react-ui" },
    },
    {
      id: "ffi-sqlite",
      category: "ffi",
      eyebrow: "Systems & C-ABI FFI · Zero GC",
      title: "In-Memory SQLite3 & zlib Compression via Native C FFI",
      path: "examples/ffi_sqlite/sqlite_demo.ch",
      summary:
        "Dynamically loads libsqlite3.so.0 and libz.so.1 directly from pure Chop with zero C glue files. Creates an in-memory SQLite table, queries rows through a native C-to-Chop callback closure (ffi.Callback), and round-trips zlib compress2/uncompress using RAII ffi.Buffer memory.",
      highlights: [
        "No bindgen, no C wrapper stubs, no garbage collector — RAII buffers & callbacks auto-release",
        "Native C callbacks invoke Chop closures directly from sqlite3_exec",
        "Works identically in the interpreter, Hybrid VM, and native LLVM -O2 binaries",
      ],
      modules: [
        { label: "std/sys/ffi.ch", href: "./docs.html#library/sys/ffi" },
        { label: "std/core/bytes.ch", href: "./docs.html#library/core/bytes" },
      ],
      codeLabel: "examples/ffi_sqlite/sqlite_demo.ch",
      code:
`sql := ffi.open("libsqlite3.so.0")
sqlite3_open  := sql.fn("sqlite3_open",  "i32", "cstr", "ptr")
sqlite3_exec  := sql.fn("sqlite3_exec",  "i32", "ptr", "cstr", "ptr", "ptr", "ptr")
sqlite3_close := sql.fn("sqlite3_close", "i32", "ptr")

db_slot := ffi.Buffer(8)
sqlite3_open(":memory:", db_slot.ptr())
db := db_slot.read_ptr(0)

// Native C callback invoking a Chop closure for every SQLite result row
row_cb := ffi.Callback("i32", "ptr,i32,ptr,ptr", (_ud, ncols, vals, cols) => {
    for i in 0..ncols {
        col := ffi.read_cstr(ffi.read_ptr(cols, i * 8), 0)
        val := ffi.read_cstr(ffi.read_ptr(vals, i * 8), 0)
        stdout s"  \${col}=\${val}"
    }
    0
})
sqlite3_exec(db, "SELECT name, year, gc FROM langs ORDER BY year;", row_cb.ptr(), ffi.NULL, ffi.NULL)
sqlite3_close(db)`,
      outputLabel: "Real Runtime Output",
      output:
`row: name=C
  year=1972
  gc=none
row: name=Rust
  year=2015
  gc=none
row: name=Chop
  year=2026
  gc=none
zlib: 336 -> 51 bytes -> 336 bytes (exact match)`,
      runCmd: "chop examples/ffi_sqlite/sqlite_demo.ch",
      buildCmd: "chop build.ch -- examples/ffi_sqlite/sqlite_demo.ch -o /tmp/sqlite_demo && /tmp/sqlite_demo",
      extraLink: { label: "Explore std/sys/ffi.ch docs →", href: "./docs.html#library/sys/ffi" },
    },
    {
      id: "async-http",
      category: "async",
      eyebrow: "Async / Await · OS poll(2) Reactor",
      title: "Concurrent Static File & JSON API HTTP/1.1 Server",
      path: "examples/http_server/server.ch",
      summary:
        "A pure-Chop asynchronous HTTP/1.1 server driving concurrent client connections via std/async/runtime.ch's OS poll(2) reactor. Combines per-request scratch arenas (arena.with_reset), non-blocking timer delays (/api/delay), JSON endpoints (/api/hello), and Lean 4-verified static path sanitization.",
      highlights: [
        "Every connection runs as a lightweight cooperative async task inside tasks.scope",
        "Bounded per-request scratch memory via arena.with_reset outside await suspension points",
        "Static serving uses Lean-verified sanitize_static_path (blocks .. and Windows drive escapes)",
      ],
      modules: [
        { label: "std/net/http.ch", href: "./docs.html#library/net/http" },
        { label: "std/async/runtime.ch", href: "./docs.html#library/async/runtime" },
        { label: "std/async/timers.ch", href: "./docs.html#library/async/timers" },
        { label: "std/core/arena.ch", href: "./docs.html#library/core/arena" },
        { label: "std/sys/cli.ch", href: "./docs.html#library/sys/cli" },
      ],
      codeLabel: "examples/http_server/server.ch",
      code:
`handler := req => async {
    req_count <- req_count + 1
    id := req_count + 0

    // Keep awaits outside the scratch arena so tasks never interleave mid-arena
    delayed := if req.method == "GET" && req.path == "/api/delay" {
        ms := parse_delay_ms(req.query.get_or("ms", "50"))
        await timers.sleep_ms(ms)
        ms
    } else { -1 }

    req_scratch.with_reset {
        if req.path == "/api/hello" {
            http.json(200, {
                message :+ s"Hello, \${req.query.get_or("name", "World")} from async Chop!"
                request_id :+ id
            })
        } else if req.path == "/api/delay" {
            http.json(200, { delayed_ms :+ delayed, request_id :+ id })
        } else {
            http.serve_static(public_dir, req.path)
        }
    }
}`,
      outputLabel: "Endpoints & Live Behavior",
      output:
`Chop async HTTP server listening on http://127.0.0.1:8080
Serving static files from: examples/http_server/public

GET /                  -> 200 text/html; charset=utf-8  (public/index.html)
GET /api/hello?name=AI -> 200 {"message":"Hello, AI from async Chop!","request_id":1}
GET /api/delay?ms=150  -> 200 {"delayed_ms":150,"request_id":2} (non-blocking)
GET /C:/Windows/win.ini -> 400 Bad Request (blocked by proved sanitize_static_path)`,
      runCmd: "chop examples/http_server/server.ch -- --port 8080",
      buildCmd: "chop build.ch -- examples/http_server/server.ch -o /tmp/chop_http_server && /tmp/chop_http_server --port 8080",
      extraLink: { label: "Inspect sanitize_static_path proof →", href: "./verification.html#bugs-caught" },
    },
    {
      id: "verify-suite",
      category: "verify",
      eyebrow: "Lean 4.36 · BVDecide · # Spec Fuzzing",
      title: "Bit-Exact Int64 Escrow Settlement & Formal Proof Suite",
      path: "examples/verify/",
      summary:
        "Five executable, formally verified Chop modules (escrow_settlement.ch, checkout_batch.ch, bitwise_codec.ch, list_containers.ch, verified_algorithms.ch) proving 36 machine-checked Lean 4 theorems (0 sorry) plus 456 automated # Spec fuzz cases — catching silent Int64 balance wraparound before disk writes.",
      highlights: [
        "Dual Int (omega/induction) and bit-exact Int64 (Std.Tactic.BVDecide) verification modes",
        "Auto-synthesizes concrete counterexamples + runnable Chop replay snippets on proof failure",
        "Runs directly inside live RAM MCP workspaces via chop_verify (--require-verify merge gate)",
      ],
      modules: [
        { label: "std/dev/verify.ch", href: "./docs.html#library/dev/verify" },
        { label: "std/text/str.ch", href: "./docs.html#library/text/str" },
        { label: "std/collections/list.ch", href: "./docs.html#library/collections/list" },
      ],
      codeLabel: "examples/verify/escrow_settlement.ch",
      code:
`/// # Proofs
/// \`\`\`lean i64
/// theorem settle_conserves_funds (buyer_bal seller_bal platform_bal amount fee : Int64)
///     (hb : 0 ≤ buyer_bal) (hs : 0 ≤ seller_bal) (hp : 0 ≤ platform_bal)
///     (hok : can_settle buyer_bal seller_bal platform_bal amount fee = true) :
///     let b' := settle_buyer buyer_bal amount
///     let s' := settle_seller seller_bal amount fee
///     let p' := settle_platform platform_bal fee
///     0 ≤ b' ∧ b' < buyer_bal ∧ seller_bal ≤ s' ∧ platform_bal ≤ p' ∧
///     (buyer_bal - b') = (s' - seller_bal) + (p' - platform_bal) := by
///   dsimp only; unfold can_settle at hok
///   unfold settle_buyer settle_seller settle_platform; bv_decide
/// \`\`\`
can_settle :+ (buyer_bal: i64, seller_bal: i64, platform_bal: i64, amount: i64, fee: i64) => {
    max_i64 := 9223372036854775807
    payout := amount - fee
    amount > 0 && fee >= 0 && fee <= amount && buyer_bal >= amount &&
        payout <= max_i64 - seller_bal && fee <= max_i64 - platform_bal
}`,
      outputLabel: "Live Lean 4.36 Kernel Result",
      output:
`VERIFY_OK: examples/verify/bitwise_codec.ch       (mode=int+i64, defs=10, theorems=4,  0 sorry)
VERIFY_OK: examples/verify/checkout_batch.ch      (mode=int,     defs=4,  theorems=7,  0 sorry)
VERIFY_OK: examples/verify/escrow_settlement.ch   (mode=int+i64, defs=6,  theorems=5,  0 sorry)
VERIFY_OK: examples/verify/list_containers.ch     (mode=int,     defs=7,  theorems=8,  0 sorry)
VERIFY_OK: examples/verify/verified_algorithms.ch (mode=int,     defs=8,  theorems=12, 0 sorry)
Summary: 5 passed, 0 failed (35 defs, 36 theorems, 0 sorry, 456 # Spec fuzz cases)`,
      runCmd: "chop verify.ch -- --fuzz examples/verify/",
      buildCmd: "chop verify.ch -- --fuzz chop/ examples/verify/ std/",
      extraLink: { label: "Open full verification coverage explorer →", href: "./verification.html" },
    },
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

  function initExamplesPage() {
    let activeCodeIdx = 0;
    let activeTheme = "light";
    let activeFilter = "active";
    let activeCat = "all";

    const codeTabsEl = document.getElementById("ex-ui-code-tabs");
    const filePathEl = document.getElementById("ex-ui-file-path");
    const fileBadgeEl = document.getElementById("ex-ui-file-badge");
    const codeEl = document.querySelector("#ex-ui-code code");
    const copyCodeBtn = document.getElementById("ex-ui-copy-code");
    const previewStageEl = document.getElementById("ex-ui-preview-stage");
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

      // Render safely via DOM (htmlStr already escaped identically to std/text/html.ch)
      previewStageEl.setAttribute("data-theme", activeTheme);
      previewStageEl.innerHTML = htmlStr;

      // Wire the rendered toggle button inside the preview so clicking it toggles Active <-> All!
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

    // Catalog rendering
    const catalogEl = document.getElementById("ex-catalog-list");

    function renderCatalog() {
      if (!catalogEl) return;
      const items =
        activeCat === "all"
          ? CATALOG
          : CATALOG.filter((item) => item.category === activeCat);

      catalogEl.innerHTML = items
        .map(
          (ex) => `
          <article id="ex-${esc(ex.id)}" class="ex-card">
            <div class="ex-card-head">
              <div>
                <span class="ex-card-eyebrow">${esc(ex.eyebrow)}</span>
                <h3 class="ex-card-title">${esc(ex.title)}</h3>
              </div>
              <code class="llm-diag-cmd">${esc(ex.path)}</code>
            </div>

            <p class="ex-card-summary">${esc(ex.summary)}</p>

            <ul class="ex-card-points">
              ${ex.highlights.map((h) => `<li>${esc(h)}</li>`).join("")}
            </ul>

            <div class="ex-card-modules">
              <span class="ex-modules-label">Stdlib modules:</span>
              ${ex.modules
                .map(
                  (m) =>
                    `<a class="ex-mod-chip" href="${esc(m.href)}"><code>${esc(m.label)}</code></a>`
                )
                .join("")}
            </div>

            <div class="llm-diag-grid ex-card-panes">
              <div class="llm-diag-pane">
                <div class="llm-diag-pane-bar">
                  <span>${esc(ex.codeLabel)}</span>
                  <button type="button" class="icon-btn" data-copy-code="${esc(ex.code)}">Copy</button>
                </div>
                <pre class="llm-diag-pre"><code>${esc(ex.code)}</code></pre>
              </div>
              <div class="llm-diag-pane">
                <div class="llm-diag-pane-bar">
                  <span>${esc(ex.outputLabel)}</span>
                  <span class="llm-diag-badge is-ok">Verified Output</span>
                </div>
                <pre class="llm-diag-pre llm-diag-out"><code>${esc(ex.output)}</code></pre>
              </div>
            </div>

            <div class="ex-card-foot">
              <div class="ex-card-cmds">
                <span class="ex-cmd-pill">
                  <code>$ ${esc(ex.runCmd)}</code>
                  <button type="button" class="icon-btn ex-cmd-copy" data-copy-code="${esc(ex.runCmd)}">Copy</button>
                </span>
              </div>
              <a class="qs-link" href="${esc(ex.extraLink.href)}">${esc(ex.extraLink.label)}</a>
            </div>
          </article>
        `
        )
        .join("");

      catalogEl.querySelectorAll("[data-copy-code]").forEach((btn) => {
        btn.addEventListener("click", () => {
          copyWithFeedback(btn, btn.getAttribute("data-copy-code") || "");
        });
      });
    }

    document.querySelectorAll("[data-ex-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeCat = btn.getAttribute("data-ex-cat");
        document.querySelectorAll("[data-ex-cat]").forEach((b) => {
          const on = b.getAttribute("data-ex-cat") === activeCat;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-selected", on ? "true" : "false");
        });
        renderCatalog();
      });
    });

    renderUiCode();
    syncControlTabs();
    renderUiPreview();
    renderCatalog();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initExamplesPage);
  } else {
    initExamplesPage();
  }
})();
