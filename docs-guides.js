/* ==========================================================================
   Chop Core Language & Toolchain Reference Guides (MSDN / Microsoft Learn Style)
   Covers Core Language Features (6 guides) and Execution / Build / Pipeline /
   Dev Tooling Approaches (5 guides). Loaded exclusively by docs.html.
   ========================================================================== */

window.CHOP_DOCS_GUIDES = (() => {
  "use strict";

  const sections = [
    {
      id: "language",
      label: "Language",
      summary: "Core Chop language features: expression-oriented bindings, structural typing & uniform `$obj` / `$fn` reflection, compile-time `$if` & idiomatic decorators, zero-GC RAII ownership, static Send concurrency, lexical environments, and generics.",
      items: ["syntax", "types", "comptime", "ownership", "concurrency", "effects"]
    },
    {
      id: "toolchain",
      label: "Toolchain",
      summary: "Interpreter, Hybrid Tier-0/Tier-1 VM, standalone LLVM AOT builds, build-as-code (build.ch), content-addressed caching, compiler pipeline, VS Code extension, Jupyter notebooks, and built-in dev tooling.",
      items: ["execution", "build", "pipeline", "tools", "editors"]
    }
  ];

  const guides = {
    /* ==================== LANGUAGE ==================== */
    "language/syntax": {
      id: "language/syntax",
      section: "language",
      slug: "syntax",
      navTitle: "Syntax & Bindings",
      title: "Syntax, Bindings & Expressions",
      tag: "BIND",
      summary: "Expression-oriented blocks, explicit private vs exported bindings (:= / :+), opt-in heap cells, closures, custom operators, and single-allocation string interpolation.",
      meta: [
        { k: "Paradigm", v: "Expression-Oriented" },
        { k: "Mutability", v: "Explicit (<- / heap)" },
        { k: "Strings", v: "s\"...${expr}\" Join" },
        { k: "Targets", v: "Native + WASM" }
      ],
      overview: [
        "Chop uses a compact, orthogonal syntax where functions, modules, and object literals share the exact same block grammar. Inside any block or module, `:=` creates a private local binding whereas `:+` exports a field or symbol publicly — eliminating separate `struct`, `module`, and `export` keyword hierarchies.",
        "Every control-flow construct (`if ... else`, `match`, block expressions) yields a value. Local bindings are immutable by default; mutable updates use the explicit reassignment arrow `<-`, and shared mutable cells within a single thread are created explicitly via `heap(initial)`."
      ],
      tables: [
        {
          id: "operators",
          heading: "Core Binding & Expression Forms",
          columns: ["Form", "Role", "Semantics"],
          rows: [
            ["`x := expr`", "Private binding", "Binds `x` in the current lexical scope; never exported from an object or module."],
            ["`x :+ expr`", "Exported field / symbol", "Declares and exports `x` as a public member of the enclosing object or `.ch` module."],
            ["`x <- expr`", "Reassignment", "Mutates an existing mutable binding or `heap(...)` cell in place."],
            ["`heap(val)`", "Thread-local mutable cell", "Allocates a mutable cell usable across nested closures on the same thread (statically `!Send`)."],
            ["`(a, b) => expr`", "Closure / function", "First-class function literal; braces `{ ... }` return the final expression."],
            ["`s\"hi ${name}\"`", "String interpolation", "Compiles multi-part interpolation into a single `chop_str_join` allocation with fast integer formatting."],
            ["`for i in a..b`", "Range & labeled loops", "Half-open range `[a, b)` iteration supporting labeled `break` and `continue`."],
            ["`//!` / `///` / `/** */`", "AST doc comments", "Rust-style Markdown module (`//!`) and declaration (`///`, `/** */`) docstrings stored in the AST & `.chm` v5, powering LSP hover, MCP outlines, and `chop doc.ch`."]
          ]
        }
      ],
      remarks: [
        {
          kind: "note",
          title: "Uniform object and module syntax",
          body: "A `.ch` file is evaluated like an object constructor body: every top-level `:+` declaration becomes an exported member when another file writes `mod := $import ./file.ch`, while every `:=` helper stays strictly file-private."
        },
        {
          kind: "important",
          title: "Explicit operator overloading and methods",
          body: "Objects export both methods (`norm :+ () => ...`) and custom operator implementations (`+ :+ other => ...`) using the same `:+` syntax, resolved statically during specialization with zero dynamic dispatch overhead."
        }
      ],
      examples: [
        {
          title: "Private helpers (:=) vs exported members (:+)",
          desc: "Construct a self-contained object using the exact same block grammar that `.ch` modules use.",
          code: `make_counter := start => {
    // Private mutable cell — inaccessible outside this object
    count := heap(start)

    // Exported public methods using :+
    inc :+ step => {
        count <- count + step
        count + 0
    }
    value :+ () => count + 0
}

c := make_counter(10)
stdout s"after +5 -> \${c.inc(5)}"
stdout s"current  -> \${c.value()}"`,
          output: `after +5 -> 15
current  -> 15`,
          playgroundId: "objects-functions"
        },
        {
          title: "Custom infix operators on value objects",
          desc: "Define vector addition directly with `+ :+ other => ...` and combine it with expression-oriented `if`.",
          code: `Vec2 := (x: f64, y: f64) => {
    x :+ x
    y :+ y
    + :+ other => Vec2(x + other.x, y + other.y)
    str :+ () => s"(\${x}, \${y})"
}

a := Vec2(1.5, 2.0)
b := Vec2(2.5, 4.0)
sum := a + b
stdout sum.str()`,
          output: "(4, 6)",
          playgroundId: "methods-operators"
        },
        {
          title: "Single-allocation string interpolation & control flow",
          desc: "Evaluate `if ... else` as an expression directly inside `s\"...\"` templates.",
          code: `describe := n => {
    kind := if n == 0 "zero" else if n > 0 "positive" else "negative"
    s"n=\${n} (\${kind})"
}

for v in [-3, 0, 7] {
    stdout describe(v)
}`,
          output: `n=-3 (negative)
n=0 (zero)
n=7 (positive)`,
          playgroundId: "interpolation"
        }
      ],
      seeAlso: [
        { kind: "guide", id: "language/types", label: "Types & Reflection" },
        { kind: "guide", id: "language/ownership", label: "Ownership & RAII" },
        { kind: "module", id: "text/json", label: "std/text/json.ch" }
      ]
    },

    "language/types": {
      id: "language/types",
      section: "language",
      slug: "types",
      navTitle: "Types & Reflection",
      title: "Structural Types, Unions & Reflection",
      tag: "TYPE",
      summary: "Whole-program iterative specialization, structural type aliases, exhaustive union pattern matching, object spread, and uniform `$obj` / `$fn` reflection.",
      meta: [
        { k: "Type System", v: "Structural + Specialized" },
        { k: "Unions", v: "Exhaustive match" },
        { k: "Reflection", v: "Uniform $obj / $fn" },
        { k: "Overhead", v: "Zero When Unused" }
      ],
      overview: [
        "Chop infers concrete types iteratively across your entire module graph inside the Specializer (`chop/specializer.ch`). You write concise, readable code without repeating obvious annotations, yet every function call, union branch, and field access is statically typed and monomorphized before LLVM code generation.",
        "Instead of procedural derive macros or heavy RTTI, Chop provides first-class reflection with the `$` prefix for both **objects** (`$obj.members`, `$fields_of`) and **functions/closures** (`$fn`). Generic libraries like `std/text/json.ch`, `std/sys/cli.ch`, and `std/sys/ffi.ch` inspect record fields directly at specialization time, while higher-order decorators and tracers inspect `$fn` (`name`, `is_named`, `arity`, `variadic`, `params`) identically across the interpreter, Hybrid VM, and native LLVM binaries."
      ],
      tables: [
        {
          id: "type-forms",
          heading: "Type & Reflection Constructs",
          columns: ["Construct", "Purpose", "Details"],
          rows: [
            ["`type Point := { x: f64, y: f64 }`", "Structural type alias", "Matches any object exporting `x: f64` and `y: f64` regardless of constructor name."],
            ["`match val { arm => ... }`", "Structural union match", "Narrows union variants statically by shape (`{ ok: T }` vs `{ err: string }`) with compile-time checking."],
            ["`{ ..base, extra :+ 1 }`", "Object spread & extension", "Composes new records from existing shapes while keeping fields strongly typed."],
            ["`$obj.members`", "Object reflection", "Iterates an object's exported fields (`member.name`, `member.type.name`, `member.value`, `member.isLast`) at specialization time."],
            ["`$fn`", "Uniform function reflection", "Returns `{ name, is_named, arity, variadic, params }` for any function, method, or closure (`params` items expose `name`, `type.name`, `variadic`, `isLast`)."],
            ["`i8..i64`, `u8..u64`, `f32`, `f64`, `bool`, `string`", "Scalar primitives", "Unboxed native machine primitives lowered directly to LLVM scalar types."]
          ]
        }
      ],
      remarks: [
        {
          kind: "note",
          title: "Zero-cost monomorphization & opt-in function metadata",
          body: "Reflection loops over `$obj.members` are unrolled per concrete record shape into flat straight-line native code. Function metadata globals for `$fn` are emitted only when a program actually uses reflection (`has_reflect`), adding zero overhead otherwise."
        },
        {
          kind: "important",
          title: "No special-case magic for anonymous lambdas",
          body: "Named functions (`add := (a, b) => ...`) and object methods (`greet :+ ...`) report `is_named = true` and `name = \"add\"` / `\"greet\"`. Anonymous inline lambdas (`x => x * 2`) honestly report `is_named = false` and `name = \"\"` — never stealing an outer variable name behind the scenes."
        },
        {
          kind: "note",
          title: "Structural compatibility without inheritance hierarchies",
          body: "Chop favors composition (object spread + structural interfaces + `$Box(Interface)`) over class inheritance trees — keeping code easy for both humans and AI agents to refactor locally."
        }
      ],
      examples: [
        {
          title: "Structural union narrowing with match",
          desc: "Represent fallible results as plain structural records and branch exhaustively with `match`.",
          code: `divide := (a: f64, b: f64) => {
    if b == 0.0 {
        { err :+ "division by zero" }
    } else {
        { ok :+ a / b }
    }
}

show := res => match res {
    hit:  { ok: f64 }     => stdout s"value = \${hit.ok}"
    fail: { err: string } => stdout s"error = \${fail.err}"
}

show(divide(21.0, 3.0))
show(divide(1.0, 0.0))`,
          output: `value = 7
error = division by zero`,
          playgroundId: "unions-match"
        },
        {
          title: "Generic JSON serializer in 12 lines via $obj reflection",
          desc: "Inspect any object's exported fields, names, and types at compile time — no derive attributes required.",
          code: `jsonify := obj => {
    stdout "{"
    for member in $obj.members {
        value := match member.type.name {
            "i32"    => member.value
            "f32"    => member.value
            "string" => "\\"" + member.value + "\\""
        }
        line := "  \\"" + member.name + "\\": " + value
        stdout if member.isLast line else line + ","
    }
    stdout "}"
}

jsonify({ age: i32 :+ 42, name: string :+ "Ada", score: f32 :+ 12.5 })`,
          output: `{
  "age": 42,
  "name": "Ada",
  "score": 12.5
}`,
          playgroundId: "reflection-jsonify"
        },
        {
          title: "Uniform function reflection ($fn) on named functions, variadics, lambdas & methods",
          desc: "Inspect any callable's name, arity, variadic status, and typed parameter list uniformly across interpreter, Hybrid VM, and LLVM.",
          code: `inspect := f => {
    m := $f
    stdout s"name='\${m.name}' named=\${m.is_named} arity=\${m.arity} var=\${m.variadic}"
    for p in m.params {
        stdout s"  param \${p.name}:\${p.type.name} var=\${p.variadic} last=\${p.isLast}"
    }
}

add := (a: i32, b: i32) => a + b
inspect(add)

sum_tail := (head: i32, ..rest) => head
inspect(sum_tail)

// Anonymous inline lambda honestly has is_named = false, name = ""
inspect(x => x * 2)

// Object method carries its method name
greeter := { greet :+ who => s"hello \${who}" }
m := greeter.greet
inspect(m)`,
          output: `name='add' named=1 arity=2 var=0
  param a:i32 var=0 last=0
  param b:i32 var=0 last=1
name='sum_tail' named=1 arity=1 var=1
  param head:i32 var=0 last=0
  param rest:any var=1 last=1
name='' named=0 arity=1 var=0
  param x:any var=0 last=1
name='greet' named=1 arity=1 var=0
  param who:any var=0 last=1`,
          playgroundId: "decorators-fn-reflect"
        },
        {
          title: "Composing records with type extensions",
          desc: "Extend existing record shapes cleanly without brittle class hierarchies.",
          code: `Base := name => { name :+ name }
Tagged := (name, role) => {
    ..Base(name)
    role :+ role
}

u := Tagged("worker-1", "orchestrator")
stdout s"\${u.name} [\${u.role}]"`,
          output: "worker-1 [orchestrator]",
          playgroundId: "type-extensions"
        }
      ],
      seeAlso: [
        { kind: "guide", id: "language/comptime", label: "Comptime $if & Decorators" },
        { kind: "guide", id: "language/effects", label: "Effects & Generics" },
        { kind: "module", id: "text/json", label: "std/text/json.ch" },
        { kind: "module", id: "sys/ffi", label: "std/sys/ffi.ch" }
      ]
    },

    "language/comptime": {
      id: "language/comptime",
      section: "language",
      slug: "comptime",
      navTitle: "Comptime $if & Decorators",
      title: "Compile-Time $if, $args & Idiomatic Decorators",
      tag: "CTFE",
      summary: "Pre-resolution `$if` conditional compilation integrated with `$args` and `-D` flags, plus idiomatic higher-order decorators built on space-calls and uniform `$fn` reflection — zero `@` syntax.",
      meta: [
        { k: "Conditional Build", v: "$if / else $if / else" },
        { k: "Build Flags", v: "$args & -D key[=val]" },
        { k: "Pruning Phase", v: "Before $import & Types" },
        { k: "Decorators", v: "Space-Call + $fn" }
      ],
      overview: [
        "Across Chop, a leading `$` consistently marks compile-time constructs (`$import`, `$for`, `$args`, `$if`, `$obj`, `$fn`). Compile-time `$if` mirrors runtime `if` syntax so there is no separate preprocessor or attribute DSL, while evaluating strictly before `$import` resolution and type specialization — letting you gate test suites, platform modules, or debug helpers just like Rust's `#[cfg(test)]`.",
        "Untaken `$if` branches are completely pruned from the AST: missing `$import` paths or disabled code inside an untaken branch are never loaded, specialized, or emitted. Absent `$args` fields evaluate falsy (`$if $args.test`), `$`-prefixed bindings (`$test := $args.test`) fold cleanly, and runtime or non-boolean conditions are rejected at compile time with `E0602`.",
        "Instead of copying Python's `@decorator` syntax, Chop decorators are ordinary higher-order functions applied via Chop's uniform space-call syntax (`logged double`, `logged x => { ... }`, stacked `outer inner (a, b) => ...`, and parameterized `tagged(\"mul\") (a, b) => a * b`) paired with uniform `$fn` reflection."
      ],
      tables: [
        {
          id: "comptime-forms",
          heading: "Compile-Time $if & $args Forms",
          columns: ["Form", "Position / Trigger", "Behavior"],
          rows: [
            ["`$if cond { ... } else { ... }`", "Statement position", "Evaluated before `$import` resolution; splices taken bindings and `:+` exports directly into the enclosing scope."],
            ["`val := $if a { x } else $if b { y } else { z }`", "Expression position", "Replaces the `$if` node with the chosen branch expression before specialization."],
            ["`{ host :+ \"...\", $if $test { port :+ 9090 } }`", "Object literal item", "Conditionally includes or omits exported `:+` fields and private items inside record literals."],
            ["`$test := $args.test`", "Comptime binding", "Binds a compile-time alias readable inside `$if`; missing `$args` fields evaluate falsy (`false`)."],
            ["`-D test` / `-D mode=prod` / `-D level=2`", "`build.ch` CLI flags", "Populates `$args` (`bool`, `int`, or `string`) via `build(..., defines = [...])`, overriding `args = { ... }`."],
            ["`$if runtime_flag { ... }` / `$if 42 { ... }`", "Static check (`E0602`)", "Compile-time error — `$if` conditions must be pure compile-time expressions evaluating to `bool`."]
          ]
        },
        {
          id: "decorator-forms",
          heading: "Idiomatic Chop Decorator Patterns (No @ Syntax)",
          columns: ["Pattern", "Desugars To", "Notes"],
          rows: [
            ["`traced := logged double`", "`logged(double)`", "`$fn.is_named` is `true` and `$fn.name` is `\"double\"`."],
            ["`traced := logged x => { x * 2 }`", "`logged(x => { x * 2 })`", "Inline lambda honestly reports `$fn.is_named == false`, `$fn.name == \"\"`."],
            ["`f := outer inner (a, b) => a + b`", "`outer(inner((a, b) => a + b))`", "Right-to-left decorator stacking using standard space-calls."],
            ["`mul := tagged(\"mul\") (a, b) => a * b`", "`tagged(\"mul\")((a, b) => a * b)`", "Parameterized decorator space-call; `fmt.ch` preserves the space before `(a, b) =>`."]
          ]
        }
      ],
      remarks: [
        {
          kind: "important",
          title: "Sound incremental caching across -D flag changes",
          body: "The `.chm` (v4) dependency header records whether a module contains `$if`. Whenever a module uses `$if` or active `$args` / `-D` overrides, the compiler prunes `$if` with the current `$args` before resolving imports and bypasses stale `.chs` specialization entries — switching `-D test` on and off in the same cache directory is always exact."
        },
        {
          kind: "note",
          title: "Consistent across all 5 execution engines",
          body: "`$if` pruning, `$args` / `-D` propagation, parameterized decorators, and `$fn` reflection behave identically across Stage 0 (`ichop`, `cchop` LLVM), Stage 1/2 self-hosted Hybrid VM (Tier 0 interpreter + Tier 1 `.so` JIT), and standalone LLVM AOT binaries."
        }
      ],
      examples: [
        {
          title: "Conditional compilation with $if, $args & pruned $import",
          desc: "Untaken `$if` branches never resolve `$import` or type-check; works in statement, expression, and object-field positions.",
          code: `$args := {
    test  :+ true
    mode  :+ "prod"
    level :+ 2
}

$test := $args.test
$mode := $args.mode

$if $test {
    helper := x => x + 10
    stdout s"test_on:\${helper(5)}"
} else {
    // Pruned before $import resolution and specialization!
    missing := $import ./does_not_exist_comptime.ch
    stdout unknown_var_never_checked
}

tier := $if $mode == "prod" && $args.level >= 2 {
    "prod-hi"
} else $if $mode == "prod" {
    "prod-lo"
} else {
    "dev"
}
stdout s"tier:\${tier}"

cfg := {
    host :+ "localhost"
    $if $test { port :+ 9090 } else { port :+ 80 }
    $if !$args.absent_flag { tls :+ false }
}
stdout s"cfg:\${cfg.host}:\${cfg.port}:\${cfg.tls}"`,
          output: `test_on:15
tier:prod-hi
cfg:localhost:9090:0`,
          playgroundId: "comptime-if"
        },
        {
          title: "Activating inline tests from build.ch via -D flags or build(args = ...)",
          desc: "Toggle test blocks across entry files and imported modules without touching source files — like Rust's `#[cfg(test)]`.",
          code: `# Production run / build: test block & test-only imports are completely stripped
$ ./chop build.ch -- app.ch -o app

# Test run: activate $if $args.test across entry and all imported modules
$ ./chop build.ch -- app.ch -D test -D mode=prod --run

# Or pass typed compile-time args programmatically from a custom build.ch
# prog := build("app.ch", args = { test :+ true, level :+ 2 })`,
          output: `test_on:15 (production binary contains zero test code or test imports)`
        },
        {
          title: "Idiomatic, stacked & parameterized decorators with $fn reflection",
          desc: "Write Python-style decorators in pure Chop without `@` syntax; inspect `$fn.is_named`, `$fn.name`, and `$fn.arity` cleanly.",
          code: `logged := fn => {
    meta := $fn
    label := if meta.is_named meta.name else "<lambda>"
    x => {
        stdout s"-> \${label}(\${x})"
        res := fn(x)
        stdout s"<- \${label} = \${res}"
        res
    }
}

tagged := tag => fn => {
    meta := $fn
    (a, b) => {
        stdout s"(\${tag} arity=\${meta.arity} named=\${meta.is_named})"
        fn(a, b)
    }
}

// 1. Named function preserves its own name
double_named := x => x * 2
traced_named := logged double_named
stdout s"r1=\${traced_named(21)}"

// 2. Inline anonymous lambda honestly reports is_named = false
traced_inline := logged x => { x * 3 }
stdout s"r2=\${traced_inline(7)}"

// 3. Parameterized decorator with multi-param lambda
mul := tagged("mul") (a, b) => a * b
stdout s"r3=\${mul(6, 7)}"`,
          output: `-> double_named(21)
<- double_named = 42
r1=42
-> <lambda>(7)
<- <lambda> = 21
r2=21
(mul arity=2 named=0)
r3=42`,
          playgroundId: "decorators-fn-reflect"
        }
      ],
      seeAlso: [
        { kind: "guide", id: "language/types", label: "Types & Reflection" },
        { kind: "guide", id: "toolchain/build", label: "Build as Code & Cache" },
        { kind: "guide", id: "language/effects", label: "Effects & Generics" },
        { kind: "module", id: "dev/test", label: "std/dev/test.ch" }
      ]
    },

    "language/ownership": {
      id: "language/ownership",
      section: "language",
      slug: "ownership",
      navTitle: "Ownership & RAII",
      title: "Ownership, Deterministic RAII & Borrowing",
      tag: "RAII",
      summary: "Zero tracing garbage collector: lexical ownership, deterministic LIFO `~` destructors, library-defined `scope.defer` via `Body`, and compile-time borrowed container views.",
      meta: [
        { k: "Garbage Collector", v: "None (Zero-GC)" },
        { k: "Cleanup Order", v: "Strict LIFO (~)" },
        { k: "Borrowing", v: "Static View Check" },
        { k: "Targets", v: "Native + WASM" }
      ],
      overview: [
        "Chop delivers deterministic memory and resource management with zero stop-the-world GC pauses. Every owned value — containers, sockets, files, OS thread scopes, mutex guards, and dynamic libraries — is bound to a lexical owner. When control leaves a block (normally, via early `return`, or via `break`), Chop emits exact destructor calls (`~`) in strict Last-In, First-Out (LIFO) order.",
        "Because `~` is an ordinary exported method and `Body` lets functions accept lazy brace blocks, features that require compiler keywords in other languages become 3-line pure-Chop libraries. For example, `std/core/scope.ch`'s `defer` is simply `defer :+ (code: Body) => { ~ :+ () => code }`. Meanwhile, container lookups like `$Vector.get(i)` return borrowed views checked statically by the specializer so you can never mutate a container while holding a live reference into it."
      ],
      tables: [
        {
          id: "raii-mechanisms",
          heading: "Ownership & Resource Lifecycle Primitives",
          columns: ["Feature", "Syntax", "Guarantee"],
          rows: [
            ["Destructor method", "`~ :+ () => { ... }`", "Runs deterministically when the owning binding exits lexical scope or is overwritten."],
            ["LIFO drop order", "Block / function exit", "Reverse declaration order: the innermost resource acquired is always released first."],
            ["Lazy block parameter", "`fn := (code: Body) => ...`", "Accepts `fn { ... }` without parens; powers `scope.defer` and custom DSLs cleanly."],
            ["Borrowed views", "`match vec.get(i) { ... }`", "Specializer rejects mutating `vec` (`push`, `clear`, `pop`) while a borrowed element view is still live."],
            ["Compact `ChopObj`", "40-byte runtime header", "Destructor and operator tables live in lazily allocated `ChopObjExtra` so plain records stay tiny."]
          ]
        }
      ],
      remarks: [
        {
          kind: "important",
          title: "Never discard RAII guard return values",
          body: "Guards like `_d := scope.defer { ... }` or `s := thread.Scope()` trigger their `~` destructor as soon as their binding drops. Calling `scope.defer { ... }` as a bare expression without binding it runs the cleanup immediately on that line."
        },
        {
          kind: "note",
          title: "Automatic cleanup across every stdlib handle",
          body: "`TcpListener`, `TcpStream`, `HttpServer`, `MutexGuard`, `ThreadScope`, `ThreadPool`, `ByteBuffer`, `ffi.open`, and `ffi.Buffer` all implement `~`, guaranteeing zero OS handle leaks across early returns."
        }
      ],
      examples: [
        {
          title: "Deterministic LIFO destructors with custom ~ methods",
          desc: "Define `~ :+ () => ...` on any object constructor to guarantee release ordering across early returns.",
          code: `scope := $import std/core/scope.ch

open_handle := name => {
    name :+ name
    ~    :+ () => stdout s"closed \${name}"
}

run := () => {
    db    := open_handle("postgres")
    _note := scope.defer { stdout "flushed write buffer" }
    cache := open_handle("redis")
    stdout s"serving with \${db.name} + \${cache.name}"
    return 0
}

run()`,
          output: `serving with postgres + redis
closed redis
flushed write buffer
closed postgres`,
          playgroundId: "destructors"
        },
        {
          title: "3-line library defer built on Body + ~",
          desc: "`std/core/scope.ch` needs zero special compiler syntax — just `Body` and deterministic destructors.",
          code: `// Literally the full implementation of std/core/scope.ch:
my_defer := (code: Body) => {
    ~ :+ () => code
}

work := () => {
    _a := my_defer { stdout "cleanup A (runs last)" }
    _b := my_defer { stdout "cleanup B (runs first)" }
    stdout "inside work()"
}

work()`,
          output: `inside work()
cleanup B (runs first)
cleanup A (runs last)`,
          playgroundId: "scope-defer"
        }
      ],
      seeAlso: [
        { kind: "guide", id: "language/concurrency", label: "Concurrency & Send" },
        { kind: "module", id: "core/scope", label: "std/core/scope.ch" },
        { kind: "module", id: "collections/generic", label: "std/collections/generic.ch" }
      ]
    },

    "language/concurrency": {
      id: "language/concurrency",
      section: "language",
      slug: "concurrency",
      navTitle: "Concurrency & Send",
      title: "Concurrency, Static Send Safety & Async",
      tag: "SEND",
      summary: "Data-race-free OS multithreading verified statically via `: Send` (error[E0503]) paired with a cooperative `poll(2)` `async`/`await` event loop and structured `tasks.scope`.",
      meta: [
        { k: "OS Threads", v: "std/sync/thread.ch" },
        { k: "Safety Check", v: "Compile-Time Send" },
        { k: "Async I/O", v: "poll(2) / WSAPoll" },
        { k: "Cancellation", v: "Structured LIFO" }
      ],
      overview: [
        "Chop cleanly separates CPU parallelism from I/O concurrency while guaranteeing data-race freedom statically. For true multi-core execution, `std/sync/thread.ch` spawns real OS threads inside lexical RAII `thread.Scope()` blocks. Every closure and payload crossing a thread boundary requires `: Send`, enforced identically by both the Rust bootstrap specializer and the self-hosted Chop specializer.",
        "For high-concurrency network and timer workloads, `std/async/runtime.ch` provides a zero-GC single-threaded event loop powered by OS `poll(2)` / `WSAPoll`. Child tasks live inside `tasks.scope(async s => ...)` so unawaited tasks cancel cleanly in reverse spawn order on exit — and heavy CPU work offloads seamlessly via `await runtime.spawn_blocking_with(...)` without blocking sibling sockets."
      ],
      tables: [
        {
          id: "send-table",
          heading: "Static Send Capability Classification",
          columns: ["Type / Value", "Send?", "Why"],
          rows: [
            ["Primitives (`i64`, `f64`, `bool`, `string`) & immutable records", "`Send`", "Immutable values can be safely transferred across OS threads with zero races."],
            ["`AtomicI64`, `AtomicBool`, `Mutex`, `RwLock`, `Sender`, `Receiver`", "`Send`", "Backed by atomic refcounts and OS synchronization; call `.clone()` per worker."],
            ["Thread-local `heap(val)` mutable cell", "`!Send`", "Unsynchronized single-thread mutability — rejected at compile time with `error[E0503]`."],
            ["`MutexGuard`, `RwLockReadGuard`, `RwLockWriteGuard`", "`!Send`", "OS mutexes must be unlocked on the same thread that acquired them."],
            ["`ThreadScope` (`thread.Scope()`)", "`!Send`", "Bound to the owning lexical stack frame so child workers always join before exiting."]
          ]
        }
      ],
      remarks: [
        {
          kind: "important",
          title: "Compile-time E0503 catches data races before execution",
          body: "Trying to capture a thread-local `heap(...)` variable inside `s.spawn(() => ...)` fails during specialization with `error[E0503]` — never as a flaky runtime race in production."
        },
        {
          kind: "note",
          title: "Virtual clock makes async tests deterministic",
          body: "Enable `timers.use_virtual_clock(true)` inside `std/dev/test.ch` suites to simulate multi-second sleeps and timeouts in sub-millisecond wall time."
        }
      ],
      examples: [
        {
          title: "Multi-core OS threads with lexical Scope() + AtomicI64",
          desc: "Spawn 4 OS threads and join all of them deterministically when the block exits.",
          code: `thread := $import std/sync/thread.ch
atomic := $import std/sync/atomic.ch

total := atomic.AtomicI64(0)

{
    s := thread.Scope()
    for i in 1..5 {
        s.spawn_with({ n :+ i, acc :+ total.clone() }, p => {
            p.acc.fetch_add(p.n * 10)
        })
    }
} // s.~ joins all 4 threads deterministically

stdout s"parallel sum = \${total.load()}"`,
          output: "parallel sum = 100"
        },
        {
          title: "Compile-time rejection of !Send heap capture (E0503)",
          desc: "Attempt to mutate a thread-local `heap(0)` cell across a thread boundary — rejected statically.",
          code: `thread := $import std/sync/thread.ch

total := heap(0) // statically !Send

thread.scope(s => {
    s.spawn(() => {
        total <- total + 10
    })
})`,
          output: "main.ch:6:13: error[E0503]: cannot send closure capturing mutable heap cell 'total' across thread boundary",
          isErr: true,
          playgroundId: "send-safety"
        },
        {
          title: "Structured async tasks.scope with blocking OS thread offload",
          desc: "Run a timer concurrently with CPU work offloaded to an OS thread via `spawn_blocking_with`.",
          code: `runtime := $import std/async/runtime.ch
tasks   := $import std/async/tasks.ch
timers  := $import std/async/timers.ch

ans := runtime.run(tasks.scope(async s => {
    cpu  := s.spawn(async { await runtime.spawn_blocking_with(21, n => n * 2) })
    tick := s.spawn(async { await timers.sleep_ms(10); 100 })
    (await cpu) + (await tick)
}))

stdout s"ans = \${ans}"`,
          output: "ans = 142",
          playgroundId: "async-tasks"
        }
      ],
      seeAlso: [
        { kind: "module", id: "sync/thread", label: "std/sync/thread.ch" },
        { kind: "module", id: "sync/mutex", label: "std/sync/mutex.ch" },
        { kind: "module", id: "async/runtime", label: "std/async/runtime.ch" },
        { kind: "module", id: "async/tasks", label: "std/async/tasks.ch" }
      ]
    },

    "language/effects": {
      id: "language/effects",
      section: "language",
      slug: "effects",
      navTitle: "Effects & Generics",
      title: "Lexical Environments, $import & Generics",
      tag: "META",
      summary: "Dynamically scoped lexical environments (`default`, `set`, `require`), programmable `$import` module resolution, and zero-GC monomorphized generics (`$Vector`, `$Dict`, `$Box`).",
      meta: [
        { k: "Environments", v: "default / set / require" },
        { k: "Imports", v: "Programmable $import" },
        { k: "Generics", v: "$Vector / $Dict / $Box" },
        { k: "Targets", v: "Native + WASM" }
      ],
      overview: [
        "Chop replaces global mutable singletons and dependency-injection frameworks with first-class **lexical environments**. Declare ambient dependencies with `require`, provide defaults with `default`, and override them cleanly for any call subtree with `set`. The compiler itself uses this exact mechanism for `set import` (module resolution), `set reporter` (diagnostic frontends), and `set on_typed` (post-specializer AST hooks).",
        "Compile-time generic factories (`$Vector(T)()`, `$Dict(K, V)()`, `$Box(I)(val)`) specialize monomorphically per concrete type argument, giving you flat zero-GC memory layouts alongside structural fat-pointer polymorphism (`$Box(Interface)`) when heterogeneous collections are needed."
      ],
      tables: [
        {
          id: "effects-table",
          heading: "Environment & Generic Primitives",
          columns: ["Construct", "Category", "Behavior"],
          rows: [
            ["`default key := val`", "Lexical environment", "Establishes a fallback ambient value if no outer `set` overrides `key`."],
            ["`set key := val`", "Lexical environment", "Overrides ambient `key` strictly within the current lexical scope and all nested calls."],
            ["`require key`", "Lexical environment", "Declares that the enclosing function expects `key` in its dynamic environment."],
            ["`set import := ...`", "Compiler effect", "Replaces how `$import` resolves paths (local disk, GitHub URLs, RAM overlays, IR caches)."],
            ["`$Vector(T)()` / `$Dict(K, V)()`", "Owning generic container", "Monomorphized contiguous array / hash map with RAII drops and borrow-checked `.get()`."],
            ["`$Box(Interface)(val)`", "Dynamic dispatch box", "Zero-GC owning fat pointer boxing any value matching structural `Interface`."]
          ]
        }
      ],
      remarks: [
        {
          kind: "note",
          title: "Zero hidden global state in tests",
          body: "Because `set` bindings automatically unwind when leaving a lexical block, unit tests can swap loggers, clocks, or module importers locally without polluting sibling tests."
        },
        {
          kind: "note",
          title: "Same syntax for user code and build scripts",
          body: "A `build.ch` script customizes module sources (`set import`), diagnostics (`set reporter`), and typing hooks (`set on_typed`) using the exact same language feature your application uses for logging or request tracing."
        }
      ],
      examples: [
        {
          title: "Scoped dependency injection with default / set / require",
          desc: "Override an ambient logger strictly inside a lexical block — outer callers automatically see the original default again.",
          code: `default log := msg => stdout s"[default] \${msg}"

greet := name => {
    require log
    log(s"hello \${name}")
}

greet("outer")

{
    set log := msg => stdout s"[custom]  \${msg}"
    greet("inner")
}

greet("restored")`,
          output: `[default] hello outer
[custom]  hello inner
[default] hello restored`,
          playgroundId: "environments"
        },
        {
          title: "Heterogeneous zero-GC collections with $Vector($Box(I))",
          desc: "Box distinct concrete types conforming to a structural interface inside one flat zero-GC `$Vector`.",
          code: `type Greeter := { say: () => string }

Human := name => { say :+ () => s"Hi, I am \${name}" }
Agent := id   => { say :+ () => s"MCP agent #\${id} ready" }

items := $Vector($Box(Greeter))()
items.push($Box(Greeter)(Human("Ada")))
items.push($Box(Greeter)(Agent(7)))

for i in 0..items.len() {
    match items.get(i) {
        g: { some: $Box(Greeter) } => stdout g.some.say()
        _: { none: true }          => {}
    }
}`,
          output: `Hi, I am Ada
MCP agent #7 ready`,
          playgroundId: "generics-box"
        }
      ],
      seeAlso: [
        { kind: "guide", id: "toolchain/build", label: "Build as Code & Cache" },
        { kind: "module", id: "dev/importer", label: "std/dev/importer.ch" },
        { kind: "module", id: "collections/generic", label: "std/collections/generic.ch" }
      ]
    },

    /* ==================== TOOLCHAIN ==================== */
    "toolchain/execution": {
      id: "toolchain/execution",
      section: "toolchain",
      slug: "execution",
      navTitle: "Execution & Hybrid VM",
      title: "Execution Modes: Hybrid VM, Interpreter & AOT",
      tag: "VM",
      summary: "Choose between instant Hybrid Tier-0/Tier-1 execution (`./chop`), standalone LLVM AOT native binaries (`build.ch` / `cchop`), pure Tier-0 interpretation, interactive REPL, WebAssembly, and in-RAM agent eval.",
      meta: [
        { k: "Default Runner", v: "./chop (Hybrid VM)" },
        { k: "Tier 0 / Tier 1", v: "%ChopVal IR + .so JIT" },
        { k: "AOT Backend", v: "LLVM -O2 (no_std)" },
        { k: "Speedup", v: "Up to 43.8x Warm" }
      ],
      overview: [
        "Chop runs from one unified IR across every execution target, eliminating language drift between scripting, interactive development, and production builds. The self-hosted `chop` binary (`chop/chop.ch`) embeds both the **Hybrid Compiled/Interpreted VM** (`chop/hybrid_vm.ch`) and the full **LLVM AOT backend** (`chop/llvm_emit.ch` + `chop/llvm_driver.ch`).",
        "When you run `./chop script.ch`, execution starts immediately on **Tier 0** (a direct native-`%ChopVal` IR interpreter operating directly on host C runtime values with zero marshaling). Hot modules or loops crossing the weighted threshold (`CHOP_HYBRID_THRESHOLD=4096`) automatically tier up mid-run to **Tier 1** — relocatable PIC `.so` shared libraries cached in `$CHOP_CACHE_DIR/so/` and loaded via `dlopen` with zero-copy compiled ↔ interpreted calls and live in-place closure upgrades."
      ],
      tables: [
        {
          id: "exec-matrix",
          heading: "Comparison of Chop Execution Approaches",
          columns: ["Approach", "Command / Binary", "Engine", "Best For"],
          rows: [
            ["Unified Hybrid VM (default)", "`./chop app.ch [-- args]`", "Tier 0 `%ChopVal` interpreter + Tier 1 cached `.so` JIT (`hybrid_vm.ch`)", "Everyday scripts, `build.ch`, `test.ch`, `fmt.ch`, `mcp.ch`, and `lsp.ch` — instant start + native hot loops."],
            ["Standalone AOT Native Binary", "`./chop build.ch -- app.ch -o app`", "LLVM IR → split `-O2` `.o` units + `no_std` Rust runtime (`cchop/runtime.rs`)", "Production CLI tools, servers, and standalone zero-dependency native executables."],
            ["Pure Tier-0 Interpreter", "`CHOP_HYBRID=interp ./chop app.ch` or `ichop.ch`", "Tier 0 native-`%ChopVal` IR interpreter only (no Clang `.so` emit)", "Tiny one-shot scripts, environments without Clang, and deterministic step debugging (`chop-dap`)."],
            ["Eager Tier-1 `.so` Mode", "`CHOP_HYBRID=eager ./chop app.ch`", "Pre-compiles all modules + top-level to cached PIC `.so` before running", "Long-running scripts and full test suites (`217/217` milestone tests in `10.2s` warm)."],
            ["Rust Bootstrap (`ichop` / `cchop`)", "`./target/release/ichop` / `cchop`", "Stage 0 Rust frontend, interpreter, and LLVM driver (`core/`, `ichop/`, `cchop/`)", "Bootstrapping Stage 1 self-hosted `chop` from source and verifying Stage 0/1/2 IR parity."],
            ["Interactive REPL & Notebooks", "`./chop repl.ch` / `ichop --repl` / `chop-jupyter`", "Persistent `session_*` hooks on `hybrid_vm.ch`", "Exploratory prototyping, inspecting types/values interactively, and Jupyter kernels."],
            ["Browser WebAssembly & Agent Eval", "`chop_wasm` / `chop_eval` (MCP)", "Real compiler + embedded `std/` in `wasm32` or live RAM overlay", "Zero-install browser Playground and millisecond agent verification without touching disk."]
          ]
        },
        {
          id: "hybrid-env",
          heading: "Hybrid VM & Compiler Tuning Variables",
          columns: ["Environment Variable", "Default", "Effect"],
          rows: [
            ["`CHOP_HYBRID`", "`auto`", "`auto` (cache-first `.so` + hot tier-up), `interp` (Tier 0 only), or `eager` (compile all modules to `.so`)."],
            ["`CHOP_HYBRID_THRESHOLD`", "`4096`", "Weighted call + loop counter threshold triggering mid-run Tier-1 `.so` compilation."],
            ["`CHOP_SO_OPT`", "`1`", "Clang optimization level (`0`–`3`) used for Tier-1 PIC `.so` libraries."],
            ["`CHOP_CACHE_DIR`", "`~/.cache/chop`", "Root directory for `runtime/`, `obj/`, `so/`, `chm/`, and `chs/` caches (`off` disables caching)."],
            ["`CHOP_JOBS`", "Auto CPU cores", "Parallel Clang worker count for split LLVM object compilation."]
          ]
        }
      ],
      remarks: [
        {
          kind: "note",
          title: "Measured Hybrid VM speedups (warm cache)",
          body: "On real workloads (`docs/performance.md`), warm `CHOP_HYBRID=auto` runs `fib(24)` in `0.011s` (**43.8×** faster than legacy tree-walking), `stream.ch` in `0.108s` (**24.6×**), and 150× `std/text/json.ch` parses in `0.170s` (**11.4×**)."
        },
        {
          kind: "important",
          title: "One semantics across interpreter, Hybrid VM, AOT, and WASM",
          body: "Because Tier 0, Tier 1 `.so`, standalone AOT LLVM binaries, and `chop_wasm` all execute after the exact same Specializer and Simplifier, type errors, RAII `~` drop order, and `Send` checks (`E0503`) behave identically everywhere."
        }
      ],
      examples: [
        {
          title: "Compare Hybrid VM modes vs standalone AOT build",
          desc: "Switch effortlessly between instant Tier-0 interpretation, automatic Tier-1 JIT, eager `.so`, and standalone `-O2` native compilation.",
          code: `# 1. Default Hybrid VM (Tier 0 startup + automatic Tier 1 .so tier-up)
$ ./chop server.ch -- --port 8080

# 2. Pure Tier-0 interpreter (never invokes Clang for .so JIT)
$ CHOP_HYBRID=interp ./chop quick_script.ch

# 3. Eager Tier-1 (precompile all modules to cached PIC .so)
$ CHOP_HYBRID=eager ./chop bench.ch

# 4. Standalone AOT native executable via LLVM -O2
$ ./chop build.ch -- server.ch -o ./server && ./server --port 8080`,
          output: `listening on http://127.0.0.1:8080 (zero-GC native binary)`
        },
        {
          title: "Interactive terminal REPL session",
          desc: "Launch `./chop repl.ch` (or Stage 0 `ichop --repl`) to define functions, import `std/`, and inspect values incrementally.",
          code: `$ ./chop repl.ch
chop> json := $import std/text/json.ch
chop> json.stringify({ mode :+ "hybrid", tier :+ 1 })
"{\"mode\":\"hybrid\",\"tier\":1}"
chop> fib := n => if n <= 1 n else fib(n - 1) + fib(n - 2)
chop> fib(10)
55`,
          output: `55`
        }
      ],
      seeAlso: [
        { kind: "guide", id: "toolchain/build", label: "Build as Code & Cache" },
        { kind: "guide", id: "toolchain/pipeline", label: "Compiler Pipeline" },
        { kind: "guide", id: "toolchain/tools", label: "Test, Format, LSP & MCP" }
      ]
    },

    "toolchain/build": {
      id: "toolchain/build",
      section: "toolchain",
      slug: "build",
      navTitle: "Build as Code & Cache",
      title: "Build as Code (build.ch) & Incremental Caching",
      tag: "BUILD",
      summary: "No YAML, TOML, or rigid package manager: every stage of building, importing, diagnosing, and compiling can be customized in plain Chop with pluggable import sources (files, RAM, `.chm`, assets, GitHub, or custom providers) and 5-layer caching.",
      meta: [
        { k: "Build Script", v: "build.ch (Plain Chop)" },
        { k: "Import Sources", v: "Files, RAM, .chm, GitHub, Custom" },
        { k: "Pipeline Hooks", v: "import / reporter / on_typed / lower" },
        { k: "Bootstrap", v: "Stage 0 == 1 == 2 IR" }
      ],
      overview: [
        "Chop treats the entire build and compile process as regular Chop code. The unified `chop` executable runs your `build.ch` and exposes composable environment hooks — `set import`, `set reporter`, and `set on_typed` — alongside native host builtins (`build(...)`, `interpret(..., capture = true)`, `lower(...)`, `compile_chm(...)`, `inspect_chm(...)`, and compile-time `$args`). Everything from where modules come from to how diagnostics are formatted, how typed ASTs are inspected, and how binaries or LLVM IR are lowered can be customized without Makefiles or plugin DSLs.",
        "Module resolution is not tied to any single registry: `std/dev/importer.ch` provides composable `FileImporter`, `MemoryImporter`, `VirtualOverlay`, `IrImporter` (precompiled `.chm`), `TextImporter` (raw assets), `GitHubImporter` (one built-in remote source), `CachedImporter`, and `ChainImporter` — and any Chop object implementing `resolve(spec, from_id)` + `load(id)` can serve modules from private HTTP APIs, internal monorepos, or code generators.",
        "To keep rebuilds fast even for self-hosting the 14 MB compiler itself, `chop` maintains a **5-layer content-addressed cache** under `$CHOP_CACHE_DIR` with automatic LRU pruning (`CHOP_CACHE_MAX_MB`). Unchanged modules short-circuit parsing (`.chm`), specialization with early-cutoff export hashing (`.chs`), and 48-function split LLVM object compilation (`obj/`), cutting self-hosted `cchop` rebuilds from `24.3s` cold to `6.1s` warm."
      ],
      tables: [
        {
          id: "cache-layers",
          heading: "5-Layer Content-Addressed Build Cache ($CHOP_CACHE_DIR)",
          columns: ["Layer", "Directory / Extension", "What It Caches", "Invalidation Strategy"],
          rows: [
            ["Module AST", "`chm/*.chm`", "Serialized parsed AST + token metadata per `.ch` source file (`module_ir.ch`).", "Content hash of source bytes + compiler version."],
            ["Specialized IR", "`chs/*.chs`", "Per-module export shape + relocatable `ProgramIr` (`spec_ir.ch`).", "Early-cutoff: skips downstream re-specialization if exported signatures didn't change."],
            ["Split LLVM Objects", "`obj/*.o`", "48-function LLVM IR chunks compiled in parallel via `clang -O2` (`llvm_driver.ch`).", "Content hash of each 48-function `.ll` chunk; only edited chunks recompile."],
            ["Hybrid VM Shared Libs", "`so/*.so`", "Tier-1 PIC shared libraries (`-O1`, `-Wl,-Bsymbolic`) loaded by `hybrid_vm.ch`.", "Fast IR fingerprint per module; loaded in milliseconds on subsequent runs."],
            ["Host Runtime", "`runtime/runtime.o`", "Compiled `no_std` Rust runtime (`cchop/runtime.rs`).", "Compiled once per `runtime.rs` content hash and reused across all projects."]
          ]
        },
        {
          id: "build-flags",
          heading: "Generic build.ch CLI Options",
          columns: ["Command", "Behavior"],
          rows: [
            ["`./chop build.ch -- app.ch -o app`", "Compile `app.ch` to a standalone native binary via LLVM."],
            ["`./chop build.ch -- app.ch --check --all-errors --error-format llm`", "Type- and `Send`-check without linking, emitting agent-friendly diagnostics."],
            ["`./chop build.ch -- app.ch --emit-llvm`", "Print / emit generated LLVM IR (`.ll`) for inspection or parity testing."],
            ["`./chop build.ch -- app.ch --dump-typed`", "Invoke post-specializer `on_typed` hook to inspect all inferred types and spans."],
            ["`./chop build.ch -- app.ch -D test -D mode=prod --run`", "Define compile-time `$args` flags (`key`, `key=bool`, `key=int`, `key=str`) for `$if` conditional compilation."],
            ["`./chop build.ch -- --run app.ch -- --flag=1`", "Compile/run immediately, forwarding flags after `--` to `app.ch`."],
            ["`./chop build.ch -- --clean-cache` / `--no-cache`", "Clear `$CHOP_CACHE_DIR` or bypass cache layers for a clean cold measurement."]
          ]
        }
      ],
      remarks: [
        {
          kind: "note",
          title: "Verified 3-stage self-hosting fixed point",
          body: "Stage 0 (Rust `cchop`) compiles `chop/chop.ch` → Stage 1 `./chop`, which compiles `chop/chop.ch` → Stage 2 `./chop`. Stage 1 and Stage 2 emit **byte-for-byte identical LLVM IR**, proving self-hosting parity."
        },
        {
          kind: "important",
          title: "Multiple import sources & full compile-pipeline control",
          body: "GitHub (`GitHubImporter`) is only one built-in source alongside `FileImporter`, `IrImporter` (`.chm`), `MemoryImporter`, `VirtualOverlay`, `TextImporter`, and any custom `{ resolve, load }` provider. Combine `set import`, `set reporter`, `set on_typed`, `build(...)`, and `lower(...)` to tailor the entire compilation pipeline in Chop."
        }
      ],
      examples: [
        {
          title: "Custom build.ch composing multiple import sources & compile hooks",
          desc: "Chain local files, raw text assets, precompiled `.chm` modules, and remote GitHub fallback — and customize diagnostics, typing hooks, and LLVM lowering in plain Chop.",
          code: `// build.ch — Run with: ./chop build.ch
importer    := $import std/dev/importer.ch
diagnostics := $import std/dev/diagnostics.ch
typed_dump  := $import std/dev/typed_dump.ch

// 1. Compose any combination of built-in or custom import sources
local_and_assets := importer.ChainImporter(
    importer.TextImporter(importer.FileImporter(["src", "."])),
    importer.IrImporter(["prebuilt"])
)
sources := importer.ChainImporter(
    local_and_assets,
    importer.GitHubImporter({ default_ref :+ "main" })
)
set import   := importer.CachedImporter(sources, importer.default_cache_dir())

// 2. Customize diagnostics and post-specializer inspection hooks
set reporter := diagnostics.from_name("llm", 25).reporter
set on_typed := typed_dump.Disabled()

// 3. Control compilation, execution, and LLVM lowering directly
srv := build("src/server.ch")
cli := build("src/cli.ch")
lower(srv, "dist/server", opt = 2)
lower(cli, "dist/cli",    opt = 2)
stdout "built dist/server and dist/cli"`,
          output: `built dist/server and dist/cli`
        },
        {
          title: "3-Stage self-hosting bootstrap & IR fixed-point check",
          desc: "Compile Stage 1 from Rust `cchop`, then self-compile Stage 2 through `build.ch`.",
          code: `# Stage 0 (Rust bootstrap) -> Stage 1 (native self-hosted chop)
$ cargo build --release
$ ./target/release/cchop chop/chop.ch -o /tmp/stage1/chop

# Stage 1 -> Stage 2 (self-compiled via build.ch)
$ /tmp/stage1/chop build.ch -- chop/chop.ch -o /tmp/stage2/chop

# Verify warm incremental rebuild timing
$ time /tmp/stage2/chop build.ch -- chop/chop.ch -o /tmp/stage3/chop`,
          output: `Stage 1 == Stage 2 LLVM IR: byte-identical (warm rebuild ~6.1s–8.8s)`
        }
      ],
      seeAlso: [
        { kind: "guide", id: "toolchain/execution", label: "Execution & Hybrid VM" },
        { kind: "guide", id: "toolchain/pipeline", label: "Compiler Pipeline" },
        { kind: "module", id: "dev/importer", label: "std/dev/importer.ch" },
        { kind: "module", id: "core/hash", label: "std/core/hash.ch" }
      ]
    },

    "toolchain/pipeline": {
      id: "toolchain/pipeline",
      section: "toolchain",
      slug: "pipeline",
      navTitle: "Compiler Pipeline",
      title: "Compiler Pipeline: Source to Native Machine Code",
      tag: "LLVM",
      embedPipeline: true,
      summary: "Inspect every phase of Chop's unified self-hosted compiler (`chop/`): from lexical analysis and comptime specialization to dense IR, Hybrid VM execution, and split LLVM native binaries.",
      meta: [
        { k: "Implementation", v: "Self-Hosted in chop/" },
        { k: "IR Contract", v: "Unified ProgramIr" },
        { k: "Front-End Time", v: "4.6s on 14MB self-host" },
        { k: "Inspection CLI", v: "--lex / --check / --emit-llvm" }
      ],
      overview: [
        "Every Chop tool — the Hybrid VM (`chop`), standalone AOT compiler (`build.ch` / `cchop`), LSP server (`lsp.ch`), MCP agent daemon (`mcp.ch`), and WebAssembly bundle (`chop_wasm`) — shares one clean 4-stage pipeline implemented in pure Chop under `chop/`. Click any stage below to inspect its exact role and source files.",
        "Because specialization, ownership insertion (`~`), borrow verification, and static `Send` checking happen once in the middle-end before IR export, every execution backend inherits identical safety guarantees automatically."
      ],
      tables: [
        {
          id: "pipeline-phases",
          heading: "Stage-by-Stage Compiler Breakdown & Inspection Flags",
          columns: ["Phase", "Self-Hosted Modules", "Input → Output", "Inspect Flag"],
          rows: [
            ["1. Lex & Parse", "`lexer.ch`, `parser.ch`, `ast.ch`, `span.ch`", "UTF-8 source → Sparse AST + byte spans (`19 ms` on compiler)", "`--lex`, `--parse`"],
            ["2. Module Load & Comptime", "`module.ch`, `module_ir.ch`, `executor.ch`", "Resolved `$import` graph + `.chm` cache → Expanded AST", "`--modules`"],
            ["3. Specialize & Verify", "`specializer.ch`, `dep_graph.ch`", "Sparse AST → Monomorphized typed AST + `~` drops + `Send` & borrow checks", "`--check`, `--dump-typed`"],
            ["4. Simplify & Export IR", "`simplifier.ch`, `exporter.ch`, `spec_ir.ch`, `ir.ch`", "Typed AST → Tree-shaken dense `ProgramIr` + `.chs` cache", "`--emit-ir`"],
            ["5a. Hybrid VM Backend", "`hybrid_vm.ch`, `chop.ch`, `ichop.ch`", "`ProgramIr` → Tier 0 `%ChopVal` interpreter + Tier 1 PIC `.so` JIT", "`./chop app.ch`"],
            ["5b. LLVM AOT Backend", "`llvm_emit.ch`, `llvm_preamble.ch`, `llvm_driver.ch`", "`ProgramIr` → Split 48-fn `.ll` units → parallel `clang -O2` → native binary", "`--emit-llvm`"]
          ]
        }
      ],
      remarks: [
        {
          kind: "note",
          title: "Pluggable post-specializer hooks (set on_typed)",
          body: "Tools like `std/dev/workspace.ch` and `--dump-typed` attach `set on_typed` hooks immediately after Phase 3 to receive every inferred type, byte span, and cross-file dependency edge directly from the live compiler."
        },
        {
          kind: "note",
          title: "Single-allocation codegen fast paths",
          body: "Phase 5b emits compact 40-byte `ChopObj` literals (`chop_obj_new_cap`), single-allocation string joins (`chop_str_join`), and unboxed equality checks (`@__chop_eq_b`) for C-class native throughput."
        }
      ],
      examples: [
        {
          title: "Inspect every compiler phase from the CLI",
          desc: "Dump tokens, parsed AST, inferred types, dense IR, or raw LLVM IR for any `.ch` file.",
          code: `# Check types & Send safety without emitting binaries
$ ./chop build.ch -- app.ch --check --all-errors

# Dump inferred types for every binding and expression
$ ./chop build.ch -- app.ch --dump-typed

# Emit raw LLVM IR (.ll)
$ ./chop build.ch -- app.ch --emit-llvm -o app.ll`,
          output: `app.ch: 0 errors, 0 warnings · wrote app.ll`
        }
      ],
      seeAlso: [
        { kind: "guide", id: "toolchain/execution", label: "Execution & Hybrid VM" },
        { kind: "guide", id: "toolchain/build", label: "Build as Code & Cache" },
        { kind: "module", id: "dev/workspace", label: "std/dev/workspace.ch" }
      ]
    },

    "toolchain/tools": {
      id: "toolchain/tools",
      section: "toolchain",
      slug: "tools",
      navTitle: "Test, Format, LSP & MCP",
      title: "Built-In Dev Tooling: Test, Format, LSP & Agent MCP",
      tag: "TOOLS",
      summary: "All developer and AI-agent tooling is self-hosted in pure Chop and runs directly through `./chop`: test runner, lossless formatter, LSP 3.17 server, and 21-tool AST-indexed MCP swarm daemon.",
      meta: [
        { k: "Test Runner", v: "chop test.ch" },
        { k: "Formatter", v: "chop fmt.ch (Lossless)" },
        { k: "Editor Protocol", v: "LSP 3.17 (chop lsp.ch)" },
        { k: "AI Agents", v: "21-Tool MCP Swarm" }
      ],
      overview: [
        "Instead of scattering external linters, formatters, and language servers across separate repositories, Chop ships every developer tool as a pure-Chop entry script built on `std/dev/*` and executed directly by the unified `./chop` binary.",
        "Crucially, `chop lsp.ch` (for human editors like VS Code and Neovim) and `chop mcp.ch` (for autonomous AI coding agents) share the exact same AST-indexed RAM engine (`std/dev/workspace.ch` + `std/dev/swarm.ch`). Connect both to one `--listen 127.0.0.1:7331` daemon so humans see live agent AST claims on hover and receive instant diagnostics on every atomic semantic merge."
      ],
      tables: [
        {
          id: "dev-tools-table",
          heading: "Self-Hosted CLI Tooling Suite",
          columns: ["Tool", "Command", "Backing Module", "Key Capabilities"],
          rows: [
            ["Test Runner", "`./chop test.ch -- [paths]`", "`std/dev/test.ch`", "Discovers `*_test.ch`, compiles via `build(result = true)`, supports `--filter`, `--verbose`, `--fail-fast`, `--list`."],
            ["Formatter", "`./chop fmt.ch -- [--write|--check|--diff] <paths>`", "`std/dev/fmt.ch`", "Lossless comment-preserving, strictly idempotent formatter (also exposed as `chop_format` in MCP & LSP)."],
            ["Doc Generator & Doctests", "`./chop doc.ch -- [-f html|markdown|json|site-js] [--test|--check] <paths>`", "`std/dev/doc.ch`", "Extracts AST signatures + `//!`/`///` Markdown docstrings into searchable HTML, Markdown, JSON, or `site/docs-data.js`, and runs fenced `chop` doctests."],
            ["Lean 4 Verifier", "`./chop verify.ch -- [--mode int|i64] [--symbol S] <paths>`", "`std/dev/verify.ch`", "Extracts pure Chop AST functions directly to Lean 4 (`Int` or bit-exact `Int64` `BVDecide`), checks embedded `lean` / `# Spec` proofs, catches overflow counterexamples, rejects `sorry`/`axiom`, and powers MCP `chop_verify`."],
            ["LSP 3.17 Server", "`./chop lsp.ch [-- --connect URL]` / `chop-lsp`", "`std/dev/workspace.ch`", "Diagnostics, hover (including live swarm claims & `//!`/`///` docs), go-to-definition, references, rename, outline, completion, format."],
            ["DAP Debugger", "`./chop dap.ch` / `chop-dap`", "`dap.ch` / `chop-dap`", "Breakpoints, stepping (`next`/`stepIn`/`stepOut`), call stacks, Locals/Environment inspection, Watch/Debug Console."],
            ["Jupyter Server & Kernel", "`chop-jupyter serve` / `install-kernelspec`", "`chop-jupyter` + `std/dev/display.ch`", "Zero-dependency HTTP+WebSocket v5.3 server (Colab / VS Code / JupyterLab) and native ZeroMQ ZMTP 3.0 kernel with rich HTML tables."],
            ["VS Code Extension", "`editors/vscode`", "LSP + DAP + TextMate", "Zero-dependency syntax highlighting, 9 snippets, real-time diagnostics, and F5 debugging out of the box."],
            ["MCP Agent Server", "`./chop mcp.ch [-- --listen HOST:PORT]`", "`std/dev/swarm.ch`", "22 AST-indexed RAM tools (`chop_outline`, `chop_patch`, `chop_patch_batch`, `chop_check`, `chop_eval`, `chop_verify`, `chop_claim`, `chop_merge`)."],
            ["Diagnostic Frontends", "`--error-format human|llm|json|short`", "`std/dev/diagnostics.ch`", "Swappable `set reporter` output formats; `llm` annotates errors with exact `[#id]` AST patch handles."]
          ]
        }
      ],
      remarks: [
        {
          kind: "note",
          title: "Zero disk thrashing during agent iteration",
          body: "With `chop mcp.ch` (`~32 ms` warm native `.so` boot, `~18 ms` warm 24-module `.chs` `skip_ir` checks), agents use composite 2-turn workflows (`chop_claim(return_context=true)` → `chop_patch_batch(eval, merge)`), live Lean 4 proof checks (`chop_verify`), compact `chop_refs(compact=true)`, and filtered `chop_module_api(filter=...)` entirely in RAM — cutting wire tokens by 81% (Single MCP) and peak per-agent context by 93% with 5.4× fewer critical-path turns (4-Worker Swarm, `70 → 13` turns, `19` calls) across our 24-module LedgerGrid sprint while flushing only clean, verified code to disk."
        },
        {
          kind: "important",
          title: "Explore VS Code, Jupyter & the MCP benchmarks",
          body: "Read the dedicated VS Code & Jupyter guide (`#toolchain/editors`) for IDE setup, F5 debugging, and Colab/JupyterLab notebook workflows, or visit the For Agents page (`agents.html#mcp-benchmarks`) for full 3-way CLI vs. Single-Agent MCP vs. Swarm benchmarks."
        }
      ],
      examples: [
        {
          title: "CI quality gate: tests + doctests + Lean 4 proofs + lossless format check",
          desc: "Run filtered suites, execute doc-comment examples, verify embedded Lean 4 theorems, and enforce canonical formatting.",
          code: `# Run all stdlib tests matching "mutex"
$ ./chop test.ch -- --filter mutex --verbose std/

# Verify 100% doc coverage, run all \`\`\`chop doctests, and generate standalone HTML docs
$ ./chop doc.ch -- --check std/
$ ./chop doc.ch -- --test std/
$ ./chop doc.ch -- -f html std/ -o docs-site/

# Formally verify embedded \`\`\`lean proofs & # Spec contracts via Lean 4
$ ./chop verify.ch -- examples/verify/ std/

# Fail CI if any file has formatting diffs
$ ./chop fmt.ch -- --check --diff chop/ std/

# Check with structured LLM diagnostic format ([ #id ] AST handles)
$ ./chop build.ch -- src/main.ch --check --all-errors --error-format llm`,
          output: `std/sync/mutex_test.ch: 12 passed, 0 failed
Doc coverage: 41/41 modules with //!, 409/409 public exports with ///
Doctests: 49 passed, 0 failed, 0 skipped
Verification summary: 2 passed, 0 failed (10 defs, 18 theorems)
fmt: 100% clean (0 diffs)
check: 0 errors`
        },
        {
          title: "Shared human IDE + multi-agent RAM swarm session",
          desc: "Start one HTTP daemon and attach both AI agent proxies and your editor's LSP server to the exact same RAM trunk.",
          code: `# 1. Start shared RAM swarm daemon
$ ./chop mcp.ch -- --listen 127.0.0.1:7331 --entry src/server.ch

# 2. Attach AI worker agents over lightweight stdio proxy
$ ./chop mcp.ch -- --connect http://127.0.0.1:7331 --agent worker-1 --role worker

# 3. Point VS Code / Neovim LSP at the live swarm
$ ./chop lsp.ch -- --connect http://127.0.0.1:7331 --agent ide`,
          output: `swarm trunk rev 1 · 2 clients connected (worker-1, ide)`
        }
      ],
      seeAlso: [
        { kind: "guide", id: "toolchain/editors", label: "VS Code & Jupyter" },
        { kind: "page", id: "./agents.html#mcp-benchmarks", label: "3-Way MCP & Swarm Benchmarks →" },
        { kind: "page", id: "./agents.html", label: "For Agents (MCP Tools) →" },
        { kind: "module", id: "dev/verify", label: "std/dev/verify.ch" },
        { kind: "module", id: "dev/doc", label: "std/dev/doc.ch" },
        { kind: "module", id: "dev/swarm", label: "std/dev/swarm.ch" },
        { kind: "module", id: "dev/workspace", label: "std/dev/workspace.ch" },
        { kind: "module", id: "dev/fmt", label: "std/dev/fmt.ch" }
      ]
    },

    "toolchain/editors": {
      id: "toolchain/editors",
      section: "toolchain",
      slug: "editors",
      navTitle: "VS Code & Jupyter",
      title: "VS Code Extension & Jupyter Notebooks",
      tag: "IDE",
      summary: "Zero-dependency Visual Studio Code extension (`editors/vscode`) with LSP 3.17 + F5 DAP debugging, alongside `chop-jupyter` — a zero-dependency Jupyter HTTP/WebSocket v5.3 server and native ZeroMQ kernel for Google Colab, VS Code Notebooks, and JupyterLab.",
      meta: [
        { k: "VS Code Ext", v: "editors/vscode (Zero npm)" },
        { k: "Debugger", v: "F5 DAP (chop-dap / dap.ch)" },
        { k: "Jupyter Server", v: "HTTP + WS v5.3 (No Python)" },
        { k: "Native Kernel", v: "ZeroMQ ZMTP 3.0 + Rich HTML" }
      ],
      overview: [
        "Chop ships first-class interactive tooling for both **Visual Studio Code** (`editors/vscode`) and **Jupyter notebooks** (`chop-jupyter`). Neither requires an external Node.js or Python dependency tree to build or run.",
        "The **VS Code extension** (`editors/vscode`) delivers full TextMate syntax highlighting (`syntaxes/chop.tmLanguage.json`), auto-closing pairs, folding, 9 code snippets (`fn`, `pubfn`, `imp`, `for`, `forin`, `match`, `defer`, `obj`, `async`), live **LSP 3.17** diagnostics, hover, go-to-definition, completion, rename, and formatting (`chop-lsp` or self-hosted `chop lsp.ch`), and one-click **F5 DAP debugging** (`chop-dap` over stdio or `\"chop.debugger.backend\": \"dap.ch\"`). Connecting `chop lsp.ch -- --connect <swarm-url>` even surfaces active AI-agent AST claims inline on hover.",
        "The **Jupyter backend** (`chop-jupyter`) supports **two standard connection modes**: (1) **Jupyter Server HTTP REST + WebSocket v5.3** (`chop-jupyter serve --port 8888`) so Google Colab (*Connect to a local runtime*), VS Code (*Select Kernel → Existing Jupyter Server*), and JupyterLab connect directly with **no Python installed**; and (2) a **native ZeroMQ (ZMTP 3.0) kernel** (`chop-jupyter install-kernelspec`) usable directly with `jupyter lab`, `jupyter console --kernel chop`, and VS Code's native kernel picker. Cells returning `std/dev/display.ch` MIME bundles automatically render rich HTML tables, Markdown, SVG, and JSON."
      ],
      tables: [
        {
          id: "vscode-settings",
          heading: "VS Code Extension Settings (editors/vscode)",
          columns: ["Setting", "Default", "Description"],
          rows: [
            ["`chop.lsp.enabled`", "`true`", "Enable or disable the Chop Language Server (diagnostics, hover, definition, completion, rename, outline)."],
            ["`chop.lsp.path`", "`\"\"`", "Custom path to `chop-lsp` or `lsp.ch` wrapper (auto-discovers `target/release/chop-lsp`, `target/debug/chop-lsp`, or `PATH`)."],
            ["`chop.debugger.backend`", "`\"auto\"`", "Select DAP backend: `\"auto\"` (prefers `chop-dap`, falls back to `dap.ch`), `\"chop-dap\"`, or `\"dap.ch\"`."],
            ["`chop.debugger.dapPath`", "`\"\"`", "Custom path to the `chop-dap` binary."],
            ["`chop.debugger.chopPath`", "`\"\"`", "Path to the self-hosted `chop` binary (used by `dap.ch` and the *Chop: Run Current File* command)."],
            ["`chop.debugger.dapScriptPath`", "`\"\"`", "Path to `dap.ch` (defaults to `${workspaceFolder}/dap.ch`)."]
          ]
        },
        {
          id: "jupyter-modes",
          heading: "Jupyter Connection Modes & Protocol Surface (chop-jupyter)",
          columns: ["Mode", "Command", "Compatible Clients", "Capabilities"],
          rows: [
            ["HTTP + WebSocket v5.3 Server", "`./target/release/chop-jupyter serve --port 8888`", "Google Colab, VS Code (*Existing Jupyter Server*), JupyterLab", "Zero-Python runtime; REST `/api/{status,kernelspecs,kernels,sessions,contents}` + `WS /api/kernels/{id}/channels`."],
            ["Native ZeroMQ Kernel", "`./target/release/chop-jupyter install-kernelspec`", "`jupyter lab`, `jupyter notebook`, `jupyter console --kernel chop`, VS Code", "Standard `kernel.json` registration + native ZMTP 3.0 (`heartbeat`, `iopub`, `shell`, `control`) with HMAC-SHA256 signing."],
            ["Wire Protocol v5.3 & Rich MIME", "`display := $import std/dev/display.ch`", "All Jupyter / Colab / VS Code notebooks", "Persistent session cells, `execute`, `complete`, `inspect`, `is_complete`, `history`, plus HTML tables (`display.table`), Markdown, SVG, JSON."]
          ]
        }
      ],
      remarks: [
        {
          kind: "note",
          title: "Zero-setup F5 debugging in VS Code",
          body: "Click the gutter on any `.ch` file to place a breakpoint and press **F5** immediately — no `.vscode/launch.json` required. Inspect Locals & Environment scopes, expand objects/arrays/`heap(...)` cells, step (`next`, `stepIn`, `stepOut`), and evaluate expressions live in the Debug Console."
        },
        {
          kind: "important",
          title: "Use Google Colab or VS Code Notebooks without Python",
          body: "Run `./target/release/chop-jupyter serve --port 8888`, copy the printed `http://127.0.0.1:8888/?token=...` URL, and paste it into Google Colab (*Connect → Connect to a local runtime*) or VS Code (*Select Kernel → Existing Jupyter Server*) to run live Chop cells with persistent state and rich HTML tables."
        }
      ],
      examples: [
        {
          title: "Install & launch the VS Code extension (no npm install)",
          desc: "Build `chop-lsp` and `chop-dap`, then launch VS Code directly or symlink into `~/.vscode/extensions`.",
          code: `# 1. Build the language server and DAP debugger binaries
$ cargo build --release -p chop-lsp -p chop-dap

# 2a. Launch VS Code directly against editors/vscode
$ code --extensionDevelopmentPath=editors/vscode .

# 2b. Or install permanently via symlink
$ ln -s "$PWD/editors/vscode" "$HOME/.vscode/extensions/chop-lang-0.1.0"`,
          output: `VS Code: Chop syntax, LSP 3.17 diagnostics/hover/rename & F5 DAP debugger active`
        },
        {
          title: "Start chop-jupyter for Colab / VS Code / JupyterLab",
          desc: "Build the zero-dependency `chop-jupyter` binary, then start the HTTP+WebSocket server or register the native ZMQ kernelspec.",
          code: `# Build chop-jupyter (zero external crates, no Python needed)
$ cargo build --release -p chop-jupyter

# Mode 1: HTTP + WebSocket v5.3 server (Colab / VS Code Existing Server)
$ ./target/release/chop-jupyter serve --port 8888

# Mode 2: Register native ZeroMQ (ZMTP 3.0) kernel for JupyterLab / console
$ ./target/release/chop-jupyter install-kernelspec
$ jupyter console --kernel chop`,
          output: `Chop Jupyter Server running at: http://127.0.0.1:8888/?token=<TOKEN>`
        },
        {
          title: "Rich HTML table output inside a Jupyter cell",
          desc: "Evaluate any `std/dev/display.ch` bundle inside a notebook cell to render rich HTML tables, Markdown, or SVG.",
          code: `display := $import std/dev/display.ch

// Persistent bindings carry across cells; display.table renders rich HTML
display.table(
    { name :+ "Chop", stage :+ 2, runtime :+ "Hybrid VM + LLVM" },
    { name :+ "LLVM", stage :+ 0, runtime :+ "Native -O2" }
)`,
          output: `<table><thead><tr><th>name</th><th>stage</th><th>runtime</th></tr></thead>...</table>`
        }
      ],
      seeAlso: [
        { kind: "guide", id: "toolchain/tools", label: "Test, Format, LSP & MCP" },
        { kind: "guide", id: "toolchain/execution", label: "Execution & Hybrid VM" },
        { kind: "page", id: "./agents.html", label: "For Agents (Shared Swarm + LSP) →" },
        { kind: "module", id: "dev/workspace", label: "std/dev/workspace.ch" }
      ]
    }
  };

  return {
    sections,
    guides,
    getSection(secId) {
      return sections.find((s) => s.id === secId) || null;
    },
    resolveGuide(section, slug) {
      const sec = this.getSection(section);
      if (!sec) return null;
      const targetSlug = slug && guides[`${section}/${slug}`] ? slug : sec.items[0];
      return guides[`${section}/${targetSlug}`] || null;
    }
  };
})();
