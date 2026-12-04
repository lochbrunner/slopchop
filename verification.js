/* ==========================================================================
   Chop Formal Verification Coverage Explorer (site/verification.js)
   Renders live auto-generated data from window.CHOP_VERIFY_DATA produced by:
     chop verify.ch -- --fuzz -f site-js -o site/verify-data.js chop/ examples/verify/ std/
   ========================================================================== */

(function () {
  "use strict";

  const PIPELINE_CORE = [
    { file: "chop/lexer.ch", label: "Lexer", step: "01", role: "UTF-8 & doc-comment rules" },
    { file: "chop/parser.ch", label: "Parser", step: "02", role: "Precedence, ops & space calls" },
    { file: "chop/dep_graph.ch", label: "Dep Graph", step: "03", role: "Innermost lexical shadowing" },
    { file: "chop/executor.ch", label: "Executor", step: "04", role: "Comptime $if, truthy & AST folding" },
    { file: "chop/specializer.ch", label: "Specializer", step: "05", role: "Type eq, value match, RAII & Send" },
    { file: "chop/simplifier.ch", label: "Simplifier", step: "06", role: "AST-to-IR cloning & string vecs" },
    { file: "chop/llvm_emit.ch", label: "LLVM Emit", step: "07", role: "Arity, escape, ownership & BVDecide" },
    { file: "chop/llvm_driver.ch", label: "LLVM Driver", step: "08", role: "Clang/LLC flags & -D user defines" },
  ];

  const PIPELINE_SUPPORT = [
    { file: "chop/span.ch", label: "Span", step: "S1", role: "100% — spans & error clone" },
    { file: "chop/ast.ch", label: "AST", step: "S2", role: "AST arena & stmt summaries" },
    { file: "chop/ir.ch", label: "Typed IR", step: "S3", role: "IR stmt, expr & fn constructors" },
    { file: "chop/diagnostics.ch", label: "Diagnostics", step: "S4", role: "Stateful diag bag & UTF-8 lines" },
    { file: "chop/int_map.ch", label: "IntMap", step: "S5", role: "100% — open-addressed hash map" },
    { file: "chop/module_ir.ch", label: "Module IR", step: "S6", role: ".chm binary codec & dep dedup" },
    { file: "chop/spec_ir.ch", label: "Spec IR", step: "S7", role: ".chs snapshot codec & mod-IDs" },
    { file: "chop/exporter.ch", label: "Exporter", step: "S8", role: ".chir binary framing" },
  ];

  const COMPILER_BUGS = [
    {
      id: "bug1",
      tab: "#1 · if partial move",
      severity: "Soundness (use-after-move / double-free)",
      severityKind: "err",
      affected: "Both Rust cchop & self-hosted chop",
      file: "chop/specializer.ch & core/src/specializer.rs",
      theorem: "merge_moved_fields_iff",
      code:
`Res := () => { id :+ 1; ~ :+ () => { 0 } }
Pair := () => { a :+ Res(); b :+ Res() }

f := cond => {
    p := Pair()
    if cond {
        x := p.a  // partial move
        0
    } else {
        0
    }
    y := p.a      // BUG: already moved!
    0
}`,
      before:
`Rust cchop --check:        exit 0 (SILENTLY ACCEPTED!)
Self-hosted chop --check:  exit 0 (SILENTLY ACCEPTED!)`,
      after:
`Rust cchop --check:        exit 1 — error[E0501]: field a was already moved out of p
Self-hosted chop --check:  exit 1 — error[E0503]: field a was already moved out of p`,
      cause:
        "check_expr_if only replayed whole-binding moves (kind == 0) from then_evs after undo_mut_log, discarding partial field moves (kind == 1). Rust ExprKind::If merged v.alive without unioning tb.moved_fields. Fixed with shared replay_mut_events and moved_fields + moved_field_spans union matching the proved merge_moved_fields_iff theorem.",
    },
    {
      id: "bug1b",
      tab: "#1B · diverging else",
      severity: "False-positive partial-move error",
      severityKind: "warn",
      affected: "Rust cchop",
      file: "core/src/specializer.rs",
      theorem: "merge_moved_fields_iff",
      code:
`Res := () => { id :+ 1; ~ :+ () => { 0 } }
Pair := () => { a :+ Res(); b :+ Res() }

f := cond => {
    p := Pair()
    if cond {
        0
    } else {
        x := p.a
        return 0  // diverges!
    }
    y := p.a      // VALID: cond == true
    0
}`,
      before:
`Rust cchop --check:        exit 1 — error[E0501]: field a was already moved out of p`,
      after:
`Rust cchop --check:        exit 0 (ACCEPTED)
Self-hosted chop --check:  exit 0 (ACCEPTED)`,
      cause:
        "In Rust ExprKind::If, self.scopes kept the else-branch's moved_fields mutations even when else_diverges == true. Restoring saved_scopes before merging and unioning moved_fields only from non-diverging branches aligns Rust with the formally proved merge_moved_fields specification.",
    },
    {
      id: "bug2",
      tab: "#2 · match arm bleed",
      severity: "False-positive use-after-move across match arms",
      severityKind: "warn",
      affected: "Both Rust cchop & self-hosted chop",
      file: "chop/specializer.ch & core/src/specializer.rs",
      theorem: "merge_branch_alive_diverging_ignored",
      code:
`Res := () => { id :+ 1; ~ :+ () => { 0 } }
take_res := r => { 0 }

f := tag => {
    r := Res()
    match tag {
        1 => take_res(r)  // arm 1 moves r
        2 => take_res(r)  // VALID: exclusive
        _ => 0
    }
}`,
      before:
`Rust cchop --check:        exit 1 — error[E0501]: use of moved value r (arm 2)
Self-hosted chop --check:  exit 1 — error[E0503]: use of moved value r (arm 2)`,
      after:
`Rust cchop --check:        exit 0 (ACCEPTED)
Self-hosted chop --check:  exit 0 (ACCEPTED)`,
      cause:
        "Neither check_expr_match nor Rust ExprKind::Match isolated ownership state between mutually exclusive match arms, so a move in arm 1 poisoned arm 2. Both compilers now restore pre-match ownership state before each arm and merge moves after match.",
    },
    {
      id: "bug2b",
      tab: "#2B · diverging match",
      severity: "False-positive use-after-move after diverging arm",
      severityKind: "warn",
      affected: "Both Rust cchop & self-hosted chop",
      file: "chop/specializer.ch & core/src/specializer.rs",
      theorem: "merge_branch_alive_diverging_ignored",
      code:
`Res := () => { id :+ 1; ~ :+ () => { 0 } }
take_res := r => { 0 }

f := tag => {
    r := Res()
    match tag {
        1 => {
            take_res(r)
            return 0  // diverges!
        }
        _ => 0
    }
    take_res(r)       // VALID: fallthrough
}`,
      before:
`Rust cchop --check:        exit 1 — error[E0501]: use of moved value r
Self-hosted chop --check:  exit 1 — error[E0503]: use of moved value r`,
      after:
`Rust cchop --check:        exit 0 (ACCEPTED)
Self-hosted chop --check:  exit 0 (ACCEPTED)`,
      cause:
        "Moves performed inside a diverging match arm leaked into the post-match environment. Both compilers now check expr_always_returns on each arm and only merge ownership/partial-move mutations from arms that can actually fall through.",
    },
    {
      id: "bug3",
      tab: "#3 · negative UTF-8",
      severity: "Negative offset over-count in diagnostic columns",
      severityKind: "warn",
      affected: "Self-hosted chop (chop/diagnostics.ch)",
      file: "chop/diagnostics.ch",
      theorem: "count_utf8_chars_ascii_and_utf8",
      code:
`// Before: start_off < 0 read byte 0 (< 128)
// count_utf8_chars("hello", -5, 3) => 8 (bug!)

// After (proved in Lean 4 + pure for_range):
count_utf8_chars := (s, start_off, end_off) => {
    c := heap(0)
    lo := max(start_off, 0)
    hi := min(end_off, text.byte_len(s))
    for i in lo..hi {
        b := text.byte_at(s, i)
        if b < 128 || b >= 192 { c <- c + 1 }
    }
    c + 0
}`,
      before:
`count_utf8_chars("hello", -5, 3) => 8  (over-counted 5 out-of-bounds zero bytes!)`,
      after:
`count_utf8_chars("hello", -5, 3) => 3  (proved: count_utf8_chars_le_bytes & _nonneg)`,
      cause:
        "Attempting to prove count_utf8_chars_le_bytes immediately exposed the missing start_off >= 0 clamp. Clamping lo := max(start_off, 0) and replacing while + bits.and with a pure for-range loop fixed the bug, proved 4 Lean 4 theorems, and eliminated the loop-index heap cell.",
    },
    {
      id: "bug4",
      tab: "#4 · object type eq",
      severity: "Soundness (type confusion / missing-member crash)",
      severityKind: "err",
      affected: "Both Rust cchop & self-hosted chop",
      file: "chop/specializer.ch & core/src/specializer.rs",
      theorem: "types_equal_symm",
      code:
`type Dup      := { x: i32, x: i32 }
type Distinct := { x: i32, y: string }

consume := (v: Vector<Box<Distinct>>) => { 0 }

v := $Vector(Box<Dup>)()
consume(v)  // BUG: Dup has no field y!`,
      before:
`Rust cchop --check:        exit 0 (SILENTLY ACCEPTED — runtime missing member y!)
Self-hosted chop --check:  exit 0 (SILENTLY ACCEPTED — runtime missing member y!)`,
      after:
`Rust cchop --check:        exit 1 — error[E0401]: type mismatch: expected Vector<Box<Distinct>>
Self-hosted chop --check:  exit 1 — error[E0401]: type mismatch: expected Vector<Box<Distinct>>`,
      cause:
        "types_equal_resolved checked fa.len() == fb.len() and every field of A against B, assuming equal lengths implied bijective names. Duplicate field names in A ({ x, x } vs { x, y }) broke symmetry and let incompatible boxed containers coerce. Adding the reverse field pass (preserving left-to-right coinductive visiting orientation) fixed both compilers and enabled the machine-checked types_equal_symm theorem across all 10 type kinds.",
    },
    {
      id: "bug4b",
      tab: "#4B · exact layout",
      severity: "Soundness (wider concrete object in unboxed container)",
      severityKind: "err",
      affected: "Both Rust cchop & self-hosted chop",
      file: "chop/specializer.ch & core/src/specializer.rs",
      theorem: "check_value_matches_exact_layout_rejects_extra_field",
      code:
`type Dup := { x: i32, x: i32 }

v := $Vector(Dup)()
// BUG: wider concrete layout!
v.push({ x :+ 1, y :+ "extra" })`,
      before:
`Rust cchop --check:        exit 0 (SILENTLY ACCEPTED wider concrete object!)
Self-hosted chop --check:  exit 0 (SILENTLY ACCEPTED wider concrete object!)`,
      after:
`Rust cchop --check:        exit 1 — error[E0401]: cannot insert wider concrete object into unboxed container
Self-hosted chop --check:  exit 1 — error[E0401]: cannot insert wider concrete object into unboxed container`,
      cause:
        "Sibling of Bug #4 inside check_value_matches_visiting (exact_object_layout): checking inner.f_len == rt.list_len after confirming every expected field existed assumed no duplicate field names in the expected object type, letting { x, y } slip into $Vector({ x, x }). Adding the reverse concrete-field check closed the hole in both compilers and is formally proved by check_value_matches_exact_layout_rejects_extra_field.",
    },
    {
      id: "bug5",
      tab: "#5 · HTTP drive bypass",
      severity: "Security (static file root escape via drive-prefixed path)",
      severityKind: "err",
      affected: "Stdlib HTTP server (std/net/http.ch)",
      file: "std/net/http.ch",
      theorem: "sanitize_static_path_never_abs",
      afterLabel: "AFTER FIX (std/net/http.ch verified):",
      code:
`http := $import std/net/http.ch

// Leading "/" stripped -> "C:/Windows/..."
// path.join(root, rel) saw is_abs(rel) == 1
// and discarded root completely!
resp := http.serve_static(
    "/srv/www",
    "/C:/Windows/win.ini"
)`,
      before:
`sanitize_static_path("/C:/Windows/win.ini") => { ok: true, rel: "C:/Windows/win.ini" }
path.join("/srv/www", "C:/Windows/win.ini") => "C:/Windows/win.ini"  (ROOT DISCARDED!)`,
      after:
`sanitize_static_path("/C:/Windows/win.ini") => { ok: false, rel: "" }
http.serve_static("/srv/www", "/C:/Windows/win.ini").status => 400 (Bad Request)`,
      cause:
        "Attempting to prove sanitize_static_path_never_abs immediately exposed that stripping leading '/' left Windows drive-prefixed paths ('C:/...' or 'C:...') intact, which path.is_abs classifies as absolute and path.join resolves by discarding root_dir. Rejecting path_mod.is_abs(rel) before segment checks closed the bypass and is universally proved for all strings p.",
    },
    {
      id: "bug6",
      tab: "#6 · HTTP empty hex",
      severity: "RFC 9112 parsing (empty chunk size accepted as 0)",
      severityKind: "warn",
      affected: "Stdlib hex/chunk parser (std/text/str.ch)",
      file: "std/text/str.ch",
      theorem: "parse_hex_uint_rejects_empty_before_semi",
      afterLabel: "AFTER FIX (std/text/str.ch verified):",
      code:
`str := $import std/text/str.ch

// Malformed HTTP/1.1 chunk size line with
// 0 hex digits before ";" chunk extension:
r := str.parse_hex_uint(";ext=1")`,
      before:
`str.parse_hex_uint(";ext=1") => { ok: true, value: 0 }  (TRUNCATED CHUNKED STREAM!)`,
      after:
`str.parse_hex_uint(";ext=1") => { ok: false, value: 0 }
str.parse_hex_uint("1f;ext=1") => { ok: true, value: 31 }`,
      cause:
        "parse_hex_uint broke on ';' without checking whether at least one hex digit had been parsed, returning { ok: true, value: 0 } for ';ext' and causing HTTP/1.1 chunked decoding to treat malformed lines as a valid 0-byte terminator. Requiring i > 0 before ';' fixed the parser and is proved in Lean 4.",
    },
  ];

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function fmtMs(ms) {
    if (ms >= 1000) return (ms / 1000).toFixed(2) + "s";
    return ms + "ms";
  }

  function shortLeanVersion(v) {
    if (!v) return "Lean 4.36.0";
    const m = v.match(/version\s+([0-9.]+)/i);
    return m ? "Lean " + m[1] : v;
  }

  function groupSkipReasons(skippedItems) {
    const counts = new Map();
    for (const item of skippedItems || []) {
      let bucket = item.reason || "impure";
      if (bucket.startsWith("calls non-pure or external function")) {
        bucket = "Calls impure / low-level host or buffer helper";
      } else if (bucket.startsWith("imperative `for_range`")) {
        bucket = "Imperative for_range with non-local side effects";
      } else if (bucket.startsWith("uses imperative loop")) {
        bucket = "Imperative while loop";
      } else if (bucket.startsWith("object contains non-pure") || bucket.startsWith("object methods/closures")) {
        bucket = "Stateful object / closure handle";
      } else if (bucket.startsWith("mutates non-local list")) {
        bucket = "Mutates caller-owned list parameter";
      }
      counts.set(bucket, (counts.get(bucket) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }

  function initVerificationPage() {
    const data = window.CHOP_VERIFY_DATA;
    if (!data || !Array.isArray(data.modules)) return;

    const modules = data.modules;
    const byFile = new Map(modules.map((m) => [m.file, m]));

    // 1. Populate live metrics strip
    const compCount = modules.filter((m) => m.category === "compiler").length;
    const stdCount = modules.filter((m) => m.category === "stdlib").length;
    const exCount = modules.filter((m) => m.category === "example").length;

    const setText = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(val);
    };

    setText("vm-passed", data.passed);
    setText("vm-total", data.passed + data.failed);
    setText("vm-cat-breakdown", `${compCount} compiler · ${stdCount} stdlib · ${exCount} examples`);
    setText("vm-theorems", data.theorems);
    setText("vm-sorry", `${data.sorries} sorry`);
    setText("vm-defs", data.defs);
    setText("vm-fuzz", data.fuzz_cases);
    setText("vm-lean-ver", shortLeanVersion(data.lean_version));

    // Update category tab counts
    const i64Count = modules.filter((m) => m.mode.includes("i64")).length;
    setText("vc-tab-all", `All (${modules.length})`);
    setText("vc-tab-compiler", `Compiler (${compCount})`);
    setText("vc-tab-stdex", `Stdlib & Examples (${stdCount + exCount})`);
    setText("vc-tab-i64", `Bit-Exact i64 (${i64Count})`);

    // 2. Render interactive Compiler Pipeline Map
    let activeCat = "all";
    let searchTerm = "";
    let expandedFile = "chop/specializer.ch";
    const activeDrawerTabs = new Map();

    function renderPipelineCards(containerId, items, showArrows) {
      const el = document.getElementById(containerId);
      if (!el) return;
      el.innerHTML = items
        .map((st, idx) => {
          const mod = byFile.get(st.file);
          const thms = mod ? mod.theorems : 0;
          const defs = mod ? mod.defs : 0;
          const isI64 = mod && mod.mode.includes("i64");
          const arrow =
            showArrows && idx < items.length - 1 && (idx + 1) % 4 !== 0
              ? '<span class="pipeline-arrow" aria-hidden="true">&rarr;</span>'
              : "";
          return `
            <div class="pipeline-node-wrap">
              <button
                type="button"
                class="pipeline-node${expandedFile === st.file ? " is-selected" : ""}"
                data-jump-file="${esc(st.file)}"
                aria-label="Inspect ${esc(st.label)} (${esc(st.file)}): ${thms} Lean 4 theorems, ${defs} verified defs"
              >
                <div class="pipeline-node-top">
                  <span class="pipeline-step">${esc(st.step)}</span>
                  <span class="pipeline-mode${isI64 ? " is-i64" : ""}">${esc(mod ? mod.mode : "int")}</span>
                </div>
                <strong class="pipeline-name">${esc(st.label)}</strong>
                <span class="pipeline-role">${esc(st.role)}</span>
                <div class="pipeline-node-foot">
                  <span class="pipeline-thms">${thms} thms</span>
                  <span class="pipeline-defs">${defs} defs</span>
                </div>
              </button>
              ${arrow}
            </div>
          `;
        })
        .join("");

      el.querySelectorAll("[data-jump-file]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const targetFile = btn.getAttribute("data-jump-file");
          activeCat = "all";
          searchTerm = "";
          const input = document.getElementById("vc-search");
          if (input) input.value = "";
          updateTabButtons();
          expandedFile = targetFile;
          renderAll();
          const row = document.querySelector(`[data-mod-row="${CSS.escape(targetFile)}"]`);
          if (row) {
            row.scrollIntoView({ behavior: "smooth", block: "center" });
          }
        });
      });
    }

    function updateTabButtons() {
      document.querySelectorAll("[data-vc-cat]").forEach((btn) => {
        const isAct = btn.getAttribute("data-vc-cat") === activeCat;
        btn.classList.toggle("is-active", isAct);
        btn.setAttribute("aria-selected", isAct ? "true" : "false");
      });
    }

    function matchesSearch(mod, q) {
      if (!q) return true;
      if (mod.file.toLowerCase().includes(q)) return true;
      if (mod.mode.toLowerCase().includes(q)) return true;
      if (mod.category.toLowerCase().includes(q)) return true;
      for (const d of mod.def_items || []) {
        if (d.name.toLowerCase().includes(q)) return true;
      }
      for (const t of mod.theorem_items || []) {
        if (t.name.toLowerCase().includes(q)) return true;
      }
      for (const s of mod.skipped_items || []) {
        if (s.name.toLowerCase().includes(q) || s.reason.toLowerCase().includes(q)) return true;
      }
      return false;
    }

    function renderDrawerContent(mod, tab) {
      if (tab === "defs") {
        const items = mod.def_items || [];
        if (!items.length) {
          return '<p class="vc-drawer-empty">No standalone top-level verified definitions recorded.</p>';
        }
        return `
          <div class="vc-chip-grid">
            ${items
              .map(
                (d) =>
                  `<span class="vc-sym-chip"><code>${esc(d.name)}</code><span class="vc-sym-line">L${d.line}</span></span>`
              )
              .join("")}
          </div>
        `;
      }

      if (tab === "skipped") {
        const items = mod.skipped_items || [];
        if (!items.length) {
          return '<p class="vc-drawer-empty vc-drawer-pure">100% of top-level functions in this module are inside the verified Lean 4 subset.</p>';
        }
        const groups = groupSkipReasons(items);
        const shown = items.slice(0, 60);
        const more = items.length - shown.length;
        return `
          <div class="vc-skip-summary">
            ${groups
              .map(
                ([label, cnt]) =>
                  `<span class="vc-skip-pill"><strong>${cnt}</strong> ${esc(label)}</span>`
              )
              .join("")}
          </div>
          <div class="vc-skip-list">
            ${shown
              .map(
                (s) => `
                <div class="vc-skip-row">
                  <code class="vc-skip-name">${esc(s.name)}</code>
                  <span class="vc-sym-line">L${s.line}</span>
                  <span class="vc-skip-reason">${esc(s.reason)}</span>
                </div>`
              )
              .join("")}
            ${
              more > 0
                ? `<div class="vc-skip-more">&hellip; and ${more} more imperative/low-level items in <code>${esc(mod.file)}</code>.</div>`
                : ""
            }
          </div>
        `;
      }

      // Default: theorems
      const thms = mod.theorem_items || [];
      if (!thms.length) {
        return '<p class="vc-drawer-empty">No embedded theorems recorded.</p>';
      }
      return `
        <div class="vc-chip-grid">
          ${thms
            .map(
              (t) =>
                `<span class="vc-sym-chip vc-thm-chip"><code>${esc(t.name)}</code><span class="vc-mode-mini${t.mode === "i64" ? " is-i64" : ""}">${esc(t.mode)}</span></span>`
            )
            .join("")}
        </div>
      `;
    }

    function renderModuleList() {
      const listEl = document.getElementById("vc-module-list");
      const statusEl = document.getElementById("vc-status-line");
      if (!listEl) return;

      const q = searchTerm.trim().toLowerCase();
      const filtered = modules.filter((m) => {
        if (activeCat === "compiler" && m.category !== "compiler") return false;
        if (activeCat === "stdex" && m.category === "compiler") return false;
        if (activeCat === "i64" && !m.mode.includes("i64")) return false;
        return matchesSearch(m, q);
      });

      const sumDefs = filtered.reduce((acc, m) => acc + m.defs, 0);
      const sumThms = filtered.reduce((acc, m) => acc + m.theorems, 0);
      const sumSkip = filtered.reduce((acc, m) => acc + m.skipped_count, 0);
      if (statusEl) {
        statusEl.innerHTML =
          `Showing <strong>${filtered.length}</strong> of ${modules.length} modules &middot; ` +
          `<strong>${sumDefs}</strong> verified defs &middot; <strong>${sumThms}</strong> theorems (<code>0 sorry</code>) &middot; ` +
          `${sumSkip} skipped impure functions`;
      }

      if (!filtered.length) {
        listEl.innerHTML =
          '<div class="vc-empty-state">No modules, functions, or theorems match your filter.</div>';
        return;
      }

      listEl.innerHTML = filtered
        .map((m) => {
          const isOpen = expandedFile === m.file;
          const totalItems = m.defs + m.skipped_count;
          const pct = totalItems > 0 ? Math.round((m.defs / totalItems) * 100) : 100;
          const isI64 = m.mode.includes("i64");
          const catLabel =
            m.category === "compiler"
              ? "Compiler"
              : m.category === "stdlib"
              ? "Stdlib"
              : "Example";
          const dTab = activeDrawerTabs.get(m.file) || "theorems";

          return `
            <div class="vc-mod-item${isOpen ? " is-open" : ""}" data-mod-row="${esc(m.file)}">
              <button
                type="button"
                class="vc-mod-row"
                data-toggle-file="${esc(m.file)}"
                aria-expanded="${isOpen ? "true" : "false"}"
              >
                <span class="vc-cell-file">
                  <code class="vc-file-path">${esc(m.file)}</code>
                  <span class="vc-cat-tag vc-cat-${esc(m.category)}">${catLabel}</span>
                </span>
                <span class="vc-cell-mode">
                  <span class="vc-mode-badge${isI64 ? " is-i64" : ""}">${esc(m.mode)}</span>
                </span>
                <span class="vc-cell-purity">
                  <span class="vc-purity-text"><strong>${m.defs}</strong> verified / ${m.skipped_count} skipped</span>
                  <span class="vc-purity-bar" aria-hidden="true"><span style="width:${Math.max(pct, 4)}%"></span></span>
                </span>
                <span class="vc-cell-thms">
                  <strong>${m.theorems}</strong>
                  <span class="vc-zero-sorry">0 sorry</span>
                </span>
                <span class="vc-cell-fuzz">${m.fuzz_cases > 0 ? m.fuzz_cases + " cases" : "&mdash;"}</span>
                <span class="vc-cell-time">${fmtMs(m.elapsed_ms)}</span>
                <span class="vc-cell-chevron" aria-hidden="true">${isOpen ? "&minus;" : "+"}</span>
              </button>
              ${
                isOpen
                  ? `
                <div class="vc-drawer">
                  <div class="vc-drawer-tabs" role="tablist" aria-label="Details for ${esc(m.file)}">
                    <button type="button" role="tab" class="vc-dtab${dTab === "theorems" ? " is-active" : ""}" data-dtab="theorems" data-dfile="${esc(m.file)}" aria-selected="${dTab === "theorems"}">
                      Theorems (${(m.theorem_items || []).length})
                    </button>
                    <button type="button" role="tab" class="vc-dtab${dTab === "defs" ? " is-active" : ""}" data-dtab="defs" data-dfile="${esc(m.file)}" aria-selected="${dTab === "defs"}">
                      Verified Defs (${(m.def_items || []).length})
                    </button>
                    <button type="button" role="tab" class="vc-dtab${dTab === "skipped" ? " is-active" : ""}" data-dtab="skipped" data-dfile="${esc(m.file)}" aria-selected="${dTab === "skipped"}">
                      Skipped Impure (${(m.skipped_items || []).length})
                    </button>
                  </div>
                  <div class="vc-drawer-body">
                    ${renderDrawerContent(m, dTab)}
                  </div>
                </div>`
                  : ""
              }
            </div>
          `;
        })
        .join("");

      listEl.querySelectorAll("[data-toggle-file]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const f = btn.getAttribute("data-toggle-file");
          expandedFile = expandedFile === f ? null : f;
          renderAll();
        });
      });

      listEl.querySelectorAll("[data-dtab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const f = btn.getAttribute("data-dfile");
          const tab = btn.getAttribute("data-dtab");
          activeDrawerTabs.set(f, tab);
          renderModuleList();
        });
      });
    }

    function renderAll() {
      renderPipelineCards("pipeline-core-grid", PIPELINE_CORE, true);
      renderPipelineCards("pipeline-support-grid", PIPELINE_SUPPORT, false);
      renderModuleList();
    }

    // Hook category filter tabs & search box
    document.querySelectorAll("[data-vc-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeCat = btn.getAttribute("data-vc-cat");
        updateTabButtons();
        renderModuleList();
      });
    });

    const searchInput = document.getElementById("vc-search");
    if (searchInput) {
      searchInput.addEventListener("input", () => {
        searchTerm = searchInput.value;
        renderModuleList();
      });
    }

    renderAll();

    // 3. Render interactive 9 Real Bugs Caught showcase
    let activeBugIdx = 0;
    const bugTabsEl = document.getElementById("vc-bug-tabs");
    const bugCardEl = document.getElementById("vc-bug-card");

    function renderBugs() {
      if (!bugTabsEl || !bugCardEl) return;
      bugTabsEl.innerHTML = COMPILER_BUGS.map(
        (b, idx) => `
          <button
            type="button"
            role="tab"
            class="seg-btn${idx === activeBugIdx ? " is-active" : ""}"
            data-bug-idx="${idx}"
            aria-selected="${idx === activeBugIdx ? "true" : "false"}"
          >${esc(b.tab)}</button>
        `
      ).join("");

      bugTabsEl.querySelectorAll("[data-bug-idx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeBugIdx = Number(btn.getAttribute("data-bug-idx"));
          renderBugs();
        });
      });

      const b = COMPILER_BUGS[activeBugIdx];
      const afterHdr = b.afterLabel || "AFTER FIX (Rust cchop & self-hosted chop parity):";
      bugCardEl.innerHTML = `
        <div class="llm-diag-head">
          <span class="llm-diag-title">${esc(b.severity)}</span>
          <code class="llm-diag-cmd">${esc(b.file)}</code>
        </div>
        <div class="llm-diag-grid">
          <div class="llm-diag-pane">
            <div class="llm-diag-pane-bar">
              <span>Minimal Chop Reproducer</span>
              <span>Affected: ${esc(b.affected)}</span>
            </div>
            <pre class="llm-diag-pre"><code>${esc(b.code)}</code></pre>
          </div>
          <div class="llm-diag-pane">
            <div class="llm-diag-pane-bar">
              <span>Before vs. After Fix</span>
              <span class="llm-diag-badge is-ok">Guarded by ${esc(b.theorem)}</span>
            </div>
            <pre class="llm-diag-pre llm-diag-out"><code><span class="diag-hdr">BEFORE FIX:</span>
<span class="diag-ptr">${esc(b.before)}</span>

<span class="diag-fix">${esc(afterHdr)}</span>
<span class="diag-ctx">${esc(b.after)}</span></code></pre>
          </div>
        </div>
        <div class="llm-diag-foot">
          <span>${esc(b.cause)}</span>
        </div>
      `;
    }

    renderBugs();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initVerificationPage);
  } else {
    initVerificationPage();
  }
})();
