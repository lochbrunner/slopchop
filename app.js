/* ==========================================================================
   Chop Product Page — Interactive Code Showcase, Benchmarks & Docs Hub
   Zero-dependency Vanilla JavaScript
   ========================================================================== */

(() => {
  "use strict";

  /* ---------- Chop Syntax Highlighter ---------- */
  const KEYWORDS = new Set([
    "if", "else", "for", "in", "while", "match", "return", "break", "continue",
    "async", "await", "set", "default", "require", "type", "true", "false",
    "stdout", "assert", "heap"
  ]);

  const TYPES = new Set([
    "i8", "i16", "i32", "i64", "u8", "u16", "u32", "u64", "f32", "f64",
    "isize", "usize", "bool", "string", "void", "any", "Send", "ThreadScope",
    "Body", "Vector", "Dict", "Box", "Channel"
  ]);

  function escapeHtml(s) {
    return s
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function renderInlineCode(text) {
    return String(text || "")
      .split(/(`[^`]+`)/g)
      .map((part) => {
        if (part.startsWith("`") && part.endsWith("`") && part.length >= 2) {
          return `<code>${escapeHtml(part.slice(1, -1))}</code>`;
        }
        return escapeHtml(part)
          .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
          .replace(/\*([^*\s][^*]*?)\*/g, "<em>$1</em>");
      })
      .join("");
  }

  function highlightChop(src) {
    const tokenRe =
      /(\/\/[^\n]*)|((?:s)?"(?:\\.|[^"\\])*")|(\$[A-Za-z_][A-Za-z0-9_]*)|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_][A-Za-z0-9_]*\b)|(:=|:\+|<-|=>|->|\.\.|~)/g;
    let out = "";
    let last = 0;
    let m;
    while ((m = tokenRe.exec(src)) !== null) {
      if (m.index > last) {
        out += escapeHtml(src.slice(last, m.index));
      }
      const [full, comment, str, meta, num, ident, op] = m;
      if (comment) {
        out += `<span class="com">${escapeHtml(comment)}</span>`;
      } else if (str) {
        out += `<span class="str">${escapeHtml(str)}</span>`;
      } else if (meta) {
        out += `<span class="kw">${escapeHtml(meta)}</span>`;
      } else if (num) {
        out += `<span class="num">${escapeHtml(num)}</span>`;
      } else if (ident) {
        if (KEYWORDS.has(ident)) {
          out += `<span class="kw">${escapeHtml(ident)}</span>`;
        } else if (TYPES.has(ident)) {
          out += `<span class="ty">${escapeHtml(ident)}</span>`;
        } else {
          out += escapeHtml(ident);
        }
      } else if (op) {
        out += `<span class="op">${escapeHtml(op)}</span>`;
      } else {
        out += escapeHtml(full);
      }
      last = tokenRe.lastIndex;
    }
    if (last < src.length) {
      out += escapeHtml(src.slice(last));
    }
    return out;
  }

  const RUST_KW = new Set([
    "fn", "let", "mut", "if", "else", "for", "in", "while", "return", "break",
    "continue", "use", "move", "true", "false", "as", "pub", "struct", "impl"
  ]);
  const RUST_TY = new Set([
    "usize", "isize", "u8", "u16", "u32", "u64", "i32", "i64", "f32", "f64",
    "bool", "AtomicI64", "Ordering", "Vec"
  ]);

  function highlightRust(src) {
    const tokenRe =
      /(\/\/[^\n]*)|("(?:\\.|[^"\\])*")|(\b\d+(?:_\d+)*(?:\.\d+)?(?:_[A-Za-z0-9]+)?\b)|(\b[A-Za-z_][A-Za-z0-9_]*!?\b)|(->|::|\.\.=|\.\.)/g;
    let out = "";
    let last = 0;
    let m;
    while ((m = tokenRe.exec(src)) !== null) {
      if (m.index > last) out += escapeHtml(src.slice(last, m.index));
      const [full, comment, str, num, ident, op] = m;
      if (comment) out += `<span class="com">${escapeHtml(comment)}</span>`;
      else if (str) out += `<span class="str">${escapeHtml(str)}</span>`;
      else if (num) out += `<span class="num">${escapeHtml(num)}</span>`;
      else if (ident) {
        if (RUST_KW.has(ident) || ident.endsWith("!")) out += `<span class="kw">${escapeHtml(ident)}</span>`;
        else if (RUST_TY.has(ident)) out += `<span class="ty">${escapeHtml(ident)}</span>`;
        else out += escapeHtml(ident);
      } else if (op) out += `<span class="op">${escapeHtml(op)}</span>`;
      else out += escapeHtml(full);
      last = tokenRe.lastIndex;
    }
    if (last < src.length) out += escapeHtml(src.slice(last));
    return out;
  }

  const PY_KW = new Set([
    "def", "if", "else", "elif", "for", "in", "while", "return", "break",
    "continue", "from", "import", "with", "as", "lambda", "and", "or", "not",
    "True", "False", "None"
  ]);
  const PY_TY = new Set([
    "int", "float", "str", "bool", "tuple", "bytearray", "range", "sum", "print",
    "ThreadPoolExecutor"
  ]);

  function highlightPython(src) {
    const tokenRe =
      /(#[^\n]*)|(f?"(?:\\.|[^"\\])*")|(\b\d+(?:_\d+)*(?:\.\d+)?\b)|(\b[A-Za-z_][A-Za-z0-9_]*\b)|(->|\/\/)/g;
    let out = "";
    let last = 0;
    let m;
    while ((m = tokenRe.exec(src)) !== null) {
      if (m.index > last) out += escapeHtml(src.slice(last, m.index));
      const [full, comment, str, num, ident, op] = m;
      if (comment) out += `<span class="com">${escapeHtml(comment)}</span>`;
      else if (str) out += `<span class="str">${escapeHtml(str)}</span>`;
      else if (num) out += `<span class="num">${escapeHtml(num)}</span>`;
      else if (ident) {
        if (PY_KW.has(ident)) out += `<span class="kw">${escapeHtml(ident)}</span>`;
        else if (PY_TY.has(ident)) out += `<span class="ty">${escapeHtml(ident)}</span>`;
        else out += escapeHtml(ident);
      } else if (op) out += `<span class="op">${escapeHtml(op)}</span>`;
      else out += escapeHtml(full);
      last = tokenRe.lastIndex;
    }
    if (last < src.length) out += escapeHtml(src.slice(last));
    return out;
  }

  /* ---------- Interactive Hero Code Examples ---------- */
  const EXAMPLES = {
    threads: {
      filename: "parallel_sum.ch",
      caption: "Lexical thread.Scope() + zero-GC AtomicI64",
      hasSafetyToggle: true,
      safeCode: `thread := $import std/sync/thread.ch
atomic := $import std/sync/atomic.ch

// Deterministic atomic refcount — statically Send, zero GC
total := atomic.AtomicI64(0)

{
    s := thread.Scope()
    for i in 1..5 {
        s.spawn_with({ n :+ i, acc :+ total.clone() }, p => {
            p.acc.fetch_add(p.n * 10)
        })
    }
} // s.~ deterministically joins all 4 OS threads here

stdout s"parallel sum = \${total.load()}"`,
      safeOutput: "parallel sum = 100",
      safeMeta: "cchop -O2 · 4 OS threads · 0 GC pauses",
      unsafeCode: `thread := $import std/sync/thread.ch

// Thread-local mutable heap cell — not Send
total := heap(0)

thread.scope(s => {
    s.spawn(() => {
        total <- total + 10
    })
})`,
      unsafeOutput:
        "parallel_sum.ch:7:13: error[E0503]: cannot send closure capturing mutable heap cell 'total' across thread boundary",
      unsafeMeta: "Rejected at compile time in Rust & self-hosted specializers"
    },
    ownership: {
      filename: "raii_ownership.ch",
      caption: "Deterministic destructors (~), scope.defer & borrowed views",
      hasSafetyToggle: false,
      safeCode: `scope := $import std/core/scope.ch

type Handle := { name: string }

open_handle := name => {
    name :+ name
    ~ :+ () => stdout s"closed \${name}"
}

{
    items := $Vector(Handle)()
    items.push(open_handle("db-pool"))
    _d := scope.defer { stdout "flushed buffers" }

    // Borrowed container lookup — checked at compile time
    match items.get(0) {
        hit: { some: Handle } => stdout s"active: \${hit.some.name}"
        miss: { none: true }  => stdout "empty"
    }
} // LIFO cleanup: _d.~ runs, then items.~ closes "db-pool"`,
      safeOutput: `active: db-pool
flushed buffers
closed db-pool`,
      safeMeta: "LIFO deterministic drops · zero tracing GC"
    },
    async: {
      filename: "server.ch",
      caption: "Event-driven poll(2) tasks + blocking thread offload",
      hasSafetyToggle: false,
      safeCode: `runtime := $import std/async/runtime.ch
tasks   := $import std/async/tasks.ch
timers  := $import std/async/timers.ch

total := runtime.run(tasks.scope(async s => {
    // Offload CPU work to an OS thread without starving timers
    compute := s.spawn(async {
        await runtime.spawn_blocking_with(21, n => n * 2)
    })

    tick := s.spawn(async {
        await timers.sleep_ms(10)
        100
    })

    (await compute) + (await tick)
}))

stdout s"result = \${total}"`,
      safeOutput: "result = 142",
      safeMeta: "Cooperative poll(2) loop + thread_host.wait_any"
    },
    ffi: {
      filename: "native_ffi.ch",
      caption: "Zero-GC C-ABI calls & reflection-driven struct layout",
      hasSafetyToggle: false,
      safeCode: `ffi := $import std/sys/ffi.ch

// Open current process symbols & libm with RAII cleanup
libc := ffi.self()
libm := ffi.open("libm.so.6")
assert(libc.ok && libm.ok, "failed to load C libraries")

c_strlen := libc.fn("strlen", "usize", "cstr")
c_hypot  := libm.fn("hypot", "f64", "f64", "f64")

// Compute exact C ABI offsets & alignment via reflection
Record := ffi.Struct({
    tag   :+ "u8"
    count :+ "i32"
    score :+ "f64"
})

stdout s"strlen=\${c_strlen("chop")} hypot=\${c_hypot(3.0, 4.0)} sizeof=\${Record.size}"`,
      safeOutput: "strlen=4 hypot=5 sizeof=16",
      safeMeta: "Direct libffi calls · deterministic dlclose on ~"
    },
    agents: {
      filename: "swarm_session.ch",
      caption: "Multi-agent AST-indexed RAM swarm shared with your IDE",
      hasSafetyToggle: false,
      safeCode: `// 1. Start one shared RAM swarm daemon (HTTP MCP + LSP)
//    $ ./chop mcp.ch -- --listen 127.0.0.1:7331 --entry src/server.ch
//    $ ./chop lsp.ch -- --connect http://127.0.0.1:7331

swarm := $import std/dev/swarm.ch

// 2. Each agent edits an isolated copy-on-write AST overlay:
//    chop_claim  { file: "src/server.ch", target: "Router.handle" }
//    chop_patch  { op: "replace", target: "#42", code: "..." }
//    chop_check  {}                  // LlmReporter + [#id] AST handles
//    chop_eval   { code: "mod.health()" }
//    chop_merge  { message: "Add streaming health endpoint" }

// 3. Atomic semantic merge replays disjoint AST patches onto trunk,
//    verifies types + Send across the whole graph, then flushes to disk.`,
      safeOutput: `trunk rev 4 -> 5 · merged 2 disjoint AST ops (worker-1, worker-2)
type-check: 0 errors · Send check: clean · LSP clients notified`,
      safeMeta: "21 MCP tools · AST-addressed patches · zero line-diff conflicts"
    },
    build: {
      filename: "build.ch",
      caption: "Fully adjustable compile pipeline & pluggable import sources",
      hasSafetyToggle: false,
      safeCode: `importer    := $import std/dev/importer.ch
diagnostics := $import std/dev/diagnostics.ch

// Chain local files, precompiled .chm, RAM overlays, assets, GitHub, or any custom resolver
sources := importer.ChainImporter(
    importer.TextImporter(importer.FileImporter(["src", "."])),
    importer.GitHubImporter({ default_ref :+ "main" })
)
set import   := importer.CachedImporter(sources, importer.default_cache_dir())
set reporter := diagnostics.from_name("llm", 25).reporter

// Full control over check, interpret, LLVM emit, or native lowering
prog := build("src/app.ch")
lower(prog, "dist/app", opt = 2)`,
      safeOutput: "built dist/app (custom import chain + LLM reporter + cached .chm/.chs IR)",
      safeMeta: "Every compile stage adjustable in Chop · pluggable import sources"
    }
  };

  /* ---------- Agent-First Swarm Workflow Inspector (#agents) ---------- */
  const AGENT_WORKFLOW = [
    {
      num: "Step 01",
      tool: "chop_claim",
      title: "Claim AST sub-trees",
      desc: "Acquire advisory TTL leases on a file or symbol path. Peer agents see claims inline in chop_outline and humans see them live on IDE hover.",
      consoleTitle: "worker-1 · Advisory AST Claim",
      consoleMeta: "std/dev/swarm.ch · visible in LSP hover",
      req: `{
  "tool": "chop_claim",
  "arguments": {
    "file": "src/router.ch",
    "target": "Router.handle",
    "ttl_sec": 300
  }
}`,
      res: `claim acquired: src/router.ch :: Router.handle
holder: worker-1 · ttl: 300s · trunk_rev: 12
// Peer chop_outline & VS Code LSP hover now show:
//   [#18] handle :+ (req) => ...  [claimed: worker-1, 299s]`,
      cli: "./chop mcp.ch -- --listen 127.0.0.1:7331 --entry src/router.ch"
    },
    {
      num: "Step 02",
      tool: "chop_patch",
      title: "Patch by AST handle, not lines",
      desc: "Edit inside an isolated copy-on-write RAM overlay using stable [#id] handles or semantic cross-file chop_rename — never brittle whitespace diffs.",
      consoleTitle: "worker-1 · Copy-on-Write Overlay",
      consoleMeta: "std/dev/patch.ch · isolated per agent",
      req: `{
  "tool": "chop_patch",
  "arguments": {
    "file": "src/router.ch",
    "op": "replace",
    "target": "#18",
    "code": "handle :+ req => http.json(200, { ok :+ true, path :+ req.path })"
  }
}`,
      res: `patched [#18] in private overlay (base_rev: 12)
syntax: valid · formatted with std/dev/fmt.ch
peers unaffected · Shared Trunk still at rev 12`,
      cli: "./chop mcp.ch -- --connect http://127.0.0.1:7331 --agent worker-1"
    },
    {
      num: "Step 03",
      tool: "chop_check · chop_eval",
      title: "Verify & evaluate in RAM",
      desc: "Run the full Chop specializer against uncommitted RAM buffers for LlmReporter diagnostics with [#id] handles, then execute live expressions with chop_eval.",
      consoleTitle: "worker-1 · Instant RAM Check & Eval",
      consoleMeta: "LlmReporter · zero disk writes",
      req: `{
  "tool": "chop_eval",
  "arguments": {
    "module_file": "src/router.ch",
    "code": "mod.Router().handle({ path :+ \"/health\" }).status"
  }
}`,
      res: `chop_check: 0 errors (ownership + types + Send verified in 4.2 ms)
chop_eval => 200
// On error, LlmReporter returns exact [#id] handle + inferred types`,
      cli: "./chop mcp.ch -- --entry src/router.ch"
    },
    {
      num: "Step 04",
      tool: "chop_merge · chop_flush",
      title: "Atomic semantic merge to trunk",
      desc: "Auto-rebase disjoint AST edits from multiple workers onto Shared Trunk, gate promotion through full-project type-checking, and flush to .ch or native LLVM.",
      consoleTitle: "orchestrator · Atomic Trunk Promotion",
      consoleMeta: "rev 12 -> 13 · verified before flush",
      req: `{
  "tool": "chop_merge",
  "arguments": {
    "message": "Implement JSON health route in Router.handle"
  }
}`,
      res: `merged worker-1 overlay -> Shared Trunk rev 13
rebased cleanly against worker-2 edit in src/metrics.ch
full-project check: PASS · claims released · ready for chop_flush(format="native")`,
      cli: "./chop lsp.ch -- --connect http://127.0.0.1:7331"
    }
  ];

  /* ---------- Compilation Pipeline Inspector ---------- */
  const PIPELINE_STAGES = [
    {
      stage: "Stage 01",
      name: "Parse & Modules",
      time: "19 ms parse",
      title: "Fast single-pass parser & pluggable $import sources",
      desc: "Resolves modules through any composable Chop Importer installed via set import — local files, embedded std/, RAM overlays, precompiled .chm modules, text assets, GitHub repos, or custom providers — with content-addressed caching.",
      file: "chop/parser.ch · chop/module.ch"
    },
    {
      stage: "Stage 02",
      name: "Specializer",
      time: "2.31 s self-host",
      title: "Compile-time ownership, borrowing, Send & comptime evaluation",
      desc: "Verifies single-owner move semantics, lexical borrows, structural interfaces, and strict thread-boundary Send safety before a single machine instruction is generated.",
      file: "chop/specializer.ch · core/src/specializer.rs"
    },
    {
      stage: "Stage 03",
      name: "Compact IR & Hybrid VM",
      time: "0.011 s warm",
      title: "Zero-marshal Tier-0 interpretation with live Tier-1 .so tier-up",
      desc: "Starts instantly on native %ChopVal values and compiles hot modules or multithreaded code to cached PIC shared libraries mid-run — up to 43.8× faster warm execution.",
      file: "chop/hybrid_vm.ch · chop/simplifier.ch"
    },
    {
      stage: "Stage 04",
      name: "LLVM Native Binary",
      time: "6.1 s warm link",
      title: "Parallel split LLVM IR units linked against a no_std runtime",
      desc: "Emits byte-for-byte identical LLVM IR across Stage 0 (Rust), Stage 1 (Chop), and Stage 2 (self-compiled Chop), split into 48-function cached units and linked with zero GC.",
      file: "chop/llvm_emit.ch · cchop/runtime.rs"
    }
  ];

  /* ---------- Measured Benchmarks: Agent Workflows & Chop vs. Rust & Python ---------- */
  const BENCHMARKS = {
    workflows: {
      legend: [
        { cls: "is-muted", label: "Direct File + CLI" },
        { cls: "is-ink", label: "Single-Agent MCP" },
        { cls: "is-accent", label: "4-Worker MCP Swarm" }
      ],
      footnote: "LedgerGrid warm median of 3 runs (24 mods, 1,563 LOC, 26/26 assertions) · Warm boot: 32ms single / 370ms swarm · Tool time: 1.28s CLI / 1.78s single / 1.53s swarm (faster than Single MCP!) · 0 broken disk writes",
      linkHref: "./benchmarks.html#stage-breakdown",
      linkLabel: "Stage breakdown & full benchmarks →",
      baselineNote:
        "<strong>Baseline &amp; Methodology:</strong> Warm median of 3 runs on the deterministic scripted 7-stage <strong>LedgerGrid</strong> sprint (24 modules, 1,563 LOC, 26 assertions &mdash; not stochastic LLM sampling; wall-clock estimates model <code>~2s/LLM turn</code>). <strong>Direct CLI baseline</strong> uses disk read/write + <code>rg</code> (ripgrep) + warm <code>chop build.ch -- --check</code> (<code>16 ms</code>/call) &amp; <code>fmt.ch</code> (no LSP daemon). <strong>Wire token budget</strong> counts tool payloads (<code>(req + resp bytes) / 4</code>, incl. MCP JSON-RPC framing) separately from the one-time compact <code>tools/list</code> schema (<code>4.5 KB / ~1,130 tok</code> single; <code>32.2 KB / ~8,050 tok</code> across all 5 role-scoped swarm agents &mdash; still <code>&minus;78%</code> single &amp; <code>&minus;59%</code> swarm total even including schemas).",
      rows: [
        {
          name: "Total wire LLM tokens (<code>Req + Resp bytes / 4</code>, all agents)",
          stat: "<strong>−81%</strong> single · <strong>−80%</strong> swarm",
          bars: [
            { label: "Direct CLI", val: "37,924", pct: 100, cls: "is-muted" },
            { label: "Single MCP", val: "7,390", pct: 19.5, cls: "is-ink" },
            { label: "MCP Swarm", val: "7,666", pct: 20.2, cls: "is-accent" }
          ]
        },
        {
          name: "Peak context window per agent (workers only <code>1.2k–1.3k</code>)",
          stat: "<strong>−93%</strong> peak context in swarm",
          bars: [
            { label: "Direct CLI", val: "37,924", pct: 100, cls: "is-muted" },
            { label: "Single MCP", val: "7,390", pct: 19.5, cls: "is-ink" },
            { label: "MCP Swarm", val: "2,576", pct: 6.8, cls: "is-accent" }
          ]
        },
        {
          name: "Critical-path turns (serial LLM round-trips blocking completion)",
          stat: "<strong>5.4×</strong> shorter depth · <strong>19</strong> calls total",
          bars: [
            { label: "Direct CLI", val: "70 turns", pct: 100, cls: "is-muted" },
            { label: "Single MCP", val: "24 turns", pct: 34.3, cls: "is-ink" },
            { label: "MCP Swarm", val: "13 turns", pct: 18.6, cls: "is-accent" }
          ]
        },
        {
          name: "End-to-end sprint @ ~2s/LLM turn (incl. boot &amp; tool time · <code>0</code> broken writes)",
          stat: "<strong>5.1×</strong> swarm · <strong>2.8×</strong> single",
          bars: [
            { label: "Direct CLI", val: "~141s", pct: 100, cls: "is-muted" },
            { label: "Single MCP", val: "~50s", pct: 35.2, cls: "is-ink" },
            { label: "MCP Swarm", val: "~28s", pct: 19.7, cls: "is-accent" }
          ]
        }
      ]
    },
    languages: {
      legend: [
        { cls: "is-muted", label: "Python 3.12" },
        { cls: "is-accent", label: "Chop (LLVM -O2)" },
        { cls: "is-ink", label: "Rust (rustc -O)" }
      ],
      footnote: "Median warm execution on 2-core Intel Xeon 2.30 GHz Linux VM · Identical verified stdout across Chop, Rust 1.100 (-O) & Python 3.12 · 40.1× geometric-mean speedup over Python · 1.14× Rust (-O)",
      linkHref: "./benchmarks.html#language-benchmarks",
      linkLabel: "Inspect runtime, compile times & source code →",
      baselineNote:
        "<strong>Baseline &amp; Methodology:</strong> Median of 7 warm native runs (Chop <code>cchop</code> LLVM <code>-O2</code> vs. <code>rustc 1.100 -O</code>) and 3 warm runs (<code>CPython 3.12.16</code>) on the same 2-core Intel Xeon 2.30 GHz Linux VM with byte-for-byte verified stdout. Type-checks (<code>cchop --check</code>) run <strong>13.2&times; faster</strong> than <code>rustc --emit=metadata</code> (<code>4.0&ndash;6.1 ms</code> vs. <code>58&ndash;68 ms</code>); true cold <code>-O2</code> builds are <code>1.33&times;</code> slower than <code>rustc -O</code> due to external <code>clang</code> subprocesses (<a href=\"./benchmarks.html#compile-benchmarks\">see compilation table</a>).",
      rows: [
        {
          name: "Mandelbrot Escape Grid (<code>1000×1000</code>, 100 max iterations)",
          stat: "<strong>35.5×</strong> faster than Python · <strong>1.04×</strong> Rust",
          bars: [
            { label: "Python 3.12", val: "3,972 ms", pct: 100, cls: "is-muted" },
            { label: "Chop (-O2)", val: "112.0 ms", pct: 2.8, cls: "is-accent" },
            { label: "Rust (-O)", val: "108.0 ms", pct: 2.7, cls: "is-ink" }
          ]
        },
        {
          name: "Parallel Prime Count (<code>1,000,000</code>, <code>4</code> OS threads · zero GIL)",
          stat: "<strong>47.2×</strong> faster than Python · <strong>1.05×</strong> Rust",
          bars: [
            { label: "Python 3.12", val: "2,601 ms", pct: 100, cls: "is-muted" },
            { label: "Chop (-O2)", val: "55.2 ms", pct: 2.1, cls: "is-accent" },
            { label: "Rust (-O)", val: "52.7 ms", pct: 2.0, cls: "is-ink" }
          ]
        },
        {
          name: "N-Queens Bitmask Backtracking (<code>N = 13</code>, <code>73,712</code> solutions)",
          stat: "<strong>45.4×</strong> faster than Python · <strong>1.14×</strong> Rust",
          bars: [
            { label: "Python 3.12", val: "2,908 ms", pct: 100, cls: "is-muted" },
            { label: "Chop (-O2)", val: "64.0 ms", pct: 2.2, cls: "is-accent" },
            { label: "Rust (-O)", val: "56.0 ms", pct: 1.9, cls: "is-ink" }
          ]
        },
        {
          name: "Prime Sieve of Eratosthenes (<code>N = 5,000,000</code>, mutable byte buffer)",
          stat: "<strong>34.2×</strong> faster than Python · <strong>1.36×</strong> Rust",
          bars: [
            { label: "Python 3.12", val: "1,406 ms", pct: 100, cls: "is-muted" },
            { label: "Chop (-O2)", val: "41.1 ms", pct: 2.9, cls: "is-accent" },
            { label: "Rust (-O)", val: "30.2 ms", pct: 2.1, cls: "is-ink" }
          ]
        }
      ]
    },
    compile: {
      legend: [
        { cls: "is-accent", label: "Chop --check" },
        { cls: "is-muted", label: "Rust --emit=metadata" },
        { cls: "is-ink", label: "Rust -O (cold)" },
        { cls: "is-slate", label: "Chop -O2 (true cold, CHOP_CACHE_DIR=off)" }
      ],
      footnote: "Median of 5 runs on the same 2-core Intel Xeon 2.30 GHz Linux VM · CHOP_CACHE_DIR=off for true cold · Chop --check is 13.2× faster than rustc --emit=metadata; cold -O2 is 1.33× slower than rustc -O",
      linkHref: "./benchmarks.html#compile-benchmarks",
      linkLabel: "Full compile table incl. 24-mod & self-host →",
      baselineNote:
        "<strong>Baseline &amp; Methodology:</strong> Apples-to-apples median of 5 runs comparing static type-checking (<code>cchop --check</code> vs. <code>rustc --emit=metadata</code>) and true cold uncached native compilation (<code>CHOP_CACHE_DIR=off cchop -O2</code> vs. uncached <code>rustc -O</code>). Chop&rsquo;s frontend + specializer + LLVM IR emitter (<code>cchop --emit-llvm</code>) takes only <strong><code>4.0&ndash;8.8 ms</code></strong>; external <code>clang -O2</code> compile &amp; link subprocesses account for <strong>96&ndash;98%</strong> of single-file cold build time, whereas <code>rustc</code> runs LLVM in-process. * <code>Chop .o (Warm)</code> compares Chop&rsquo;s content-addressed object cache (relink-only) against uncached <code>rustc -O</code>.",
      rows: [
        {
          name: "Mandelbrot Grid (<code>38 LOC</code>)",
          stat: "Check <strong>11.0×</strong> faster · Cold -O2 <strong>1.32×</strong> Rust",
          bars: [
            { label: "Chop --check", val: "5.3 ms", pct: 2.4, cls: "is-accent" },
            { label: "Rust check", val: "58.2 ms", pct: 26.2, cls: "is-muted" },
            { label: "Rust -O (cold)", val: "168.0 ms", pct: 75.7, cls: "is-ink" },
            { label: "Chop -O2 (cold)", val: "221.9 ms", pct: 100.0, cls: "is-slate" }
          ]
        },
        {
          name: "N-Queens Bitmask (<code>25 LOC</code>)",
          stat: "Check <strong>15.0×</strong> faster · Cold -O2 <strong>1.43×</strong> Rust",
          bars: [
            { label: "Chop --check", val: "4.0 ms", pct: 1.8, cls: "is-accent" },
            { label: "Rust check", val: "60.0 ms", pct: 26.3, cls: "is-muted" },
            { label: "Rust -O (cold)", val: "160.0 ms", pct: 70.2, cls: "is-ink" },
            { label: "Chop -O2 (cold)", val: "228.0 ms", pct: 100.0, cls: "is-slate" }
          ]
        },
        {
          name: "Prime Sieve (<code>30 LOC</code>)",
          stat: "Check <strong>16.2×</strong> faster · Cold -O2 <strong>1.33×</strong> Rust",
          bars: [
            { label: "Chop --check", val: "4.0 ms", pct: 1.6, cls: "is-accent" },
            { label: "Rust check", val: "65.0 ms", pct: 26.2, cls: "is-muted" },
            { label: "Rust -O (cold)", val: "186.8 ms", pct: 75.3, cls: "is-ink" },
            { label: "Chop -O2 (cold)", val: "248.0 ms", pct: 100.0, cls: "is-slate" }
          ]
        },
        {
          name: "Parallel Primes (<code>35 LOC</code>, 4 threads)",
          stat: "Check <strong>11.2×</strong> faster · Cold -O2 <strong>1.24×</strong> Rust",
          bars: [
            { label: "Chop --check", val: "6.1 ms", pct: 1.2, cls: "is-accent" },
            { label: "Rust check", val: "68.3 ms", pct: 13.9, cls: "is-muted" },
            { label: "Rust -O (cold)", val: "395.1 ms", pct: 80.6, cls: "is-ink" },
            { label: "Chop -O2 (cold)", val: "490.1 ms", pct: 100.0, cls: "is-slate" }
          ]
        }
      ],
      tableHtml: `
        <table class="mcp-bench-table is-compact">
          <thead>
            <tr>
              <th>Program</th>
              <th class="is-num">Chop Check</th>
              <th class="is-num">Rust Check</th>
              <th class="is-num">Chop -O2 (Cold)</th>
              <th class="is-num">Rust -O (Cold)</th>
              <th class="is-num">Chop <code>.o</code> (Warm)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>Mandelbrot Grid</strong> (38 LOC)</td>
              <td class="is-num is-win">5.3 ms</td>
              <td class="is-num">58.2 ms</td>
              <td class="is-num">221.9 ms</td>
              <td class="is-num is-win">168.0 ms</td>
              <td class="is-num">104.9 ms</td>
            </tr>
            <tr>
              <td><strong>N-Queens Bitmask</strong> (25 LOC)</td>
              <td class="is-num is-win">4.0 ms</td>
              <td class="is-num">60.0 ms</td>
              <td class="is-num">228.0 ms</td>
              <td class="is-num is-win">160.0 ms</td>
              <td class="is-num">108.0 ms</td>
            </tr>
            <tr>
              <td><strong>Prime Sieve</strong> (30 LOC)</td>
              <td class="is-num is-win">4.0 ms</td>
              <td class="is-num">65.0 ms</td>
              <td class="is-num">248.0 ms</td>
              <td class="is-num is-win">186.8 ms</td>
              <td class="is-num">112.0 ms</td>
            </tr>
            <tr>
              <td><strong>Parallel Primes</strong> (35 LOC)</td>
              <td class="is-num is-win">6.1 ms</td>
              <td class="is-num">68.3 ms</td>
              <td class="is-num">490.1 ms</td>
              <td class="is-num is-win">395.1 ms</td>
              <td class="is-num">112.8 ms</td>
            </tr>
            <tr class="is-highlight">
              <td><strong>Geomean vs. Rust</strong></td>
              <td class="is-num is-win">13.2&times; faster</td>
              <td class="is-num">1.00&times;</td>
              <td class="is-num">1.33&times; slower</td>
              <td class="is-num is-win">1.00&times;</td>
              <td class="is-num">1.93&times; faster*</td>
            </tr>
          </tbody>
        </table>
      `
    }
  };

  /* ---------- Moved LedgerGrid 7-Stage Breakdown (benchmarks.html#stage-breakdown) ---------- */
  const STAGE_BREAKDOWN_BENCH = {
    legend: [
      { cls: "is-muted", label: "Direct File + CLI" },
      { cls: "is-ink", label: "Single-Agent MCP" },
      { cls: "is-accent", label: "4-Worker MCP Swarm" }
    ],
    footnote: "Warm median of 3 runs · All 3 modes independently compiled & verified 26/26 assertions on disk · Swarm uses 2-turn composite workers (claim+context → patch_batch+eval+merge); multi-turn workers auto-rebase in 44–50ms",
    rows: [
      {
        name: "S1–S4 · 4 feature streams touching shared <code>router.ch</code> (wire tokens)",
        stat: "<strong>−72%</strong> single · <strong>−73%</strong> swarm · <strong>2</strong> turns/worker",
        bars: [
          { label: "Direct CLI", val: "19.2k tok", pct: 100, cls: "is-muted" },
          { label: "Single MCP", val: "5.3k tok", pct: 27.9, cls: "is-ink" },
          { label: "MCP Swarm", val: "5.1k tok", pct: 26.6, cls: "is-accent" }
        ]
      },
      {
        name: "S5 · 15-file atomic rename incl. standalone tests (<code>format_cents</code> &rarr; <code>format_money_cents</code>)",
        stat: "<strong>−97%</strong> single · <strong>−94%</strong> swarm",
        bars: [
          { label: "Direct CLI", val: "17.2k tok", pct: 100, cls: "is-muted" },
          { label: "Single MCP", val: "499 tok", pct: 2.9, cls: "is-ink" },
          { label: "MCP Swarm", val: "961 tok", pct: 5.6, cls: "is-accent" }
        ]
      },
      {
        name: "S6 · Diagnose <code>E0403</code> contract bug, surgical AST fix &amp; format (tool time)",
        stat: "<strong>1.28×</strong> single · <strong>1.17×</strong> swarm vs. CLI",
        bars: [
          { label: "Direct CLI", val: "212 ms", pct: 100, cls: "is-muted" },
          { label: "Single MCP", val: "165 ms", pct: 78.0, cls: "is-ink" },
          { label: "MCP Swarm", val: "181 ms", pct: 85.1, cls: "is-accent" }
        ]
      },
      {
        name: "S7 · Full 4-route + 26-assertion verification &amp; clean flush (tool time)",
        stat: "<strong>1.37×</strong> single · <strong>1.22×</strong> swarm · <strong>1</strong> clean flush",
        bars: [
          { label: "Direct CLI", val: "236 ms", pct: 100, cls: "is-muted" },
          { label: "Single MCP", val: "173 ms", pct: 73.1, cls: "is-ink" },
          { label: "MCP Swarm", val: "193 ms", pct: 81.8, cls: "is-accent" }
        ]
      }
    ]
  };

  /* Library & guide docs data live in ./docs-data.js and ./docs-guides.js (loaded by docs.html) */


  /* ---------- Clipboard Helper ---------- */
  async function copyText(text, btn, defaultLabel) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      btn.classList.add("is-copied");
      btn.textContent = "Copied";
      clearTimeout(btn._copyTimer);
      btn._copyTimer = setTimeout(() => {
        btn.classList.remove("is-copied");
        btn.textContent = defaultLabel;
      }, 1600);
    } catch (_) {
      btn.textContent = "Copied";
      setTimeout(() => (btn.textContent = defaultLabel), 1200);
    }
  }

  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function animateSwap(el) {
    if (!el || prefersReducedMotion()) return;
    el.classList.remove("is-swapping");
    void el.offsetWidth;
    el.classList.add("is-swapping");
  }

  /* ---------- Sticky Frosted Nav Scroll State, Progress Bar & Mobile Drawer ---------- */
  function initNav() {
    const header = document.getElementById("site-header");
    const progress = document.getElementById("scroll-progress");
    const toggle = document.getElementById("nav-toggle");
    const drawer = document.getElementById("mobile-drawer");

    let ticking = false;
    const updateScroll = () => {
      ticking = false;
      const y = window.scrollY;
      header.classList.toggle("is-scrolled", y > 8);
      if (progress) {
        const docH = document.documentElement.scrollHeight - window.innerHeight;
        const ratio = docH > 0 ? Math.min(1, Math.max(0, y / docH)) : 0;
        progress.style.transform = `scaleX(${ratio.toFixed(4)})`;
      }
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateScroll);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    updateScroll();

    if (toggle && drawer) {
      toggle.addEventListener("click", () => {
        const open = drawer.classList.toggle("is-open");
        toggle.setAttribute("aria-expanded", String(open));
      });
      drawer.querySelectorAll("a").forEach((a) => {
        a.addEventListener("click", () => {
          drawer.classList.remove("is-open");
          toggle.setAttribute("aria-expanded", "false");
        });
      });
    }
  }

  let playgroundApi = null;

  /* ---------- Global Copy Buttons ---------- */
  function initCopyButtons() {
    document.querySelectorAll("[data-copy-code]").forEach((btn) => {
      if (btn.dataset.copyBound) return;
      btn.dataset.copyBound = "1";
      btn.addEventListener("click", () => {
        copyText(btn.dataset.copyCode, btn, "Copy");
      });
    });
  }

  /* ---------- Hero Code Showcase ---------- */
  function initCodeShowcase() {
    const tabs = document.querySelectorAll("[data-example-tab]");
    const stageEl = document.querySelector(".code-stage");
    const outputEl = document.querySelector(".showcase-output");
    const codeEl = document.getElementById("showcase-code");
    const fileEl = document.getElementById("showcase-filename");
    const capEl = document.getElementById("showcase-caption");
    const outLabel = document.getElementById("showcase-output-label");
    const outText = document.getElementById("showcase-output-text");
    const outMeta = document.getElementById("showcase-output-meta");
    const safetyBtn = document.getElementById("safety-toggle-btn");
    const tryLiveBtn = document.getElementById("showcase-playground-btn");
    const copyBtn = document.getElementById("showcase-copy-btn");
    if (!codeEl || !tabs.length) return;

    const HERO_TO_PLAYGROUND = {
      threads: "send-safety",
      agents: "modules",
      ownership: "scope-defer",
      async: "async-tasks",
      ffi: "reflection-jsonify",
      build: "modules"
    };

    let activeKey = "threads";
    let showUnsafe = false;

    function render(animate) {
      const ex = EXAMPLES[activeKey];
      const isErr = ex.hasSafetyToggle && showUnsafe;
      const src = isErr ? ex.unsafeCode : ex.safeCode;

      fileEl.textContent = ex.filename;
      capEl.textContent = isErr
        ? "Attempting to capture a thread-local heap cell"
        : ex.caption;
      codeEl.innerHTML = highlightChop(src);

      outLabel.textContent = isErr ? "compile error" : "stdout";
      outLabel.classList.toggle("is-err", isErr);
      outText.textContent = isErr ? ex.unsafeOutput : ex.safeOutput;
      outText.classList.toggle("is-err", isErr);
      outMeta.textContent = isErr ? ex.unsafeMeta : ex.safeMeta;

      safetyBtn.classList.toggle("is-visible", Boolean(ex.hasSafetyToggle));
      safetyBtn.classList.toggle("is-error-mode", isErr);
      safetyBtn.textContent = isErr
        ? "Show safe Send"
        : "Check thread safety";

      tabs.forEach((btn) => {
        const active = btn.dataset.exampleTab === activeKey;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", String(active));
      });

      if (animate) {
        animateSwap(stageEl);
        animateSwap(outputEl);
      }
    }

    tabs.forEach((btn) => {
      btn.addEventListener("click", () => {
        activeKey = btn.dataset.exampleTab;
        showUnsafe = false;
        render(true);
      });
    });

    safetyBtn.addEventListener("click", () => {
      showUnsafe = !showUnsafe;
      render(true);
    });

    if (tryLiveBtn) {
      tryLiveBtn.addEventListener("click", () => {
        const targetId = HERO_TO_PLAYGROUND[activeKey] || "scope-defer";
        if (playgroundApi) {
          playgroundApi.openExample(targetId);
          const pgSection = document.getElementById("playground") || document.getElementById("demo");
          if (pgSection) {
            pgSection.scrollIntoView({
              behavior: prefersReducedMotion() ? "auto" : "smooth",
              block: "start"
            });
          }
        } else {
          window.location.href = `./playground.html?ex=${encodeURIComponent(targetId)}`;
        }
      });
    }

    copyBtn.addEventListener("click", () => {
      const ex = EXAMPLES[activeKey];
      const src = ex.hasSafetyToggle && showUnsafe ? ex.unsafeCode : ex.safeCode;
      copyText(src, copyBtn, "Copy");
    });

    render(false);
  }

  /* ---------- Interactive Pipeline Inspector ---------- */
  function initPipeline() {
    const stepsWrap = document.getElementById("pipeline-steps");
    const detailWrap = document.querySelector(".pipe-detail");
    const detailTitle = document.getElementById("pipe-detail-title");
    const detailDesc = document.getElementById("pipe-detail-desc");
    const detailFile = document.getElementById("pipe-detail-file");
    if (!stepsWrap || !detailTitle) return;
    let activeIdx = 0;

    function render(animate) {
      stepsWrap.innerHTML = PIPELINE_STAGES.map(
        (s, idx) => `
          <button
            type="button"
            class="pipe-step ${idx === activeIdx ? "is-active" : ""}"
            data-pipe-idx="${idx}"
            aria-pressed="${idx === activeIdx}"
          >
            <span class="pipe-stage">${s.stage}</span>
            <span class="pipe-name">${s.name}</span>
            <span class="pipe-time">${s.time}</span>
          </button>
        `
      ).join("");

      const cur = PIPELINE_STAGES[activeIdx];
      detailTitle.textContent = cur.title;
      detailDesc.textContent = cur.desc;
      detailFile.textContent = cur.file;

      if (animate) {
        animateSwap(detailWrap);
      }

      stepsWrap.querySelectorAll("[data-pipe-idx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeIdx = Number(btn.dataset.pipeIdx);
          render(true);
        });
      });
    }

    render(false);
  }

  /* ---------- Benchmarks Tabs & Viewport-Triggered Bars ---------- */
  function initBenchmarks() {
    const sectionEl = document.getElementById("benchmarks");
    const btns = document.querySelectorAll("[data-bench-tab]");
    const legendEl = document.getElementById("bench-legend");
    const listEl = document.getElementById("bench-list");
    const footEl = document.getElementById("bench-footnote");
    const footLinkEl = document.getElementById("bench-footnote-link");
    const extraTableEl = document.getElementById("bench-extra-table");
    const baselineNoteEl = document.getElementById("bench-baseline-note");
    if (!listEl || !footEl) return;
    let current = "workflows";
    let barsVisible = !("IntersectionObserver" in window);

    function fillBars() {
      requestAnimationFrame(() => {
        listEl.querySelectorAll(".bar-fill").forEach((el) => {
          el.style.width = el.dataset.targetWidth;
        });
      });
    }

    function render(animate) {
      const data = BENCHMARKS[current];
      if (!data) return;
      btns.forEach((b) => {
        const active = b.dataset.benchTab === current;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", String(active));
      });

      if (legendEl && data.legend) {
        legendEl.innerHTML = data.legend
          .map(
            (item) => `
              <span class="mcp-leg-item">
                <span class="mcp-leg-dot ${item.cls}"></span>
                <span>${escapeHtml(item.label)}</span>
              </span>
            `
          )
          .join("");
      }

      listEl.innerHTML = data.rows
        .map(
          (row) => `
          <div class="bench-row">
            <div class="bench-row-head">
              <div class="bench-name">${row.name}</div>
              <div class="bench-stat">${row.stat}</div>
            </div>
            <div class="bench-bars">
              ${row.bars
                .map(
                  (bar) => `
                <div class="bar-track">
                  <span class="bar-label">${escapeHtml(bar.label)}</span>
                  <div class="bar-rail">
                    <div class="bar-fill ${bar.cls}" data-target-width="${bar.pct}%"></div>
                  </div>
                  <span class="bar-val">${escapeHtml(bar.val)}</span>
                </div>
              `
                )
                .join("")}
            </div>
          </div>
        `
        )
        .join("");

      footEl.textContent = data.footnote;
      if (footLinkEl && data.linkHref) {
        footLinkEl.href = data.linkHref;
        footLinkEl.textContent = data.linkLabel;
      }
      if (extraTableEl) {
        if (data.tableHtml) {
          extraTableEl.innerHTML = data.tableHtml;
          extraTableEl.hidden = false;
        } else {
          extraTableEl.innerHTML = "";
          extraTableEl.hidden = true;
        }
      }
      if (baselineNoteEl && data.baselineNote) {
        baselineNoteEl.innerHTML = data.baselineNote;
      }
      if (animate) {
        animateSwap(listEl);
        if (extraTableEl && !extraTableEl.hidden) {
          animateSwap(extraTableEl);
        }
      }
      if (barsVisible) {
        fillBars();
      }
    }

    if ("IntersectionObserver" in window && sectionEl) {
      const bio = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => {
            if (e.isIntersecting) {
              barsVisible = true;
              fillBars();
              bio.unobserve(sectionEl);
            }
          });
        },
        { threshold: 0.15 }
      );
      bio.observe(sectionEl);
    }

    btns.forEach((b) => {
      b.addEventListener("click", () => {
        current = b.dataset.benchTab;
        barsVisible = true;
        render(true);
      });
    });

    render(false);
  }

  /* ---------- Docs Nested Sidebar & MSDN-Style Content Views (docs.html) ---------- */
  function initDocsHub() {
    const treeEl = document.getElementById("docs-tree");
    const docPanels = document.querySelectorAll("[data-docs-panel]");
    const guideRoot = document.getElementById("guide-root");
    const msdnRoot = document.getElementById("msdn-root");
    const filterInput = document.getElementById("docs-filter");
    const ref = window.CHOP_API_REF;
    const guidesData = window.CHOP_DOCS_GUIDES;
    if (!treeEl || !docPanels.length || !msdnRoot || !ref) return;

    const GS_STEPS = [
      { id: "gs-step-1", label: "01 Build Toolchain" },
      { id: "gs-step-2", label: "02 First Program" },
      { id: "gs-step-3", label: "03 Run & Compile" },
      { id: "gs-step-4", label: "04 Tooling & MCP" }
    ];

    const validPanels = new Set(["getting-started", "guide", "library"]);
    const totalModuleCount = Object.keys(ref.modules).length;
    const openGroups = {
      "getting-started": true,
      language: true,
      toolchain: true,
      library: true
    };
    const openNs = {
      sync: true
    };

    let activePanel = "getting-started"; // "getting-started" | "guide" | "library"
    let activeGsStep = "gs-step-1";
    let guideMode = "article"; // "section" | "article"
    let activeGuideSection = "language"; // "language" | "toolchain"
    let activeGuideSlug = "syntax";
    let libMode = "index"; // "index" | "namespace" | "module"
    let activeNsId = "sync";
    let activeModId = "sync/thread";
    let filterQuery = "";

    function scrollToEl(el) {
      if (!el) return;
      const top = el.getBoundingClientRect().top + window.scrollY - 84;
      window.scrollTo({
        top: Math.max(0, top),
        behavior: prefersReducedMotion() ? "auto" : "smooth"
      });
    }

    function highlightSnippet(code) {
      const lines = code.split("\n");
      const isShell = lines.some((l) => /^\s*(\$\s|#\s|chop>)/.test(l));
      if (!isShell) return highlightChop(code);
      return lines
        .map((line) => {
          if (/^\s*#/.test(line)) {
            return `<span class="com">${escapeHtml(line)}</span>`;
          }
          if (/^\s*\$\s/.test(line)) {
            const idx = line.indexOf("$");
            return `${escapeHtml(line.slice(0, idx))}<span class="kw">$</span>${escapeHtml(line.slice(idx + 1))}`;
          }
          if (/^\s*chop>\s/.test(line)) {
            const idx = line.indexOf("chop>");
            return `${escapeHtml(line.slice(0, idx))}<span class="kw">chop&gt;</span>${highlightChop(line.slice(idx + 5))}`;
          }
          return escapeHtml(line);
        })
        .join("\n");
    }

    function applyUrlState() {
      const raw = (window.location.hash || "").replace(/^#/, "").trim();
      if (!raw) {
        const qp = new URLSearchParams(window.location.search).get("tab");
        if (qp === "stdlib" || qp === "api" || qp === "library") {
          activePanel = "library";
          libMode = "index";
        } else if (qp === "language" || qp === "toolchain") {
          activePanel = "guide";
          guideMode = "section";
          activeGuideSection = qp;
        } else if (qp === "architecture") {
          activePanel = "guide";
          guideMode = "article";
          activeGuideSection = "toolchain";
          activeGuideSlug = "pipeline";
        } else if (qp === "getting-started") {
          activePanel = "getting-started";
        }
        return;
      }

      if (raw === "getting-started") {
        activePanel = "getting-started";
        openGroups["getting-started"] = true;
        return;
      }

      if (raw === "architecture") {
        activePanel = "guide";
        guideMode = "article";
        activeGuideSection = "toolchain";
        activeGuideSlug = "pipeline";
        openGroups.toolchain = true;
        return;
      }

      if (guidesData && (raw === "language" || raw === "toolchain")) {
        activePanel = "guide";
        guideMode = "section";
        activeGuideSection = raw;
        openGroups[raw] = true;
        return;
      }

      if (guidesData && (raw.startsWith("language/") || raw.startsWith("toolchain/"))) {
        const slash = raw.indexOf("/");
        const sec = raw.slice(0, slash);
        const slug = raw.slice(slash + 1);
        const g = guidesData.resolveGuide(sec, slug);
        activePanel = "guide";
        openGroups[sec] = true;
        activeGuideSection = sec;
        if (g) {
          guideMode = "article";
          activeGuideSlug = g.slug;
        } else {
          guideMode = "section";
        }
        return;
      }

      if (raw === "library" || raw === "api" || raw === "stdlib") {
        activePanel = "library";
        libMode = "index";
        openGroups.library = true;
        return;
      }

      if (
        raw.startsWith("library/") ||
        raw.startsWith("api/") ||
        raw.startsWith("stdlib/")
      ) {
        const sub = raw.slice(raw.indexOf("/") + 1);
        activePanel = "library";
        openGroups.library = true;

        const nsMatch = ref.getNamespace(sub);
        if (nsMatch) {
          libMode = "namespace";
          activeNsId = nsMatch.id;
          openNs[nsMatch.id] = true;
          return;
        }

        const modId = ref.resolveModuleId(sub);
        if (modId && ref.modules[modId]) {
          libMode = "module";
          activeModId = modId;
          activeNsId = ref.modules[modId].ns;
          openNs[activeNsId] = true;
          return;
        }

        libMode = "index";
      }
    }

    const gsHello = document.getElementById("gs-hello-code");
    if (gsHello) {
      gsHello.innerHTML = highlightChop(`// hello.ch
scope := $import std/core/scope.ch

greet := name => {
    _done := scope.defer { stdout "done." }
    stdout s"Hello from \${name}!"
}

greet("Chop")`);
    }

    function moduleMatchesFilter(mod, ns, q) {
      if (!q) return true;
      const hay = [
        mod.file,
        mod.path,
        mod.tag,
        mod.summary,
        ns.label,
        ns.id,
        ...(mod.members || []).map((m) => m.name)
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    }

    function guideMatchesFilter(g, sec, q) {
      if (!q) return true;
      const tableText = (g.tables || [])
        .flatMap((t) => [t.heading, ...t.rows.flat()])
        .join(" ");
      const hay = [g.navTitle, g.title, g.tag, g.summary, sec.label, tableText]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    }

    function navigateGuide(sectionId, slug, animate, updateHash) {
      if (!guidesData || !guideRoot) return;
      activePanel = "guide";
      openGroups[sectionId] = true;
      activeGuideSection = sectionId;

      let hashStr = `#${sectionId}`;
      if (slug && guidesData.guides[`${sectionId}/${slug}`]) {
        guideMode = "article";
        activeGuideSlug = slug;
        hashStr = `#${sectionId}/${slug}`;
      } else {
        guideMode = "section";
      }

      renderGuide(animate);
      setPanel("guide", false, updateHash ? hashStr : null);
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    }

    function navigateLibrary(mode, targetId, animate, updateHash) {
      activePanel = "library";
      openGroups.library = true;
      libMode = mode;

      let hashStr = "#library";
      if (mode === "namespace" && ref.getNamespace(targetId)) {
        activeNsId = targetId;
        openNs[targetId] = true;
        hashStr = `#library/${targetId}`;
      } else if (mode === "module") {
        const resolved = ref.resolveModuleId(targetId) || targetId;
        if (ref.modules[resolved]) {
          activeModId = resolved;
          activeNsId = ref.modules[resolved].ns;
          openNs[activeNsId] = true;
          hashStr = `#library/${resolved}`;
        } else {
          libMode = "index";
        }
      }

      renderMsdn(animate);
      setPanel("library", false, updateHash ? hashStr : null);
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    }

    function renderTree() {
      const q = filterQuery.trim().toLowerCase();

      const gsItemsHtml = GS_STEPS.map(
        (s) => `
          <button
            type="button"
            class="app-tree-child ${activePanel === "getting-started" && activeGsStep === s.id ? "is-active" : ""}"
            data-tree-gs="${s.id}"
          >
            <span>${escapeHtml(s.label)}</span>
          </button>
        `
      ).join("");

      const guideSectionsHtml = (guidesData ? guidesData.sections : [])
        .map((sec) => {
          const matchedItems = sec.items
            .map((slug) => guidesData.guides[`${sec.id}/${slug}`])
            .filter((g) => g && guideMatchesFilter(g, sec, q));

          if (q && matchedItems.length === 0) return "";

          const secOpen = q ? true : Boolean(openGroups[sec.id]);
          const secActive =
            activePanel === "guide" && activeGuideSection === sec.id;

          const itemsHtml = matchedItems
            .map((g) => {
              const isLeafActive =
                secActive && guideMode === "article" && activeGuideSlug === g.slug;
              return `
                <button
                  type="button"
                  class="app-tree-child ${isLeafActive ? "is-active" : ""}"
                  data-tree-guide-sec="${sec.id}"
                  data-tree-guide-slug="${g.slug}"
                >
                  <span>${escapeHtml(g.navTitle)}</span>
                  <span class="app-tree-tag">${escapeHtml(g.tag)}</span>
                </button>
              `;
            })
            .join("");

          return `
            <div class="app-tree-group ${secOpen ? "is-open" : ""}">
              <button
                type="button"
                class="app-tree-root ${secActive ? "is-active" : ""}"
                data-tree-root="${sec.id}"
                aria-expanded="${secOpen}"
              >
                <span>${escapeHtml(sec.label)}</span>
                <span class="app-tree-caret" aria-hidden="true">&rsaquo;</span>
              </button>
              <div class="app-tree-children">${itemsHtml}</div>
            </div>
          `;
        })
        .join("");

      let matchCount = 0;
      const nsBlocksHtml = ref.namespaces
        .map((ns) => {
          const mods = ns.modules
            .map((id) => ref.modules[id])
            .filter((m) => m && moduleMatchesFilter(m, ns, q));

          if (q && mods.length === 0) return "";
          matchCount += mods.length;

          const isOpen = q ? true : Boolean(openNs[ns.id]);
          const isNsActive =
            activePanel === "library" && libMode === "namespace" && activeNsId === ns.id;

          const leavesHtml = mods
            .map((m) => {
              const activeLeaf =
                activePanel === "library" && libMode === "module" && activeModId === m.id;
              return `
                <button
                  type="button"
                  class="app-tree-leaf ${activeLeaf ? "is-active" : ""}"
                  data-tree-mod="${m.id}"
                >
                  <span>${escapeHtml(m.file)}</span>
                  <span class="app-tree-tag">${escapeHtml(m.tag)}</span>
                </button>
              `;
            })
            .join("");

          return `
            <div class="app-tree-ns ${isOpen ? "is-open" : ""}">
              <button
                type="button"
                class="app-tree-ns-head ${isNsActive ? "is-active" : ""}"
                data-tree-ns="${ns.id}"
                aria-expanded="${isOpen}"
              >
                <span>${escapeHtml(ns.label)}</span>
                <span class="app-tree-ns-caret" aria-hidden="true">&rsaquo;</span>
              </button>
              <div class="app-tree-leaves">${leavesHtml}</div>
            </div>
          `;
        })
        .join("");

      const allActive = activePanel === "library" && libMode === "index";
      const libOpen = q ? matchCount > 0 : openGroups.library;
      const libGroupHtml =
        q && matchCount === 0
          ? ""
          : `
            <div class="app-tree-group ${libOpen ? "is-open" : ""}">
              <button
                type="button"
                class="app-tree-root ${activePanel === "library" ? "is-active" : ""}"
                data-tree-root="library"
                aria-expanded="${libOpen}"
              >
                <span>Library</span>
                <span class="app-tree-caret" aria-hidden="true">&rsaquo;</span>
              </button>
              <div class="app-tree-children">
                <button
                  type="button"
                  class="app-tree-child ${allActive ? "is-active" : ""}"
                  data-tree-lib-index="1"
                >
                  <span>All Namespaces</span>
                  <span class="app-tree-tag">${q ? matchCount : totalModuleCount}</span>
                </button>
                ${nsBlocksHtml}
              </div>
            </div>
          `;

      const emptySearchHtml =
        q && !guideSectionsHtml && !libGroupHtml
          ? `<div class="app-tree-child" style="cursor:default;color:var(--ink-subtle);padding:12px 20px;">No matching docs or modules</div>`
          : "";

      treeEl.innerHTML = `
        ${
          q
            ? ""
            : `
          <div class="app-tree-group ${openGroups["getting-started"] ? "is-open" : ""}">
            <button
              type="button"
              class="app-tree-root ${activePanel === "getting-started" ? "is-active" : ""}"
              data-tree-root="getting-started"
              aria-expanded="${openGroups["getting-started"]}"
            >
              <span>Getting Started</span>
              <span class="app-tree-caret" aria-hidden="true">&rsaquo;</span>
            </button>
            <div class="app-tree-children">${gsItemsHtml}</div>
          </div>
        `
        }
        ${guideSectionsHtml}
        ${libGroupHtml}
        ${emptySearchHtml}
      `;

      treeEl.querySelectorAll("[data-tree-root]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const root = btn.dataset.treeRoot;
          if (root === "library") {
            if (activePanel === "library" && libMode === "index") {
              openGroups.library = !openGroups.library;
              renderTree();
              return;
            }
            navigateLibrary("index", null, true, true);
            return;
          }
          if (root === "language" || root === "toolchain") {
            if (activePanel === "guide" && activeGuideSection === root && guideMode === "section") {
              openGroups[root] = !openGroups[root];
              renderTree();
              return;
            }
            navigateGuide(root, null, true, true);
            return;
          }
          if (root === "getting-started") {
            if (activePanel === "getting-started") {
              openGroups["getting-started"] = !openGroups["getting-started"];
            } else {
              openGroups["getting-started"] = true;
            }
            setPanel("getting-started", true, "#getting-started");
          }
        });
      });

      treeEl.querySelectorAll("[data-tree-gs]").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeGsStep = btn.dataset.treeGs;
          setPanel("getting-started", false, "#getting-started");
          scrollToEl(document.getElementById(activeGsStep));
        });
      });

      treeEl.querySelectorAll("[data-tree-guide-sec]").forEach((btn) => {
        btn.addEventListener("click", () => {
          navigateGuide(btn.dataset.treeGuideSec, btn.dataset.treeGuideSlug, true, true);
        });
      });

      treeEl.querySelectorAll("[data-tree-lib-index]").forEach((btn) => {
        btn.addEventListener("click", () => {
          navigateLibrary("index", null, true, true);
        });
      });

      treeEl.querySelectorAll("[data-tree-ns]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const nsId = btn.dataset.treeNs;
          const alreadyHere =
            activePanel === "library" && libMode === "namespace" && activeNsId === nsId;
          if (alreadyHere) {
            openNs[nsId] = !openNs[nsId];
            renderTree();
          } else {
            openNs[nsId] = true;
            navigateLibrary("namespace", nsId, true, true);
          }
        });
      });

      treeEl.querySelectorAll("[data-tree-mod]").forEach((btn) => {
        btn.addEventListener("click", () => {
          navigateLibrary("module", btn.dataset.treeMod, true, true);
        });
      });
    }

    function wireContainerInteractions(root) {
      root.querySelectorAll("[data-nav-index]").forEach((btn) => {
        btn.addEventListener("click", () => navigateLibrary("index", null, true, true));
      });
      root.querySelectorAll("[data-nav-ns]").forEach((btn) => {
        btn.addEventListener("click", () =>
          navigateLibrary("namespace", btn.dataset.navNs, true, true)
        );
      });
      root.querySelectorAll("[data-nav-mod]").forEach((btn) => {
        btn.addEventListener("click", () =>
          navigateLibrary("module", btn.dataset.navMod, true, true)
        );
      });
      root.querySelectorAll("[data-nav-guide-sec]").forEach((btn) => {
        btn.addEventListener("click", () =>
          navigateGuide(
            btn.dataset.navGuideSec,
            btn.dataset.navGuideSlug || null,
            true,
            true
          )
        );
      });
      root.querySelectorAll("[data-scroll-to]").forEach((el) => {
        el.addEventListener("click", (e) => {
          e.preventDefault();
          scrollToEl(document.getElementById(el.dataset.scrollTo));
        });
      });
      root.querySelectorAll("[data-copy-import]").forEach((btn) => {
        btn.addEventListener("click", () => {
          copyText(btn.dataset.copyImport, btn, "Copy $import");
        });
      });
      root.querySelectorAll("[data-copy-ex]").forEach((btn) => {
        btn.addEventListener("click", () => {
          copyText(btn.dataset.copyEx, btn, "Copy");
        });
      });
    }

    /* ---------- Language & Toolchain Guide Renderer ---------- */
    function renderGuideSectionOverview(secId) {
      if (!guidesData || !guideRoot) return;
      const sec = guidesData.getSection(secId) || guidesData.sections[0];
      const rowsHtml = sec.items
        .map((slug) => {
          const g = guidesData.guides[`${sec.id}/${slug}`];
          if (!g) return "";
          return `
            <tr>
              <td>
                <button
                  type="button"
                  class="msdn-link-btn"
                  data-nav-guide-sec="${sec.id}"
                  data-nav-guide-slug="${g.slug}"
                >${escapeHtml(g.navTitle)}</button>
              </td>
              <td style="white-space:nowrap;"><code>${escapeHtml(g.tag)}</code></td>
              <td>${renderInlineCode(g.summary)}</td>
            </tr>
          `;
        })
        .join("");

      const peerSec = guidesData.sections.find((s) => s.id !== sec.id);

      guideRoot.innerHTML = `
        <div class="msdn-crumb" aria-label="Breadcrumb">
          <span class="cur">${escapeHtml(sec.label)}</span>
        </div>

        <h2 class="msdn-title">Chop ${escapeHtml(sec.label)} Guide<span class="accent-period">.</span></h2>
        <p class="msdn-lead">${renderInlineCode(sec.summary)}</p>

        <div class="msdn-meta-grid">
          <div class="msdn-meta-cell">
            <span class="msdn-meta-k">Section</span>
            <span class="msdn-meta-v">${escapeHtml(sec.label)}</span>
          </div>
          <div class="msdn-meta-cell">
            <span class="msdn-meta-k">Topics</span>
            <span class="msdn-meta-v">${sec.items.length} Guides</span>
          </div>
          <div class="msdn-meta-cell">
            <span class="msdn-meta-k">Memory Model</span>
            <span class="msdn-meta-v">Zero-GC RAII (~)</span>
          </div>
          <div class="msdn-meta-cell">
            <span class="msdn-meta-k">Implementation</span>
            <span class="msdn-meta-v">Self-Hosted LLVM</span>
          </div>
        </div>

        <section class="msdn-section">
          <h3 class="msdn-h3">Topics in ${escapeHtml(sec.label)}</h3>
          <div class="msdn-table-wrap">
            <table class="msdn-table">
              <thead>
                <tr>
                  <th style="width:26%;">Topic</th>
                  <th style="width:12%;">Area</th>
                  <th>Overview</th>
                </tr>
              </thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div>
        </section>

        <section class="msdn-section">
          <h3 class="msdn-h3">Continue Reading</h3>
          <div class="msdn-see-also">
            ${
              peerSec
                ? `<button type="button" class="msdn-see-btn" data-nav-guide-sec="${peerSec.id}">${escapeHtml(peerSec.label)} Guide</button>`
                : ""
            }
            <button type="button" class="msdn-see-btn" data-nav-index="1">Library Reference (23 modules)</button>
            <a class="msdn-see-btn" href="./playground.html">Open Playground &rarr;</a>
          </div>
        </section>
      `;
    }

    function renderGuideArticle(secId, slug) {
      if (!guidesData || !guideRoot) return;
      const sec = guidesData.getSection(secId);
      const g = guidesData.resolveGuide(secId, slug);
      if (!sec || !g) {
        renderGuideSectionOverview(secId);
        return;
      }

      const metaHtml = (g.meta || [])
        .map(
          (m) => `
          <div class="msdn-meta-cell">
            <span class="msdn-meta-k">${escapeHtml(m.k)}</span>
            <span class="msdn-meta-v">${escapeHtml(m.v)}</span>
          </div>
        `
        )
        .join("");

      const tocEntries = [
        `<a href="#guide-sec-overview" data-scroll-to="guide-sec-overview">Overview</a>`,
        ...(g.embedPipeline
          ? [`<a href="#guide-sec-pipeline" data-scroll-to="guide-sec-pipeline">Interactive Pipeline</a>`]
          : []),
        ...(g.tables || []).map(
          (t) =>
            `<a href="#guide-tbl-${t.id}" data-scroll-to="guide-tbl-${t.id}">${escapeHtml(t.heading)}</a>`
        ),
        `<a href="#guide-sec-remarks" data-scroll-to="guide-sec-remarks">Remarks</a>`,
        `<a href="#guide-sec-examples" data-scroll-to="guide-sec-examples">Examples</a>`,
        `<a href="#guide-sec-seealso" data-scroll-to="guide-sec-seealso">See Also</a>`
      ].join("");

      const overviewHtml = (g.overview || [])
        .map((p) => `<p class="msdn-prose">${renderInlineCode(p)}</p>`)
        .join("");

      const pipelineHtml = g.embedPipeline
        ? `
          <section id="guide-sec-pipeline" class="msdn-section">
            <h3 class="msdn-h3">Interactive 4-Stage Pipeline</h3>
            <div class="pipeline-wrap">
              <div id="pipeline-steps" class="pipeline-steps" role="group" aria-label="Compiler pipeline stages"></div>
              <div class="pipe-detail" aria-live="polite">
                <div class="pipe-detail-copy">
                  <h4 id="pipe-detail-title" class="pipe-detail-title"></h4>
                  <p id="pipe-detail-desc" class="pipe-detail-desc"></p>
                </div>
                <span id="pipe-detail-file" class="pipe-detail-file"></span>
              </div>
            </div>
          </section>
        `
        : "";

      const tablesHtml = (g.tables || [])
        .map((t) => {
          const ths = t.columns.map((c) => `<th>${escapeHtml(c)}</th>`).join("");
          const trs = t.rows
            .map(
              (r) =>
                `<tr>${r.map((cell) => `<td>${renderInlineCode(cell)}</td>`).join("")}</tr>`
            )
            .join("");
          return `
            <section id="guide-tbl-${t.id}" class="msdn-section">
              <h3 class="msdn-h3">${escapeHtml(t.heading)}</h3>
              <div class="msdn-table-wrap">
                <table class="msdn-table">
                  <thead><tr>${ths}</tr></thead>
                  <tbody>${trs}</tbody>
                </table>
              </div>
            </section>
          `;
        })
        .join("");

      const remarksHtml = (g.remarks || [])
        .map(
          (r) => `
          <div class="msdn-callout ${r.kind === "important" ? "is-important" : ""}">
            <span class="msdn-callout-title">${escapeHtml(r.kind === "important" ? "Important" : "Note")} &middot; ${escapeHtml(r.title)}</span>
            <div>${renderInlineCode(r.body)}</div>
          </div>
        `
        )
        .join("");

      const examplesHtml = (g.examples || [])
        .map((ex, idx) => {
          const pgBtn = ex.playgroundId
            ? `<a class="icon-btn" href="./playground.html?ex=${encodeURIComponent(ex.playgroundId)}">Try in Playground &rarr;</a>`
            : "";
          return `
            <article class="msdn-example">
              <div class="msdn-ex-head">
                <div>
                  <h4 class="msdn-ex-title">Example ${idx + 1}: ${escapeHtml(ex.title)}</h4>
                  <p class="msdn-ex-desc">${renderInlineCode(ex.desc)}</p>
                </div>
                <div class="msdn-ex-actions">
                  ${pgBtn}
                  <button
                    type="button"
                    class="icon-btn"
                    data-copy-ex="${escapeHtml(ex.code)}"
                  >Copy</button>
                </div>
              </div>
              <div class="msdn-ex-code">
                <pre class="code-pre"><code>${highlightSnippet(ex.code)}</code></pre>
              </div>
              <div class="msdn-ex-out">
                <span class="msdn-ex-out-label ${ex.isErr ? "is-err" : ""}">${ex.isErr ? "Compile Error" : "Output"}</span>
                <pre style="margin:0;font-family:inherit;white-space:pre-wrap;">${escapeHtml(ex.output)}</pre>
              </div>
            </article>
          `;
        })
        .join("");

      const seeAlsoHtml = (g.seeAlso || [])
        .map((item) => {
          if (item.kind === "guide") {
            const [sId, sl] = item.id.split("/");
            return `<button type="button" class="msdn-see-btn" data-nav-guide-sec="${sId}" data-nav-guide-slug="${sl}">${escapeHtml(item.label)}</button>`;
          }
          if (item.kind === "module") {
            return `<button type="button" class="msdn-see-btn" data-nav-mod="${item.id}">${escapeHtml(item.label)}</button>`;
          }
          return `<a class="msdn-see-btn" href="${escapeHtml(item.id)}">${escapeHtml(item.label)}</a>`;
        })
        .join("");

      guideRoot.innerHTML = `
        <div class="msdn-crumb" aria-label="Breadcrumb">
          <button type="button" data-nav-guide-sec="${sec.id}">${escapeHtml(sec.label)}</button>
          <span class="sep">/</span>
          <span class="cur">${escapeHtml(g.navTitle)}</span>
        </div>

        <h2 class="msdn-title">${escapeHtml(g.title)}<span class="accent-period">.</span></h2>
        <p class="msdn-lead">${renderInlineCode(g.summary)}</p>

        <div class="msdn-meta-grid">${metaHtml}</div>

        <div class="msdn-toc" aria-label="In this article">
          <span class="msdn-toc-label">In this article</span>
          ${tocEntries}
        </div>

        <section id="guide-sec-overview" class="msdn-section">
          <h3 class="msdn-h3">Overview</h3>
          ${overviewHtml}
        </section>

        ${pipelineHtml}
        ${tablesHtml}

        <section id="guide-sec-remarks" class="msdn-section">
          <h3 class="msdn-h3">Remarks</h3>
          <div class="msdn-callouts">${remarksHtml}</div>
        </section>

        <section id="guide-sec-examples" class="msdn-section">
          <h3 class="msdn-h3">Examples</h3>
          <div class="msdn-examples">${examplesHtml}</div>
        </section>

        <section id="guide-sec-seealso" class="msdn-section">
          <h3 class="msdn-h3">See Also</h3>
          <div class="msdn-see-also">${seeAlsoHtml}</div>
        </section>
      `;

      if (g.embedPipeline) {
        initPipeline();
      }
    }

    function renderGuide(animate) {
      if (!guideRoot || !guidesData) return;
      if (guideMode === "section") {
        renderGuideSectionOverview(activeGuideSection);
      } else {
        renderGuideArticle(activeGuideSection, activeGuideSlug);
      }
      wireContainerInteractions(guideRoot);
      if (animate) animateSwap(guideRoot);
    }

    /* ---------- Library Reference Renderer ---------- */
    function renderIndexView() {
      const tocLinks = ref.namespaces
        .map(
          (ns) =>
            `<a href="#msdn-ns-${ns.id}" data-scroll-to="msdn-ns-${ns.id}">${escapeHtml(ns.label)}</a>`
        )
        .join("");

      const sectionsHtml = ref.namespaces
        .map((ns) => {
          const rowsHtml = ns.modules
            .map((id) => {
              const m = ref.modules[id];
              if (!m) return "";
              return `
                <tr>
                  <td style="white-space:nowrap;">
                    <button type="button" class="msdn-link-btn" data-nav-mod="${m.id}">
                      ${escapeHtml(m.path)}
                    </button>
                  </td>
                  <td>${renderInlineCode(m.summary)}</td>
                  <td style="white-space:nowrap;">
                    <button
                      type="button"
                      class="std-copy"
                      data-copy-import="${escapeHtml(m.importLine)}"
                    >Copy $import</button>
                  </td>
                </tr>
              `;
            })
            .join("");

          return `
            <section id="msdn-ns-${ns.id}" class="msdn-ns-section">
              <div class="msdn-ns-bar">
                <h3 class="msdn-ns-name">
                  <button type="button" class="msdn-link-btn" style="font-size:inherit;font-weight:600;" data-nav-ns="${ns.id}">
                    ${escapeHtml(ns.label)}
                  </button>
                </h3>
                <p class="msdn-ns-desc">${renderInlineCode(ns.summary)}</p>
              </div>
              <div class="msdn-table-wrap">
                <table class="msdn-table">
                  <thead>
                    <tr>
                      <th style="width:28%;">Module</th>
                      <th>Description</th>
                      <th style="width:1%;">Import</th>
                    </tr>
                  </thead>
                  <tbody>${rowsHtml}</tbody>
                </table>
              </div>
            </section>
          `;
        })
        .join("");

      msdnRoot.innerHTML = `
        <div class="msdn-crumb" aria-label="Breadcrumb">
          <span class="cur">Library</span>
        </div>

        <h2 class="msdn-title">Chop Library Reference<span class="accent-period">.</span></h2>
        <p class="msdn-lead">
          All <strong>${totalModuleCount} pure-Chop modules</strong> across <strong>${ref.namespaces.length} namespaces</strong>
          — generated directly from Rust-style <code>//!</code> and <code>///</code> doc comments in <code>std/</code> via <code>chop doc.ch</code>.
          Select any namespace or module below — or filter live in the sidebar — to inspect AST-verified signatures, parameter tables, methods, and runnable doctest examples.
        </p>

        <div class="msdn-meta-grid">
          <div class="msdn-meta-cell">
            <span class="msdn-meta-k">Namespaces</span>
            <span class="msdn-meta-v">${ref.namespaces.length} Domains</span>
          </div>
          <div class="msdn-meta-cell">
            <span class="msdn-meta-k">Modules</span>
            <span class="msdn-meta-v">${totalModuleCount} Pure-Chop .ch</span>
          </div>
          <div class="msdn-meta-cell">
            <span class="msdn-meta-k">Doc Source</span>
            <span class="msdn-meta-v">//! &amp; /// in std/</span>
          </div>
          <div class="msdn-meta-cell">
            <span class="msdn-meta-k">Memory Model</span>
            <span class="msdn-meta-v">Zero-GC RAII (~)</span>
          </div>
        </div>

        <div class="msdn-toc" aria-label="In this article">
          <span class="msdn-toc-label">Namespaces</span>
          ${tocLinks}
        </div>

        ${sectionsHtml}
      `;
    }

    function renderNamespaceView(nsId) {
      const ns = ref.getNamespace(nsId) || ref.namespaces[0];
      const rowsHtml = ns.modules
        .map((id) => {
          const m = ref.modules[id];
          if (!m) return "";
          return `
            <tr>
              <td style="white-space:nowrap;">
                <button type="button" class="msdn-link-btn" data-nav-mod="${m.id}">
                  ${escapeHtml(m.file)}
                </button>
              </td>
              <td style="white-space:nowrap;"><code>${escapeHtml(m.target)}</code></td>
              <td>${renderInlineCode(m.summary)}</td>
              <td style="white-space:nowrap;">
                <button
                  type="button"
                  class="std-copy"
                  data-copy-import="${escapeHtml(m.importLine)}"
                >Copy $import</button>
              </td>
            </tr>
          `;
        })
        .join("");

      const overviewHtml = (ns.overview || [])
        .map((p) => `<p class="msdn-prose">${renderInlineCode(p)}</p>`)
        .join("");

      const otherNsHtml = ref.namespaces
        .filter((o) => o.id !== ns.id)
        .map(
          (o) =>
            `<button type="button" class="msdn-see-btn" data-nav-ns="${o.id}">${escapeHtml(o.label)}</button>`
        )
        .join("");

      msdnRoot.innerHTML = `
        <div class="msdn-crumb" aria-label="Breadcrumb">
          <button type="button" data-nav-index="1">Library</button>
          <span class="sep">/</span>
          <span class="cur">${escapeHtml(ns.label)}</span>
        </div>

        <h2 class="msdn-title"><code>${escapeHtml(ns.label)}</code> Namespace</h2>
        <p class="msdn-lead">${renderInlineCode(ns.summary)}</p>

        <div class="msdn-meta-grid">
          <div class="msdn-meta-cell">
            <span class="msdn-meta-k">Namespace</span>
            <span class="msdn-meta-v">${escapeHtml(ns.label)}</span>
          </div>
          <div class="msdn-meta-cell">
            <span class="msdn-meta-k">Modules</span>
            <span class="msdn-meta-v">${ns.modules.length} embedded</span>
          </div>
          <div class="msdn-meta-cell">
            <span class="msdn-meta-k">Category</span>
            <span class="msdn-meta-v">${escapeHtml(ns.tag)}</span>
          </div>
          <div class="msdn-meta-cell">
            <span class="msdn-meta-k">Import Prefix</span>
            <span class="msdn-meta-v">$import ${escapeHtml(ns.label)}/</span>
          </div>
        </div>

        <section class="msdn-section">
          <h3 class="msdn-h3">Overview</h3>
          ${overviewHtml}
        </section>

        <section class="msdn-section">
          <h3 class="msdn-h3">Modules in ${escapeHtml(ns.label)}</h3>
          <div class="msdn-table-wrap">
            <table class="msdn-table">
              <thead>
                <tr>
                  <th style="width:20%;">Module</th>
                  <th style="width:16%;">Target</th>
                  <th>Description</th>
                  <th style="width:1%;">Import</th>
                </tr>
              </thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div>
        </section>

        <section class="msdn-section">
          <h3 class="msdn-h3">Other Namespaces</h3>
          <div class="msdn-see-also">${otherNsHtml}</div>
        </section>
      `;
    }

    function renderModuleView(modId) {
      const mod = ref.modules[modId];
      if (!mod) {
        renderIndexView();
        return;
      }
      const ns = ref.getNamespace(mod.ns);

      const overviewHtml = (mod.overview || [])
        .map((p) => `<p class="msdn-prose">${renderInlineCode(p)}</p>`)
        .join("");

      const summaryRowsHtml = (mod.members || [])
        .map(
          (mem) => `
          <tr>
            <td>
              <button type="button" class="msdn-link-btn" data-scroll-to="msdn-mem-${mem.id}">
                ${escapeHtml(mem.name)}
              </button>
            </td>
            <td style="white-space:nowrap;"><code>${escapeHtml(mem.kind)}</code></td>
            <td>${renderInlineCode(mem.summary)}</td>
          </tr>
        `
        )
        .join("");

      const memberCardsHtml = (mod.members || [])
        .map((mem) => {
          const paramsHtml =
            mem.params && mem.params.length
              ? `
                <div>
                  <div class="msdn-sublabel">Parameters</div>
                  <div class="msdn-table-wrap">
                    <table class="msdn-table">
                      <thead>
                        <tr>
                          <th style="width:20%;">Name</th>
                          <th style="width:28%;">Type</th>
                          <th>Description</th>
                        </tr>
                      </thead>
                      <tbody>
                        ${mem.params
                          .map(
                            (p) => `
                          <tr>
                            <td><code>${escapeHtml(p.name)}</code></td>
                            <td><code>${escapeHtml(p.type)}</code></td>
                            <td>${renderInlineCode(p.desc)}</td>
                          </tr>
                        `
                          )
                          .join("")}
                      </tbody>
                    </table>
                  </div>
                </div>
              `
              : "";

          const returnsHtml = mem.returns
            ? `
                <div>
                  <div class="msdn-sublabel">Returns</div>
                  <div class="msdn-returns">${renderInlineCode(mem.returns)}</div>
                </div>
              `
            : "";

          const methodsHtml =
            mem.methods && mem.methods.length
              ? `
                <div>
                  <div class="msdn-sublabel">Handle Methods (${mem.methods.length})</div>
                  <div class="msdn-table-wrap">
                    <table class="msdn-table">
                      <thead>
                        <tr>
                          <th style="width:36%;">Signature</th>
                          <th style="width:14%;">Kind</th>
                          <th>Description</th>
                        </tr>
                      </thead>
                      <tbody>
                        ${mem.methods
                          .map(
                            (mt) => `
                          <tr>
                            <td><code>${escapeHtml(mt.syntax || mt.name)}</code></td>
                            <td><code>${escapeHtml(mt.kind || "Method")}</code></td>
                            <td>${renderInlineCode(mt.summary || "")}</td>
                          </tr>
                        `
                          )
                          .join("")}
                      </tbody>
                    </table>
                  </div>
                </div>
              `
              : "";

          return `
            <article id="msdn-mem-${mem.id}" class="msdn-member">
              <div class="msdn-member-head">
                <h4 class="msdn-member-name">${escapeHtml(mem.name)}</h4>
                <span class="msdn-member-kind">${escapeHtml(mem.kind)}</span>
              </div>
              <div class="msdn-member-body">
                <p class="msdn-prose" style="margin:0;">${renderInlineCode(mem.summary)}</p>
                <div>
                  <div class="msdn-sublabel">Syntax</div>
                  <pre class="msdn-sig-box"><code>${highlightChop(mem.syntax)}</code></pre>
                </div>
                ${paramsHtml}
                ${returnsHtml}
                ${methodsHtml}
              </div>
            </article>
          `;
        })
        .join("");

      const remarksHtml = (mod.remarks || [])
        .map(
          (r) => `
          <div class="msdn-callout ${r.kind === "important" ? "is-important" : ""}">
            <span class="msdn-callout-title">${escapeHtml(r.kind === "important" ? "Important" : "Note")} &middot; ${escapeHtml(r.title)}</span>
            <div>${renderInlineCode(r.body)}</div>
          </div>
        `
        )
        .join("");

      const examplesHtml = (mod.examples || [])
        .map((ex, idx) => {
          const pgBtn = ex.playgroundId
            ? `<a class="icon-btn" href="./playground.html?ex=${encodeURIComponent(ex.playgroundId)}">Try in Playground &rarr;</a>`
            : "";
          const outHtml = ex.output
            ? `
              <div class="msdn-ex-out">
                <span class="msdn-ex-out-label ${ex.isErr ? "is-err" : ""}">${ex.isErr ? "Compile Error" : "Output"}</span>
                <pre style="margin:0;font-family:inherit;white-space:pre-wrap;">${escapeHtml(ex.output)}</pre>
              </div>
            `
            : "";
          return `
            <article class="msdn-example">
              <div class="msdn-ex-head">
                <div>
                  <h4 class="msdn-ex-title">Example ${idx + 1}: ${escapeHtml(ex.title)}</h4>
                  ${ex.desc ? `<p class="msdn-ex-desc">${renderInlineCode(ex.desc)}</p>` : ""}
                </div>
                <div class="msdn-ex-actions">
                  ${pgBtn}
                  <button
                    type="button"
                    class="icon-btn"
                    data-copy-ex="${escapeHtml(ex.code)}"
                  >Copy</button>
                </div>
              </div>
              <div class="msdn-ex-code">
                <pre class="code-pre"><code>${highlightChop(ex.code)}</code></pre>
              </div>
              ${outHtml}
            </article>
          `;
        })
        .join("");

      const seeAlsoHtml = (mod.seeAlso || [])
        .map((id) => {
          const target = ref.modules[id];
          if (!target) return "";
          return `<button type="button" class="msdn-see-btn" data-nav-mod="${target.id}">${escapeHtml(target.path)}</button>`;
        })
        .join("");

      const hasOverview = overviewHtml.length > 0;
      const hasMembers = (mod.members || []).length > 0;
      const hasRemarks = remarksHtml.length > 0;
      const hasExamples = examplesHtml.length > 0;
      const hasSeeAlso = seeAlsoHtml.length > 0;

      const tocItems = [
        hasOverview ? `<a href="#msdn-sec-overview" data-scroll-to="msdn-sec-overview">Overview</a>` : "",
        hasMembers ? `<a href="#msdn-sec-members" data-scroll-to="msdn-sec-members">Members</a>` : "",
        hasMembers ? `<a href="#msdn-sec-reference" data-scroll-to="msdn-sec-reference">Detailed Reference</a>` : "",
        hasRemarks ? `<a href="#msdn-sec-remarks" data-scroll-to="msdn-sec-remarks">Remarks</a>` : "",
        hasExamples ? `<a href="#msdn-sec-examples" data-scroll-to="msdn-sec-examples">Examples</a>` : "",
        hasSeeAlso ? `<a href="#msdn-sec-seealso" data-scroll-to="msdn-sec-seealso">See Also</a>` : ""
      ].filter(Boolean).join("");

      msdnRoot.innerHTML = `
        <div class="msdn-crumb" aria-label="Breadcrumb">
          <button type="button" data-nav-index="1">Library</button>
          <span class="sep">/</span>
          <button type="button" data-nav-ns="${mod.ns}">${escapeHtml(ns ? ns.label : "std/" + mod.ns)}</button>
          <span class="sep">/</span>
          <span class="cur">${escapeHtml(mod.file)}</span>
        </div>

        <h2 class="msdn-title"><code>${escapeHtml(mod.path)}</code></h2>
        <p class="msdn-lead">${renderInlineCode(mod.summary)}</p>

        <div class="msdn-meta-grid">
          <div class="msdn-meta-cell">
            <span class="msdn-meta-k">Namespace</span>
            <span class="msdn-meta-v">
              <button type="button" class="msdn-link-btn" style="font-size:12px;" data-nav-ns="${mod.ns}">
                ${escapeHtml(ns ? ns.label : "std/" + mod.ns)}
              </button>
            </span>
          </div>
          <div class="msdn-meta-cell">
            <span class="msdn-meta-k">Memory</span>
            <span class="msdn-meta-v">${escapeHtml(mod.memory)}</span>
          </div>
          <div class="msdn-meta-cell">
            <span class="msdn-meta-k">Thread Safety</span>
            <span class="msdn-meta-v">${escapeHtml(mod.threadSafety)}</span>
          </div>
          <div class="msdn-meta-cell">
            <span class="msdn-meta-k">Target</span>
            <span class="msdn-meta-v">${escapeHtml(mod.target)}</span>
          </div>
        </div>

        <div class="msdn-import-box">
          <code class="msdn-import-code">${highlightChop(mod.importLine)}</code>
          <button
            type="button"
            class="icon-btn"
            data-copy-import="${escapeHtml(mod.importLine)}"
          >Copy $import</button>
        </div>

        <div class="msdn-toc" aria-label="In this article">
          <span class="msdn-toc-label">In this article</span>
          ${tocItems}
        </div>

        ${hasOverview ? `
        <section id="msdn-sec-overview" class="msdn-section">
          <h3 class="msdn-h3">Overview</h3>
          ${overviewHtml}
        </section>` : ""}

        ${hasMembers ? `
        <section id="msdn-sec-members" class="msdn-section">
          <h3 class="msdn-h3">Members</h3>
          <div class="msdn-table-wrap">
            <table class="msdn-table">
              <thead>
                <tr>
                  <th style="width:28%;">Member</th>
                  <th style="width:15%;">Kind</th>
                  <th>Description</th>
                </tr>
              </thead>
              <tbody>${summaryRowsHtml}</tbody>
            </table>
          </div>
        </section>

        <section id="msdn-sec-reference" class="msdn-section">
          <h3 class="msdn-h3">Detailed Member Reference</h3>
          <div class="msdn-member-list">${memberCardsHtml}</div>
        </section>` : ""}

        ${hasRemarks ? `
        <section id="msdn-sec-remarks" class="msdn-section">
          <h3 class="msdn-h3">Remarks</h3>
          <div class="msdn-callouts">${remarksHtml}</div>
        </section>` : ""}

        ${hasExamples ? `
        <section id="msdn-sec-examples" class="msdn-section">
          <h3 class="msdn-h3">Examples</h3>
          <div class="msdn-examples">${examplesHtml}</div>
        </section>` : ""}

        ${hasSeeAlso ? `
        <section id="msdn-sec-seealso" class="msdn-section">
          <h3 class="msdn-h3">See Also</h3>
          <div class="msdn-see-also">${seeAlsoHtml}</div>
        </section>` : ""}
      `;
    }

    function renderMsdn(animate) {
      if (libMode === "module") {
        renderModuleView(activeModId);
      } else if (libMode === "namespace") {
        renderNamespaceView(activeNsId);
      } else {
        renderIndexView();
      }
      wireContainerInteractions(msdnRoot);
      if (animate) animateSwap(msdnRoot);
    }

    function setPanel(panelName, animate, hashStr) {
      if (!validPanels.has(panelName)) return;
      activePanel = panelName;
      docPanels.forEach((p) => {
        const isAct = p.dataset.docsPanel === panelName;
        p.classList.toggle("is-active", isAct);
        if (isAct && animate) animateSwap(p);
      });
      renderTree();
      if (hashStr && history.replaceState) {
        history.replaceState(null, "", hashStr);
      }
    }

    if (filterInput) {
      filterInput.addEventListener("input", () => {
        filterQuery = filterInput.value || "";
        renderTree();
      });
    }

    document.querySelectorAll("[data-open-docs]").forEach((link) => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        const rawTarget = link.dataset.openDocs;
        if (rawTarget === "library" || rawTarget === "api" || rawTarget === "stdlib") {
          navigateLibrary("index", null, true, true);
          return;
        }
        if (rawTarget === "language" || rawTarget === "toolchain") {
          navigateGuide(rawTarget, null, true, true);
          return;
        }
        if (rawTarget === "architecture") {
          navigateGuide("toolchain", "pipeline", true, true);
          return;
        }
        openGroups["getting-started"] = true;
        setPanel("getting-started", true, "#getting-started");
        window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
      });
    });

    window.addEventListener("hashchange", () => {
      applyUrlState();
      if (activePanel === "guide") renderGuide(false);
      if (activePanel === "library") renderMsdn(false);
      setPanel(activePanel, true);
    });

    applyUrlState();
    renderGuide(false);
    renderMsdn(false);
    setPanel(activePanel, false);
  }

  /* ---------- Gentle Metric Count-Up ---------- */
  function animateCount(el) {
    const target = Number(el.dataset.countTo);
    const decimals = Number(el.dataset.decimals || 0);
    if (!Number.isFinite(target) || prefersReducedMotion()) return;
    const duration = 640;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 4);
      el.textContent = (target * eased).toFixed(decimals);
      if (t < 1) {
        requestAnimationFrame(tick);
      } else {
        el.textContent = target.toFixed(decimals);
      }
    };
    requestAnimationFrame(tick);
  }

  /* ---------- Shared WebAssembly Loader & Extra Examples ---------- */
  const EXTRA_WASM_EXAMPLES = [
    {
      id: "send-safety",
      group: "Memory & Effects",
      milestone: "M28",
      title: "Compile-Time Send Check",
      summary:
        "Chop statically rejects capturing a thread-local `heap` cell across a `thread.scope` boundary before execution begins.",
      source_path: "milestones/28/send_error.ch",
      main_file: "main.ch",
      files: [
        {
          name: "main.ch",
          content: `thread := $import std/sync/thread.ch

// Thread-local mutable heap cell — not Send
total := heap(0)

thread.scope(s => {
    s.spawn(() => {
        total <- total + 10
    })
})
`
        }
      ],
      highlights: [
        "The specializer checks `Send` safety statically — running live right here inside WebAssembly.",
        "Edit the code (for example, delete the `thread.scope` block and `stdout total + 10`) then press `Ctrl+Enter` to watch it compile and run."
      ]
    }
  ];

  const FALLBACK_WASM_GROUPS = ["Memory & Effects", "Fundamentals"];
  const FALLBACK_WASM_EXAMPLES = [
    {
      id: "scope-defer",
      group: "Memory & Effects",
      milestone: "M15",
      title: "Scope Guards & defer",
      summary:
        "Schedule arbitrary scope-exit cleanup using `std/core/scope.ch`'s 3-line library `defer` — no special syntax required.",
      source_path: "milestones/15/defer.ch",
      main_file: "main.ch",
      files: [
        {
          name: "main.ch",
          content: `scope := $import std/core/scope.ch

factory := (arg: i32) => {
    ~ :+ () => stdout arg
}

run := () => {
    _first := scope.defer { stdout "defer-1" }
    obj := factory(10)
    _second := scope.defer { stdout "defer-2" }
    stdout "body"
    return 42
}

stdout run()
`
        }
      ],
      highlights: [
        "`defer(code: Body) :+ { ~ :+ () => code }` leverages Chop's `Body` parameter and deterministic `~` destructors.",
        "Serve over HTTP to enable live WebAssembly execution."
      ]
    },
    ...EXTRA_WASM_EXAMPLES
  ];

  let wasmBundlePromise = null;
  function loadChopWasmBundle() {
    if (wasmBundlePromise) return wasmBundlePromise;
    wasmBundlePromise = (async () => {
      try {
        let mod;
        if (typeof window.__CHOP_EMBEDDED_WASM__ === "function") {
          mod = await window.__CHOP_EMBEDDED_WASM__();
        } else {
          mod = await import("./wasm/chop_wasm.js");
          await mod.default();
        }
        const payload = JSON.parse(mod.chop_examples_json());
        return {
          mod,
          groups: payload.groups || [],
          examples: (payload.examples || []).concat(EXTRA_WASM_EXAMPLES)
        };
      } catch (_) {
        return {
          mod: null,
          groups: FALLBACK_WASM_GROUPS,
          examples: FALLBACK_WASM_EXAMPLES
        };
      }
    })();
    return wasmBundlePromise;
  }

  function runWasmProgram(wasmMod, mainSrc, extrasObj) {
    if (!wasmMod) {
      return {
        kind: "loading",
        badge: "WASM offline",
        body: "Serve this site over HTTP to execute Chop live in WebAssembly.",
        isEmpty: true
      };
    }
    try {
      const raw = wasmMod.chop_run_json(mainSrc, JSON.stringify(extrasObj || {}));
      const res = JSON.parse(raw);
      const ms = Number.isFinite(res.elapsed_ms)
        ? res.elapsed_ms < 10
          ? res.elapsed_ms.toFixed(2)
          : res.elapsed_ms.toFixed(1)
        : "0.0";

      if (res.ok) {
        const combined = [res.stdout, res.stderr].filter(Boolean).join("\n");
        if (combined.length > 0) {
          return { kind: "ok", badge: `OK · ${ms} ms`, body: combined, isEmpty: false };
        }
        return {
          kind: "ok",
          badge: `OK · ${ms} ms`,
          body: "(program completed with no stdout)",
          isEmpty: true
        };
      }

      const parts = [];
      if (res.stdout) parts.push(res.stdout.trimEnd());
      if (res.stderr) parts.push(res.stderr.trimEnd());
      if (res.error) parts.push(res.error);
      const msg = parts.join("\n") || `Exited with status ${res.exit_code}`;
      const tag = res.error ? `ERROR · ${ms} ms` : `EXIT ${res.exit_code} · ${ms} ms`;
      return { kind: "err", badge: tag, body: msg, isEmpty: false };
    } catch (err) {
      return {
        kind: "err",
        badge: "WASM ERROR",
        body: String(err && err.message ? err.message : err),
        isEmpty: false
      };
    }
  }

  /* ---------- Modern White-Canvas Architectural Hero Animation (index.html) ---------- */
  function initHeroAmbient() {
    const canvas = document.getElementById("hero-ambient");
    const heroEl = document.querySelector(".hero");
    if (!canvas || !heroEl) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const STEP = 48;
    const DIRS = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ];

    let w = 0;
    let h = 0;
    let cols = 0;
    let rows = 0;
    let offsetX = 0;
    let offsetY = 0;
    let running = true;
    let rafId = null;
    let pointer = { x: -9999, y: -9999, active: false };

    const pulses = [];
    const rings = [];

    function spawnPulse(gx, gy, accent) {
      const dir = DIRS[Math.floor(Math.random() * DIRS.length)];
      const isAccent = accent !== undefined ? accent : Math.random() < 0.42;
      pulses.push({
        gx: gx !== undefined ? gx : Math.floor(Math.random() * Math.max(1, cols)),
        gy: gy !== undefined ? gy : Math.floor(Math.random() * Math.max(1, Math.min(rows, 11))),
        dx: dir[0],
        dy: dir[1],
        progress: Math.random(),
        speed: 0.011 + Math.random() * 0.014,
        trail: [],
        maxTrail: 9 + Math.floor(Math.random() * 9),
        accent: isAccent,
        life: 0,
        maxLife: 240 + Math.floor(Math.random() * 240)
      });
    }

    function resize() {
      const rect = heroEl.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(1, rect.width);
      h = Math.max(1, rect.height);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(w / STEP) + 1;
      rows = Math.ceil(h / STEP) + 1;
      offsetX = ((w % STEP) / 2) | 0;
      offsetY = 20;

      if (!pulses.length) {
        const count = Math.min(15, Math.max(8, Math.floor(w / 100)));
        for (let i = 0; i < count; i++) spawnPulse();
      }
    }

    function gridToPx(gx, gy) {
      return [offsetX + gx * STEP, offsetY + gy * STEP];
    }

    function drawFrame(stepSim) {
      ctx.clearRect(0, 0, w, h);

      // 1. Subtle architectural lattice hairlines + intersection dots
      ctx.strokeStyle = "rgba(15, 17, 21, 0.028)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let c = 0; c <= cols; c++) {
        const x = offsetX + c * STEP + 0.5;
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h * 0.78);
      }
      for (let r = 0; r <= Math.min(rows, 14); r++) {
        const y = offsetY + r * STEP + 0.5;
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();

      // Subtle crisp grid intersection marks
      for (let c = 0; c <= cols; c++) {
        const x = offsetX + c * STEP;
        for (let r = 0; r <= Math.min(rows, 14); r++) {
          const y = offsetY + r * STEP;
          let alpha = 0.085;
          let size = 1.6;
          if (pointer.active) {
            const dist = Math.hypot(x - pointer.x, y - pointer.y);
            if (dist < 140) {
              const boost = 1 - dist / 140;
              alpha += boost * 0.24;
              size += boost * 1.4;
              ctx.fillStyle = `rgba(212, 74, 38, ${(alpha * 0.85).toFixed(3)})`;
              ctx.fillRect(x - size / 2, y - size / 2, size, size);
              continue;
            }
          }
          ctx.fillStyle = `rgba(15, 17, 21, ${alpha.toFixed(3)})`;
          ctx.fillRect(x - size / 2, y - size / 2, size, size);
        }
      }

      // 2. Expanding sharp 90-degree signal rings at turn nodes
      for (let i = rings.length - 1; i >= 0; i--) {
        const rg = rings[i];
        if (stepSim) {
          rg.r += 0.55;
          rg.alpha *= 0.955;
        }
        if (rg.alpha < 0.012 || rg.r > 28) {
          rings.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = rg.accent
          ? `rgba(212, 74, 38, ${rg.alpha.toFixed(3)})`
          : `rgba(15, 17, 21, ${(rg.alpha * 0.65).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.strokeRect(rg.x - rg.r, rg.y - rg.r, rg.r * 2, rg.r * 2);
      }

      // 3. Living AST / data-flow pulses gliding along 90-degree edges
      for (let i = pulses.length - 1; i >= 0; i--) {
        const p = pulses[i];
        if (stepSim) {
          p.life++;
          p.progress += p.speed;

          const curX = offsetX + (p.gx + p.dx * p.progress) * STEP;
          const curY = offsetY + (p.gy + p.dy * p.progress) * STEP;
          p.trail.push([curX, curY]);
          if (p.trail.length > p.maxTrail) p.trail.shift();

          if (p.progress >= 1) {
            p.gx += p.dx;
            p.gy += p.dy;
            p.progress = 0;

            // Keep pulses within hero upper architectural canvas
            const outOfBounds = p.gx < 0 || p.gx > cols || p.gy < 0 || p.gy > Math.min(rows - 1, 12);
            if (outOfBounds || p.life > p.maxLife) {
              pulses.splice(i, 1);
              spawnPulse();
              continue;
            }

            // Crisp 90-degree turn at intersections
            if (Math.random() < 0.42) {
              const turnDirs = p.dx !== 0 ? [[0, 1], [0, -1]] : [[1, 0], [-1, 0]];
              const next = turnDirs[Math.floor(Math.random() * turnDirs.length)];
              p.dx = next[0];
              p.dy = next[1];
              if (rings.length < 18) {
                const [nx, ny] = gridToPx(p.gx, p.gy);
                rings.push({ x: nx, y: ny, r: 3, alpha: p.accent ? 0.34 : 0.16, accent: p.accent });
              }
            }
          }
        }

        if (p.trail.length >= 2) {
          const fadeIn = Math.min(1, p.life / 24);
          const fadeOut = Math.min(1, (p.maxLife - p.life) / 36);
          const master = Math.max(0, Math.min(fadeIn, fadeOut));

          for (let j = 1; j < p.trail.length; j++) {
            const t = j / p.trail.length;
            const a = t * t * master * (p.accent ? 0.48 : 0.22);
            ctx.strokeStyle = p.accent
              ? `rgba(212, 74, 38, ${a.toFixed(3)})`
              : `rgba(15, 17, 21, ${a.toFixed(3)})`;
            ctx.lineWidth = p.accent ? 1.5 : 1.15;
            ctx.beginPath();
            ctx.moveTo(p.trail[j - 1][0], p.trail[j - 1][1]);
            ctx.lineTo(p.trail[j][0], p.trail[j][1]);
            ctx.stroke();
          }

          const head = p.trail[p.trail.length - 1];
          const ha = master * (p.accent ? 0.85 : 0.45);
          ctx.fillStyle = p.accent
            ? `rgba(212, 74, 38, ${ha.toFixed(3)})`
            : `rgba(15, 17, 21, ${ha.toFixed(3)})`;
          ctx.fillRect(head[0] - 2, head[1] - 2, 4, 4);
        }
      }
    }

    function loop() {
      if (!running || document.hidden) {
        rafId = null;
        return;
      }
      drawFrame(true);
      rafId = requestAnimationFrame(loop);
    }

    resize();
    if (prefersReducedMotion()) {
      // Seed clean static architectural trails once
      for (let step = 0; step < 30; step++) drawFrame(true);
      drawFrame(false);
      return;
    }

    let resizeTimer = null;
    window.addEventListener(
      "resize",
      () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(resize, 120);
      },
      { passive: true }
    );

    heroEl.addEventListener(
      "mousemove",
      (e) => {
        const rect = heroEl.getBoundingClientRect();
        pointer.x = e.clientX - rect.left;
        pointer.y = e.clientY - rect.top;
        pointer.active = true;
      },
      { passive: true }
    );

    heroEl.addEventListener("mouseleave", () => {
      pointer.active = false;
    });

    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (entries) => {
          const vis = entries.some((e) => e.isIntersecting);
          running = vis;
          if (running && !rafId) loop();
        },
        { threshold: 0.02 }
      );
      io.observe(heroEl);
    }

    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && running && !rafId) loop();
    });

    loop();
  }

  /* ---------- Carousel 1 (Hero): 15s Concurrent Swarm Walkthrough (index.html) ---------- */
  function initHeroSwarmCarousel() {
    const box = document.getElementById("hero-swarm-carousel");
    const dotsEl = document.getElementById("swarm-dots");
    const prevBtn = document.getElementById("swarm-prev");
    const nextBtn = document.getElementById("swarm-next");
    const toggleBtn = document.getElementById("hero-swarm-toggle");
    const kickerEl = document.getElementById("swarm-kicker");
    const fileEl = document.getElementById("swarm-file");
    const titleEl = document.getElementById("swarm-title");
    const descEl = document.getElementById("swarm-desc");
    const revEl = document.getElementById("hero-swarm-rev");
    const codeMetaEl = document.getElementById("hero-swarm-code-meta");
    const codeEl = document.getElementById("hero-swarm-code");
    const traceTitleEl = document.getElementById("hero-swarm-trace-title");
    const traceMsEl = document.getElementById("hero-swarm-trace-ms");
    const traceEl = document.getElementById("hero-swarm-trace");
    if (!box || !dotsEl || !codeEl || !traceEl) return;

    const SWARM_AUTO_MS = 5200;
    const HERO_SWARM_STEPS = [
      {
        kicker: "01 / CLAIM · SWARM WALKTHROUGH",
        file: "router.ch · 2 concurrent agents",
        headline: "Two agents edit the same file concurrently.",
        desc:
          "<code>worker-a</code> claims <code>[#12]</code> and <code>worker-b</code> claims <code>[#19]</code> in <code>router.ch</code> via private copy-on-write RAM overlays &mdash; zero disk locks.",
        revBadge: "trunk rev 4 · 2 claims",
        revCls: "",
        codeMeta: "disjoint [#12] & [#19]",
        traceTitle: "MCP Swarm Daemon · --listen",
        traceMs: "4.0 ms",
        blocks: [
          {
            id: "[#12] handle_health",
            owner: "claimed · worker-a",
            ownerCls: "",
            cls: "is-claim-a",
            code: `handle_health :+ req => {\n    json.obj({ status :+ "ok" })\n}`
          },
          {
            id: "[#19] handle_metrics",
            owner: "claimed · worker-b",
            ownerCls: "is-accent",
            cls: "is-claim-b",
            code: `handle_metrics :+ jobs => {\n    jobs.count()\n}`
          }
        ],
        traces: [
          {
            label: "worker-a & worker-b → chop_claim (parallel)",
            meta: "advisory AST leases",
            cls: "",
            body: `worker-a: chop_claim(file: "router.ch", target: "#12")\nworker-b: chop_claim(file: "router.ch", target: "#19")`
          },
          {
            label: "Shared In-Memory Trunk (rev 4)",
            meta: "200 OK · disjoint",
            cls: "is-ok",
            body: `CLAIMED router.ch#12 -> worker-a (ttl 300s)\nCLAIMED router.ch#19 -> worker-b (ttl 300s)\nCoW overlays branched from trunk_rev=4`
          }
        ]
      },
      {
        kicker: "02 / GUARDRAIL · SPECIALIZER GATE",
        file: "router.ch#19 · worker-b overlay",
        headline: "Thread-safety data race caught before reaching Shared Trunk.",
        desc:
          "<code>worker-b</code> patches <code>[#19]</code> to capture thread-local <code>heap(0)</code> across threads. <code>LlmReporter</code> rejects it with <code>E0503</code> &amp; <code>enclosing: [#19]</code>.",
        revBadge: "E0503 · trunk rev 4 safe",
        revCls: "is-err",
        codeMeta: "worker-b CoW overlay",
        traceTitle: "Specializer Gate · LlmReporter",
        traceMs: "14 ms",
        blocks: [
          {
            id: "[#12] handle_health",
            owner: "worker-a patching…",
            ownerCls: "",
            cls: "is-claim-a",
            code: `handle_health :+ req => {\n    json.obj({ status :+ "ok", rev :+ 5 })\n}`
          },
          {
            id: "[#19] handle_metrics",
            owner: "E0503 Send · worker-b",
            ownerCls: "is-err",
            cls: "is-err",
            code: `handle_metrics :+ jobs => {\n    hits := heap(0)  // thread-local\n    t := thread.spawn(() => hits + 1)\n    t.join()\n}`
          }
        ],
        traces: [
          {
            label: "worker-b → chop_patch (router.ch#19)",
            meta: "in-memory check",
            cls: "",
            body: `chop_patch(file: "router.ch", target: "#19", op: "replace", ...)`
          },
          {
            label: "LlmReporter + LIVE_TYPE_CONTEXT",
            meta: "E0503 ownership",
            cls: "is-err",
            body: `[1/1] E0503 error (ownership) router.ch:21:23-21:35\nmessage: cannot send closure capturing mutable heap cell 'hits'\nfix: use AtomicI64, Mutex, RwLock, or channel from std/sync/\n---\nLIVE_TYPE_CONTEXT:\n  diag[1] enclosing: [#19] handle_metrics`
          }
        ]
      },
      {
        kicker: "03 / FIX · SURGICAL [#id] PATCH",
        file: "router.ch#19 · 1-turn repair",
        headline: "Guided by E0503, worker-b fixes only [#19].",
        desc:
          "<code>worker-b</code> swaps <code>heap(0)</code> to <code>atomic.AtomicI64(0)</code> in one patch, while <code>worker-a</code> already fast-forward merged <code>[#12]</code> to <code>rev 5</code> in <code>3.0 ms</code>.",
        revBadge: "trunk rev 5 · overlay clean",
        revCls: "",
        codeMeta: "worker-b overlay passes",
        traceTitle: "worker-b → chop_patch (#19)",
        traceMs: "13 ms",
        blocks: [
          {
            id: "[#12] handle_health",
            owner: "merged · rev 5 (3.0 ms)",
            ownerCls: "is-ok",
            cls: "is-merged",
            code: `handle_health :+ req => {\n    json.obj({ status :+ "ok", rev :+ 5 })\n}`
          },
          {
            id: "[#19] handle_metrics",
            owner: "verified clean · worker-b",
            ownerCls: "is-accent",
            cls: "is-claim-b",
            code: `handle_metrics :+ jobs => {\n    hits := atomic.AtomicI64(0)\n    hits.fetch_add(jobs.count())\n    hits.load()\n}`
          }
        ],
        traces: [
          {
            label: "worker-b → surgical 1-node patch",
            meta: "AST [#19] only",
            cls: "",
            body: `chop_patch(file: "router.ch", target: "#19", op: "replace",\n  code: "handle_metrics :+ jobs => { hits := atomic.AtomicI64(0) ... }")`
          },
          {
            label: "Specializer Check",
            meta: "0 errors · .chs cached",
            cls: "is-ok",
            body: `CHECK_OK overlay_rev=5 (base_rev=4, 1 peer merge pending)\n0 ownership errors · 0 thread-safety violations`
          }
        ]
      },
      {
        kicker: "04 / REBASE · CONFLICT-FREE MERGE",
        file: "router.ch · rev 4 → 5 → 6",
        headline: "Disjoint AST edits auto-rebase with zero conflicts.",
        desc:
          "<code>worker-b</code> calls <code>chop_merge</code>. The daemon replays <code>[#19]</code> onto <code>rev 5</code>, verifies types &amp; <code>Send</code> across the graph, and commits <code>rev 6</code>.",
        revBadge: "trunk rev 6 · 0 conflicts",
        revCls: "is-ok",
        codeMeta: "both edits live on rev 6",
        traceTitle: "worker-b → chop_merge (auto-rebase)",
        traceMs: "85 ms",
        blocks: [
          {
            id: "[#12] handle_health",
            owner: "rev 5 · worker-a",
            ownerCls: "is-ok",
            cls: "is-merged",
            code: `handle_health :+ req => {\n    json.obj({ status :+ "ok", rev :+ 5 })\n}`
          },
          {
            id: "[#19] handle_metrics",
            owner: "rebased · rev 6 · worker-b",
            ownerCls: "is-ok",
            cls: "is-merged",
            code: `handle_metrics :+ jobs => {\n    hits := atomic.AtomicI64(0)\n    hits.fetch_add(jobs.count())\n    hits.load()\n}`
          }
        ],
        traces: [
          {
            label: "worker-b → chop_merge",
            meta: "same-file AST rebase",
            cls: "",
            body: `chop_merge(message: "Add atomic metrics counter (#19)")`
          },
          {
            label: "Shared In-Memory Trunk Committed",
            meta: "rev 4 → 5 → 6",
            cls: "is-ok",
            body: `MERGED trunk_rev=6 (auto_rebased=1 AST node, conflicts=0)\nSYNC_DELTA: [rev 5] worker-a updated router.ch#12\nClaims released · Ready for chop_flush(format: "chop")`
          }
        ]
      }
    ];

    let stepIdx = 0;
    let autoEnabled = !prefersReducedMotion();
    let timer = null;

    function clearTimer() {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    }

    function scheduleAuto() {
      clearTimer();
      if (!autoEnabled) return;
      timer = setTimeout(() => {
        if (!autoEnabled) return;
        renderStep(stepIdx + 1, true);
      }, SWARM_AUTO_MS);
    }

    function renderDots() {
      dotsEl.innerHTML = HERO_SWARM_STEPS.map((s, idx) => {
        const active = idx === stepIdx;
        const modeCls = active ? (autoEnabled ? "is-auto" : "is-paused") : "";
        return `
          <button
            type="button"
            role="tab"
            class="hc-dot ${active ? "is-active" : ""} ${modeCls}"
            style="--hc-interval:${SWARM_AUTO_MS}ms"
            data-swarm-dot="${idx}"
            aria-selected="${active}"
            aria-label="${escapeHtml(s.kicker + " — " + s.headline)}"
            title="${escapeHtml(s.headline)}"
          ><span class="hc-dot-fill"></span></button>
        `;
      }).join("");

      dotsEl.querySelectorAll("[data-swarm-dot]").forEach((btn) => {
        btn.addEventListener("click", () => {
          autoEnabled = false;
          renderStep(Number(btn.dataset.swarmDot), true);
        });
      });
    }

    function renderStep(idx, animate) {
      stepIdx = (idx + HERO_SWARM_STEPS.length) % HERO_SWARM_STEPS.length;
      const st = HERO_SWARM_STEPS[stepIdx];

      if (kickerEl) kickerEl.textContent = st.kicker;
      if (fileEl) fileEl.textContent = st.file;
      if (titleEl) titleEl.textContent = st.headline;
      if (descEl) descEl.innerHTML = st.desc;
      if (revEl) {
        revEl.textContent = st.revBadge;
        revEl.className = "swarm-rev-badge" + (st.revCls ? " " + st.revCls : "");
      }
      if (codeMetaEl) codeMetaEl.textContent = st.codeMeta;
      if (traceTitleEl) traceTitleEl.textContent = st.traceTitle;
      if (traceMsEl) traceMsEl.textContent = st.traceMs;

      if (toggleBtn) {
        toggleBtn.textContent = autoEnabled ? "Pause" : "Play";
        toggleBtn.setAttribute("aria-label", autoEnabled ? "Pause walkthrough" : "Play walkthrough");
      }

      codeEl.innerHTML = st.blocks
        .map(
          (b) => `
          <div class="swarm-ast-block ${b.cls}">
            <div class="swarm-ast-tag-row">
              <span class="swarm-node-id">${escapeHtml(b.id)}</span>
              <span class="swarm-node-owner ${b.ownerCls}">${escapeHtml(b.owner)}</span>
            </div>
            <pre class="swarm-ast-pre"><code>${highlightChop(b.code)}</code></pre>
          </div>
        `
        )
        .join("");

      traceEl.innerHTML = st.traces
        .map(
          (t) => `
          <div class="swarm-trace-block">
            <div class="swarm-trace-label ${t.cls}">
              <span>${escapeHtml(t.label)}</span>
              <span>${escapeHtml(t.meta)}</span>
            </div>
            <pre class="swarm-trace-pre ${t.cls}"><code>${escapeHtml(t.body)}</code></pre>
          </div>
        `
        )
        .join("");

      renderDots();
      if (animate) {
        animateSwap(box.querySelector(".hc-ad-copy"));
        animateSwap(revEl);
        animateSwap(codeEl);
        animateSwap(traceEl);
      }
      scheduleAuto();
    }

    if (prevBtn) {
      prevBtn.addEventListener("click", () => {
        autoEnabled = false;
        renderStep(stepIdx - 1, true);
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        autoEnabled = false;
        renderStep(stepIdx + 1, true);
      });
    }
    if (toggleBtn) {
      toggleBtn.addEventListener("click", () => {
        autoEnabled = !autoEnabled;
        renderStep(stepIdx, false);
      });
    }

    renderStep(0, false);
  }

  /* ---------- Carousel 2: Live WebAssembly Compiler (index.html & index_prev.html) ---------- */
  function initHeroCarousel() {
    const dotsEl = document.getElementById("hc-dots");
    const prevBtn = document.getElementById("hc-prev");
    const nextBtn = document.getElementById("hc-next");
    const kickerEl = document.getElementById("hc-kicker");
    const fileEl = document.getElementById("hc-file");
    const titleEl = document.getElementById("hc-title");
    const descEl = document.getElementById("hc-desc");
    const resetBtn = document.getElementById("hc-reset-btn");
    const runBtn = document.getElementById("hc-run-btn");
    const gutterEl = document.getElementById("hc-gutter");
    const highlightEl = document.getElementById("hc-highlight");
    const textareaEl = document.getElementById("hc-textarea");
    const statusEl = document.getElementById("hc-status");
    const outBodyEl = document.getElementById("hc-out-body");
    const fullLinkEl = document.getElementById("hc-full-link");
    const carouselBox =
      document.getElementById("wasm-carousel") || document.querySelector(".hero-carousel");
    if (!dotsEl || !textareaEl || !runBtn) return;

    const AUTO_MS = 7500;
    const CURATED_SLIDES = [
      {
        id: "scope-defer",
        kicker: "01 / ZERO-GC RAII",
        headline: "Deterministic cleanup without a garbage collector.",
        ad: "Schedule LIFO resource drops in three lines of pure Chop — zero runtime pauses, zero hidden allocations."
      },
      {
        id: "send-safety",
        kicker: "02 / COMPILE-TIME THREAD SAFETY",
        headline: "Data races rejected before a line executes.",
        ad: "Try capturing a thread-local `heap` cell across `thread.scope` — the specializer rejects it live right here in WebAssembly."
      },
      {
        id: "async-tasks",
        kicker: "03 / STRUCTURED ASYNC",
        headline: "Cooperative concurrency with automatic cancellation.",
        ad: "Compose `async`/`await`, `tasks.scope`, and custom awaitables on an event-driven runtime with virtual timers."
      },
      {
        id: "reflection-jsonify",
        kicker: "04 / COMPILE-TIME REFLECTION",
        headline: "Metaprogramming without macros or boilerplate.",
        ad: "Inspect any object’s fields, names, and types via `$obj.members` to build generic serializers and C-ABI layouts."
      },
      {
        id: "generics-box",
        kicker: "05 / GENERICS & INTERFACES",
        headline: "Owning containers with statically checked borrows.",
        ad: "Store heterogeneous objects behind structural `Box<T>` interfaces with deterministic drops and zero tracing GC."
      }
    ];

    const isMac = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || "");
    const kbdEl = runBtn.querySelector(".pg-kbd");
    if (kbdEl) kbdEl.textContent = isMac ? "⌘+Enter" : "Ctrl+Enter";

    let wasmMod = null;
    let slides = [];
    let slideIdx = 0;
    let currentBuf = textareaEl.value || "";
    let userEditedBeforeWasm = false;
    let autoEnabled = !prefersReducedMotion();
    let autoTimer = null;

    function stopAuto() {
      autoEnabled = false;
      if (autoTimer) {
        clearTimeout(autoTimer);
        autoTimer = null;
      }
      renderDots();
    }

    function scheduleAuto() {
      if (autoTimer) {
        clearTimeout(autoTimer);
        autoTimer = null;
      }
      if (!autoEnabled || slides.length < 2) return;
      autoTimer = setTimeout(() => {
        if (!autoEnabled) return;
        selectSlide(slideIdx + 1, true, false);
      }, AUTO_MS);
    }

    function syncScroll() {
      highlightEl.scrollTop = textareaEl.scrollTop;
      highlightEl.scrollLeft = textareaEl.scrollLeft;
      gutterEl.scrollTop = textareaEl.scrollTop;
    }

    function syncVisuals(val) {
      highlightEl.innerHTML = highlightChop(val + "\n");
      const lines = Math.max(1, val.split("\n").length);
      let nums = "";
      for (let i = 1; i <= lines; i++) nums += i + "\n";
      gutterEl.textContent = nums;
      syncScroll();
    }

    function renderOutput(res, animate) {
      statusEl.className =
        res.kind === "ok"
          ? "pg-status"
          : res.kind === "err"
          ? "pg-status is-err"
          : "pg-status is-loading";
      statusEl.textContent = res.badge;
      outBodyEl.className =
        "pg-out-body" +
        (res.kind === "err" ? " is-err" : "") +
        (res.isEmpty ? " is-empty" : "");
      outBodyEl.textContent = res.body;
      if (animate) animateSwap(outBodyEl);
    }

    function runSlide(animate) {
      if (!wasmMod) return;
      const s = slides[slideIdx];
      if (!s) return;
      const extras = Object.create(null);
      s.example.files.forEach((f) => {
        if (f.name !== s.example.main_file) extras[f.name] = f.content;
      });
      renderOutput(runWasmProgram(wasmMod, currentBuf, extras), animate);
    }

    function renderDots() {
      dotsEl.innerHTML = slides
        .map((s, idx) => {
          const active = idx === slideIdx;
          const modeCls = active ? (autoEnabled ? "is-auto" : "is-paused") : "";
          return `
            <button
              type="button"
              role="tab"
              class="hc-dot ${active ? "is-active" : ""} ${modeCls}"
              style="--hc-interval:${AUTO_MS}ms"
              data-hc-idx="${idx}"
              aria-selected="${active}"
              aria-label="${escapeHtml(s.headline)}"
              title="${escapeHtml(s.headline)}"
            ><span class="hc-dot-fill"></span></button>
          `;
        })
        .join("");

      dotsEl.querySelectorAll("[data-hc-idx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          stopAuto();
          selectSlide(Number(btn.dataset.hcIdx), true, true);
        });
      });
    }

    function selectSlide(idx, animate, fromUser) {
      if (!slides.length) return;
      if (fromUser) autoEnabled = false;
      slideIdx = (idx + slides.length) % slides.length;
      const s = slides[slideIdx];
      const ex = s.example;
      const mainObj = ex.files.find((f) => f.name === ex.main_file) || ex.files[0];
      currentBuf = mainObj ? mainObj.content : "";

      kickerEl.textContent = s.kicker;
      fileEl.textContent = `${ex.milestone} · ${ex.source_path}`;
      titleEl.textContent = s.headline;
      descEl.innerHTML = renderInlineCode(s.ad);
      if (fullLinkEl) fullLinkEl.href = `./playground.html?ex=${encodeURIComponent(ex.id)}`;

      renderDots();
      textareaEl.value = currentBuf;
      textareaEl.scrollTop = 0;
      textareaEl.scrollLeft = 0;
      syncVisuals(currentBuf);
      runSlide(animate);

      if (animate && carouselBox) {
        animateSwap(carouselBox.querySelector(".hc-ad-copy"));
        animateSwap(highlightEl);
      }
      scheduleAuto();
    }

    // Pre-render the WASM editor synchronously at 0 ms before WASM resolves
    if (currentBuf) {
      syncVisuals(currentBuf);
    }

    textareaEl.addEventListener("focus", stopAuto);
    textareaEl.addEventListener("input", () => {
      stopAuto();
      userEditedBeforeWasm = true;
      currentBuf = textareaEl.value;
      syncVisuals(currentBuf);
    });
    textareaEl.addEventListener("scroll", syncScroll);
    textareaEl.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        stopAuto();
        runSlide(true);
        return;
      }
      if (e.key === "Tab") {
        e.preventDefault();
        stopAuto();
        const start = textareaEl.selectionStart;
        const end = textareaEl.selectionEnd;
        const val = textareaEl.value;
        const next = val.slice(0, start) + "    " + val.slice(end);
        textareaEl.value = next;
        textareaEl.selectionStart = textareaEl.selectionEnd = start + 4;
        currentBuf = next;
        syncVisuals(next);
      }
    });

    if (prevBtn) {
      prevBtn.addEventListener("click", () => {
        stopAuto();
        selectSlide(slideIdx - 1, true, true);
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        stopAuto();
        selectSlide(slideIdx + 1, true, true);
      });
    }
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        stopAuto();
        selectSlide(slideIdx, true, true);
      });
    }
    runBtn.addEventListener("click", () => {
      stopAuto();
      runSlide(true);
    });

    loadChopWasmBundle().then(({ mod, examples }) => {
      wasmMod = mod;
      slides = CURATED_SLIDES.map((c) => {
        const found = examples.find((e) => e.id === c.id);
        return found ? { ...c, example: found } : null;
      }).filter(Boolean);
      if (!slides.length && examples.length) {
        slides = examples.slice(0, 5).map((e, i) => ({
          id: e.id,
          kicker: `0${i + 1} / ${e.milestone}`,
          headline: e.title,
          ad: e.summary,
          example: e
        }));
      }
      runBtn.disabled = false;
      if (userEditedBeforeWasm) {
        renderDots();
        runSlide(false);
      } else {
        selectSlide(0, false, false);
      }
    });
  }

  /* ---------- Full Live WebAssembly Chop Playground (playground.html) ---------- */
  function initPlayground() {
    const filterEl = document.getElementById("pg-filter");
    const listEl = document.getElementById("pg-list");
    const titleEl = document.getElementById("pg-title");
    const sourceTagEl = document.getElementById("pg-source-tag");
    const summaryEl = document.getElementById("pg-summary");
    const resetBtn = document.getElementById("pg-reset-btn");
    const runBtn = document.getElementById("pg-run-btn");
    const fileTabsEl = document.getElementById("pg-file-tabs");
    const gutterEl = document.getElementById("pg-gutter");
    const highlightEl = document.getElementById("pg-highlight");
    const textareaEl = document.getElementById("pg-textarea");
    const statusEl = document.getElementById("pg-status");
    const wasmBadgeEl = document.getElementById("pg-wasm-badge");
    const outCopyBtn = document.getElementById("pg-out-copy");
    const outBodyEl = document.getElementById("pg-out-body");
    const highlightsEl = document.getElementById("pg-highlights");
    if (!listEl || !textareaEl || !runBtn) return;

    const isMac = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || "");
    const kbdEl = runBtn.querySelector(".pg-kbd");
    if (kbdEl) kbdEl.textContent = isMac ? "⌘+Enter" : "Ctrl+Enter";

    let wasmMod = null;
    let groups = [];
    let examples = [];
    let activeId = "scope-defer";
    let activeFile = "main.ch";
    let buffers = Object.create(null);
    let filterQuery = "";
    let lastOutputText = "";

    function getActiveExample() {
      return examples.find((e) => e.id === activeId) || examples[0] || null;
    }

    function syncScroll() {
      highlightEl.scrollTop = textareaEl.scrollTop;
      highlightEl.scrollLeft = textareaEl.scrollLeft;
      gutterEl.scrollTop = textareaEl.scrollTop;
    }

    function syncEditorVisuals(val) {
      highlightEl.innerHTML = highlightChop(val + "\n\n");
      const lineCount = Math.max(1, val.split("\n").length);
      let nums = "";
      for (let i = 1; i <= lineCount; i++) {
        nums += i + "\n";
      }
      gutterEl.textContent = nums + "\n";
      syncScroll();
    }

    function renderSidebar() {
      const q = filterQuery.trim().toLowerCase();
      let html = "";
      let shown = 0;

      groups.forEach((group) => {
        const items = examples.filter((ex) => {
          if (ex.group !== group) return false;
          if (!q) return true;
          return (
            ex.title.toLowerCase().includes(q) ||
            ex.milestone.toLowerCase().includes(q) ||
            ex.group.toLowerCase().includes(q) ||
            ex.summary.toLowerCase().includes(q)
          );
        });
        if (!items.length) return;
        html += `<div class="pg-group-label">${escapeHtml(group)}</div>`;
        items.forEach((ex) => {
          shown++;
          const active = ex.id === activeId;
          html += `
            <button
              type="button"
              role="option"
              class="pg-ex-btn ${active ? "is-active" : ""}"
              data-pg-id="${escapeHtml(ex.id)}"
              aria-selected="${active}"
            >
              <span class="pg-ex-title">${escapeHtml(ex.title)}</span>
              <span class="pg-ex-ms">${escapeHtml(ex.milestone)}</span>
            </button>
          `;
        });
      });

      if (!shown) {
        html = `<div class="pg-empty-filter">No examples matching &ldquo;${escapeHtml(filterQuery)}&rdquo;.</div>`;
      }

      listEl.innerHTML = html;
      listEl.querySelectorAll("[data-pg-id]").forEach((btn) => {
        btn.addEventListener("click", () => {
          selectExample(btn.dataset.pgId, true, true);
        });
      });
    }

    function renderFileTabs(ex) {
      fileTabsEl.innerHTML = ex.files
        .map((f) => {
          const active = f.name === activeFile;
          return `
            <button
              type="button"
              role="tab"
              class="pg-file-tab ${active ? "is-active" : ""}"
              data-pg-file="${escapeHtml(f.name)}"
              aria-selected="${active}"
            >${escapeHtml(f.name)}</button>
          `;
        })
        .join("");

      fileTabsEl.querySelectorAll("[data-pg-file]").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeFile = btn.dataset.pgFile;
          renderFileTabs(ex);
          const content = buffers[activeFile] ?? "";
          textareaEl.value = content;
          textareaEl.scrollTop = 0;
          textareaEl.scrollLeft = 0;
          syncEditorVisuals(content);
        });
      });
    }

    function renderHighlights(ex) {
      if (!ex.highlights || !ex.highlights.length) {
        highlightsEl.style.display = "none";
        return;
      }
      highlightsEl.style.display = "";
      highlightsEl.innerHTML = ex.highlights
        .map(
          (h) => `
          <div class="pg-hl-item">
            <span class="pg-hl-dot" aria-hidden="true">&mdash;</span>
            <span>${renderInlineCode(h)}</span>
          </div>
        `
        )
        .join("");
    }

    function runCurrent(animate) {
      const ex = getActiveExample();
      if (!ex) return;
      const mainSrc = buffers[ex.main_file] ?? "";
      const extras = Object.create(null);
      Object.keys(buffers).forEach((name) => {
        if (name !== ex.main_file) {
          extras[name] = buffers[name];
        }
      });

      const res = runWasmProgram(wasmMod, mainSrc, extras);
      statusEl.className =
        res.kind === "ok"
          ? "pg-status"
          : res.kind === "err"
          ? "pg-status is-err"
          : "pg-status is-loading";
      statusEl.textContent = res.badge;
      outBodyEl.className =
        "pg-out-body" +
        (res.kind === "err" ? " is-err" : "") +
        (res.isEmpty ? " is-empty" : "");
      outBodyEl.textContent = res.body;
      lastOutputText = res.isEmpty ? "" : res.body;
      if (animate) animateSwap(outBodyEl);
    }

    function selectExample(id, shouldRun, animate) {
      const found = examples.find((e) => e.id === id) || examples[0];
      if (!found) return;
      activeId = found.id;
      activeFile = found.main_file;
      buffers = Object.create(null);
      found.files.forEach((f) => {
        buffers[f.name] = f.content;
      });

      titleEl.textContent = found.title;
      sourceTagEl.textContent = `${found.milestone} · ${found.source_path}`;
      summaryEl.innerHTML = renderInlineCode(found.summary);

      renderSidebar();
      const activeBtn = listEl.querySelector(".pg-ex-btn.is-active");
      if (activeBtn && listEl.clientHeight > 0) {
        const top = activeBtn.offsetTop;
        const bot = top + activeBtn.offsetHeight;
        if (top < listEl.scrollTop + 12 || bot > listEl.scrollTop + listEl.clientHeight - 12) {
          listEl.scrollTop = Math.max(
            0,
            top - listEl.clientHeight / 2 + activeBtn.offsetHeight / 2
          );
        }
      }
      renderFileTabs(found);
      renderHighlights(found);

      const content = buffers[activeFile] ?? "";
      textareaEl.value = content;
      textareaEl.scrollTop = 0;
      textareaEl.scrollLeft = 0;
      syncEditorVisuals(content);

      if (shouldRun) {
        runCurrent(animate);
      }
    }

    textareaEl.addEventListener("input", () => {
      buffers[activeFile] = textareaEl.value;
      syncEditorVisuals(textareaEl.value);
    });

    textareaEl.addEventListener("scroll", syncScroll);
    gutterEl.addEventListener(
      "wheel",
      (e) => {
        if (Math.abs(e.deltaY) > 0) {
          textareaEl.scrollTop += e.deltaY;
          syncScroll();
          e.preventDefault();
        }
      },
      { passive: false }
    );

    textareaEl.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        runCurrent(true);
        return;
      }
      if (e.key === "Tab") {
        e.preventDefault();
        const start = textareaEl.selectionStart;
        const end = textareaEl.selectionEnd;
        const val = textareaEl.value;
        const next = val.slice(0, start) + "    " + val.slice(end);
        textareaEl.value = next;
        textareaEl.selectionStart = textareaEl.selectionEnd = start + 4;
        buffers[activeFile] = next;
        syncEditorVisuals(next);
      }
    });

    if (filterEl) {
      filterEl.addEventListener("input", () => {
        filterQuery = filterEl.value;
        renderSidebar();
      });
    }

    runBtn.addEventListener("click", () => runCurrent(true));

    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        selectExample(activeId, true, true);
      });
    }

    if (outCopyBtn) {
      outCopyBtn.addEventListener("click", () => {
        if (!lastOutputText) return;
        copyText(lastOutputText, outCopyBtn, "Copy output");
      });
    }

    playgroundApi = {
      openExample(id) {
        if (filterEl && filterQuery) {
          filterQuery = "";
          filterEl.value = "";
        }
        selectExample(id, true, true);
      }
    };

    loadChopWasmBundle().then(({ mod, groups: loadedGroups, examples: loadedExamples }) => {
      wasmMod = mod;
      groups = loadedGroups;
      examples = loadedExamples;

      if (filterEl) {
        filterEl.placeholder = `Filter ${examples.length} examples...`;
      }
      if (wasmBadgeEl) {
        wasmBadgeEl.textContent = mod ? "WASM · live" : "HTTP required";
      }
      runBtn.disabled = false;

      const requested = new URLSearchParams(window.location.search).get("ex");
      const defaultId =
        requested && examples.some((e) => e.id === requested)
          ? requested
          : examples.some((e) => e.id === "scope-defer")
          ? "scope-defer"
          : examples[0]
          ? examples[0].id
          : null;
      if (defaultId) {
        selectExample(defaultId, true, false);
      }
    });
  }

  /* ---------- Complete 21-Tool MCP Catalog & Agent Swarm Inspector (agents.html) ---------- */
  const MCP_TOOLS_CORE = [
    { name: "chop_open", desc: "Open an entry .ch file into the live RAM AST workspace, auto-discover standalone test/entry roots (or pass `extra_entries`), and return a depth-0 outline." },
    { name: "chop_outline", desc: "Return zoomable outlines with [#id] handles, inferred types, and inline swarm claims — batch `files: [...]` emits a single compact `// rev=N` header." },
    { name: "chop_view", desc: "Zoom into AST sub-trees by [#id] or symbol path (`Server.start`), lossless typed or raw source — supports batching via `targets: [...]`." },
    { name: "chop_module_api", desc: "Inspect cached exported signatures (`< 1 ms` warm, ~85–90% fewer tokens) — supports `modules: [...]` and case-insensitive `filter: \"a|b\"`." },
    { name: "chop_deps", desc: "Inspect deduplicated forward imports and reverse blast radius across entry & standalone test roots (`~8 ms` warm, `[see above]` collapses diamonds)." },
    { name: "chop_refs", desc: "O(1) lookup (`~2–4 ms` warm) of definition + call sites with enclosing [#id] handles; `compact: true` groups 1-line-per-file (`−81%` bytes)." },
    { name: "chop_rename", desc: "Atomically rename a symbol across all dependent & standalone test files in 1 pass (compact by default; optional inline swarm `merge`)." },
    { name: "chop_patch", desc: "Apply syntax-gated AST-addressed edits (`replace`, `insert_before`, `insert_after`, `delete`, `append`, `create`) with optional `defer_check` or inline `merge`." },
    { name: "chop_patch_batch", desc: "Transactional multi-file AST patches in RAM with 1 unified compile+eval pass (`eval`), Lean 4 formal verification (`verify`), and safety-gated swarm `merge` in 1 call." },
    { name: "chop_format", desc: "Format a Chop file in RAM with the lossless, comment-preserving formatter (`std/dev/fmt.ch`) with optional inline swarm `merge`." },
    { name: "chop_check", desc: "Run the in-RAM `.chs` (`skip_ir`) specializer check (`~18 ms` warm on 24 mods) with [#id] diagnostics — supports batching via `files: [...]`." },
    { name: "chop_eval", desc: "Execute a Chop expression or mini-test against uncommitted RAM buffers with captured stdout and value." },
    { name: "chop_verify", desc: "Extract pure Chop functions (incl. local `for` loops & relative `$import`s) from live RAM AST to Lean 4 (`int` or bit-exact `i64` `BVDecide`), map errors to `[#id]`, auto-replay counterexamples in RAM, cache proofs (`0ms` hits), and reject `sorry`/`axiom`." },
    { name: "chop_diff", desc: "Show a compact unified diff of uncommitted RAM edits (`agent`, `trunk`, or `all` scope in swarm mode)." },
    { name: "chop_rollback", desc: "Discard uncommitted RAM edits (in swarm mode, reverts only the calling agent's private overlay)." },
    { name: "chop_flush", desc: "Write verified workspace state to disk (`< 4 ms` when rev already checked) as `chop`, `typed`, `chm`, `llvm`, or `native`." }
  ];

  const MCP_TOOLS_SWARM = [
    { name: "chop_swarm_status", desc: "Show Shared Trunk revision, connected agents, dirty overlay counts, and active AST claims with TTL (advances caller `seen_rev`)." },
    { name: "chop_claim", desc: "Atomic all-or-nothing AST leases (`claims: [...]`) with `return_context: true` + `module_apis`/`module_api_filter` to claim and prefetch context in 1 turn." },
    { name: "chop_release", desc: "Release one or all advisory AST claims held by the calling agent." },
    { name: "chop_merge", desc: "Atomically promote overlay to Shared Trunk (`1–4 ms` fast-forward, `44–50 ms` AST rebase) with optional `--require-verify` Lean 4 proof gate and `SYNC_DELTA`." },
    { name: "chop_sync", desc: "Manually pull compact delta summaries of peer merges since `max(base_rev, seen_rev)` and check overlay drift." },
    { name: "chop_events", desc: "Poll the compact swarm event log (merges, claims, flushes) since `since_seq` (omitted from worker `tools/list` under `--orchestrator-only-flush`)." }
  ];

  const MCP_BENCHMARKS = {
    latency: {
      legend: [
        { cls: "is-muted", label: "Direct File + CLI" },
        { cls: "is-ink", label: "Single-Agent MCP" },
        { cls: "is-accent", label: "4-Worker MCP Swarm" }
      ],
      footnote: "Warm median of 3 runs (build.ch 16ms / mcp.ch 32ms stdio / 370ms swarm incl. 24-mod open) · 26/26 assertions verified on disk",
      rows: [
        {
          name: "End-to-end sprint @ ~2s/LLM turn (incl. warm boot &amp; compiler time)",
          stat: "<strong>5.1×</strong> swarm · <strong>2.8×</strong> single",
          bars: [
            { label: "Direct CLI", val: "~141s (70t)", pct: 100, cls: "is-muted" },
            { label: "Single MCP", val: "~50s (24t)", pct: 35.2, cls: "is-ink" },
            { label: "MCP Swarm", val: "~28s (13t)", pct: 19.7, cls: "is-accent" }
          ]
        },
        {
          name: "S6 · Diagnose <code>E0403</code> contract bug, surgical AST fix &amp; format (pure tool time)",
          stat: "<strong>1.28×</strong> single · <strong>1.17×</strong> swarm vs. CLI",
          bars: [
            { label: "Direct CLI", val: "212 ms", pct: 100, cls: "is-muted" },
            { label: "Single MCP", val: "165 ms", pct: 78.0, cls: "is-ink" },
            { label: "MCP Swarm", val: "181 ms", pct: 85.1, cls: "is-accent" }
          ]
        },
        {
          name: "S5 · 15-file atomic rename incl. standalone tests (<code>refs 2.2–2.6ms</code>, inline merge)",
          stat: "<strong>−97%</strong> tokens · <strong>1.4×</strong> faster vs. prior MCP",
          bars: [
            { label: "Direct CLI", val: "188 ms", pct: 46.7, cls: "is-muted" },
            { label: "Single MCP", val: "366 ms", pct: 90.9, cls: "is-ink" },
            { label: "MCP Swarm", val: "403 ms", pct: 100, cls: "is-accent" }
          ]
        },
        {
          name: "Raw compiler &amp; tool time (<code>S1–S7</code> incl. boot; 0ms LLM wait)",
          stat: "Swarm tool time <strong>1,525 ms</strong> beats Single MCP (<strong>1,784 ms</strong>)",
          bars: [
            { label: "Direct CLI", val: "1,284 ms", pct: 67.8, cls: "is-muted" },
            { label: "Single MCP", val: "1,816 ms", pct: 95.8, cls: "is-ink" },
            { label: "MCP Swarm", val: "1,895 ms", pct: 100, cls: "is-accent" }
          ]
        }
      ]
    },
    tokens: {
      legend: [
        { cls: "is-muted", label: "Direct File + CLI" },
        { cls: "is-ink", label: "Single-Agent MCP" },
        { cls: "is-accent", label: "4-Worker MCP Swarm" }
      ],
      footnote: "Wire tokens = (req + resp bytes) / 4 incl. JSON-RPC · Compact tools/list schemas cut −55% single (1.1k tok) & −49% 5-agent swarm (8.1k tok)",
      rows: [
        {
          name: "Total wire LLM tokens across entire 7-stage sprint (all agents)",
          stat: "<strong>−81%</strong> single · <strong>−80%</strong> swarm",
          bars: [
            { label: "Direct CLI", val: "37,924", pct: 100, cls: "is-muted" },
            { label: "Single MCP", val: "7,390", pct: 19.5, cls: "is-ink" },
            { label: "MCP Swarm", val: "7,666", pct: 20.2, cls: "is-accent" }
          ]
        },
        {
          name: "Peak context window per agent (largest single-agent wire load)",
          stat: "<strong>−93%</strong> vs. CLI · <strong>−65%</strong> vs. Single MCP",
          bars: [
            { label: "Direct CLI", val: "37,924", pct: 100, cls: "is-muted" },
            { label: "Single MCP", val: "7,390", pct: 19.5, cls: "is-ink" },
            { label: "MCP Swarm", val: "2,576", pct: 6.8, cls: "is-accent" }
          ]
        },
        {
          name: "S1–S4 · 4 feature streams (swarm splits across 4 workers: <code>1.2k–1.3k</code> each)",
          stat: "<strong>−72%</strong> single · <strong>−73%</strong> swarm total",
          bars: [
            { label: "Direct CLI", val: "19,156", pct: 100, cls: "is-muted" },
            { label: "Single MCP", val: "5,345", pct: 27.9, cls: "is-ink" },
            { label: "MCP Swarm", val: "5,090", pct: 26.6, cls: "is-accent" }
          ]
        },
        {
          name: "S5 · 15-file atomic rename incl. standalone tests (<code>chop_refs(compact: true)</code>)",
          stat: "<strong>−97%</strong> single · <strong>−94%</strong> swarm",
          bars: [
            { label: "Direct CLI", val: "17,151", pct: 100, cls: "is-muted" },
            { label: "Single MCP", val: "499", pct: 2.9, cls: "is-ink" },
            { label: "MCP Swarm", val: "961", pct: 5.6, cls: "is-accent" }
          ]
        }
      ]
    },
    swarm: {
      legend: [
        { cls: "is-muted", label: "Direct CLI / Prior Swarm" },
        { cls: "is-ink", label: "Single MCP / Worker" },
        { cls: "is-accent", label: "2-Turn Composite Swarm" }
      ],
      footnote: "2-turn composite workers: Turn 1 claim+context → Turn 2 patch_batch+eval+merge (19 total calls vs. 39 prior) · Multi-turn workers auto-rebase 3 concurrent edits on router.ch in 44–50ms",
      rows: [
        {
          name: "Critical-path turns (serial LLM round-trips blocking sprint completion)",
          stat: "<strong>5.4×</strong> fewer than CLI · <strong>−46%</strong> vs. Single MCP",
          bars: [
            { label: "Direct CLI", val: "70 turns", pct: 100, cls: "is-muted" },
            { label: "Single MCP", val: "24 turns", pct: 34.3, cls: "is-ink" },
            { label: "MCP Swarm", val: "13 turns", pct: 18.6, cls: "is-accent" }
          ]
        },
        {
          name: "Per-agent wire context across the 5-agent Swarm (4 workers + orchestrator)",
          stat: "workers stay under <strong>1.32k</strong> tokens each",
          bars: [
            { label: "orchestrator", val: "2,576 tok", pct: 100, cls: "is-accent" },
            { label: "w-analytics", val: "1,322 tok", pct: 51.3, cls: "is-ink" },
            { label: "w-query", val: "1,290 tok", pct: 50.1, cls: "is-ink" },
            { label: "w-ops", val: "1,268 tok", pct: 49.2, cls: "is-ink" },
            { label: "w-compliance", val: "1,211 tok", pct: 47.0, cls: "is-ink" }
          ]
        },
        {
          name: "Warm micro-op &amp; multi-turn AST rebase latency (24-module LedgerGrid)",
          stat: "<strong>17.9 ms</strong> check · <strong>8.1 ms</strong> deps · <strong>44–50 ms</strong> AST rebase",
          bars: [
            { label: "3 AST rebases", val: "44–50 ms", pct: 100, cls: "is-ink" },
            { label: "warm check", val: "17.9 ms", pct: 35.8, cls: "is-accent" },
            { label: "warm deps", val: "8.1 ms", pct: 16.2, cls: "is-accent" },
            { label: "compact refs", val: "2.2 ms", pct: 4.4, cls: "is-accent" }
          ]
        },
        {
          name: "One-time <code>tools/list</code> schema payload (5 agents w/ <code>--orchestrator-only-flush</code>)",
          stat: "<strong>−49%</strong> swarm schema · <strong>−55%</strong> single schema",
          bars: [
            { label: "Prior 5-agent", val: "63.4 KB", pct: 100, cls: "is-muted" },
            { label: "Now 5-agent", val: "32.2 KB", pct: 50.8, cls: "is-accent" },
            { label: "Single MCP", val: "4.5 KB", pct: 7.1, cls: "is-ink" }
          ]
        }
      ]
    }
  };

  function initMcpBenchmarks() {
    const sectionEl = document.getElementById("mcp-benchmarks");
    const btns = document.querySelectorAll("[data-mcp-bench-tab]");
    const legendEl = document.getElementById("mcp-bench-legend");
    const listEl = document.getElementById("mcp-bench-list");
    const footEl = document.getElementById("mcp-bench-footnote");
    if (!listEl || !footEl) return;

    let current = "latency";
    let barsVisible = !("IntersectionObserver" in window);

    function fillBars() {
      requestAnimationFrame(() => {
        listEl.querySelectorAll(".bar-fill").forEach((el) => {
          el.style.width = el.dataset.targetWidth;
        });
      });
    }

    function render(animate) {
      const data = MCP_BENCHMARKS[current];
      btns.forEach((b) => {
        const active = b.dataset.mcpBenchTab === current;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", String(active));
      });

      if (legendEl && data.legend) {
        legendEl.innerHTML = data.legend
          .map(
            (item) => `
              <span class="mcp-leg-item">
                <span class="mcp-leg-dot ${item.cls}"></span>
                <span>${escapeHtml(item.label)}</span>
              </span>
            `
          )
          .join("");
      }

      listEl.innerHTML = data.rows
        .map(
          (row) => `
          <div class="bench-row">
            <div class="bench-row-head">
              <div class="bench-name">${row.name}</div>
              <div class="bench-stat">${row.stat}</div>
            </div>
            <div class="bench-bars">
              ${row.bars
                .map(
                  (bar) => `
                <div class="bar-track">
                  <span class="bar-label">${escapeHtml(bar.label)}</span>
                  <div class="bar-rail">
                    <div class="bar-fill ${bar.cls}" data-target-width="${bar.pct}%"></div>
                  </div>
                  <span class="bar-val">${escapeHtml(bar.val)}</span>
                </div>
              `
                )
                .join("")}
            </div>
          </div>
        `
        )
        .join("");

      footEl.textContent = data.footnote;
      if (animate) {
        animateSwap(listEl);
      }
      if (barsVisible) {
        fillBars();
      }
    }

    if ("IntersectionObserver" in window && sectionEl) {
      const bio = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => {
            if (e.isIntersecting) {
              barsVisible = true;
              fillBars();
              bio.unobserve(sectionEl);
            }
          });
        },
        { threshold: 0.08 }
      );
      bio.observe(sectionEl);
    }

    btns.forEach((b) => {
      b.addEventListener("click", () => {
        current = b.dataset.mcpBenchTab;
        barsVisible = true;
        render(true);
      });
    });

    render(false);
  }

  function initAgentSwarm() {
    const coreGrid = document.getElementById("mcp-tools-core");
    const swarmGrid = document.getElementById("mcp-tools-swarm");
    if (coreGrid) {
      coreGrid.innerHTML = MCP_TOOLS_CORE.map(
        (t) => `
          <div class="mcp-tool-cell">
            <span class="mcp-tool-name">${escapeHtml(t.name)}</span>
            <p class="mcp-tool-desc">${renderInlineCode(t.desc)}</p>
          </div>
        `
      ).join("");
    }
    if (swarmGrid) {
      swarmGrid.innerHTML = MCP_TOOLS_SWARM.map(
        (t) => `
          <div class="mcp-tool-cell">
            <span class="mcp-tool-name">${escapeHtml(t.name)}</span>
            <p class="mcp-tool-desc">${renderInlineCode(t.desc)}</p>
          </div>
        `
      ).join("");
    }

    const stepsEl = document.getElementById("agent-steps");
    const paneEl = document.getElementById("agent-console-pane");
    const titleEl = document.getElementById("agent-console-title");
    const metaEl = document.getElementById("agent-console-meta");
    const reqEl = document.getElementById("agent-req-code");
    const resEl = document.getElementById("agent-res-code");
    const cliEl = document.getElementById("agent-cli-cmd");
    const cliCopyBtn = document.getElementById("agent-cli-copy");
    if (!stepsEl || !reqEl || !resEl) return;

    let activeIdx = 0;

    function render(animate) {
      stepsEl.innerHTML = AGENT_WORKFLOW.map(
        (s, idx) => `
          <button
            type="button"
            role="tab"
            class="agent-step ${idx === activeIdx ? "is-active" : ""}"
            data-agent-idx="${idx}"
            aria-selected="${idx === activeIdx}"
          >
            <div class="agent-step-head">
              <span class="agent-step-num">${escapeHtml(s.num)}</span>
              <span class="agent-step-tool">${escapeHtml(s.tool)}</span>
            </div>
            <div class="agent-step-title">${escapeHtml(s.title)}</div>
            <div class="agent-step-desc">${escapeHtml(s.desc)}</div>
          </button>
        `
      ).join("");

      const cur = AGENT_WORKFLOW[activeIdx];
      titleEl.textContent = cur.consoleTitle;
      metaEl.textContent = cur.consoleMeta;
      reqEl.innerHTML = highlightChop(cur.req);
      resEl.innerHTML = highlightChop(cur.res);
      if (cliEl) {
        cliEl.innerHTML = `<span class="prompt">$</span> ${escapeHtml(cur.cli)}`;
      }
      if (cliCopyBtn) {
        cliCopyBtn.dataset.copyCode = cur.cli;
      }

      if (animate) {
        animateSwap(paneEl);
      }

      stepsEl.querySelectorAll("[data-agent-idx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeIdx = Number(btn.dataset.agentIdx);
          render(true);
        });
      });
    }

    render(false);
  }

  /* ---------- Interactive 4-Step Lean 4 Verification Trace (agents.html#lean-verify) ---------- */
  const LEAN_VERIFY_WORKFLOW = [
    {
      num: "01",
      tool: "chop_patch + eval",
      title: "Unit Tests Pass on Buggy Draft",
      desc: "Agent writes naive 3-party escrow guard in RAM; 0 Chop type errors and $100 unit test passes.",
      consoleTitle: "Step 01 · Naive can_settle in RAM — Type-Checks & Passes Unit Tests",
      consoleMeta: "chop_patch (124ms) · chop_eval (44ms) · 0 errors",
      cli: "./chop mcp.ch -- --entry examples/verify/escrow_settlement.ch",
      req: `// 1. Agent patches naive settlement guard in RAM
chop_patch({
  file: "examples/verify/escrow_settlement.ch",
  target: "can_settle",
  op: "replace",
  code: \`can_settle :+ (buyer_bal: i64, seller_bal: i64, platform_bal: i64, amount: i64, fee: i64) => {
    amount > 0 && fee >= 0 && fee <= amount && buyer_bal >= amount
  }\`
})

// 2. Agent runs unit test ($100.00 settlement @ 2.50% fee)
chop_eval({
  module_file: "examples/verify/escrow_settlement.ch",
  code: "fee := mod.calc_fee_cents(10000, 250); ok := mod.can_settle(50000, 10000, 500, 10000, fee); assert(ok && fee == 250, \\"ok\\"); stdout s\\"unit_tests=PASS fee=\${fee} buyer=\${mod.settle_buyer(50000,10000)} seller=\${mod.settle_seller(10000,10000,fee)} platform=\${mod.settle_platform(500,fee)}\\""
})`,
      res: `PATCH_OK: escrow_settlement.ch updated in RAM (0 errors)

EVAL_OK (exit_code=0)
stdout:
unit_tests=PASS fee=250 buyer=40000 seller=19750 platform=750

// Type checker: 0 errors.
// Unit tests:   100% green.
// Hidden bug:   missing seller_bal & platform_bal Int64 overflow ceiling!`
    },
    {
      num: "02",
      tool: "chop_verify",
      title: "Lean Catches + Replays Bug",
      desc: "Warm Lean sidecar maps error to [#2] and auto-replays the 64-bit counterexample in live RAM.",
      consoleTitle: "Step 02 · chop_verify → [#2] Mapping + Live CHOP_COUNTEREXAMPLE_REPLAY",
      consoleMeta: "mode=i64 · warm-lean · [#2] handle · live RAM replay",
      cli: "CHOP_LEAN_SERVER=http://127.0.0.1:7339 ./chop verify.ch -- examples/verify/escrow_settlement.ch --mode i64",
      req: `// Verify live RAM AST via warm Lean 4 LSP sidecar
chop_verify({
  file: "examples/verify/escrow_settlement.ch",
  mode: "i64"
})

// In swarm mode with --require-verify, calling chop_merge now
// automatically blocks with MERGE_BLOCKED_UNVERIFIED!`,
      res: `VERIFY_COUNTEREXAMPLE: escrow_settlement.ch (mode=i64, 1 error(s), 917ms, warm-lean)

The prover found a counterexample, consider the following assignment:
buyer_bal = 9223372036854775807
seller_bal = 9223372036854775807
platform_bal = 9223372036854775807
amount = 9223372036854775807
fee = 9223372036854775807

Diagnostics:
generated.lean:79:3: error: The prover found a counterexample...
  --> [#2] escrow_settlement.ch:L33 (symbol: can_settle)

CHOP_COUNTEREXAMPLE_REPLAY (live RAM eval):
  can_settle(9223372036854775807, ...) => 1   // buggy guard ACCEPTED!
  settle_buyer(9223372036854775807, ...) => 0 // wraps in Int64 LLVM!`
    },
    {
      num: "03",
      tool: "patch_batch+verify",
      title: "1-Turn Fix, Eval, Prove & Merge",
      desc: "Agent patches [#2], evaluates, proves all 5 theorems, and merges to Shared Trunk in 1 tool call.",
      consoleTitle: "Step 03 · 1-Turn chop_patch_batch(patches, eval, verify, merge)",
      consoleMeta: "patch + eval + Lean 4.36 + --require-verify merge gate (0ms cache hit)",
      cli: "./chop mcp.ch -- --listen 127.0.0.1:7331 --require-verify --lean-server http://127.0.0.1:7339",
      req: `// Fix [#2], test, prove, and merge in ONE MCP turn
chop_patch_batch({
  entry: "examples/verify/escrow_settlement.ch",
  patches: [{
    file: "examples/verify/escrow_settlement.ch",
    target: "#2",
    op: "replace",
    code: \`can_settle :+ (buyer_bal: i64, seller_bal: i64, platform_bal: i64, amount: i64, fee: i64) => {
    max_i64 := 9223372036854775807
    payout := amount - fee
    amount > 0 && fee >= 0 && fee <= amount &&
        buyer_bal >= amount &&
        payout <= max_i64 - seller_bal &&
        fee <= max_i64 - platform_bal
  }\`
  }],
  eval: { module_file: "examples/verify/escrow_settlement.ch",
          code: "assert(!mod.can_settle(9223372036854775807, ...)); stdout \\"FIXED_EVAL_OK\\"" },
  verify: true,
  merge: { message: "verified overflow guard" }
})`,
      res: `PATCH_BATCH_OK (agent=worker-escrow): 1 file(s) staged in overlay (0 errors)
EVAL_OK (exit_code=0)
stdout:
FIXED_EVAL_OK

VERIFY_OK: escrow_settlement.ch (mode=int+i64, defs=6, theorems=5, 0 sorry, warm-lean)
Lean: Lean (version 4.36.0, x86_64-unknown-linux-gnu, Release)
MERGE_OK: rev 1 committed by 'worker-escrow' (1 file(s), fast-forward, 0 errors)`
    },
    {
      num: "04",
      tool: "fuzz + multi-file",
      title: "Loops, $import & 0ms Cache",
      desc: "Verify local for-loop accumulators, cross-module $imports, and ASCII # Spec fuzz+proofs.",
      consoleTitle: "Step 04 · Cross-Module $import + Local for-Loop + ASCII # Spec Fuzzing",
      consoleMeta: "examples/verify/checkout_batch.ch · 36 fuzz cases · 7 theorems · 0 sorry",
      cli: "./chop verify.ch -- --fuzz examples/verify/checkout_batch.ch",
      req: `// 1. Verify multi-file batch checkout (imports ./escrow_settlement.ch
//    from live RAM + lowers local \`for _i in 0..count { total <- ... }\`
//    to structurally recursive chop_for_range) + fast # Spec fuzzing:
chop_verify({
  file: "examples/verify/checkout_batch.ch",
  fuzz: true
})

// 2. Repeat chop_verify on unchanged AST → instant in-RAM VerifyCache hit:
chop_verify({ file: "examples/verify/escrow_settlement.ch", mode: "i64" })`,
      res: `SPEC_FUZZ_OK: 36 boundary case(s) passed
VERIFY_OK: checkout_batch.ch (mode=int, defs=4, theorems=7, 0 sorry, warm-lean)
Lean: Lean (version 4.36.0, x86_64-unknown-linux-gnu, Release)

// Repeated call hits content-addressed RAM VerifyCache (3ms wall):
VERIFY_OK: escrow_settlement.ch (mode=i64, defs=6, theorems=1, 0 sorry, 0ms, cached)`
    }
  ];

  function initLeanVerify() {
    const stepsEl = document.getElementById("lean-steps");
    const paneEl = document.getElementById("lean-console-pane");
    const titleEl = document.getElementById("lean-console-title");
    const metaEl = document.getElementById("lean-console-meta");
    const reqEl = document.getElementById("lean-req-code");
    const resEl = document.getElementById("lean-res-code");
    const cliEl = document.getElementById("lean-cli-cmd");
    const cliCopyBtn = document.getElementById("lean-cli-copy");
    if (!stepsEl || !reqEl || !resEl) return;

    let activeIdx = 1; // Default to Step 02 (counterexample) for instant impact

    function render(animate) {
      stepsEl.innerHTML = LEAN_VERIFY_WORKFLOW.map(
        (s, idx) => `
          <button
            type="button"
            role="tab"
            class="agent-step ${idx === activeIdx ? "is-active" : ""}"
            data-lean-idx="${idx}"
            aria-selected="${idx === activeIdx}"
          >
            <div class="agent-step-head">
              <span class="agent-step-num">${escapeHtml(s.num)}</span>
              <span class="agent-step-tool">${escapeHtml(s.tool)}</span>
            </div>
            <div class="agent-step-title">${escapeHtml(s.title)}</div>
            <div class="agent-step-desc">${escapeHtml(s.desc)}</div>
          </button>
        `
      ).join("");

      const cur = LEAN_VERIFY_WORKFLOW[activeIdx];
      titleEl.textContent = cur.consoleTitle;
      metaEl.textContent = cur.consoleMeta;
      reqEl.innerHTML = highlightChop(cur.req);
      resEl.innerHTML = highlightChop(cur.res);
      if (cliEl) {
        cliEl.innerHTML = `<span class="prompt">$</span> ${escapeHtml(cur.cli)}`;
      }
      if (cliCopyBtn) {
        cliCopyBtn.dataset.copyCode = cur.cli;
      }

      if (animate) {
        animateSwap(paneEl);
      }

      stepsEl.querySelectorAll("[data-lean-idx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeIdx = Number(btn.dataset.leanIdx);
          render(true);
        });
      });
    }

    render(false);
  }

  /* ---------- Dedicated Benchmarks Page: Stage Breakdown & Chop vs. Rust vs. Python ---------- */
  const LANG_COMPARE_PROGRAMS = [
    {
      slug: "prime_sieve",
      label: "Prime Sieve (5M)",
      title: "Prime Sieve of Eratosthenes (5,000,000)",
      output: "limit=5000000 primes=348513 sum=838596693108",
      summary: "Chop 34.2× faster than Python · 1.36× Rust · 4.0ms check / 248ms cold -O2 · 30 LOC",
      chop: {
        file: "prime_sieve.ch",
        ms: "41.1 ms",
        compile: "4.0 ms check · 248 ms cold -O2",
        loc: 30,
        code: `// Sieve of Eratosthenes up to 5,000,000 using a raw growable byte buffer

sieve := limit => {
    flags := bytes.allocate(limit + 1)
    for i in 0..(limit + 1) {
        bytes.push(flags, 1)
    }
    bytes.set(flags, 0, 0)
    bytes.set(flags, 1, 0)

    for p in 2..(limit + 1) {
        if p * p > limit { break }
        if bytes.get(flags, p) == 1 {
            steps := (limit - p * p) / p + 1
            for k in 0..steps {
                bytes.set(flags, p * p + k * p, 0)
            }
        }
    }

    count := heap(0)
    sum := heap(0)
    for i in 2..(limit + 1) {
        if bytes.get(flags, i) == 1 {
            count <- count + 1
            sum <- sum + i
        }
    }
    bytes.release(flags)
    { primes :+ (count + 0), sum :+ (sum + 0) }
}

limit := 5000000
res := sieve(limit)
stdout s"limit=\${limit} primes=\${res.primes} sum=\${res.sum}"`
      },
      rust: {
        file: "prime_sieve.rs",
        ms: "30.2 ms",
        compile: "65.0 ms check · 187 ms -O",
        loc: 30,
        code: `// Sieve of Eratosthenes up to 5,000,000 using a mutable byte vector

fn sieve(limit: usize) -> (u64, u64) {
    let mut flags = vec![1_u8; limit + 1];
    flags[0] = 0;
    flags[1] = 0;

    let mut p = 2_usize;
    while p * p <= limit {
        if flags[p] == 1 {
            let mut m = p * p;
            while m <= limit {
                flags[m] = 0;
                m += p;
            }
        }
        p += 1;
    }

    let mut count: u64 = 0;
    let mut sum: u64 = 0;
    for i in 2..=limit {
        if flags[i] == 1 {
            count += 1;
            sum += i as u64;
        }
    }
    (count, sum)
}

fn main() {
    let limit = 5_000_000;
    let (primes, sum) = sieve(limit);
    println!("limit={} primes={} sum={}", limit, primes, sum);
}`
      },
      python: {
        file: "prime_sieve.py",
        ms: "1,405.6 ms",
        compile: "47.9 ms py_compile",
        loc: 22,
        code: `# Sieve of Eratosthenes up to 5,000,000 using a mutable bytearray

def sieve(limit: int) -> tuple[int, int]:
    flags = bytearray([1]) * (limit + 1)
    flags[0] = 0
    flags[1] = 0

    p = 2
    while p * p <= limit:
        if flags[p] == 1:
            m = p * p
            while m <= limit:
                flags[m] = 0
                m += p
        p += 1

    count = 0
    total = 0
    for i in range(2, limit + 1):
        if flags[i] == 1:
            count += 1
            total += i
    return count, total


limit = 5_000_000
primes, total = sieve(limit)
print(f"limit={limit} primes={primes} sum={total}")`
      }
    },
    {
      slug: "parallel_primes",
      label: "Parallel Primes (4 threads)",
      title: "Parallel Prime Count (1,000,000, 4 threads)",
      output: "limit=1000000 threads=4 primes=78498",
      summary: "Chop 47.2× faster than Python · 1.05× Rust (zero GIL) · 6.1ms check / 490ms cold -O2 · 26% fewer LOC",
      chop: {
        file: "parallel_primes.ch",
        ms: "55.2 ms",
        compile: "6.1 ms check · 490 ms cold -O2",
        loc: 35,
        code: `// Multi-core parallel prime counting (2..1,000,000) with lexical thread.Scope() + AtomicI64

thread := $import ../../std/sync/thread.ch
atomic := $import ../../std/sync/atomic.ch

is_prime := n => {
    if n < 2 { return false }
    if n == 2 || n == 3 { return true }
    if n % 2 == 0 || n % 3 == 0 { return false }
    for k in 0..n {
        d := 5 + k * 6
        if d * d > n { return true }
        if n % d == 0 || n % (d + 2) == 0 { return false }
    }
    true
}

count_range := (lo, hi) => {
    acc := heap(0)
    for n in lo..hi {
        if is_prime(n) { acc <- acc + 1 }
    }
    acc + 0
}

limit := 1000000
workers := 4
chunk := limit / workers
total := atomic.AtomicI64(0)

{
    s := thread.Scope()
    for w in 0..workers {
        lo := if w == 0 { 2 } else { w * chunk }
        hi := if w + 1 == workers { limit + 1 } else { (w + 1) * chunk }
        s.spawn_with({ lo :+ lo, hi :+ hi, acc :+ total.clone() }, job => {
            job.acc.fetch_add(count_range(job.lo, job.hi))
        })
    }
} // s.~ deterministically joins all 4 OS threads before reading total

stdout s"limit=\${limit} threads=\${workers} primes=\${total.load()}"`
      },
      rust: {
        file: "parallel_primes.rs",
        ms: "52.7 ms",
        compile: "68.3 ms check · 395 ms -O",
        loc: 47,
        code: `// Multi-core parallel prime counting (2..1,000,000) with std::thread::scope + AtomicI64

use std::sync::atomic::{AtomicI64, Ordering};
use std::thread;

fn is_prime(n: i64) -> bool {
    if n < 2 {
        return false;
    }
    if n == 2 || n == 3 {
        return true;
    }
    if n % 2 == 0 || n % 3 == 0 {
        return false;
    }
    let mut d: i64 = 5;
    while d * d <= n {
        if n % d == 0 || n % (d + 2) == 0 {
            return false;
        }
        d += 6;
    }
    true
}

fn count_range(lo: i64, hi: i64) -> i64 {
    let mut acc: i64 = 0;
    for n in lo..hi {
        if is_prime(n) {
            acc += 1;
        }
    }
    acc
}

fn main() {
    let limit: i64 = 1_000_000;
    let workers: i64 = 4;
    let chunk = limit / workers;
    let total = AtomicI64::new(0);

    thread::scope(|s| {
        for w in 0..workers {
            let lo = if w == 0 { 2 } else { w * chunk };
            let hi = if w + 1 == workers { limit + 1 } else { (w + 1) * chunk };
            let acc = &total;
            s.spawn(move || {
                acc.fetch_add(count_range(lo, hi), Ordering::Relaxed);
            });
        }
    });

    println!("limit={} threads={} primes={}", limit, workers, total.load(Ordering::Relaxed));
}`
      },
      python: {
        file: "parallel_primes.py",
        ms: "2,600.9 ms",
        compile: "48.2 ms py_compile (GIL)",
        loc: 30,
        code: `# Multi-threaded prime counting (2..1,000,000) with ThreadPoolExecutor

from concurrent.futures import ThreadPoolExecutor

def is_prime(n: int) -> bool:
    if n < 2:
        return False
    if n == 2 or n == 3:
        return True
    if n % 2 == 0 or n % 3 == 0:
        return False
    d = 5
    while d * d <= n:
        if n % d == 0 or n % (d + 2) == 0:
            return False
        d += 6
    return True


def count_range(lo: int, hi: int) -> int:
    acc = 0
    for n in range(lo, hi):
        if is_prime(n):
            acc += 1
    return acc


limit = 1_000_000
workers = 4
chunk = limit // workers
ranges = [
    (2 if w == 0 else w * chunk, limit + 1 if w + 1 == workers else (w + 1) * chunk)
    for w in range(workers)
]

with ThreadPoolExecutor(max_workers=workers) as pool:
    total = sum(pool.map(lambda r: count_range(r[0], r[1]), ranges))

print(f"limit={limit} threads={workers} primes={total}")`
      }
    },
    {
      slug: "mandelbrot",
      label: "Mandelbrot (1000×1000)",
      title: "Mandelbrot Escape Grid (1000×1000, 100 iters)",
      output: "inside=172031 iters=20998001",
      summary: "Chop 35.5× faster than Python · 1.04× Rust (within 4%) · 5.3ms check / 222ms cold -O2",
      chop: {
        file: "mandelbrot.ch",
        ms: "112.0 ms",
        compile: "5.3 ms check · 222 ms cold -O2",
        loc: 38,
        code: `// Mandelbrot escape-time grid (1000x1000, max 100 iterations)

mandelbrot := (size, max_iter) => {
    inside := heap(0)
    total_iters := heap(0)
    zr := heap(0.0)
    zi := heap(0.0)
    escaped_at := heap(0)
    dx := 3.0 / size
    dy := 3.0 / size

    for py in 0..size {
        ci := -1.5 + py * dy
        for px in 0..size {
            cr := -2.0 + px * dx
            zr <- 0.0
            zi <- 0.0
            escaped_at <- max_iter

            for iter in 0..max_iter {
                zrv := zr + 0.0
                ziv := zi + 0.0
                zr2 := zrv * zrv
                zi2 := ziv * ziv
                if zr2 + zi2 > 4.0 {
                    escaped_at <- iter
                    break
                }
                zi <- 2.0 * zrv * ziv + ci
                zr <- zr2 - zi2 + cr
            }

            it := escaped_at + 0
            total_iters <- total_iters + it
            if it == max_iter {
                inside <- inside + 1
            }
        }
    }

    { inside :+ (inside + 0), iters :+ (total_iters + 0) }
}

res := mandelbrot(1000, 100)
stdout s"inside=\${res.inside} iters=\${res.iters}"`
      },
      rust: {
        file: "mandelbrot.rs",
        ms: "108.0 ms",
        compile: "58.2 ms check · 168 ms -O",
        loc: 34,
        code: `// Mandelbrot escape-time grid (1000x1000, max 100 iterations)

fn mandelbrot(size: usize, max_iter: u64) -> (u64, u64) {
    let mut inside: u64 = 0;
    let mut total_iters: u64 = 0;
    let dx = 3.0 / (size as f64);
    let dy = 3.0 / (size as f64);

    for py in 0..size {
        let ci = -1.5 + (py as f64) * dy;
        for px in 0..size {
            let cr = -2.0 + (px as f64) * dx;
            let mut zr = 0.0_f64;
            let mut zi = 0.0_f64;
            let mut iter: u64 = 0;

            while iter < max_iter {
                let zr2 = zr * zr;
                let zi2 = zi * zi;
                if zr2 + zi2 > 4.0 {
                    break;
                }
                zi = 2.0 * zr * zi + ci;
                zr = zr2 - zi2 + cr;
                iter += 1;
            }

            total_iters += iter;
            if iter == max_iter {
                inside += 1;
            }
        }
    }

    (inside, total_iters)
}

fn main() {
    let (inside, iters) = mandelbrot(1000, 100);
    println!("inside={} iters={}", inside, iters);
}`
      },
      python: {
        file: "mandelbrot.py",
        ms: "3,972.2 ms",
        compile: "48.0 ms py_compile",
        loc: 26,
        code: `# Mandelbrot escape-time grid (1000x1000, max 100 iterations)

def mandelbrot(size: int, max_iter: int) -> tuple[int, int]:
    inside = 0
    total_iters = 0
    dx = 3.0 / size
    dy = 3.0 / size

    for py in range(size):
        ci = -1.5 + py * dy
        for px in range(size):
            cr = -2.0 + px * dx
            zr = 0.0
            zi = 0.0
            it = 0

            while it < max_iter:
                zr2 = zr * zr
                zi2 = zi * zi
                if zr2 + zi2 > 4.0:
                    break
                zi = 2.0 * zr * zi + ci
                zr = zr2 - zi2 + cr
                it += 1

            total_iters += it
            if it == max_iter:
                inside += 1

    return inside, total_iters


inside, iters = mandelbrot(1000, 100)
print(f"inside={inside} iters={iters}")`
      }
    },
    {
      slug: "nqueens",
      label: "N-Queens (N=13)",
      title: "N-Queens Bitmask Backtracking (N = 13)",
      output: "n=13 solutions=73712",
      summary: "Chop 45.4× faster than Python · 1.14× Rust · 4.0ms check / 228ms cold -O2 · 25 LOC",
      chop: {
        file: "nqueens.ch",
        ms: "64.0 ms",
        compile: "4.0 ms check · 228 ms cold -O2",
        loc: 25,
        code: `// N-Queens bitmask backtracking solver (N = 13)

solve_ref := heap(0)
step_ref := heap(0)

step := (full, cols, d1, d2, avail, acc) => {
    if avail == 0 { return acc }
    bit := bits.and(avail, 0 - avail)
    sub := solve_ref(
        full,
        bits.or(cols, bit),
        bits.and(bits.shl(bits.or(d1, bit), 1), full),
        bits.ushr(bits.or(d2, bit), 1)
    )
    step_ref(full, cols, d1, d2, avail - bit, acc + sub)
}
step_ref <- step

solve := (full, cols, d1, d2) => {
    if cols == full { return 1 }
    taken := bits.or(cols, bits.or(d1, d2))
    avail := bits.and(full, bits.not(taken))
    step(full, cols, d1, d2, avail, 0)
}
solve_ref <- solve

n := 13
full := bits.shl(1, n) - 1
solutions := solve(full, 0, 0, 0)
stdout s"n=\${n} solutions=\${solutions}"`
      },
      rust: {
        file: "nqueens.rs",
        ms: "56.0 ms",
        compile: "60.0 ms check · 160 ms -O",
        loc: 24,
        code: `// N-Queens bitmask backtracking solver (N = 13)

fn solve(full: u32, cols: u32, d1: u32, d2: u32) -> u64 {
    if cols == full {
        return 1;
    }
    let mut count: u64 = 0;
    let mut avail = full & !(cols | d1 | d2);

    while avail > 0 {
        let bit = avail & avail.wrapping_neg();
        avail -= bit;
        count += solve(
            full,
            cols | bit,
            ((d1 | bit) << 1) & full,
            (d2 | bit) >> 1,
        );
    }

    count
}

fn main() {
    let n: u32 = 13;
    let full = (1_u32 << n) - 1;
    let solutions = solve(full, 0, 0, 0);
    println!("n={} solutions={}", n, solutions);
}`
      },
      python: {
        file: "nqueens.py",
        ms: "2,908.1 ms",
        compile: "52.0 ms py_compile",
        loc: 19,
        code: `# N-Queens bitmask backtracking solver (N = 13)

def solve(full: int, cols: int, d1: int, d2: int) -> int:
    if cols == full:
        return 1
    count = 0
    avail = full & ~(cols | d1 | d2)

    while avail > 0:
        bit = avail & -avail
        avail -= bit
        count += solve(
            full,
            cols | bit,
            ((d1 | bit) << 1) & full,
            (d2 | bit) >> 1,
        )

    return count


n = 13
full = (1 << n) - 1
solutions = solve(full, 0, 0, 0)
print(f"n={n} solutions={solutions}")`
      }
    }
  ];

  function renderStaticBenchPanel(sectionId, legendId, listId, footId, data) {
    const sectionEl = document.getElementById(sectionId);
    const legendEl = document.getElementById(legendId);
    const listEl = document.getElementById(listId);
    const footEl = document.getElementById(footId);
    if (!listEl || !data) return;

    if (legendEl && data.legend) {
      legendEl.innerHTML = data.legend
        .map(
          (item) => `
            <span class="mcp-leg-item">
              <span class="mcp-leg-dot ${item.cls}"></span>
              <span>${escapeHtml(item.label)}</span>
            </span>
          `
        )
        .join("");
    }

    listEl.innerHTML = data.rows
      .map(
        (row) => `
          <div class="bench-row">
            <div class="bench-row-head">
              <div class="bench-name">${row.name}</div>
              <div class="bench-stat">${row.stat}</div>
            </div>
            <div class="bench-bars">
              ${row.bars
                .map(
                  (bar) => `
                <div class="bar-track">
                  <span class="bar-label">${escapeHtml(bar.label)}</span>
                  <div class="bar-rail">
                    <div class="bar-fill ${bar.cls}" data-target-width="${bar.pct}%"></div>
                  </div>
                  <span class="bar-val">${escapeHtml(bar.val)}</span>
                </div>
              `
                )
                .join("")}
            </div>
          </div>
        `
      )
      .join("");

    if (footEl) footEl.textContent = data.footnote || "";

    const fill = () => {
      requestAnimationFrame(() => {
        listEl.querySelectorAll(".bar-fill").forEach((el) => {
          el.style.width = el.dataset.targetWidth;
        });
      });
    };

    if ("IntersectionObserver" in window && sectionEl) {
      const io = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            fill();
            io.disconnect();
          }
        },
        { threshold: 0.08 }
      );
      io.observe(sectionEl);
    } else {
      fill();
    }
  }

  const COMPILE_TIME_BENCH = {
    legend: [
      { cls: "is-accent", label: "Chop --check" },
      { cls: "is-muted", label: "Rust --emit=metadata" },
      { cls: "is-ink", label: "Rust -O (cold)" },
      { cls: "is-slate", label: "Chop -O2 (true cold, CHOP_CACHE_DIR=off)" }
    ],
    footnote: "Median of 5 runs on the same 2-core Intel Xeon 2.30 GHz Linux VM · Chop --check is 13.2× faster than rustc --emit=metadata; true cold -O2 is 1.33× slower than rustc -O because external clang subprocesses account for 96–98% of single-file cold build time",
    rows: [
      {
        name: "Mandelbrot Grid (<code>38 LOC</code>)",
        stat: "Check <strong>11.0×</strong> faster · Cold -O2 <strong>1.32×</strong> Rust",
        bars: [
          { label: "Chop --check", val: "5.3 ms", pct: 2.4, cls: "is-accent" },
          { label: "Rust check", val: "58.2 ms", pct: 26.2, cls: "is-muted" },
          { label: "Rust -O (cold)", val: "168.0 ms", pct: 75.7, cls: "is-ink" },
          { label: "Chop -O2 (cold)", val: "221.9 ms", pct: 100.0, cls: "is-slate" }
        ]
      },
      {
        name: "N-Queens Bitmask (<code>25 LOC</code>)",
        stat: "Check <strong>15.0×</strong> faster · Cold -O2 <strong>1.43×</strong> Rust",
        bars: [
          { label: "Chop --check", val: "4.0 ms", pct: 1.8, cls: "is-accent" },
          { label: "Rust check", val: "60.0 ms", pct: 26.3, cls: "is-muted" },
          { label: "Rust -O (cold)", val: "160.0 ms", pct: 70.2, cls: "is-ink" },
          { label: "Chop -O2 (cold)", val: "228.0 ms", pct: 100.0, cls: "is-slate" }
        ]
      },
      {
        name: "Prime Sieve (<code>30 LOC</code>)",
        stat: "Check <strong>16.2×</strong> faster · Cold -O2 <strong>1.33×</strong> Rust",
        bars: [
          { label: "Chop --check", val: "4.0 ms", pct: 1.6, cls: "is-accent" },
          { label: "Rust check", val: "65.0 ms", pct: 26.2, cls: "is-muted" },
          { label: "Rust -O (cold)", val: "186.8 ms", pct: 75.3, cls: "is-ink" },
          { label: "Chop -O2 (cold)", val: "248.0 ms", pct: 100.0, cls: "is-slate" }
        ]
      },
      {
        name: "Parallel Primes (<code>35 LOC</code>, 4 threads)",
        stat: "Check <strong>11.2×</strong> faster · Cold -O2 <strong>1.24×</strong> Rust",
        bars: [
          { label: "Chop --check", val: "6.1 ms", pct: 1.2, cls: "is-accent" },
          { label: "Rust check", val: "68.3 ms", pct: 13.9, cls: "is-muted" },
          { label: "Rust -O (cold)", val: "395.1 ms", pct: 80.6, cls: "is-ink" },
          { label: "Chop -O2 (cold)", val: "490.1 ms", pct: 100.0, cls: "is-slate" }
        ]
      }
    ]
  };

  function initCompileBenchmarks() {
    renderStaticBenchPanel(
      "compile-benchmarks",
      "compile-bench-legend",
      "compile-bench-list",
      "compile-bench-footnote",
      COMPILE_TIME_BENCH
    );
  }

  function initStageBreakdown() {
    renderStaticBenchPanel(
      "stage-breakdown",
      "stage-bench-legend",
      "stage-bench-list",
      "stage-bench-footnote",
      STAGE_BREAKDOWN_BENCH
    );
  }

  function initLangBenchmarks() {
    renderStaticBenchPanel(
      "language-benchmarks",
      "lang-bench-legend",
      "lang-bench-list",
      "lang-bench-footnote",
      BENCHMARKS.languages
    );

    const pillsEl = document.getElementById("lang-program-pills");
    const gridEl = document.getElementById("lang-code-grid");
    const verifiedEl = document.getElementById("lang-verified-bar");
    const viewBtns = document.querySelectorAll("[data-lang-view]");
    if (!pillsEl || !gridEl) return;

    let activeSlug = LANG_COMPARE_PROGRAMS[0].slug;
    let activeView = "all";

    function buildCard(langKey, langName, info, highlighter) {
      return `
        <article class="lang-code-card">
          <div class="lang-card-head">
            <div class="lang-card-title">
              <span class="lang-dot is-${langKey}" aria-hidden="true"></span>
              <span class="lang-file">${escapeHtml(info.file)}</span>
            </div>
            <div class="lang-card-meta">
              <span class="lang-stat-pill${langKey === "chop" ? " is-chop" : ""}">${escapeHtml(info.ms)} · ${info.loc} LOC</span>
              <button type="button" class="lang-copy-btn" data-lang-copy="${langKey}">Copy</button>
            </div>
          </div>
          <pre class="lang-code-pre"><code>${highlighter(info.code)}</code></pre>
        </article>
      `;
    }

    function render(animate) {
      const prog = LANG_COMPARE_PROGRAMS.find((p) => p.slug === activeSlug) || LANG_COMPARE_PROGRAMS[0];

      pillsEl.innerHTML = LANG_COMPARE_PROGRAMS.map(
        (p) => `
          <button
            type="button"
            role="tab"
            class="lang-pill${p.slug === prog.slug ? " is-active" : ""}"
            data-lang-prog="${p.slug}"
            aria-selected="${p.slug === prog.slug}"
          >
            ${escapeHtml(p.label)}
          </button>
        `
      ).join("");

      viewBtns.forEach((b) => {
        const on = b.dataset.langView === activeView;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-selected", String(on));
      });

      const cards = [];
      if (activeView === "all" || activeView === "chop") {
        cards.push(buildCard("chop", "Chop", prog.chop, highlightChop));
      }
      if (activeView === "all" || activeView === "rust") {
        cards.push(buildCard("rust", "Rust", prog.rust, highlightRust));
      }
      if (activeView === "all" || activeView === "python") {
        cards.push(buildCard("python", "Python", prog.python, highlightPython));
      }

      gridEl.classList.toggle("is-single", activeView !== "all");
      gridEl.innerHTML = cards.join("");

      if (verifiedEl) {
        verifiedEl.innerHTML = `
          <span>Verified identical stdout: <strong>${escapeHtml(prog.output)}</strong></span>
          <span>${escapeHtml(prog.summary)}</span>
        `;
      }

      if (animate) {
        animateSwap(gridEl);
      }

      pillsEl.querySelectorAll("[data-lang-prog]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (btn.dataset.langProg === activeSlug) return;
          activeSlug = btn.dataset.langProg;
          render(true);
        });
      });

      gridEl.querySelectorAll("[data-lang-copy]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const k = btn.dataset.langCopy;
          if (prog[k]) copyText(prog[k].code, btn, "Copy");
        });
      });
    }

    viewBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.dataset.langView === activeView) return;
        activeView = btn.dataset.langView;
        render(true);
      });
    });

    render(false);
  }

  /* ---------- LlmReporter Code Highlighting (index.html) ---------- */
  function initLlmDiagShowcase() {
    ["llm-diag-code", "lean-diag-code"].forEach((id) => {
      const pre = document.getElementById(id);
      if (!pre) return;
      const codeEl = pre.querySelector("code") || pre;
      const raw = codeEl.textContent || "";
      if (!raw.trim()) return;
      codeEl.innerHTML = highlightChop(raw);
    });
  }

  /* ---------- 10-Second Side-by-Side Syntax Check: Python vs. Rust vs. Chop (index.html) ---------- */
  function initSyntaxCheck() {
    const gridEl = document.getElementById("syntax-check-grid");
    if (!gridEl) return;

    const SNIPPETS = [
      {
        key: "python",
        file: "Python 3.12",
        pill: "2,601 ms · GIL",
        highlighter: highlightPython,
        code: `from concurrent.futures import (
    ThreadPoolExecutor,
)
# is_prime(n) identical in all 3

def count_range(lo: int, hi: int) -> int:
    acc = 0
    for n in range(lo, hi):
        if is_prime(n):
            acc += 1
    return acc

limit, workers = 1_000_000, 4
chunk = limit // workers
ranges = [
    (2 if w == 0 else w * chunk,
     limit + 1 if w + 1 == workers
     else (w + 1) * chunk)
    for w in range(workers)
]
with ThreadPoolExecutor(workers) as pool:
    fn = lambda r: count_range(*r)
    total = sum(pool.map(fn, ranges))
print(f"primes={total}")`
      },
      {
        key: "rust",
        file: "Rust (-O)",
        pill: "52.7 ms · 47 LOC",
        highlighter: highlightRust,
        code: `use std::sync::atomic::{
    AtomicI64, Ordering,
};
use std::thread;
// is_prime(n) identical in all 3

fn count_range(lo: i64, hi: i64) -> i64 {
    let mut acc: i64 = 0;
    for n in lo..hi {
        if is_prime(n) { acc += 1; }
    }
    acc
}

let (limit, workers) = (1_000_000, 4);
let chunk = limit / workers;
let total = AtomicI64::new(0);

thread::scope(|s| {
    for w in 0..workers {
        let lo = if w == 0 { 2 }
                 else { w * chunk };
        let hi = if w + 1 == workers {
            limit + 1
        } else { (w + 1) * chunk };
        let acc = &total;
        s.spawn(move || {
            let c = count_range(lo, hi);
            acc.fetch_add(c, Ordering::Relaxed);
        });
    }
});
let n = total.load(Ordering::Relaxed);
println!("primes={}", n);`
      },
      {
        key: "chop",
        file: "Chop (-O2)",
        pill: "55.2 ms · 35 LOC",
        highlighter: highlightChop,
        code: `thread := $import std/sync/thread.ch
atomic := $import std/sync/atomic.ch
// is_prime(n) identical in all 3

count_range := (lo, hi) => {
    acc := heap(0)
    for n in lo..hi {
        if is_prime(n) { acc <- acc + 1 }
    }
    acc + 0
}

limit := 1000000; workers := 4
chunk := limit / workers
total := atomic.AtomicI64(0)

{
    s := thread.Scope()
    for w in 0..workers {
        lo := if w == 0 { 2 }
              else { w * chunk }
        hi := if w + 1 == workers {
            limit + 1
        } else { (w + 1) * chunk }
        job := {
            lo :+ lo, hi :+ hi,
            acc :+ total.clone()
        }
        s.spawn_with(job, j => {
            c := count_range(j.lo, j.hi)
            j.acc.fetch_add(c)
        })
    }
} // s.~ auto-joins; Send checked

stdout s"primes=\${total.load()}"`
      }
    ];

    gridEl.innerHTML = SNIPPETS.map(
      (s) => `
        <article class="lang-code-card">
          <div class="lang-card-head">
            <div class="lang-card-title">
              <span class="lang-dot is-${s.key}" aria-hidden="true"></span>
              <span class="lang-file">${escapeHtml(s.file)}</span>
            </div>
            <div class="lang-card-meta">
              <span class="lang-stat-pill${s.key === "chop" ? " is-chop" : ""}">${escapeHtml(s.pill)}</span>
            </div>
          </div>
          <pre class="lang-code-pre"><code>${s.highlighter(s.code)}</code></pre>
        </article>
      `
    ).join("");
  }

  /* ---------- Gentle Scroll Reveal ---------- */
  function initReveals() {
    const nodes = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      nodes.forEach((n) => n.classList.add("is-visible"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-visible");
            e.target.querySelectorAll("[data-count-to]").forEach(animateCount);
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -30px 0px" }
    );
    nodes.forEach((n) => io.observe(n));
  }

  document.addEventListener("DOMContentLoaded", () => {
    initNav();
    initCopyButtons();
    initHeroAmbient();
    initHeroSwarmCarousel();
    initHeroCarousel();
    initLlmDiagShowcase();
    initSyntaxCheck();
    initCodeShowcase();
    initPlayground();
    initAgentSwarm();
    initLeanVerify();
    initMcpBenchmarks();
    initCompileBenchmarks();
    initStageBreakdown();
    initLangBenchmarks();
    initPipeline();
    initBenchmarks();
    initDocsHub();
    initReveals();
  });
})();
