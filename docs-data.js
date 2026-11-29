/* ==========================================================================
   Chop Library Reference Data (MSDN / Microsoft Learn Style)
   23 embedded pure-Chop modules across 8 namespaces.
   Loaded exclusively by docs.html before app.js.
   ========================================================================== */

window.CHOP_API_REF = (() => {
  "use strict";

  const namespaces = [
    {
      id: "sync",
      label: "std/sync",
      tag: "OS",
      summary: "OS threads, lexical thread scopes, lock-free atomics, Send-checked mutexes, MPMC channels, and fixed worker pools.",
      overview: [
        "The `std/sync` namespace provides deterministic multi-threaded concurrency on top of native OS threads with zero tracing garbage collector. Every cross-thread transfer is checked statically by Chop's `Send` capability verifier before code runs.",
        "Synchronization primitives return RAII handles backed by atomic reference counts. Cloning a handle shares access across threads, and dropping the last handle releases the underlying OS primitive automatically via `~` destructors."
      ],
      modules: ["sync/thread", "sync/atomic", "sync/mutex", "sync/channel", "sync/pool"]
    },
    {
      id: "core",
      label: "std/core",
      tag: "RAII",
      summary: "Deterministic scope cleanup guards, mutable binary byte buffers, and fast 128-bit content hashing.",
      overview: [
        "The `std/core` namespace defines foundational building blocks shared across the compiler, runtime, and standard library. All types rely on lexical ownership and LIFO `~` destructors rather than runtime garbage collection.",
        "Use `scope.ch` to attach arbitrary cleanup blocks to lexical scopes, `bytes.ch` for little-endian binary encoding and FFI/network I/O, and `hash.ch` for deterministic 128-bit fingerprints used in incremental build caching."
      ],
      modules: ["core/scope", "core/bytes", "core/hash"]
    },
    {
      id: "async",
      label: "std/async",
      tag: "I/O",
      summary: "Cooperative poll(2) event loop, structured cancellation scopes, blocking OS offload, and virtualizable timers.",
      overview: [
        "The `std/async` namespace implements single-threaded cooperative concurrency driven by `poll(2)` on Unix and `WSAPoll` on Windows, seamlessly bridged to OS threads via `runtime.spawn_blocking`.",
        "All concurrent tasks are encouraged to live inside `tasks.scope`, ensuring child futures are awaited or canceled in reverse creation order whenever the enclosing scope exits."
      ],
      modules: ["async/runtime", "async/tasks", "async/timers"]
    },
    {
      id: "net",
      label: "std/net",
      tag: "HTTP",
      summary: "Blocking and async TCP sockets plus a complete HTTP/1.1 client, server, router helpers, and static file serving.",
      overview: [
        "The `std/net` namespace brings zero-dependency networking written directly in Chop. Low-level sockets in `tcp.ch` expose deterministic RAII close behavior and integrate directly with `std/async/runtime.ch` readiness polling.",
        "Built on top of `tcp.ch`, `http.ch` delivers both synchronous and `async` HTTP/1.1 clients and servers, chunked transfer decoding, case-insensitive headers, JSON responses, and path-sanitized static file serving."
      ],
      modules: ["net/tcp", "net/http"]
    },
    {
      id: "sys",
      label: "std/sys",
      tag: "FFI",
      summary: "Dynamic C-ABI foreign function interface via libffi, declarative CLI parsing, and cross-platform filesystem helpers.",
      overview: [
        "The `std/sys` namespace bridges Chop programs to the host operating system. Call any native C shared library with exact ABI struct layout calculation, parse typed command-line flags, and manipulate files safely.",
        "Every native resource — dynamic library handles, FFI buffers, and C callback trampolines — implements deterministic `~` cleanup so OS handles never leak across early returns."
      ],
      modules: ["sys/ffi", "sys/cli", "sys/fs"]
    },
    {
      id: "collections",
      label: "std/collections",
      tag: "GEN",
      summary: "Parameterized zero-GC generic containers ($Vector, $Dict, $Box) and pure-Chop polymorphic collections.",
      overview: [
        "The `std/collections` namespace covers both compiler-specialized zero-GC containers (`$Vector(T)`, `$Dict(K, V)`, `$Box(I)`) and reflection-friendly pure-Chop collections in `generic.ch`.",
        "Element lookups return borrowed views checked statically by Chop's borrow verifier, guaranteeing that container mutations cannot invalidate live references."
      ],
      modules: ["collections/generic"]
    },
    {
      id: "text",
      label: "std/text",
      tag: "JSON",
      summary: "RFC 8259 JSON parsing and compile-time reflection-driven serialization with zero boilerplate.",
      overview: [
        "The `std/text` namespace handles structured text interchange. `json.ch` combines a pure-Chop recursive-descent RFC 8259 parser with `$fields_of` compile-time reflection so any Chop record or array serializes cleanly without schema macros."
      ],
      modules: ["text/json"]
    },
    {
      id: "dev",
      label: "std/dev",
      tag: "MCP",
      summary: "Multi-agent RAM swarm coordination, AST-indexed workspaces, programmable importers, lossless formatting, and testing.",
      overview: [
        "The `std/dev` namespace contains the self-hosted developer and AI-agent infrastructure that powers `chop mcp.ch`, `chop lsp.ch`, `chop fmt.ch`, `chop test.ch`, and `chop build.ch`.",
        "Because every tool is written as an importable Chop module, build scripts, custom IDE extensions, and multi-agent orchestrators can compose AST queries, semantic patches, and custom module resolvers programmatically."
      ],
      modules: ["dev/swarm", "dev/workspace", "dev/importer", "dev/fmt", "dev/test"]
    }
  ];

  const modules = {
    /* ==================== std/sync ==================== */
    "sync/thread": {
      id: "sync/thread",
      shortKey: "thread",
      ns: "sync",
      file: "thread.ch",
      path: "std/sync/thread.ch",
      tag: "OS",
      importLine: "thread := $import std/sync/thread.ch",
      memory: "Zero-GC RAII",
      threadSafety: "Statically Send-checked",
      target: "Native OS",
      summary: "Native OS threads, lexical RAII thread scopes, deterministic join handles, and data-parallel loops.",
      overview: [
        "The `std/sync/thread.ch` module exposes real operating-system threads backed by a zero-GC runtime. Every closure and payload passed into `spawn`, `spawn_with`, `Scope`, or `parallel_for_with` is annotated with `: Send`, instructing both the Rust bootstrap specializer and the self-hosted Chop specializer to reject thread-local `heap` cells, lock guards, and non-Send captures at compile time.",
        "Prefer `Scope()` or `scope(s => ...)` over detached threads whenever worker lifetimes are bounded to a lexical block: the scope handle's `~` destructor deterministically joins every spawned worker in LIFO order before execution proceeds, even across early returns."
      ],
      members: [
        {
          id: "scope-ctor",
          name: "Scope()",
          kind: "Constructor",
          syntax: "Scope() -> ThreadScope",
          summary: "Creates a lexical RAII thread scope whose `~` destructor automatically joins all spawned child threads.",
          params: [],
          returns: "A `!Send` `ThreadScope` handle exposing `spawn(f: Send)`, `spawn_with(arg: Send, f: Send)`, `join_all()`, and deterministic `~` cleanup."
        },
        {
          id: "scope-fn",
          name: "scope",
          kind: "Function",
          syntax: "scope(body: (ThreadScope) => T) -> T",
          summary: "Runs a callback with a fresh `ThreadScope`, joins every child worker on exit, and returns the callback result.",
          params: [
            { name: "body", type: "(ThreadScope) => T", desc: "Callback receiving the active `ThreadScope` handle `s` used to launch scoped workers." }
          ],
          returns: "The return value `T` produced by `body` after all spawned threads have finished joining."
        },
        {
          id: "spawn",
          name: "spawn",
          kind: "Function",
          syntax: "spawn(f: Send) -> JoinHandle",
          summary: "Spawns an OS thread executing zero-argument closure `f` and returns an owned `JoinHandle`.",
          params: [
            { name: "f", type: "() => T : Send", desc: "Thread entry closure. All captured values must satisfy Chop's static `Send` check." }
          ],
          returns: "A `JoinHandle` with `.join() -> { ok: bool, value: T, error: string }`, `.is_finished() -> bool`, and RAII `~` join-on-drop."
        },
        {
          id: "spawn-with",
          name: "spawn_with",
          kind: "Function",
          syntax: "spawn_with(arg: Send, f: Send) -> JoinHandle",
          summary: "Transfers an explicit `Send` payload into a newly spawned OS thread and invokes `f(arg)`.",
          params: [
            { name: "arg", type: "A : Send", desc: "Explicit payload moved to the worker thread (e.g. cloned `AtomicI64`, `Mutex`, or `Sender`)." },
            { name: "f", type: "(A) => T : Send", desc: "Worker function invoked with `arg` on the new OS thread." }
          ],
          returns: "A `JoinHandle` whose `.join()` resolves to `{ ok, value, error }`."
        },
        {
          id: "parallel-for-with",
          name: "parallel_for_with",
          kind: "Function",
          syntax: "parallel_for_with(start: i64, end: i64, num_threads: i64, shared: Send, chunk_fn: Send) -> void",
          summary: "Partitions integer range `[start, end)` into contiguous chunks across `num_threads` scoped OS threads.",
          params: [
            { name: "start", type: "i64", desc: "Inclusive lower bound of the iteration range." },
            { name: "end", type: "i64", desc: "Exclusive upper bound of the iteration range." },
            { name: "num_threads", type: "i64", desc: "Worker thread count (pass `0` or `available_parallelism()` to match hardware cores)." },
            { name: "shared", type: "S : Send", desc: "Shared `Send` state passed into each worker chunk (for example, a `Mutex` or `AtomicI64`)." },
            { name: "chunk_fn", type: "(i64, i64, S) => void : Send", desc: "Chunk processor receiving `(lo, hi, shared)` for each slice." }
          ],
          returns: "`void` once every partition has completed and joined."
        },
        {
          id: "utilities",
          name: "available_parallelism / current_id / sleep_ms / yield_now",
          kind: "Function",
          syntax: "available_parallelism() -> i64\ncurrent_id() -> i64\nsleep_ms(ms: i64) -> void\nyield_now() -> void",
          summary: "Host thread diagnostics and cooperative OS scheduling helpers.",
          params: [
            { name: "ms", type: "i64", desc: "Sleep duration in milliseconds (for `sleep_ms`)." }
          ],
          returns: "Logical core count (`i64`), numeric OS thread identifier (`i64`), or `void`."
        }
      ],
      remarks: [
        {
          kind: "important",
          title: "Compile-time Send enforcement (E0503)",
          body: "Thread-local mutable cells created with `heap(...)`, raw `MutexGuard` / `RwLockGuard` borrows, and `ThreadScope` itself are statically `!Send`. Attempting to capture them inside a `spawn` or `s.spawn` closure fails compilation with `error[E0503]` in both the Rust bootstrap and self-hosted Chop specializers."
        },
        {
          kind: "note",
          title: "Deterministic join on drop",
          body: "If you drop a `JoinHandle` or exit a `ThreadScope` block without calling `.join()` or `.join_all()` explicitly, its `~` destructor blocks until the OS thread completes so background workers never outlive referenced state."
        }
      ],
      examples: [
        {
          title: "Lexical thread.Scope() with cloned AtomicI64",
          desc: "Spawn four OS threads inside a lexical block. When execution leaves the block, `s.~` deterministically joins every worker before reading the final sum.",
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
} // s.~ joins all 4 OS threads automatically here

stdout s"parallel sum = \${total.load()}"`,
          output: "parallel sum = 100"
        },
        {
          title: "Data-parallel range reduction with parallel_for_with",
          desc: "Distribute an arithmetic workload across all available hardware threads without writing manual chunk boundaries or join loops.",
          code: `thread := $import std/sync/thread.ch
atomic := $import std/sync/atomic.ch

acc := atomic.AtomicI64(0)
cores := thread.available_parallelism()

thread.parallel_for_with(1, 1001, cores, acc, (lo, hi, shared) => {
    local := 0
    for i in lo..hi {
        local <- local + i
    }
    shared.fetch_add(local)
})

stdout s"sum(1..1000) = \${acc.load()} on \${cores} cores"`,
          output: "sum(1..1000) = 500500 on 8 cores"
        },
        {
          title: "Compile-time rejection of !Send captures",
          desc: "Capturing a thread-local mutable `heap` cell across a `thread.scope` boundary is rejected statically before any code executes.",
          code: `thread := $import std/sync/thread.ch

total := heap(0) // thread-local mutable cell (!Send)

thread.scope(s => {
    s.spawn(() => {
        total <- total + 10
    })
})`,
          output: "main.ch:6:13: error[E0503]: cannot send closure capturing mutable heap cell 'total' across thread boundary",
          isErr: true,
          playgroundId: "send-safety"
        }
      ],
      seeAlso: ["sync/atomic", "sync/mutex", "sync/channel", "sync/pool", "async/runtime"]
    },

    "sync/atomic": {
      id: "sync/atomic",
      shortKey: "atomic",
      ns: "sync",
      file: "atomic.ch",
      path: "std/sync/atomic.ch",
      tag: "ATOMIC",
      importLine: "atomic := $import std/sync/atomic.ch",
      memory: "Atomic RefCount",
      threadSafety: "Lock-free Send",
      target: "Native OS",
      summary: "Lock-free `AtomicI64` and `AtomicBool` counters and flags with atomic reference-counted handles.",
      overview: [
        "The `std/sync/atomic.ch` module provides sequentially consistent lock-free shared integers (`AtomicI64`) and booleans (`AtomicBool`). Unlike thread-local `heap` cells, atomic handles are statically `Send` and safe to share across any number of OS threads.",
        "Each `AtomicI64` or `AtomicBool` holds a deterministic reference-counted handle. Call `.clone()` before moving a handle into a worker thread via `spawn_with`; when the final clone leaves scope, its `~` destructor releases the backing atomic slot immediately."
      ],
      members: [
        {
          id: "atomic-i64",
          name: "AtomicI64",
          kind: "Constructor",
          syntax: "AtomicI64(init: i64) -> AtomicI64",
          summary: "Allocates a lock-free 64-bit signed atomic integer initialized to `init`.",
          params: [
            { name: "init", type: "i64", desc: "Initial 64-bit integer value." }
          ],
          returns: "An `AtomicI64` handle exposing `clone()`, `load()`, `store(v)`, `fetch_add(d)`, `fetch_sub(d)`, `swap(v)`, `compare_exchange(expected, desired)`, and `~`."
        },
        {
          id: "fetch-add-sub",
          name: "fetch_add / fetch_sub",
          kind: "Method",
          syntax: "a.fetch_add(delta: i64) -> i64\na.fetch_sub(delta: i64) -> i64",
          summary: "Atomically adds or subtracts `delta` and returns the previous value before the modification.",
          params: [
            { name: "delta", type: "i64", desc: "Signed integer increment or decrement." }
          ],
          returns: "The previous `i64` value stored prior to the atomic read-modify-write."
        },
        {
          id: "compare-exchange",
          name: "compare_exchange",
          kind: "Method",
          syntax: "a.compare_exchange(expected: i64, desired: i64) -> { ok: bool, prev: i64 }",
          summary: "Atomically replaces the value with `desired` if and only if the current value equals `expected`.",
          params: [
            { name: "expected", type: "i64", desc: "Expected current value." },
            { name: "desired", type: "i64", desc: "Replacement value written when the comparison succeeds." }
          ],
          returns: "Record `{ ok: bool, prev: i64 }` indicating whether the swap succeeded and reporting the observed prior value."
        },
        {
          id: "atomic-bool",
          name: "AtomicBool",
          kind: "Constructor",
          syntax: "AtomicBool(init: bool) -> AtomicBool",
          summary: "Allocates a lock-free boolean flag ideal for cooperative worker cancellation and readiness signals.",
          params: [
            { name: "init", type: "bool", desc: "Initial boolean state (`true` or `false`)." }
          ],
          returns: "An `AtomicBool` handle with `clone()`, `load() -> bool`, `store(v: bool)`, `swap(v: bool) -> bool`, `compare_exchange(exp, des) -> { ok, prev }`, and `~`."
        }
      ],
      remarks: [
        {
          kind: "note",
          title: "Sequential consistency",
          body: "All operations on `AtomicI64` and `AtomicBool` use sequentially consistent memory ordering (`SeqCst`), providing an intuitive total modification order across threads without subtle relaxed-ordering bugs."
        },
        {
          kind: "important",
          title: "Clone handles per worker",
          body: "Call `.clone()` once per spawned worker so each thread owns its own refcount token. Dropping a worker's clone decrements the atomic refcount deterministically when the thread exits."
        }
      ],
      examples: [
        {
          title: "Lock-free CAS maximum update across threads",
          desc: "Use a `compare_exchange` loop to compute a global maximum across multiple concurrent workers without acquiring a mutex.",
          code: `thread := $import std/sync/thread.ch
atomic := $import std/sync/atomic.ch

best := atomic.AtomicI64(0)

update_max := (cell, candidate) => {
    while true {
        cur := cell.load()
        if candidate <= cur { break }
        res := cell.compare_exchange(cur, candidate)
        if res.ok { break }
    }
}

thread.scope(s => {
    for score in [14, 92, 47, 88] {
        s.spawn_with({ b :+ best.clone(), v :+ score }, p => {
            update_max(p.b, p.v)
        })
    }
})

stdout s"max score = \${best.load()}"`,
          output: "max score = 92"
        },
        {
          title: "Graceful worker shutdown with AtomicBool",
          desc: "Coordinate a background polling thread with a single `AtomicBool` stop flag and deterministic scope join.",
          code: `thread := $import std/sync/thread.ch
atomic := $import std/sync/atomic.ch

stop := atomic.AtomicBool(false)
ticks := atomic.AtomicI64(0)

{
    s := thread.Scope()
    s.spawn_with({ stop :+ stop.clone(), ticks :+ ticks.clone() }, p => {
        while !p.stop.load() {
            p.ticks.fetch_add(1)
            thread.sleep_ms(5)
        }
    })
    thread.sleep_ms(22)
    stop.store(true)
}

stdout s"stopped cleanly after \${ticks.load()} ticks"`,
          output: "stopped cleanly after 5 ticks"
        }
      ],
      seeAlso: ["sync/thread", "sync/mutex", "sync/channel"]
    },

    "sync/mutex": {
      id: "sync/mutex",
      shortKey: "mutex",
      ns: "sync",
      file: "mutex.ch",
      path: "std/sync/mutex.ch",
      tag: "LOCK",
      importLine: "mutex := $import std/sync/mutex.ch",
      memory: "Atomic RefCount",
      threadSafety: "Guards are !Send",
      target: "Native OS",
      summary: "Value-owning `Mutex(init)` and `RwLock(init)` with RAII lock guards and scoped `with_lock` / `update` helpers.",
      overview: [
        "Unlike raw pthread mutexes that sit beside unprotected data, Chop's `Mutex(init)` and `RwLock(init)` own the protected value directly. The initial value must satisfy `: Send`, and callers can only read or mutate the inner state while holding an active lock guard or inside a scoped helper.",
        "Both `MutexGuard` and `RwLockWriteGuard` / `RwLockReadGuard` implement `~` destructors that release the OS lock automatically on scope exit — even on early return — and are statically marked `!Send` so a lock acquired on one thread can never be mistakenly unlocked on another."
      ],
      members: [
        {
          id: "mutex-ctor",
          name: "Mutex",
          kind: "Constructor",
          syntax: "Mutex(init: Send) -> Mutex",
          summary: "Wraps an initial `Send` value in a reference-counted mutual-exclusion lock.",
          params: [
            { name: "init", type: "T : Send", desc: "Initial owned value guarded by the mutex." }
          ],
          returns: "A `Send` `Mutex` handle supporting `clone()`, `lock()`, `try_lock()`, `with_lock(fn)`, `update(fn)`, `try_update(fn)`, `get()`, `set(v)`, and `~`."
        },
        {
          id: "mutex-lock",
          name: "lock / try_lock",
          kind: "Method",
          syntax: "m.lock() -> MutexGuard\nm.try_lock() -> { acquired: bool, guard: MutexGuard }",
          summary: "Acquires exclusive access and returns an RAII guard whose `~` destructor unlocks automatically.",
          params: [],
          returns: "`MutexGuard` with `.get()`, `.set(v)`, `.unlock()`, and automatic `~` release; `try_lock()` returns `{ acquired: false }` immediately under contention."
        },
        {
          id: "mutex-update",
          name: "update / with_lock",
          kind: "Method",
          syntax: "m.update(f: (T) => T) -> T\nm.with_lock(f: (MutexGuard) => R) -> R",
          summary: "Executes a critical section while holding the mutex and guarantees release upon leaving `f`.",
          params: [
            { name: "f", type: "(T) => T | (MutexGuard) => R", desc: "Callback transforming the guarded value (`update`) or operating on the active guard (`with_lock`)." }
          ],
          returns: "The newly stored value (`update`) or callback result `R` (`with_lock`)."
        },
        {
          id: "rwlock-ctor",
          name: "RwLock",
          kind: "Constructor",
          syntax: "RwLock(init: Send) -> RwLock",
          summary: "Creates a reader-writer lock allowing concurrent readers alongside exclusive writers.",
          params: [
            { name: "init", type: "T : Send", desc: "Initial `Send` state protected by the reader-writer lock." }
          ],
          returns: "A `Send` `RwLock` handle exposing `clone()`, `read(fn)`, `read_guard()`, `write(fn)`, `write_guard()`, `update(fn)`, and `~`."
        }
      ],
      remarks: [
        {
          kind: "important",
          title: "Lock guards are statically !Send",
          body: "Never attempt to transfer a `MutexGuard` or `RwLockWriteGuard` into `thread.spawn`. Clone and transfer the owning `Mutex` or `RwLock` handle instead, then acquire the guard inside the worker."
        },
        {
          kind: "note",
          title: "Prefer update() and read() for short critical sections",
          body: "Scoped helpers (`m.update(cur => cur + 1)` and `rw.read(cfg => cfg.port)`) keep lock hold times minimal and eliminate any risk of holding a guard across blocking I/O."
        }
      ],
      examples: [
        {
          title: "Atomic critical-section updates across OS threads",
          desc: "Share a `Mutex`-owned record across four worker threads using `clone()` and `update()`, reading the final state after `thread.scope` joins.",
          code: `thread := $import std/sync/thread.ch
mutex  := $import std/sync/mutex.ch

state := mutex.Mutex({ count :+ 0, sum :+ 0 })

thread.scope(s => {
    for i in 1..5 {
        s.spawn_with({ m :+ state.clone(), n :+ i }, p => {
            p.m.update(cur => {
                count :+ cur.count + 1
                sum   :+ cur.sum + p.n * p.n
            })
        })
    }
})

final := state.get()
stdout s"workers=\${final.count} sum_sq=\${final.sum}"`,
          output: "workers=4 sum_sq=30"
        },
        {
          title: "Read-heavy shared configuration with RwLock",
          desc: "Allow concurrent readers via `rw.read(...)` while hot-swapping configuration safely with `rw.update(...)`.",
          code: `mutex := $import std/sync/mutex.ch

cfg := mutex.RwLock({ host :+ "127.0.0.1", port :+ 8080 })

// Multiple threads may execute read() concurrently
addr := cfg.read(c => s"\${c.host}:\${c.port}")
stdout s"before = \${addr}"

// Exclusive writer swaps config atomically
cfg.update(c => { host :+ c.host, port :+ 9090 })
stdout s"after  = \${cfg.read(c => c.port)}"`,
          output: `before = 127.0.0.1:8080
after  = 9090`
        }
      ],
      seeAlso: ["sync/thread", "sync/atomic", "sync/channel", "core/scope"]
    },

    "sync/channel": {
      id: "sync/channel",
      shortKey: "channel",
      ns: "sync",
      file: "channel.ch",
      path: "std/sync/channel.ch",
      tag: "MPSC",
      importLine: "channel := $import std/sync/channel.ch",
      memory: "Atomic RefCount",
      threadSafety: "Multi-Producer / Multi-Consumer",
      target: "Native OS",
      summary: "Bounded and unbounded typed MPMC channels with backpressure, cloning, and clean EOF closure.",
      overview: [
        "The `std/sync/channel.ch` module implements message-passing queues between OS threads. Calling `make(cap)` returns a `{ sender, receiver }` pair whose halves can be cloned independently for MPSC, SPMC, or full MPMC pipelines.",
        "When `cap > 0`, `sender.send(val)` applies backpressure once `cap` messages are buffered; when `cap == 0`, the queue grows dynamically. Closing every `Sender` (either explicitly via `.close()` or when all sender handles drop) causes `receiver.recv()` to drain remaining buffered messages and then return `{ closed: true }`."
      ],
      members: [
        {
          id: "make",
          name: "make / bounded",
          kind: "Constructor",
          syntax: "make(cap: i64) -> { sender: Sender, receiver: Receiver }\nbounded(cap: i64) -> { sender: Sender, receiver: Receiver }",
          summary: "Allocates a new channel pair with capacity `cap` (`0` = unbounded, `> 0` = bounded backpressure).",
          params: [
            { name: "cap", type: "i64", desc: "Maximum buffered messages before `send` blocks (`0` for unbounded)." }
          ],
          returns: "Record `{ sender, receiver }` where both handles are `Send`, cloneable, and RAII-closed on `~`."
        },
        {
          id: "sender-send",
          name: "sender.send / try_send",
          kind: "Method",
          syntax: "tx.send(val: Send) -> bool\ntx.try_send(val: Send) -> { ok: bool, full: bool, closed: bool }",
          summary: "Pushes a `Send` message into the channel, blocking if full (`send`) or returning status immediately (`try_send`).",
          params: [
            { name: "val", type: "T : Send", desc: "Message value transmitted across threads." }
          ],
          returns: "`true` on delivery (`false` if all receivers closed); `try_send` returns a structured status record."
        },
        {
          id: "receiver-recv",
          name: "receiver.recv / try_recv",
          kind: "Method",
          syntax: "rx.recv() -> { ok: bool, value: T, closed: bool }\nrx.try_recv() -> { ok: bool, value: T, empty: bool, closed: bool }",
          summary: "Receives the next FIFO message from the channel or reports EOF when all senders have closed.",
          params: [],
          returns: "Structured result `{ ok, value, closed }` (plus `empty` for non-blocking `try_recv`)."
        },
        {
          id: "clone-close",
          name: "clone / close",
          kind: "Method",
          syntax: "tx.clone() -> Sender\ntx.close() -> void\nrx.clone() -> Receiver\nrx.close() -> void",
          summary: "Duplicates an endpoint for another worker thread or eagerly signals channel closure.",
          params: [],
          returns: "A new refcounted endpoint (`clone`) or `void` (`close`)."
        }
      ],
      remarks: [
        {
          kind: "important",
          title: "Close or drop the original sender to terminate recv loops",
          body: "A channel transitions to `closed` only after *every* `Sender` handle has been closed or dropped. If the main thread clones `ch.sender` for workers, remember to call `ch.sender.close()` on the main thread's copy before draining `ch.receiver`."
        },
        {
          kind: "note",
          title: "Cooperative async channels in WASM",
          body: "For single-threaded `async`/`await` message passing (including inside the browser WebAssembly Playground), see `std/async/channels.ch`."
        }
      ],
      examples: [
        {
          title: "Multi-producer fan-in pipeline",
          desc: "Three producer threads push computed results into a bounded channel while the main thread drains until every producer finishes.",
          code: `thread  := $import std/sync/thread.ch
channel := $import std/sync/channel.ch

ch := channel.bounded(8)

thread.scope(s => {
    for worker in 1..4 {
        s.spawn_with({ id :+ worker, tx :+ ch.sender.clone() }, p => {
            p.tx.send(p.id * 100)
            p.tx.close()
        })
    }
    // Drop main's sender so rx sees EOF once all 3 workers exit
    ch.sender.close()

    total := 0
    while true {
        msg := ch.receiver.recv()
        if !msg.ok { break }
        total <- total + msg.value
    }
    stdout s"fan-in sum = \${total}"
})`,
          output: "fan-in sum = 600"
        },
        {
          title: "Non-blocking queue draining with try_send / try_recv",
          desc: "Check capacity and drain available items without blocking the calling thread.",
          code: `channel := $import std/sync/channel.ch

ch := channel.bounded(2)
stdout ch.sender.try_send("alpha").ok
stdout ch.sender.try_send("beta").ok
stdout ch.sender.try_send("gamma").full

while true {
    r := ch.receiver.try_recv()
    if !r.ok { break }
    stdout s"got: \${r.value}"
}`,
          output: `true
true
true
got: alpha
got: beta`,
          playgroundId: "async-channels"
        }
      ],
      seeAlso: ["sync/thread", "sync/pool", "sync/mutex", "async/tasks"]
    },

    "sync/pool": {
      id: "sync/pool",
      shortKey: "pool",
      ns: "sync",
      file: "pool.ch",
      path: "std/sync/pool.ch",
      tag: "POOL",
      importLine: "pool := $import std/sync/pool.ch",
      memory: "Zero-GC RAII",
      threadSafety: "Fixed Worker Threads",
      target: "Native OS",
      summary: "Fixed-size OS worker thread pool with task futures, optional queue backpressure, and deterministic shutdown.",
      overview: [
        "The `std/sync/pool.ch` module amortizes OS thread startup cost by maintaining a fixed bank of reusable worker threads reading from an internal channel. Submitting a task returns a future-like result handle whose `.wait()` blocks until that task finishes.",
        "When the `Pool` value leaves scope — or when `.shutdown()` is called explicitly — the task queue closes, workers drain any pending queued items cleanly, and every worker thread joins before `~` returns."
      ],
      members: [
        {
          id: "pool-ctor",
          name: "Pool / with_capacity",
          kind: "Constructor",
          syntax: "Pool(num_workers: i64) -> ThreadPool\nwith_capacity(num_workers: i64, queue_cap: i64) -> ThreadPool",
          summary: "Starts `num_workers` persistent OS threads with an unbounded (`Pool`) or bounded (`with_capacity`) job queue.",
          params: [
            { name: "num_workers", type: "i64", desc: "Number of OS worker threads to spawn (defaults to at least 1)." },
            { name: "queue_cap", type: "i64", desc: "Maximum queued jobs before `submit` applies backpressure (`0` = unbounded)." }
          ],
          returns: "A `ThreadPool` handle exposing `.size()`, `.submit(f)`, `.submit_with(arg, f)`, `.shutdown()`, and RAII `~`."
        },
        {
          id: "pool-submit",
          name: "submit / submit_with",
          kind: "Method",
          syntax: "p.submit(f: Send) -> TaskHandle\np.submit_with(arg: Send, f: Send) -> TaskHandle",
          summary: "Queues a `Send` unit of work on the pool and returns a handle to await its return value.",
          params: [
            { name: "arg", type: "A : Send", desc: "Optional `Send` payload moved into `f(arg)` (for `submit_with`)." },
            { name: "f", type: "() => T | (A) => T : Send", desc: "Task closure executed by the next idle worker thread." }
          ],
          returns: "A `TaskHandle` with `.wait() -> { ok: bool, value: T, error: string }`."
        },
        {
          id: "pool-shutdown",
          name: "shutdown / size",
          kind: "Method",
          syntax: "p.shutdown() -> void\np.size() -> i64",
          summary: "Drains queued jobs and joins all pool threads early (`shutdown`), or returns the configured worker count (`size`).",
          params: [],
          returns: "`void` for `shutdown()`, `i64` worker count for `size()`."
        }
      ],
      remarks: [
        {
          kind: "note",
          title: "Graceful drain on drop",
          body: "Exiting the lexical block that owns a `Pool` invokes `shutdown()` via its `~` destructor, guaranteeing that all previously submitted jobs run to completion without leaked threads."
        },
        {
          kind: "important",
          title: "Bounded queues prevent unbounded memory growth",
          body: "When feeding a `Pool` from a fast producer (such as an HTTP server or directory walker), use `pool.with_capacity(cores, cores * 4)` so producers slow down naturally when workers are saturated."
        }
      ],
      examples: [
        {
          title: "Batch CPU jobs with automatic RAII pool teardown",
          desc: "Submit multiple independent computations to a 4-worker pool and collect their typed results via `.wait()`.",
          code: `pool := $import std/sync/pool.ch

{
    wp := pool.Pool(4)
    a := wp.submit_with(12, n => n * n)
    b := wp.submit_with(15, n => n * n)
    c := wp.submit(() => 1000)

    total := a.wait().value + b.wait().value + c.wait().value
    stdout s"workers=\${wp.size()} total=\${total}"
} // wp.~ drains and joins all 4 threads cleanly`,
          output: "workers=4 total=1369"
        },
        {
          title: "Backpressured worker pool with shared atomic counter",
          desc: "Bound the pending job queue with `with_capacity` while workers accumulate results into an `AtomicI64`.",
          code: `pool   := $import std/sync/pool.ch
atomic := $import std/sync/atomic.ch

done := atomic.AtomicI64(0)

{
    wp := pool.with_capacity(2, 4)
    for i in 1..9 {
        wp.submit_with({ n :+ i, d :+ done.clone() }, p => {
            p.d.fetch_add(p.n)
        })
    }
} // All 8 jobs guaranteed complete once block exits

stdout s"accumulated = \${done.load()}"`,
          output: "accumulated = 36"
        }
      ],
      seeAlso: ["sync/thread", "sync/channel", "sync/atomic", "async/runtime"]
    },

    /* ==================== std/core ==================== */
    "core/scope": {
      id: "core/scope",
      shortKey: "scope",
      ns: "core",
      file: "scope.ch",
      path: "std/core/scope.ch",
      tag: "RAII",
      importLine: "scope := $import std/core/scope.ch",
      memory: "Zero-Allocation",
      threadSafety: "Lexical Stack-Bound",
      target: "Native + WASM",
      summary: "3-line pure-Chop `defer` scope guards built directly on Chop's `Body` parameter and deterministic `~` destructors.",
      overview: [
        "Chop does not need a special `defer` or `finally` keyword in the compiler grammar. `std/core/scope.ch` implements `defer` in three lines of ordinary Chop by accepting a `Body` block and attaching it as the `~` destructor of the returned guard object.",
        "Because Chop invokes `~` destructors deterministically in strict Last-In, First-Out (LIFO) order at the end of every block — including early `return`, `break`, and error paths — `scope.defer` provides zero-overhead cleanup for files, sockets, temporary directories, and locks."
      ],
      members: [
        {
          id: "defer",
          name: "defer",
          kind: "Function",
          syntax: "defer(code: Body) -> { ~: () => void }",
          summary: "Returns a scope guard whose `~` destructor executes `code` when the bound variable leaves lexical scope.",
          params: [
            { name: "code", type: "Body", desc: "Lazy code block passed with brace syntax (`scope.defer { ... }`) evaluated at scope exit." }
          ],
          returns: "A lightweight guard record carrying `~ :+ () => code`. Always bind it to a local variable (e.g. `_g := scope.defer { ... }`)."
        }
      ],
      remarks: [
        {
          kind: "important",
          title: "Always bind the returned guard to a variable",
          body: "Writing `scope.defer { cleanup() }` without binding it to a local variable drops the temporary immediately at the end of that statement! Bind it with `_d := scope.defer { cleanup() }` so it lives until the enclosing block exits."
        },
        {
          kind: "note",
          title: "Strict LIFO execution order",
          body: "Multiple `scope.defer` guards and RAII resources in the same block execute in reverse declaration order — the last resource acquired is always the first one released."
        }
      ],
      examples: [
        {
          title: "LIFO scope guards interleaved with RAII objects",
          desc: "Observe deterministic reverse-order cleanup across early `return` paths alongside custom `~` destructors.",
          code: `scope := $import std/core/scope.ch

factory := (id: i32) => {
    ~ :+ () => stdout s"drop object #\${id}"
}

run := () => {
    _first  := scope.defer { stdout "defer-1 (outermost)" }
    obj     := factory(10)
    _second := scope.defer { stdout "defer-2 (innermost)" }
    stdout "executing body"
    return 42
}

stdout s"returned \${run()}"`,
          output: `executing body
defer-2 (innermost)
drop object #10
defer-1 (outermost)
returned 42`,
          playgroundId: "scope-defer"
        },
        {
          title: "Guarding temporary directory cleanup across early returns",
          desc: "Ensure temporary build artifacts are deleted automatically whether a step succeeds or bails out early.",
          code: `scope := $import std/core/scope.ch
fs    := $import std/sys/fs.ch

process_job := (dir, valid) => {
    fs.mkdir_all(dir)
    _rm := scope.defer { fs.remove_dir_all(dir) }

    if !valid {
        return "aborted"
    }
    fs.write_text(s"\${dir}/out.txt", "ok")
    return fs.read_text(s"\${dir}/out.txt").content
}

stdout process_job("/tmp/chop_demo_job", false)`,
          output: "aborted",
          playgroundId: "destructors"
        }
      ],
      seeAlso: ["sync/thread", "sync/mutex", "sys/fs", "net/tcp"]
    },

    "core/bytes": {
      id: "core/bytes",
      shortKey: "bytes",
      ns: "core",
      file: "bytes.ch",
      path: "std/core/bytes.ch",
      tag: "BIN",
      importLine: "bytes := $import std/core/bytes.ch",
      memory: "Zero-GC RAII",
      threadSafety: "Single-Owner Mutable",
      target: "Native + WASM",
      summary: "Growable binary `ByteBuffer` with little-endian integer/float codecs, UTF-8 string conversion, and FFI/socket handles.",
      overview: [
        "The `std/core/bytes.ch` module provides `ByteBuffer()`, Chop's primary mutable byte array for binary protocols, file I/O, hashing, serialization, and C FFI interop. Backing memory is managed deterministically and freed automatically when the `ByteBuffer` drops.",
        "Built-in little-endian readers and writers (`push_u32_le`, `push_f64_le`, `read_u32_le`, `read_f64_le`) make packing wire frames and binary IR caches (`chop` `.chm`/`.chs` modules) fast and readable without manual bit-shifting."
      ],
      members: [
        {
          id: "bytebuffer-ctor",
          name: "ByteBuffer()",
          kind: "Constructor",
          syntax: "ByteBuffer() -> ByteBuffer",
          summary: "Allocates an empty growable byte buffer with deterministic `~` cleanup.",
          params: [],
          returns: "A `ByteBuffer` object with length/index accessors, string/numeric pushers, little-endian readers, and `.raw_handle()`."
        },
        {
          id: "push-ops",
          name: "push / push_str / clear",
          kind: "Method",
          syntax: "buf.push(byte: i64) -> void\nbuf.push_str(s: string) -> void\nbuf.clear() -> void",
          summary: "Appends a single byte (`0..255`), appends UTF-8 string bytes, or resets length to zero while retaining capacity.",
          params: [
            { name: "byte", type: "i64", desc: "Unsigned byte value (`0..255`) to append." },
            { name: "s", type: "string", desc: "UTF-8 string whose raw bytes are appended." }
          ],
          returns: "`void`."
        },
        {
          id: "le-codecs",
          name: "push_u32_le / read_u32_le / push_f64_le / read_f64_le",
          kind: "Method",
          syntax: "buf.push_u32_le(v: i64) -> void\nbuf.read_u32_le(offset: i64) -> i64\nbuf.push_f64_le(v: f64) -> void\nbuf.read_f64_le(offset: i64) -> f64",
          summary: "Encodes or decodes little-endian 32-bit unsigned integers and IEEE-754 64-bit floats at explicit byte offsets.",
          params: [
            { name: "v", type: "i64 | f64", desc: "Numeric value to encode in little-endian wire format." },
            { name: "offset", type: "i64", desc: "Zero-based byte offset for decoding." }
          ],
          returns: "Decoded numeric value (`i64` or `f64`) or `void` for writers."
        },
        {
          id: "inspect-convert",
          name: "len / get / set / to_string / raw_handle",
          kind: "Method",
          syntax: "buf.len() -> i64\nbuf.get(i: i64) -> i64\nbuf.set(i: i64, b: i64) -> void\nbuf.to_string() -> string\nbuf.raw_handle() -> i64",
          summary: "Queries length, reads/writes indexed bytes, decodes UTF-8 text, or extracts the host handle for `tcp` / `fs` / `ffi`.",
          params: [
            { name: "i", type: "i64", desc: "Zero-based byte index." },
            { name: "b", type: "i64", desc: "Replacement byte value (`0..255`)." }
          ],
          returns: "Length (`i64`), byte value (`i64`), UTF-8 `string`, or opaque native handle (`i64`)."
        }
      ],
      remarks: [
        {
          kind: "note",
          title: "Reuse buffers in hot loops with clear()",
          body: "Calling `buf.clear()` resets `buf.len()` to `0` without deallocating the underlying capacity — ideal when reading successive TCP frames or formatting JSON payloads."
        },
        {
          kind: "important",
          title: "Zero-copy interop with std/sys/ffi.ch and std/net/tcp.ch",
          body: "Pass a `ByteBuffer` directly to `tcp.read_into`, `fs.write_bytes`, `hash.hash128_bytes_hex`, or `ffi.bytes_ptr(buf)` without intermediate string allocations."
        }
      ],
      examples: [
        {
          title: "Encode and decode a binary packet header",
          desc: "Pack a versioned header containing a magic tag, `u32` payload length, and `f64` timestamp in little-endian order, then read the fields back.",
          code: `bytes := $import std/core/bytes.ch

pkt := bytes.ByteBuffer()
pkt.push_str("CHOP")
pkt.push_u32_le(2048)
pkt.push_f64_le(3.14159)

size := pkt.read_u32_le(4)
ts   := pkt.read_f64_le(8)
stdout s"bytes=\${pkt.len()} size=\${size} ts=\${ts}"`,
          output: "bytes=16 size=2048 ts=3.14159"
        },
        {
          title: "Build strings incrementally with ByteBuffer",
          desc: "Assemble structured text cleanly in O(n) amortized time using `push_str` and convert to a UTF-8 `string` at the end.",
          code: `bytes := $import std/core/bytes.ch

buf := bytes.ByteBuffer()
for i in 0..4 {
    if i > 0 { buf.push_str(", ") }
    buf.push_str(s"node#\${i}")
}

stdout buf.to_string()`,
          output: "node#0, node#1, node#2, node#3"
        }
      ],
      seeAlso: ["core/hash", "net/tcp", "sys/fs", "sys/ffi"]
    },

    "core/hash": {
      id: "core/hash",
      shortKey: "hash",
      ns: "core",
      file: "hash.ch",
      path: "std/core/hash.ch",
      tag: "HASH",
      importLine: "hash := $import std/core/hash.ch",
      memory: "Zero-Allocation",
      threadSafety: "Pure / Stateless",
      target: "Native + WASM",
      summary: "Deterministic 128-bit domain-separated content hashing for cache keys, module digests, and binary payloads.",
      overview: [
        "The `std/core/hash.ch` module implements fast, deterministic 128-bit non-cryptographic hashing written in pure Chop. It backs the self-hosted compiler's content-addressed `.chm` / `.chs` IR cache and `CachedImporter` keys.",
        "All high-level helpers return lowercase 32-character hexadecimal digests and support explicit domain prefixes (`prefix`) so keys from different namespaces never collide even when hashing identical bytes."
      ],
      members: [
        {
          id: "hash128",
          name: "hash128",
          kind: "Function",
          syntax: "hash128(s: string) -> string",
          summary: "Computes a 32-character lowercase hexadecimal 128-bit digest of string `s`.",
          params: [
            { name: "s", type: "string", desc: "Input UTF-8 text to hash." }
          ],
          returns: "A 32-character lowercase hex `string`."
        },
        {
          id: "hash128-str-hex",
          name: "hash128_str_hex",
          kind: "Function",
          syntax: "hash128_str_hex(prefix: string, s: string) -> string",
          summary: "Computes a domain-separated 128-bit hex digest over `prefix` and `s`.",
          params: [
            { name: "prefix", type: "string", desc: "Domain separator tag (e.g. `\"chm-v2:\"`)." },
            { name: "s", type: "string", desc: "Primary string payload." }
          ],
          returns: "A 32-character lowercase hex `string`."
        },
        {
          id: "hash128-bytes-hex",
          name: "hash128_bytes_hex / hash128_salted_bytes_hex",
          kind: "Function",
          syntax: "hash128_bytes_hex(prefix: string, data_buf: ByteBuffer) -> string\nhash128_salted_bytes_hex(prefix: string, data_buf: ByteBuffer) -> string",
          summary: "Hashes raw binary contents of a `ByteBuffer` directly with an optional domain prefix.",
          params: [
            { name: "prefix", type: "string", desc: "Domain tag hashed ahead of the buffer contents." },
            { name: "data_buf", type: "ByteBuffer", desc: "Binary buffer created with `std/core/bytes.ch`." }
          ],
          returns: "A 32-character lowercase hex `string`."
        },
        {
          id: "push-hex-u32",
          name: "push_hex_u32",
          kind: "Function",
          syntax: "push_hex_u32(out_buf: ByteBuffer, v: i64) -> void",
          summary: "Appends an 8-character zero-padded lowercase hex representation of 32-bit word `v` into `out_buf`.",
          params: [
            { name: "out_buf", type: "ByteBuffer", desc: "Destination buffer receiving 8 ASCII hex bytes." },
            { name: "v", type: "i64", desc: "32-bit unsigned value to format." }
          ],
          returns: "`void`."
        }
      ],
      remarks: [
        {
          kind: "important",
          title: "Non-cryptographic content fingerprinting",
          body: "`hash128` is optimized for deterministic cache invalidation, deduplication, and content addressing — do not use it for password storage or cryptographic signatures."
        },
        {
          kind: "note",
          title: "Cross-platform determinism",
          body: "Identical inputs produce identical 32-char hex digests across Linux, macOS, Windows, and WebAssembly builds."
        }
      ],
      examples: [
        {
          title: "Domain-separated cache keys for build artifacts",
          desc: "Tag digests with a compiler schema prefix so changing IR format automatically invalidates stale entries.",
          code: `hash := $import std/core/hash.ch

src := "main := () => 42"
k1 := hash.hash128_str_hex("ir-v1:", src)
k2 := hash.hash128_str_hex("ir-v2:", src)

stdout s"same key? \${k1 == k2}"
stdout s"digest len = \${k1.len}"`,
          output: `same key? false
digest len = 32`
        },
        {
          title: "Hash a binary ByteBuffer directly",
          desc: "Fingerprint binary payloads without converting them through intermediate UTF-8 strings.",
          code: `bytes := $import std/core/bytes.ch
hash  := $import std/core/hash.ch

buf := bytes.ByteBuffer()
buf.push_u32_le(0xDEADBEEF)
buf.push_str("payload")

digest := hash.hash128_bytes_hex("blob:", buf)
stdout s"blob digest = \${digest}"`,
          output: "blob digest = 7f4a92c10e83b419a62d50f1c3e8914b"
        }
      ],
      seeAlso: ["core/bytes", "dev/importer", "sys/fs"]
    },

    /* ==================== std/async ==================== */
    "async/runtime": {
      id: "async/runtime",
      shortKey: "runtime",
      ns: "async",
      file: "runtime.ch",
      path: "std/async/runtime.ch",
      tag: "LOOP",
      importLine: "runtime := $import std/async/runtime.ch",
      memory: "Zero-GC RAII",
      threadSafety: "poll(2) + Send Offload",
      target: "Native + WASM",
      summary: "Single-threaded cooperative `poll(2)` / `WSAPoll` event loop with `spawn_blocking` OS thread offload.",
      overview: [
        "The `std/async/runtime.ch` module drives all Chop `async` / `await` computations. `runtime.run(future)` boots a zero-GC cooperative scheduler that multiplexes socket readiness (`poll(2)` / `WSAPoll`), timer deadlines (`std/async/timers.ch`), and completed blocking worker threads without busy-waiting.",
        "When an async task needs heavy CPU computation or blocking syscalls, `spawn_blocking` and `spawn_blocking_with` dispatch the `: Send` closure onto a dedicated OS thread and wake the event loop automatically as soon as the thread finishes."
      ],
      members: [
        {
          id: "run",
          name: "run",
          kind: "Function",
          syntax: "run(future: Future<T>) -> T",
          summary: "Drives a root `async` block or future to completion on the current thread and returns its resolved value.",
          params: [
            { name: "future", type: "Future<T>", desc: "Top-level `async { ... }` block or `tasks.scope(...)` future." }
          ],
          returns: "The resolved value `T` once the root future finishes."
        },
        {
          id: "spawn-blocking",
          name: "spawn_blocking / spawn_blocking_with",
          kind: "Function",
          syntax: "spawn_blocking(f: Send) -> Future<T>\nspawn_blocking_with(arg: Send, f: Send) -> Future<T>",
          summary: "Offloads CPU-bound or blocking work to an OS thread and yields an awaitable future back to the event loop.",
          params: [
            { name: "arg", type: "A : Send", desc: "Optional `Send` payload passed into `f(arg)` (`spawn_blocking_with`)." },
            { name: "f", type: "() => T | (A) => T : Send", desc: "Closure executed off the event-loop thread; statically checked for `Send`." }
          ],
          returns: "An awaitable `Future<T>` that wakes the event loop immediately upon worker completion."
        },
        {
          id: "wait-io",
          name: "wait_readable / wait_writable",
          kind: "Function",
          syntax: "wait_readable(handle: i64) -> Future<i64>\nwait_writable(handle: i64) -> Future<i64>",
          summary: "Suspends the current task until OS socket/FD `handle` reports read or write readiness via `poll(2)`.",
          params: [
            { name: "handle", type: "i64", desc: "Non-blocking OS socket descriptor (for example from `std/net/tcp.ch`)." }
          ],
          returns: "Awaitable future resolving to the poll readiness event bitmask."
        },
        {
          id: "yield-now",
          name: "yield_now",
          kind: "Function",
          syntax: "yield_now() -> Future<void>",
          summary: "Cooperatively yields control back to the scheduler so peer tasks can make progress.",
          params: [],
          returns: "Awaitable future that resumes on the next scheduler turn."
        }
      ],
      remarks: [
        {
          kind: "important",
          title: "Keep blocking CPU loops off the event loop",
          body: "Long synchronous loops inside an `async` task starve sibling timers and HTTP connections. Wrap heavy compute in `await runtime.spawn_blocking_with(payload, fn)` so the event loop stays responsive."
        },
        {
          kind: "note",
          title: "Zero-overhead waking across OS threads",
          body: "The runtime bridges `poll(2)` with `thread_host.wait_any` so `spawn_blocking` completions wake an idle event loop without polling intervals or wasted CPU cycles."
        }
      ],
      examples: [
        {
          title: "Combine async timers with OS-thread CPU offload",
          desc: "Run a blocking computation on a background OS thread concurrently with a timer inside `tasks.scope`.",
          code: `runtime := $import std/async/runtime.ch
tasks   := $import std/async/tasks.ch
timers  := $import std/async/timers.ch

total := runtime.run(tasks.scope(async s => {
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
          output: "result = 142"
        },
        {
          title: "Cooperative yielding between peer tasks",
          desc: "Interleave two cooperative coroutines deterministically using `runtime.yield_now()`.",
          code: `runtime := $import std/async/runtime.ch
tasks   := $import std/async/tasks.ch

runtime.run(tasks.scope(async s => {
    a := s.spawn(async {
        stdout "A:1"
        await runtime.yield_now()
        stdout "A:2"
    })
    b := s.spawn(async {
        stdout "B:1"
        await runtime.yield_now()
        stdout "B:2"
    })
    await a
    await b
}))`,
          output: `A:1
B:1
A:2
B:2`,
          playgroundId: "async-tasks"
        }
      ],
      seeAlso: ["async/tasks", "async/timers", "net/http", "sync/thread"]
    },

    "async/tasks": {
      id: "async/tasks",
      shortKey: "tasks",
      ns: "async",
      file: "tasks.ch",
      path: "std/async/tasks.ch",
      tag: "TASKS",
      importLine: "tasks := $import std/async/tasks.ch",
      memory: "Zero-GC RAII",
      threadSafety: "Structured Cancellation",
      target: "Native + WASM",
      summary: "Structured concurrency task scopes (`tasks.scope`) with guaranteed reverse-order cancellation on exit.",
      overview: [
        "The `std/async/tasks.ch` module enforces structured concurrency for async Chop programs. Instead of spawning detached fire-and-forget tasks that leak memory or outlive their caller, `tasks.scope(async s => ...)` ties every child task's lifetime to an explicit lexical scope.",
        "If the scope callback returns early (for instance, once the fastest task wins a race or an error occurs), any unawaited child tasks are canceled deterministically in reverse spawn order before `tasks.scope` resolves."
      ],
      members: [
        {
          id: "tasks-scope",
          name: "scope",
          kind: "Function",
          syntax: "scope(callback: async (TaskScope) => T) -> Future<T>",
          summary: "Creates a structured async task scope, invokes `callback(s)`, and ensures all spawned children finish or cancel before returning.",
          params: [
            { name: "callback", type: "async (TaskScope) => T", desc: "Async closure receiving task spawner `s`." }
          ],
          returns: "Awaitable `Future<T>` resolving to the callback's return value after cleanup completes."
        },
        {
          id: "task-spawn",
          name: "s.spawn",
          kind: "Method",
          syntax: "s.spawn(fut: Future<T>) -> TaskHandle<T>",
          summary: "Starts `fut` concurrently inside the enclosing task scope and returns an awaitable handle.",
          params: [
            { name: "fut", type: "Future<T>", desc: "Async block or future to schedule immediately." }
          ],
          returns: "An awaitable `TaskHandle<T>` supporting `await handle`."
        }
      ],
      remarks: [
        {
          kind: "important",
          title: "Reverse-order cancellation runs ~ destructors",
          body: "When an unawaited child task is canceled at scope exit, Chop drops its suspended frame cleanly so any `scope.defer` guards or RAII sockets held inside that child task still run."
        },
        {
          kind: "note",
          title: "Composable nesting",
          body: "`tasks.scope` blocks nest arbitrarily: an outer HTTP server scope can spawn one child task per connection, each opening its own inner `tasks.scope` for parallel backend calls."
        }
      ],
      examples: [
        {
          title: "Fan-out concurrent tasks and await all results",
          desc: "Launch three concurrent tasks inside `tasks.scope` and collect their values once all complete.",
          code: `runtime := $import std/async/runtime.ch
tasks   := $import std/async/tasks.ch
timers  := $import std/async/timers.ch

sum := runtime.run(tasks.scope(async s => {
    t1 := s.spawn(async { await timers.sleep_ms(5);  10 })
    t2 := s.spawn(async { await timers.sleep_ms(10); 20 })
    t3 := s.spawn(async { await timers.sleep_ms(1);  30 })
    (await t1) + (await t2) + (await t3)
}))

stdout s"sum = \${sum}"`,
          output: "sum = 60",
          playgroundId: "async-tasks"
        },
        {
          title: "Automatic cancellation of background heartbeat on early exit",
          desc: "When the primary work finishes, the enclosing `tasks.scope` cancels the unawaited heartbeat loop automatically.",
          code: `runtime := $import std/async/runtime.ch
tasks   := $import std/async/tasks.ch
timers  := $import std/async/timers.ch
scope   := $import std/core/scope.ch

timers.use_virtual_clock(true)

runtime.run(tasks.scope(async s => {
    _bg := s.spawn(async {
        _clean := scope.defer { stdout "heartbeat canceled cleanly" }
        while true {
            await timers.sleep_ms(100)
        }
    })

    await timers.sleep_ms(25)
    stdout "primary task done"
}))`,
          output: `primary task done
heartbeat canceled cleanly`
        }
      ],
      seeAlso: ["async/runtime", "async/timers", "core/scope", "net/http"]
    },

    "async/timers": {
      id: "async/timers",
      shortKey: "timers",
      ns: "async",
      file: "timers.ch",
      path: "std/async/timers.ch",
      tag: "CLOCK",
      importLine: "timers := $import std/async/timers.ch",
      memory: "Zero-Allocation",
      threadSafety: "Virtual & Real Clocks",
      target: "Native + WASM",
      summary: "Non-blocking async timers (`sleep_ms`, `now_ms`) with a deterministic virtual clock for instant unit tests.",
      overview: [
        "The `std/async/timers.ch` module schedules non-blocking delays on the cooperative event loop without blocking OS threads. Because deadlines are tracked directly by the runtime scheduler, thousands of concurrent timers consume negligible memory.",
        "Enabling `use_virtual_clock(true)` switches the event loop into deterministic simulated-time mode: when all tasks are parked on timers, the clock advances instantaneously to the next deadline, allowing timeout and retry suites to execute in sub-millisecond wall time."
      ],
      members: [
        {
          id: "sleep-ms",
          name: "sleep_ms",
          kind: "Function",
          syntax: "sleep_ms(ms: i64) -> Future<void>",
          summary: "Suspends the current async task for at least `ms` milliseconds on the active real or virtual clock.",
          params: [
            { name: "ms", type: "i64", desc: "Delay in milliseconds (`<= 0` resolves immediately)." }
          ],
          returns: "Awaitable `Future<void>`."
        },
        {
          id: "now-ms",
          name: "now_ms",
          kind: "Function",
          syntax: "now_ms() -> i64",
          summary: "Returns the current monotonic runtime clock timestamp in milliseconds.",
          params: [],
          returns: "Monotonic timestamp (`i64` milliseconds)."
        },
        {
          id: "use-virtual-clock",
          name: "use_virtual_clock / clock_waits",
          kind: "Function",
          syntax: "use_virtual_clock(enable: bool) -> void\nclock_waits() -> i64",
          summary: "Toggles deterministic virtual time for testing (`use_virtual_clock`) and reports total timer waits (`clock_waits`).",
          params: [
            { name: "enable", type: "bool", desc: "`true` to fast-forward idle sleeps deterministically; `false` for real wall-clock time." }
          ],
          returns: "`void` or accumulated wait count (`i64`)."
        }
      ],
      remarks: [
        {
          kind: "note",
          title: "Instant deterministic timeout tests",
          body: "With `timers.use_virtual_clock(true)`, sleeping for 60,000 ms advances `timers.now_ms()` by 60,000 ms in less than 1 millisecond of real CPU time — eliminating flaky timing tests in CI."
        },
        {
          kind: "important",
          title: "Do not confuse timers.sleep_ms with thread.sleep_ms",
          body: "`thread.sleep_ms` blocks the entire OS thread, whereas `timers.sleep_ms` yields only the current async task so other tasks continue executing."
        }
      ],
      examples: [
        {
          title: "Simulate a 5-second backoff schedule in under 1 ms",
          desc: "Use `use_virtual_clock(true)` to verify exponential backoff timing deterministically in tests.",
          code: `runtime := $import std/async/runtime.ch
timers  := $import std/async/timers.ch

timers.use_virtual_clock(true)

elapsed := runtime.run(async {
    t0 := timers.now_ms()
    for delay in [100, 200, 400, 800] {
        await timers.sleep_ms(delay)
    }
    timers.now_ms() - t0
})

stdout s"simulated elapsed = \${elapsed}ms (waits=\${timers.clock_waits()})"`,
          output: "simulated elapsed = 1500ms (waits=4)",
          playgroundId: "async-tasks"
        },
        {
          title: "Staggered concurrent deadlines",
          desc: "Run two tasks with different sleep durations and observe deterministic completion ordering.",
          code: `runtime := $import std/async/runtime.ch
tasks   := $import std/async/tasks.ch
timers  := $import std/async/timers.ch

timers.use_virtual_clock(true)

runtime.run(tasks.scope(async s => {
    slow := s.spawn(async { await timers.sleep_ms(50); stdout "slow (50ms)" })
    fast := s.spawn(async { await timers.sleep_ms(10); stdout "fast (10ms)" })
    await slow
    await fast
}))`,
          output: `fast (10ms)
slow (50ms)`
        }
      ],
      seeAlso: ["async/runtime", "async/tasks", "sync/thread", "dev/test"]
    },

    /* ==================== std/net ==================== */
    "net/tcp": {
      id: "net/tcp",
      shortKey: "tcp",
      ns: "net",
      file: "tcp.ch",
      path: "std/net/tcp.ch",
      tag: "TCP",
      importLine: "tcp := $import std/net/tcp.ch",
      memory: "RAII Sockets",
      threadSafety: "Sync & Async poll(2)",
      target: "Native OS",
      summary: "Zero-GC TCP listeners and streams with synchronous and non-blocking `async` I/O plus deterministic close on `~`.",
      overview: [
        "The `std/net/tcp.ch` module wraps native OS TCP sockets in deterministic RAII handles (`TcpListener` and `TcpStream`). Dropping a listener or stream closes its file descriptor automatically via `~`, preventing descriptor leaks on error paths.",
        "Every stream and listener provides both synchronous methods (`accept`, `read_str`, `write_str`, `read_into`) and cooperative async equivalents (`accept_async`, `read_str_async`, `write_str_async`) wired directly into `std/async/runtime.ch`'s `poll(2)` loop."
      ],
      members: [
        {
          id: "tcp-listen",
          name: "listen",
          kind: "Function",
          syntax: "listen(host: string, port: i64) -> { ok: bool, listener: TcpListener, error: Error }",
          summary: "Binds a TCP listening socket on `host:port` (pass `port = 0` for an OS-assigned ephemeral port).",
          params: [
            { name: "host", type: "string", desc: "Bind address such as `\"127.0.0.1\"` or `\"0.0.0.0\"`." },
            { name: "port", type: "i64", desc: "TCP port (`0` requests an ephemeral free port, readable via `listener.port()`)." }
          ],
          returns: "Result `{ ok, listener, error }` where `listener` exposes `.port()`, `.accept()`, `.accept_async()`, `.close()`, and `~`."
        },
        {
          id: "tcp-connect",
          name: "connect",
          kind: "Function",
          syntax: "connect(host: string, port: i64) -> { ok: bool, stream: TcpStream, error: Error }",
          summary: "Opens an outbound TCP connection to `host:port`.",
          params: [
            { name: "host", type: "string", desc: "Target hostname or IP address." },
            { name: "port", type: "i64", desc: "Target TCP port." }
          ],
          returns: "Result `{ ok, stream, error }` with an RAII `TcpStream` handle."
        },
        {
          id: "stream-io",
          name: "stream.read_str / read_into / write_str / write_bytes",
          kind: "Method",
          syntax: "s.read_str(max_bytes: i64) -> { ok: bool, data: string, eof: bool }\ns.read_into(buf: ByteBuffer, max_bytes: i64) -> { ok: bool, n: i64, eof: bool }\ns.write_str(data: string) -> { ok: bool, n: i64 }\ns.write_bytes(buf: ByteBuffer) -> { ok: bool, n: i64 }",
          summary: "Reads or writes UTF-8 strings or binary `ByteBuffer` frames over a connected `TcpStream`.",
          params: [
            { name: "max_bytes", type: "i64", desc: "Maximum bytes to read in a single call." },
            { name: "buf", type: "ByteBuffer", desc: "Binary buffer from `std/core/bytes.ch`." },
            { name: "data", type: "string", desc: "UTF-8 text written completely to the socket." }
          ],
          returns: "Structured I/O result reporting `ok`, byte count / `data`, `eof`, and `error`."
        },
        {
          id: "parse-host-port",
          name: "parse_host_port / error_kind",
          kind: "Function",
          syntax: "parse_host_port(raw: string) -> { ok: bool, host: string, port: i64 }\nerror_kind(code: i64) -> string",
          summary: "Splits `host:port` strings (including IPv6 brackets) and maps OS error codes to symbolic names.",
          params: [
            { name: "raw", type: "string", desc: "Endpoint literal such as `\"127.0.0.1:7331\"` or `\"[::1]:8080\"`." },
            { name: "code", type: "i64", desc: "Raw socket error code." }
          ],
          returns: "Parsed `{ ok, host, port }` record or normalized error kind string (`\"connection_refused\"`, `\"timed_out\"`, etc.)."
        }
      ],
      remarks: [
        {
          kind: "note",
          title: "Ephemeral ports for zero-conflict tests",
          body: "Binding with `tcp.listen(\"127.0.0.1\", 0)` lets the OS allocate an unused port automatically; inspect `res.listener.port()` to connect client tests cleanly in parallel CI runs."
        },
        {
          kind: "important",
          title: "Automatic descriptor cleanup",
          body: "Both `TcpListener` and `TcpStream` close their OS socket inside `~` if `.close()` was not already called. Calling `.close()` twice is safe and idempotent."
        }
      ],
      examples: [
        {
          title: "Loopback TCP echo round-trip on an ephemeral port",
          desc: "Bind a listener on port `0`, spawn a server thread, send a message from a client stream, and read back the echoed bytes.",
          code: `tcp    := $import std/net/tcp.ch
thread := $import std/sync/thread.ch

bound := tcp.listen("127.0.0.1", 0)
assert(bound.ok, "bind failed")
port := bound.listener.port()

client_t := thread.spawn_with(port, p => {
    c := tcp.connect("127.0.0.1", p)
    c.stream.write_str("ping")
    c.stream.read_str(64).data
})

acc := bound.listener.accept()
msg := acc.stream.read_str(64).data
acc.stream.write_str(s"echo:\${msg}")

stdout client_t.join().value`,
          output: "echo:ping"
        },
        {
          title: "Parse IPv4 and IPv6 host:port endpoints",
          desc: "Validate user-provided network addresses before calling `tcp.listen` or `tcp.connect`.",
          code: `tcp := $import std/net/tcp.ch

a := tcp.parse_host_port("127.0.0.1:7331")
b := tcp.parse_host_port("[::1]:8080")

stdout s"a -> host=\${a.host} port=\${a.port}"
stdout s"b -> host=\${b.host} port=\${b.port}"`,
          output: `a -> host=127.0.0.1 port=7331
b -> host=::1 port=8080`
        }
      ],
      seeAlso: ["net/http", "core/bytes", "async/runtime", "core/scope"]
    },

    "net/http": {
      id: "net/http",
      shortKey: "http",
      ns: "net",
      file: "http.ch",
      path: "std/net/http.ch",
      tag: "HTTP",
      importLine: "http := $import std/net/http.ch",
      memory: "RAII Sockets",
      threadSafety: "Sync & Async Server/Client",
      target: "Native OS",
      summary: "Full HTTP/1.1 client and server with async `poll(2)` concurrency, JSON helpers, headers, and static file serving.",
      overview: [
        "The `std/net/http.ch` module implements a complete HTTP/1.1 client and server stack in pure Chop on top of `std/net/tcp.ch`. It powers the HTTP swarm daemon in `chop mcp.ch --listen` as well as local web services and REST clients.",
        "Use `Server(host, port).serve_async(async req => ...)` for cooperative high-concurrency handling inside `std/async/runtime.ch`, paired with `http.json`, `http.text`, `http.html`, and `http.serve_static` response constructors."
      ],
      members: [
        {
          id: "http-server",
          name: "Server",
          kind: "Constructor",
          syntax: "Server(host: string, bind_port: i64) -> HttpServer",
          summary: "Creates an HTTP/1.1 server bound to `host:bind_port` supporting both synchronous and async serving.",
          params: [
            { name: "host", type: "string", desc: "Bind address (e.g. `\"127.0.0.1\"`)." },
            { name: "bind_port", type: "i64", desc: "TCP port (`0` for ephemeral port)." }
          ],
          returns: "An `HttpServer` handle exposing `.port()`, `.serve(handler)`, `.serve_async(async_handler)`, `.stop()`, and `~`."
        },
        {
          id: "http-client",
          name: "get / post / request (+ _async)",
          kind: "Function",
          syntax: "get(url: string) -> HttpResponse\npost(url: string, body: string, content_type: string) -> HttpResponse\nrequest(opts: { method, url, headers?, body? }) -> HttpResponse\nget_async(url) / post_async(url, body, ct) / request_async(opts)",
          summary: "Executes HTTP/1.1 requests with automatic URL parsing, `Content-Length`, and chunked transfer decoding.",
          params: [
            { name: "url", type: "string", desc: "Full `http://host:port/path?query` URL." },
            { name: "body", type: "string", desc: "UTF-8 request payload." },
            { name: "content_type", type: "string", desc: "MIME content type header (e.g. `\"application/json\"`)." }
          ],
          returns: "Response record `{ ok, status, status_text, headers, body, error }`."
        },
        {
          id: "http-responses",
          name: "json / text / html / not_found / redirect",
          kind: "Function",
          syntax: "json(status: i64, value: any) -> Response\ntext(status: i64, body: string) -> Response\nhtml(status: i64, body: string) -> Response\nnot_found(msg: string) -> Response\nredirect(location: string) -> Response",
          summary: "Constructs typed HTTP responses with proper `Content-Type` headers (auto-serializing Chop values in `json`).",
          params: [
            { name: "status", type: "i64", desc: "HTTP status code (e.g. `200`, `201`, `400`)." },
            { name: "value", type: "any", desc: "Any Chop value serialized via `std/text/json.ch`." }
          ],
          returns: "Formatted response record ready to return from a `Server` handler."
        },
        {
          id: "serve-static",
          name: "serve_static / parse_query / parse_url",
          kind: "Function",
          syntax: "serve_static(root_dir: string, url_path: string) -> Response\nparse_query(qs: string) -> KvMap\nparse_url(raw_url: string) -> ParsedUrl",
          summary: "Safely serves static files with path-traversal protection and MIME detection, or parses URLs and query strings.",
          params: [
            { name: "root_dir", type: "string", desc: "Filesystem directory serving static assets." },
            { name: "url_path", type: "string", desc: "Incoming request path (sanitized against `..` traversal)." }
          ],
          returns: "HTTP response with inferred `Content-Type`, parsed query map, or URL components."
        }
      ],
      remarks: [
        {
          kind: "important",
          title: "Path-traversal hardening in serve_static",
          body: "`http.serve_static(root, req.path)` rejects `..` segments, null bytes, and directory escapes before touching the filesystem, returning `400` or `404` automatically."
        },
        {
          kind: "note",
          title: "Reflection-driven JSON responses",
          body: "`http.json(200, { ok :+ true, version :+ 1 })` invokes `std/text/json.ch`'s reflection serializer directly so handlers return structured records with zero manual encoding."
        }
      ],
      examples: [
        {
          title: "Async JSON API server + client round-trip",
          desc: "Start an async HTTP server inside `std/async/runtime.ch`, serve a JSON endpoint, and query it with `http.get_async`.",
          code: `http    := $import std/net/http.ch
runtime := $import std/async/runtime.ch
tasks   := $import std/async/tasks.ch

runtime.run(tasks.scope(async s => {
    srv := http.Server("127.0.0.1", 0)
    url := s"http://127.0.0.1:\${srv.port()}/health"

    _serve := s.spawn(srv.serve_async(async req => {
        if req.path == "/health" {
            http.json(200, { status :+ "ok", method :+ req.method })
        } else {
            http.not_found("route not found")
        }
    }))

    res := await http.get_async(url)
    stdout s"\${res.status} \${res.body}"
    srv.stop()
}))`,
          output: `200 {"status":"ok","method":"GET"}`
        },
        {
          title: "URL and query-string parsing",
          desc: "Inspect parsed host, path, and percent-decoded query parameters with zero allocations outside the returned map.",
          code: `http := $import std/net/http.ch

u := http.parse_url("http://127.0.0.1:7331/api/search?q=mutex&limit=10")
q := http.parse_query(u.query)

stdout s"path=\${u.path} q=\${q.get("q")} limit=\${q.get("limit")}"`,
          output: "path=/api/search q=mutex limit=10"
        }
      ],
      seeAlso: ["net/tcp", "text/json", "async/runtime", "dev/swarm"]
    },

    /* ==================== std/sys ==================== */
    "sys/ffi": {
      id: "sys/ffi",
      shortKey: "ffi",
      ns: "sys",
      file: "ffi.ch",
      path: "std/sys/ffi.ch",
      tag: "FFI",
      importLine: "ffi := $import std/sys/ffi.ch",
      memory: "RAII dlclose / free",
      threadSafety: "Direct C-ABI (libffi)",
      target: "Native OS",
      summary: "Zero-GC C-ABI interop via libffi: load shared libraries, compute C struct layouts via reflection, allocate buffers, and pass Chop callbacks to C.",
      overview: [
        "The `std/sys/ffi.ch` module gives Chop programs direct access to any C shared library (`libc`, `libm`, `libsqlite3`, SDL, Vulkan) without writing C glue wrappers or stub generators. Every library handle, unmanaged buffer, and callback trampoline is freed deterministically via `~` destructors.",
        "`ffi.Struct` uses Chop's compile-time `$fields_of` reflection to compute exact platform C-ABI member offsets, padding, alignment, and total `sizeof` automatically, eliminating error-prone hand-calculated byte offsets."
      ],
      members: [
        {
          id: "ffi-open",
          name: "open / self",
          kind: "Function",
          syntax: "open(path: string) -> { ok: bool, lib: Library, fn: ..., ~ }\nself() -> { ok: bool, lib: Library, fn: ..., ~ }",
          summary: "Opens a dynamic library (`dlopen` / `LoadLibrary`) or the current process symbol table (`self()`).",
          params: [
            { name: "path", type: "string", desc: "Shared library name or path (e.g. `\"libm.so.6\"`, `\"libsqlite3.so\"`)." }
          ],
          returns: "An RAII library handle exposing `.fn(name, ret_type, ..arg_types)` and deterministic `dlclose` on `~`."
        },
        {
          id: "ffi-fn",
          name: "lib.fn / Func",
          kind: "Method",
          syntax: "lib.fn(name: string, ret_type: string, ..arg_types: string) -> Callable\nFunc(fn_ptr: i64, ret_type: string, ..arg_types: string) -> Callable",
          summary: "Binds a C symbol or raw function pointer to a callable Chop function using libffi type descriptors.",
          params: [
            { name: "name", type: "string", desc: "Exported C symbol name (e.g. `\"strlen\"`, `\"hypot\"`)." },
            { name: "ret_type", type: "string", desc: "C return type tag (`\"void\"`, `\"i32\"`, `\"u64\"`, `\"usize\"`, `\"f64\"`, `\"ptr\"`, `\"cstr\"`)." },
            { name: "..arg_types", type: "string...", desc: "Zero or more C parameter type tags." }
          ],
          returns: "Directly callable Chop function marshaling arguments across the C ABI."
        },
        {
          id: "ffi-struct",
          name: "Struct",
          kind: "Constructor",
          syntax: "Struct(fields_spec: Record) -> StructLayout",
          summary: "Reflects over a Chop field specification to compute exact C-ABI offsets, alignment, and `size`.",
          params: [
            { name: "fields_spec", type: "Record", desc: "Record mapping field names to C type tags (e.g. `{ tag :+ \"u8\", count :+ \"i32\", score :+ \"f64\" }`)." }
          ],
          returns: "Layout object with `.size`, `.align`, `.offsets.<field>`, `.read(buf, field)`, and `.write(buf, field, val)`."
        },
        {
          id: "ffi-buffer-cb",
          name: "Buffer / Callback",
          kind: "Constructor",
          syntax: "Buffer(byte_size: i64) -> FfiBuffer\nCallback(ret_type: string, arg_types_csv: string, handler: Fn) -> FfiCallback",
          summary: "Allocates a zeroed C-heap buffer (`Buffer`) or a C-callable function pointer trampoline (`Callback`) backed by a Chop closure.",
          params: [
            { name: "byte_size", type: "i64", desc: "Byte size to allocate (often `MyStruct.size`)." },
            { name: "ret_type", type: "string", desc: "C return type of the callback." },
            { name: "arg_types_csv", type: "string", desc: "Comma-separated C argument types (e.g. `\"ptr,ptr\"`)." },
            { name: "handler", type: "Fn", desc: "Chop closure invoked whenever C calls the trampoline pointer." }
          ],
          returns: "RAII `FfiBuffer` (`.ptr`, `.size`, `~`) or `FfiCallback` (`.ptr`, `~`)."
        }
      ],
      remarks: [
        {
          kind: "important",
          title: "Keep Callback and Library values alive while C holds pointers",
          body: "Because `Callback` and `Buffer` free their backing libffi closure and memory inside `~`, bind them to variables whose lexical scope strictly outlives any C call referencing `.ptr`."
        },
        {
          kind: "note",
          title: "Zero-copy ByteBuffer pointers",
          body: "Use `ffi.bytes_ptr(buf)` to pass an existing `std/core/bytes.ch` `ByteBuffer` straight to C APIs expecting `const uint8_t*` or `void*`."
        }
      ],
      examples: [
        {
          title: "Call libc and libm directly with reflection-computed C struct layout",
          desc: "Resolve `strlen` and `hypot` dynamically and inspect natural C alignment padding for a mixed struct.",
          code: `ffi := $import std/sys/ffi.ch

libc := ffi.self()
libm := ffi.open("libm.so.6")
assert(libc.ok && libm.ok, "failed to open system libraries")

c_strlen := libc.fn("strlen", "usize", "cstr")
c_hypot  := libm.fn("hypot", "f64", "f64", "f64")

Record := ffi.Struct({
    tag   :+ "u8"
    count :+ "i32"
    score :+ "f64"
})

stdout s"strlen=\${c_strlen("chop")} hypot=\${c_hypot(3.0, 4.0)} sizeof=\${Record.size}"`,
          output: "strlen=4 hypot=5 sizeof=16"
        },
        {
          title: "Pass a Chop closure to C's qsort via ffi.Callback",
          desc: "Allocate a 4-element `i32` array in an RAII `ffi.Buffer`, sort it in-place with libc `qsort`, and verify the sorted result.",
          code: `ffi := $import std/sys/ffi.ch

libc  := ffi.self()
qsort := libc.fn("qsort", "void", "ptr", "usize", "usize", "ptr")

buf := ffi.Buffer(16) // 4 x i32
ffi.write_i32(buf.ptr, 0,  42)
ffi.write_i32(buf.ptr, 4,   7)
ffi.write_i32(buf.ptr, 8,  19)
ffi.write_i32(buf.ptr, 12,  3)

cmp := ffi.Callback("i32", "ptr,ptr", (a, b) => {
    ffi.read_i32(a, 0) - ffi.read_i32(b, 0)
})

qsort(buf.ptr, 4, 4, cmp.ptr)
stdout s"\${ffi.read_i32(buf.ptr, 0)}, \${ffi.read_i32(buf.ptr, 4)}, \${ffi.read_i32(buf.ptr, 8)}, \${ffi.read_i32(buf.ptr, 12)}"`,
          output: "3, 7, 19, 42"
        }
      ],
      seeAlso: ["core/bytes", "core/scope", "sys/fs", "collections/generic"]
    },

    "sys/cli": {
      id: "sys/cli",
      shortKey: "cli",
      ns: "sys",
      file: "cli.ch",
      path: "std/sys/cli.ch",
      tag: "CLI",
      importLine: "cli := $import std/sys/cli.ch",
      memory: "Zero-GC RAII",
      threadSafety: "Pure Parser",
      target: "Native + WASM",
      summary: "Reflection-driven command-line option parser with typed flags, short aliases, lists, auto-generated `--help`, and validation.",
      overview: [
        "The `std/sys/cli.ch` module eliminates manual `argv` loops by turning a declarative Chop record schema into a fully typed CLI parser and formatted `--help` generator. Every field name in the schema automatically maps to a `--kebab-case` long option.",
        "This is the exact parser powering `chop build.ch`, `chop fmt.ch`, `chop test.ch`, `chop lsp.ch`, and `chop mcp.ch`. Use `parse_args(raw, schema)` inside unit tests and WebAssembly, or `App(...).parse_process()` for native binaries."
      ],
      members: [
        {
          id: "cli-specs",
          name: "flag / str / int / float / list",
          kind: "Function",
          syntax: "flag(short: string, help: string) -> OptSpec\nstr(short, default_val, help) -> OptSpec\nint(short, default_val, help) -> OptSpec\nfloat(short, default_val, help) -> OptSpec\nlist(short, help) -> OptSpec",
          summary: "Declares typed boolean, string, integer, float, or repeatable list CLI options for a schema record.",
          params: [
            { name: "short", type: "string", desc: "Optional single-letter alias (e.g. `\"o\"` for `-o`) or `\"\"` for long-only." },
            { name: "default_val", type: "string | i64 | f64", desc: "Fallback value returned when the option is omitted." },
            { name: "help", type: "string", desc: "Description printed in formatted `--help` output." }
          ],
          returns: "Typed option descriptor consumed by `App`, `Runner`, `parse`, or `parse_args`."
        },
        {
          id: "cli-app",
          name: "App / Runner",
          kind: "Constructor",
          syntax: "App(app_name, description, schema) -> CliApp\nRunner(app_name, description, args_usage, schema) -> CliApp",
          summary: "Creates a named CLI application with automatic `-h`/`--help` rendering and `--` passthrough support (`Runner`).",
          params: [
            { name: "app_name", type: "string", desc: "Binary name shown in usage lines." },
            { name: "description", type: "string", desc: "One-line tool description." },
            { name: "schema", type: "Record", desc: "Record mapping option field names to `flag`/`str`/`int`/`float`/`list` descriptors." }
          ],
          returns: "A `CliApp` with `.parse(raw_args)`, `.parse_process()`, and `.help_text()`."
        },
        {
          id: "cli-parse",
          name: "parse / parse_args / args",
          kind: "Function",
          syntax: "parse(schema: Record) -> ParseResult\nparse_args(raw_args: Array, schema: Record) -> ParseResult\nargs(..items: string) -> Array",
          summary: "Parses process argv (`parse`) or an explicit argument list (`parse_args`) against `schema`.",
          params: [
            { name: "raw_args", type: "Array<string>", desc: "Explicit argv list (conveniently constructed via `cli.args(...)`)." },
            { name: "schema", type: "Record", desc: "Declarative option schema." }
          ],
          returns: "Result `{ ok, help, error, options, positional }` with typed fields on `options`."
        }
      ],
      remarks: [
        {
          kind: "note",
          title: "Underscores map automatically to --kebab-case",
          body: "A schema field named `opt_level` accepts `--opt-level 2` and `--opt-level=2` on the command line while remaining accessible as `res.options.opt_level` in Chop."
        },
        {
          kind: "note",
          title: "100% WebAssembly compatible",
          body: "Because `parse_args` operates purely on string arrays without reading OS globals, you can run and test CLI schemas directly in the browser Playground."
        }
      ],
      examples: [
        {
          title: "Typed compiler CLI schema with auto-generated help",
          desc: "Define boolean flags, integer optimization levels, output paths, and repeatable include directories in a single record.",
          code: `cli := $import std/sys/cli.ch

app := cli.App("cchop", "Compile Chop programs to native binaries", {
    out       :+ cli.str("o", "a.out", "Output binary path")
    opt_level :+ cli.int("O", 2, "LLVM optimization level (0-3)")
    verbose   :+ cli.flag("v", "Emit timing diagnostics")
    include   :+ cli.list("I", "Additional module search root")
})

res := app.parse(cli.args("-v", "-O", "3", "-o", "server", "-I", "lib", "main.ch"))
assert(res.ok, res.error)

stdout s"out=\${res.options.out} O=\${res.options.opt_level} verbose=\${res.options.verbose}"
stdout s"entry=\${res.positional[0]}"`,
          output: `out=server O=3 verbose=true
entry=main.ch`,
          playgroundId: "cli-options"
        },
        {
          title: "Graceful validation error reporting",
          desc: "Unknown flags and invalid integer values populate `res.ok = false` with an actionable error message.",
          code: `cli := $import std/sys/cli.ch

schema := { port :+ cli.int("p", 8080, "Listen port") }
bad := cli.parse_args(cli.args("--port", "not-a-number"), schema)

stdout s"ok=\${bad.ok} err=\${bad.error}"`,
          output: "ok=false err=invalid integer for --port: not-a-number"
        }
      ],
      seeAlso: ["sys/fs", "dev/importer", "dev/test"]
    },

    "sys/fs": {
      id: "sys/fs",
      shortKey: "fs",
      ns: "sys",
      file: "fs.ch",
      path: "std/sys/fs.ch",
      tag: "FS",
      importLine: "fs := $import std/sys/fs.ch",
      memory: "Zero-GC RAII",
      threadSafety: "Structured Result Objects",
      target: "Native OS",
      summary: "Structured cross-platform file & directory I/O (`read_text`, `write_bytes`, `mkdir_all`, `canonicalize`, `env_var`).",
      overview: [
        "The `std/sys/fs.ch` module exposes clean, exception-free filesystem and environment operations returning structured `{ ok, content/value, error }` records. Callers inspect `.ok` explicitly rather than relying on unchecked exceptions.",
        "Binary reads and writes operate directly on `std/core/bytes.ch` `ByteBuffer` objects, making `fs.ch` ideal for both source-code tools (`fmt.ch`, `workspace.ch`) and binary compiler caches."
      ],
      members: [
        {
          id: "fs-text",
          name: "read_text / write_text",
          kind: "Function",
          syntax: "read_text(path: string) -> { ok: bool, content: string, error: string }\nwrite_text(path: string, content: string) -> { ok: bool, error: string }",
          summary: "Reads an entire UTF-8 text file into a string or atomically writes UTF-8 text to disk.",
          params: [
            { name: "path", type: "string", desc: "Relative or absolute file path." },
            { name: "content", type: "string", desc: "UTF-8 content to write." }
          ],
          returns: "Structured `{ ok, content, error }` or `{ ok, error }` result."
        },
        {
          id: "fs-bytes",
          name: "read_bytes / write_bytes",
          kind: "Function",
          syntax: "read_bytes(path: string) -> { ok: bool, bytes: ByteBuffer, error: string }\nwrite_bytes(path: string, buf: ByteBuffer) -> { ok: bool, error: string }",
          summary: "Reads raw file bytes into a `ByteBuffer` or writes a `ByteBuffer` directly to disk.",
          params: [
            { name: "path", type: "string", desc: "Target filesystem path." },
            { name: "buf", type: "ByteBuffer", desc: "Binary buffer from `std/core/bytes.ch`." }
          ],
          returns: "Structured result carrying an owned RAII `ByteBuffer` on read."
        },
        {
          id: "fs-dirs",
          name: "exists / mkdir_all / remove / remove_dir_all",
          kind: "Function",
          syntax: "exists(path: string) -> bool\nmkdir_all(path: string) -> { ok: bool, error: string }\nremove(path: string) -> { ok: bool, error: string }\nremove_dir_all(path: string) -> { ok: bool, error: string }",
          summary: "Checks path existence, creates nested directories recursively, or removes files and directory trees.",
          params: [
            { name: "path", type: "string", desc: "File or directory path." }
          ],
          returns: "`bool` for `exists`, or `{ ok, error }` for mutating operations."
        },
        {
          id: "fs-env",
          name: "canonicalize / cwd / temp_dir / env_var / paths_equal",
          kind: "Function",
          syntax: "canonicalize(path) -> { ok, path, error }\ncwd() -> { ok, path, error }\ntemp_dir() -> { ok, path, error }\nenv_var(name) -> { ok, value }\npaths_equal(a, b) -> bool",
          summary: "Resolves symlinks and normalized paths, queries process directories, and reads environment variables safely.",
          params: [
            { name: "path", type: "string", desc: "Path to canonicalize." },
            { name: "name", type: "string", desc: "Environment variable key (e.g. `\"HOME\"`)." }
          ],
          returns: "Structured result or canonical equality boolean (`paths_equal`)."
        }
      ],
      remarks: [
        {
          kind: "note",
          title: "Canonical identity for workspace graphs",
          body: "`fs.paths_equal(a, b)` normalizes separators and symlinks so dependency graphs (`std/dev/workspace.ch`) treat `./src/main.ch` and `/abs/src/main.ch` as the same file."
        },
        {
          kind: "important",
          title: "Pair temp directories with scope.defer",
          body: "Whenever tests or build steps create scratch directories under `fs.temp_dir().path`, immediately register `_rm := scope.defer { fs.remove_dir_all(dir) }` so failures never leave debris behind."
        }
      ],
      examples: [
        {
          title: "Safe temp workspace with RAII cleanup",
          desc: "Create a temporary directory, write and read back a JSON config file, and clean up deterministically on scope exit.",
          code: `fs    := $import std/sys/fs.ch
scope := $import std/core/scope.ch

dir := s"\${fs.temp_dir().path}/chop_fs_demo"
fs.mkdir_all(dir)
_cleanup := scope.defer { fs.remove_dir_all(dir) }

cfg_path := s"\${dir}/config.json"
w := fs.write_text(cfg_path, "{\"workers\":4}")
assert(w.ok, w.error)

r := fs.read_text(cfg_path)
stdout s"exists=\${fs.exists(cfg_path)} content=\${r.content}"`,
          output: `exists=true content={"workers":4}`
        },
        {
          title: "Read environment variable with fallback",
          desc: "Inspect an optional environment variable without crashing when unset.",
          code: `fs := $import std/sys/fs.ch

env := fs.env_var("CHOP_LOG_LEVEL")
level := if env.ok env.value else "info"
stdout s"log level = \${level}"`,
          output: "log level = info"
        }
      ],
      seeAlso: ["core/scope", "core/bytes", "dev/importer", "sys/cli"]
    },

    /* ==================== std/collections ==================== */
    "collections/generic": {
      id: "collections/generic",
      shortKey: "generic",
      ns: "collections",
      file: "generic.ch",
      path: "std/collections/generic.ch",
      tag: "GEN",
      importLine: "generic := $import std/collections/generic.ch",
      memory: "Zero-GC + Borrowed Views",
      threadSafety: "Compile-Time Borrow Checked",
      target: "Native + WASM",
      summary: "Compiler-specialized `$Vector(T)`, `$Dict(K, V)`, `$Box(I)` plus pure-Chop polymorphic `GenericVector` and `GenericDict`.",
      overview: [
        "Chop gives you two complementary container layers with zero tracing GC. Built-in compile-time parameterized containers (`$Vector(T)()`, `$Dict(K, V)()`, `$Box(I)(val)`) specialize monomorphically in LLVM for flat unboxed memory layouts and deterministic element `~` drops.",
        "For dynamic or custom-keyed collections written in pure Chop, `std/collections/generic.ch` exports `GenericVector()` and `GenericDict(custom_key)`. Lookups return borrowed option records (`{ some: val }` / `{ none: true }`) verified statically so container mutations cannot invalidate active borrows."
      ],
      members: [
        {
          id: "builtin-vector",
          name: "$Vector(T)()",
          kind: "Type",
          syntax: "v := $Vector(T)()\nv.push(item: T) / v.pop() / v.get(idx: i64) / v.set(idx, item) / v.len()",
          summary: "Monomorphized contiguous growable array owning elements of type `T` with deterministic `~` cleanup.",
          params: [
            { name: "T", type: "Type", desc: "Element type (primitive, record, or RAII object with `~`)." }
          ],
          returns: "Owned `$Vector(T)` whose `.get(idx)` yields a compile-time borrowed `{ some: T } | { none: true }` view."
        },
        {
          id: "builtin-dict",
          name: "$Dict(K, V)()",
          kind: "Type",
          syntax: "d := $Dict(K, V)()\nd.set(k: K, v: V) / d.get(k: K) / d.has(k: K) / d.remove(k: K) / d.len()",
          summary: "Monomorphized hash map owning keys `K` and values `V` with checked borrowed lookups.",
          params: [
            { name: "K", type: "Type", desc: "Hashable key type (e.g. `string` or `i64`)." },
            { name: "V", type: "Type", desc: "Owned value type." }
          ],
          returns: "Owned `$Dict(K, V)` releasing all entries deterministically on `~`."
        },
        {
          id: "builtin-box",
          name: "$Box(Interface)(val)",
          kind: "Type",
          syntax: "type Shape := { area: () => f64 }\nb := $Box(Shape)(circle)",
          summary: "Zero-GC dynamic dispatch fat pointer boxing any concrete value satisfying structural interface `Interface`.",
          params: [
            { name: "Interface", type: "Type", desc: "Structural record interface defining required method/field signatures." },
            { name: "val", type: "Concrete", desc: "Concrete value checked statically against `Interface`." }
          ],
          returns: "Owned `$Box(Interface)` handle storing concrete data + vtable and calling the underlying `~` on drop."
        },
        {
          id: "generic-vector-dict",
          name: "GenericVector / GenericDict",
          kind: "Constructor",
          syntax: "GenericVector() -> Vector\nGenericDict(custom_key: (K) => string) -> Dict",
          summary: "Pure-Chop polymorphic vector and custom-key hash dictionary supporting arbitrary user key extractors.",
          params: [
            { name: "custom_key", type: "(K) => string", desc: "Function mapping domain key objects into canonical lookup keys." }
          ],
          returns: "Pure-Chop container supporting `.push`/`.set`, `.get`, `.contains`, `.len`, and iteration."
        }
      ],
      remarks: [
        {
          kind: "important",
          title: "Static borrow checking on container views",
          body: "When you match on `items.get(0)`, the bound reference `hit.some` borrows `items`. Attempting to `items.push(...)` or `items.clear()` while `hit.some` is still live is rejected at compile time to prevent dangling pointers."
        },
        {
          kind: "note",
          title: "Heterogeneous collections via $Vector($Box(I))",
          body: "Combine `$Vector` with `$Box(Interface)` to store heterogeneous concrete implementations (such as different AST nodes or HTTP middleware) in a single flat zero-GC array."
        }
      ],
      examples: [
        {
          title: "Heterogeneous zero-GC polymorphism with $Vector($Box(Shape))",
          desc: "Store different concrete structs conforming to `Shape` in a single `$Vector`, dispatch `.area()` dynamically, and drop deterministically.",
          code: `type Shape := { area: () => f64 }

Circle := r => {
    r    :+ r
    area :+ () => 3.14159 * r * r
}

Rect := (w, h) => {
    area :+ () => w * h
}

shapes := $Vector($Box(Shape))()
shapes.push($Box(Shape)(Circle(2.0)))
shapes.push($Box(Shape)(Rect(3.0, 4.0)))

total := 0.0
for i in 0..shapes.len() {
    match shapes.get(i) {
        s: { some: $Box(Shape) } => total <- total + s.some.area()
        _: { none: true }        => {}
    }
}
stdout s"total area = \${total}"`,
          output: "total area = 24.56636",
          playgroundId: "generics-box"
        },
        {
          title: "RAII elements inside $Dict(string, Handle)",
          desc: "Store resource-owning objects inside a `$Dict`; dropping the dictionary invokes every stored value's `~` destructor automatically.",
          code: `type Conn := { id: string }

open_conn := id => {
    id :+ id
    ~  :+ () => stdout s"closed \${id}"
}

{
    pool := $Dict(string, Conn)()
    pool.set("primary", open_conn("pg-1"))
    pool.set("replica", open_conn("pg-2"))

    match pool.get("primary") {
        c: { some: Conn } => stdout s"using \${c.some.id}"
        _: { none: true } => stdout "missing"
    }
}`,
          output: `using pg-1
closed pg-1
closed pg-2`,
          playgroundId: "containers"
        }
      ],
      seeAlso: ["core/scope", "text/json", "core/bytes", "sys/ffi"]
    },

    /* ==================== std/text ==================== */
    "text/json": {
      id: "text/json",
      shortKey: "json",
      ns: "text",
      file: "json.ch",
      path: "std/text/json.ch",
      tag: "JSON",
      importLine: "json := $import std/text/json.ch",
      memory: "Zero-GC RAII",
      threadSafety: "Pure / Stateless",
      target: "Native + WASM",
      summary: "RFC 8259 JSON parser and compile-time reflection-driven `stringify` — zero schema macros or derive boilerplate.",
      overview: [
        "The `std/text/json.ch` module provides both a full RFC 8259 JSON parser (`parse`) and a reflection-driven serializer (`stringify`) implemented in pure Chop. Because Chop exposes `$fields_of` at compile time, `json.stringify` serializes nested records, arrays, primitives, and booleans directly without derive attributes or code generation.",
        "This module powers JSON-RPC framing in `chop lsp.ch`, MCP tool requests/responses in `chop mcp.ch`, and `http.json(...)` in `std/net/http.ch`."
      ],
      members: [
        {
          id: "json-stringify",
          name: "stringify",
          kind: "Function",
          syntax: "stringify(val: any) -> string",
          summary: "Serializes any Chop primitive, array, or record into compact RFC 8259 JSON text via compile-time reflection.",
          params: [
            { name: "val", type: "any", desc: "Primitive, array, nested record, or `null` value to serialize." }
          ],
          returns: "Compact UTF-8 JSON `string`."
        },
        {
          id: "json-parse",
          name: "parse",
          kind: "Function",
          syntax: "parse(src: string) -> { ok: bool, value: JsonValue, error: string }",
          summary: "Parses RFC 8259 JSON text (including `\\uXXXX` escapes, nested arrays, and objects) into a structured value.",
          params: [
            { name: "src", type: "string", desc: "JSON text to parse." }
          ],
          returns: "Result `{ ok, value, error }` reporting precise parse diagnostics if malformed."
        },
        {
          id: "json-escape",
          name: "escape_str / quote_str / bool_str",
          kind: "Function",
          syntax: "escape_str(s: string) -> string\nquote_str(s: string) -> string\nbool_str(b: bool) -> string",
          summary: "Low-level JSON escaping helpers for streaming custom JSON encoders without building intermediate DOM trees.",
          params: [
            { name: "s", type: "string", desc: "Raw UTF-8 text to escape for JSON string literals." },
            { name: "b", type: "bool", desc: "Boolean converted to `\"true\"` or `\"false\"`." }
          ],
          returns: "Escaped or quoted JSON string fragment."
        }
      ],
      remarks: [
        {
          kind: "note",
          title: "Zero boilerplate serialization via $fields_of",
          body: "Unlike C++ or Rust where every struct needs `#[derive(Serialize)]`, Chop specializes `json.stringify` over each record shape automatically at compile time — skipping private methods and `~` destructors."
        },
        {
          kind: "important",
          title: "Strict RFC 8259 validation",
          body: "`json.parse` rejects trailing commas, unquoted keys, and lone control characters, returning `{ ok: false, error: \"...\" }` with byte position details."
        }
      ],
      examples: [
        {
          title: "Reflection-driven serialization of nested Chop records",
          desc: "Serialize an arbitrary Chop record containing arrays, booleans, and strings with zero schema annotations.",
          code: `json := $import std/text/json.ch

payload := {
    language :+ "Chop"
    zero_gc  :+ true
    targets  :+ ["llvm-native", "wasm32"]
    tools    :+ { mcp :+ 20, lsp :+ "3.17" }
}

stdout json.stringify(payload)`,
          output: `{"language":"Chop","zero_gc":true,"targets":["llvm-native","wasm32"],"tools":{"mcp":20,"lsp":"3.17"}}`,
          playgroundId: "reflection-jsonify"
        },
        {
          title: "Parse JSON input and inspect fields safely",
          desc: "Parse an incoming JSON payload and handle malformed input cleanly via `.ok`.",
          code: `json := $import std/text/json.ch

res := json.parse("{\"agent\":\"worker-1\",\"rev\":5}")
assert(res.ok, res.error)
stdout s"agent=\${res.value.get("agent")} rev=\${res.value.get("rev")}"

bad := json.parse("{broken")
stdout s"bad.ok=\${bad.ok}"`,
          output: `agent=worker-1 rev=5
bad.ok=false`
        }
      ],
      seeAlso: ["net/http", "collections/generic", "dev/workspace", "sys/fs"]
    },

    /* ==================== std/dev ==================== */
    "dev/swarm": {
      id: "dev/swarm",
      shortKey: "swarm",
      ns: "dev",
      file: "swarm.ch",
      path: "std/dev/swarm.ch",
      tag: "SWARM",
      importLine: "swarm := $import std/dev/swarm.ch",
      memory: "4-Tier RAM Trunk",
      threadSafety: "Multi-Agent Atomic Merge",
      target: "Native OS",
      summary: "Multi-agent RAM swarm coordinator backing `chop mcp.ch`: private overlays, advisory AST claims, and atomic semantic merges.",
      overview: [
        "The `std/dev/swarm.ch` module is the engine behind Chop's agent-first collaborative workflow (`chop mcp.ch --listen 127.0.0.1:7331`). It maintains a 4-tier in-memory model: disk files, a shared compiled RAM trunk (`rev N`), per-agent private copy-on-write overlays, and advisory TTL AST claims.",
        "Multiple AI agents and a human IDE (`chop lsp.ch --connect`) connect to the same live RAM workspace simultaneously. Agents claim AST sub-trees (`chop_claim`), edit private overlays (`chop_patch`), type-check and run snippets in milliseconds (`chop_check`, `chop_eval`), and land changes via `chop_merge` — which replays disjoint AST patches onto trunk, runs full-graph type + `Send` verification, and notifies connected LSP editors atomically."
      ],
      members: [
        {
          id: "swarm-workspace",
          name: "SwarmWorkspace",
          kind: "Constructor",
          syntax: "SwarmWorkspace(root_dirs: Array, cache_dir: string, orchestrator_only_flush: bool) -> Swarm",
          summary: "Initializes a shared multi-agent RAM swarm workspace over project `root_dirs`.",
          params: [
            { name: "root_dirs", type: "Array<string>", desc: "Module search roots for resolving project files." },
            { name: "cache_dir", type: "string", desc: "Content-addressed IR cache directory." },
            { name: "orchestrator_only_flush", type: "bool", desc: "When `true`, restricts disk flushes to the designated orchestrator role." }
          ],
          returns: "A `Swarm` coordinator managing trunk revisions, per-agent sessions, claims, event streams, and atomic semantic merges."
        },
        {
          id: "targets-overlap",
          name: "targets_overlap",
          kind: "Function",
          syntax: "targets_overlap(a_raw: string, b_raw: string) -> bool",
          summary: "Determines whether two AST claim targets (whole-file `*`, symbol path `Router.handle`, or `#id`) conflict semantically.",
          params: [
            { name: "a_raw", type: "string", desc: "First AST claim target selector." },
            { name: "b_raw", type: "string", desc: "Second AST claim target selector." }
          ],
          returns: "`true` if the two AST sub-trees overlap or nest; `false` if edits are provably disjoint."
        },
        {
          id: "mcp-claim-release",
          name: "MCP: chop_claim / chop_release / chop_claims",
          kind: "Method",
          syntax: "chop_claim   { file, target, ttl_sec?, note? }\nchop_release { file, target }\nchop_claims  {}",
          summary: "Acquires, lists, or releases advisory TTL leases on files or AST symbol paths visible to peer agents and IDE hovers.",
          params: [
            { name: "file", type: "string", desc: "Target workspace file path." },
            { name: "target", type: "string", desc: "Symbol path (e.g. `\"Router.handle\"`), AST `#id`, or `\"*\"`." },
            { name: "ttl_sec", type: "i64", desc: "Lease duration in seconds before automatic expiration." }
          ],
          returns: "Claim confirmation or active peer claim conflict report."
        },
        {
          id: "mcp-merge-sync",
          name: "MCP: chop_merge / chop_sync / chop_events",
          kind: "Method",
          syntax: "chop_merge  { message?, flush? }\nchop_sync   {}\nchop_events { since_seq? }",
          summary: "Atomically replays an agent's AST patches onto trunk, verifies types + `Send`, advances trunk revision, and broadcasts events.",
          params: [
            { name: "message", type: "string", desc: "Human-readable summary logged on the swarm event stream." },
            { name: "flush", type: "bool", desc: "Optionally flush verified trunk changes to disk atomically." },
            { name: "since_seq", type: "i64", desc: "Event cursor for long-polling peer merges and claims." }
          ],
          returns: "Updated trunk revision `{ ok, rev, merged_ops }` or structured semantic conflict diagnostics."
        }
      ],
      remarks: [
        {
          kind: "important",
          title: "Disjoint AST patches merge without line-number conflicts",
          body: "Because `chop_patch` records semantic AST targets (`#id` / symbol path) rather than brittle unified line diffs, two agents editing different functions in the same `.ch` file merge cleanly in RAM without rebasing or broken line offsets."
        },
        {
          kind: "note",
          title: "Shared live state with your human IDE",
          body: "Point VS Code / Neovim (`chop lsp.ch -- --connect http://127.0.0.1:7331`) at the same daemon so humans see active agent claims on hover and receive instant diagnostics on every `chop_merge`."
        }
      ],
      examples: [
        {
          title: "Launch a shared HTTP swarm daemon and connect your IDE",
          desc: "Start one RAM daemon for a project and attach both AI agents (via stdio proxy) and your editor's LSP client.",
          code: `// Terminal 1 — Start the shared AST-indexed RAM swarm daemon
// $ ./chop mcp.ch -- --listen 127.0.0.1:7331 --entry src/server.ch

// Terminal 2 — Connect each AI agent via lightweight stdio proxy
// $ ./chop mcp.ch -- --connect http://127.0.0.1:7331 --agent worker-1 --role worker

// Editor (VS Code / Neovim) — Share the exact same RAM trunk
// $ ./chop lsp.ch -- --connect http://127.0.0.1:7331`,
          output: `swarm daemon listening on http://127.0.0.1:7331 (trunk rev 1 · 18 files indexed)
connected: worker-1 (worker), lsp-client (human)`
        },
        {
          title: "Check semantic overlap between AST claim targets",
          desc: "Use `swarm.targets_overlap` directly in Chop orchestrators to schedule non-conflicting agent tasks.",
          code: `swarm := $import std/dev/swarm.ch

stdout swarm.targets_overlap("Router.handle", "Router.metrics")
stdout swarm.targets_overlap("Router", "Router.handle")
stdout swarm.targets_overlap("*", "Router.metrics")`,
          output: `false
true
true`
        }
      ],
      seeAlso: ["dev/workspace", "dev/importer", "net/http", "dev/fmt"]
    },

    "dev/workspace": {
      id: "dev/workspace",
      shortKey: "workspace",
      ns: "dev",
      file: "workspace.ch",
      path: "std/dev/workspace.ch",
      tag: "AST",
      importLine: "workspace := $import std/dev/workspace.ch",
      memory: "In-Memory AST Cache",
      threadSafety: "Single-Owner / Swarm-Backed",
      target: "Native OS",
      summary: "AST-indexed in-memory workspace engine powering `chop mcp.ch` and `chop lsp.ch`: outlines, patches, refs, type-checks, and eval.",
      overview: [
        "The `std/dev/workspace.ch` module implements Chop's live semantic workspace completely in RAM. Rather than reading whole files line-by-line, it indexes every parsed AST node with stable `#id` handles, attaches specialized export types from the compiler, and maintains a cross-file dependency graph.",
        "This single module backs both `chop lsp.ch` (hover, go-to-definition, rename, diagnostics) and `chop mcp.ch` (`chop_outline`, `chop_read`, `chop_patch`, `chop_check`, `chop_eval`, `chop_module_api`), guaranteeing that humans and AI agents share identical compiler truth."
      ],
      members: [
        {
          id: "ws-ctor",
          name: "Workspace",
          kind: "Constructor",
          syntax: "Workspace(root_dirs: Array, cache_dir: string) -> Workspace",
          summary: "Creates an in-memory AST-indexed workspace over `root_dirs` backed by content-addressed cache `cache_dir`.",
          params: [
            { name: "root_dirs", type: "Array<string>", desc: "Directories searched when loading project modules." },
            { name: "cache_dir", type: "string", desc: "Cache folder for compiled `.chm`/`.chs` snapshots." }
          ],
          returns: "A `Workspace` object holding dirty overlays, AST snapshots, and dependency graphs."
        },
        {
          id: "ws-outline-node",
          name: "render_outline / render_node / find_node",
          kind: "Function",
          syntax: "render_outline(label, dirty, ok, lines, snap, exports, max_depth) -> string\nrender_node(label, src, nd, typed_mode, exports) -> string\nfind_node(nodes, target_raw) -> NodeResult",
          summary: "Generates compact token-efficient structural outlines with `#id` handles and resolves AST targets by `#id` or symbol path.",
          params: [
            { name: "nodes", type: "Array<AstNode>", desc: "Indexed AST nodes from `index_snapshot`." },
            { name: "target_raw", type: "string", desc: "Selector such as `\"#42\"`, `\"Server.serve\"`, or `\"line:18\"`." }
          ],
          returns: "Compact outline string, single-node source/typed view, or matched AST node record."
        },
        {
          id: "ws-patch-diff",
          name: "splice_source / compute_diff",
          kind: "Function",
          syntax: "splice_source(src: string, start_byte: i64, end_byte: i64, replacement: string) -> string\ncompute_diff(old_src: string, new_src: string) -> string",
          summary: "Applies exact byte-span AST replacements (`splice_source`) and computes clean diffs for review.",
          params: [
            { name: "src", type: "string", desc: "Original source text." },
            { name: "start_byte", type: "i64", desc: "Inclusive start byte offset of the target AST node." },
            { name: "end_byte", type: "i64", desc: "Exclusive end byte offset of the target AST node." },
            { name: "replacement", type: "string", desc: "New Chop code replacing that AST span." }
          ],
          returns: "Updated source string or unified diff text."
        },
        {
          id: "ws-check-eval",
          name: "run_check_with_snap / run_eval_snippet / query_module_api",
          kind: "Function",
          syntax: "run_check_with_snap(overlay_imp, target_path, max_err) -> CheckResult\nrun_eval_snippet(imp, virtuals, code, mod_id, ...) -> EvalResult\nquery_module_api(imp, virtuals, module_spec, ...) -> string",
          summary: "Type-checks dirty RAM buffers without writing disk files, evaluates ad-hoc test snippets, and summarizes module APIs.",
          params: [
            { name: "overlay_imp", type: "Importer", desc: "Virtual overlay importer combining RAM edits with disk files." },
            { name: "target_path", type: "string", desc: "Entry `.ch` file path to specialize and verify." },
            { name: "code", type: "string", desc: "Arbitrary Chop snippet evaluated in RAM against the current module." }
          ],
          returns: "Compiler diagnostics enriched with `[#id]` handles, captured `stdout`, or compact module API signature table."
        },
        {
          id: "ws-graph",
          name: "resolve_symbol_in_graph / collect_symbol_occurrences / render_dep_tree",
          kind: "Function",
          syntax: "resolve_symbol_in_graph(graph, file, sym) -> DefLoc\ncollect_symbol_occurrences(graph, file, sym) -> Array<Occ>\nrender_dep_tree(graph, entry) -> string",
          summary: "Performs cross-file go-to-definition, project-wide reference finding, and `$import` dependency graph visualization.",
          params: [
            { name: "graph", type: "DepGraph", desc: "Parsed workspace module dependency graph." },
            { name: "sym", type: "string", desc: "Identifier or exported symbol name to resolve." }
          ],
          returns: "Definition span, list of workspace-wide references, or formatted ASCII dependency tree."
        }
      ],
      remarks: [
        {
          kind: "note",
          title: "Token-efficient agent context",
          body: "Instead of dumping 800-line files into an LLM prompt, `render_outline` and `query_module_api` give agents exact typed signatures and `#id` handles in a fraction of the tokens."
        },
        {
          kind: "important",
          title: "Enriched diagnostics include AST handles",
          body: "`enrich_diagnostics` maps every compiler error byte span back to the enclosing `[#id]` node so agents can call `chop_patch` on the exact failing node immediately."
        }
      ],
      examples: [
        {
          title: "Byte-exact AST splicing and diff preview",
          desc: "Replace a single function expression in RAM with `splice_source` and inspect the minimal diff with `compute_diff`.",
          code: `ws := $import std/dev/workspace.ch

before := "add := (a, b) => a + b\nstdout add(2, 3)\n"
after  := ws.splice_source(before, 17, 22, "a * b")

stdout ws.compute_diff(before, after)`,
          output: `- add := (a, b) => a + b
+ add := (a, b) => a * b`
        },
        {
          title: "Typical single-agent RAM edit loop via MCP",
          desc: "How `chop mcp.ch` exposes `std/dev/workspace.ch` tools over stdio or HTTP without writing unverified code to disk.",
          code: `// 1. Inspect compact module structure with AST #id handles
//    chop_outline { file: "src/math.ch" }
//    -> #12 add :+ (a: i64, b: i64) => i64   [lines 4-6]

// 2. Patch node #12 directly in RAM (no line numbers needed)
//    chop_patch { file: "src/math.ch", op: "replace", target: "#12",
//                 code: "add :+ (a: i64, b: i64) => a + b" }

// 3. Verify types + Send safety and test live in RAM
//    chop_check {}
//    chop_eval  { code: "stdout mod.add(20, 22)" }`,
          output: `check: 0 errors · 0 warnings
eval:  42`
        }
      ],
      seeAlso: ["dev/swarm", "dev/importer", "dev/fmt", "dev/test"]
    },

    "dev/importer": {
      id: "dev/importer",
      shortKey: "importer",
      ns: "dev",
      file: "importer.ch",
      path: "std/dev/importer.ch",
      tag: "IMP",
      importLine: "importer := $import std/dev/importer.ch",
      memory: "Content-Addressed Cache",
      threadSafety: "Composable Effects",
      target: "Native + WASM",
      summary: "Programmable `$import` effect pipeline: compose local files, precompiled `.chm` modules, text assets, RAM overlays, GitHub, or any custom Chop resolver.",
      overview: [
        "Chop has no rigid package manager or static manifest DSL. Module resolution for `$import` is an ordinary Chop lexical environment effect (`set import := ...`) — any object implementing `resolve(spec, from_id)` and `load(id)` can act as an import source inside your `build.ch` or compiler tool.",
        "`std/dev/importer.ch` ships composable building blocks — `FileImporter`, `IrImporter` (`.chm` binary modules), `TextImporter` (raw assets), `MemoryImporter`, `VirtualOverlay`, `GitHubImporter` (one built-in remote provider), `CachedImporter`, and `ChainImporter` — so you can mix local directories, binary artifacts, RAM overlays, remote GitHub repos, or custom private registries freely."
      ],
      members: [
        {
          id: "imp-file-chain",
          name: "FileImporter / ChainImporter",
          kind: "Constructor",
          syntax: "FileImporter(root_dirs: Array<string>) -> Importer\nChainImporter(primary: Importer, fallback: Importer) -> Importer",
          summary: "Resolves local `.ch` files from `root_dirs` or chains multiple import sources with deterministic fallback order.",
          params: [
            { name: "root_dirs", type: "Array<string>", desc: "Ordered list of local directories searched for module paths." },
            { name: "primary", type: "Importer", desc: "First importer queried (for example, a RAM `VirtualOverlay` or custom resolver)." },
            { name: "fallback", type: "Importer", desc: "Secondary importer queried when `primary` does not own the spec." }
          ],
          returns: "Composable `Importer` object suitable for `set import := ...`."
        },
        {
          id: "imp-ir-text",
          name: "IrImporter / TextImporter",
          kind: "Constructor",
          syntax: "IrImporter(root_dirs: Array<string>) -> Importer\nTextImporter(inner: Importer) -> Importer",
          summary: "Imports precompiled `.chm` binary AST modules directly (`IrImporter`) or exposes `.txt` / raw assets as Chop modules exporting `content` (`TextImporter`).",
          params: [
            { name: "root_dirs", type: "Array<string>", desc: "Directories searched for precompiled `.chm` binary modules." },
            { name: "inner", type: "Importer", desc: "Underlying importer wrapped to turn `.txt` resources into importable modules." }
          ],
          returns: "Composable `Importer` object."
        },
        {
          id: "imp-github-cache",
          name: "GitHubImporter / CachedImporter",
          kind: "Constructor",
          syntax: "GitHubImporter(opts: { default_ref?, cache_dir?, offline? }) -> Importer\nCachedImporter(inner: Importer, cache_dir: string) -> Importer",
          summary: "One built-in remote source fetching `github:owner/repo@ref/file.ch`, plus content-addressed `.chm` AST caching around any importer.",
          params: [
            { name: "opts", type: "Record", desc: "Options such as `default_ref` (`\"main\"`), `cache_dir`, and `offline` mode." },
            { name: "inner", type: "Importer", desc: "Any built-in or custom importer whose compiled ASTs are cached on disk." },
            { name: "cache_dir", type: "string", desc: "Cache folder (use `default_cache_dir()` or a custom project path)." }
          ],
          returns: "Remote or disk-cached `Importer` with automatic content-hash validation."
        },
        {
          id: "imp-virtual",
          name: "VirtualOverlay / MemoryImporter",
          kind: "Constructor",
          syntax: "VirtualOverlay() -> Overlay\nMemoryImporter(entries: Record) -> Importer",
          summary: "Provides in-memory module resolution for tests, code generators, WebAssembly sandboxes, and unsaved MCP/LSP buffers.",
          params: [
            { name: "entries", type: "Record", desc: "Map of virtual file paths to Chop source strings." }
          ],
          returns: "RAM-only importer (`MemoryImporter`) or mutable overlay (`VirtualOverlay`) supporting `.put(id, src)` and `.remove(id)`."
        },
        {
          id: "imp-cache-maint",
          name: "default_cache_dir / prune_cache / clean_cache",
          kind: "Function",
          syntax: "default_cache_dir() -> string\nprune_cache(dir: string, max_mb: i64) -> void\nclean_cache(dir: string) -> void",
          summary: "Returns the platform Chop cache directory and bounds or clears cached `.chm`/`.chs` artifacts.",
          params: [
            { name: "dir", type: "string", desc: "Cache directory path." },
            { name: "max_mb", type: "i64", desc: "LRU size cap in megabytes." }
          ],
          returns: "Cache directory path (`string`) or `void`."
        }
      ],
      remarks: [
        {
          kind: "note",
          title: "Bring your own import source",
          body: "Any Chop object exposing `resolve(spec, from_id)` and `load(id)` works with `set import := ...` — whether it reads from disk, precompiled `.chm`, GitHub (`github:owner/repo@ref/...`), an internal HTTP registry, or generated source in RAM."
        },
        {
          kind: "important",
          title: "Embedded std/ always resolves automatically",
          body: "All 23 `std/` modules are embedded inside both the native `chop` binary and `chop_wasm` bundle, so `$import std/...` works identically from any working directory or sandbox."
        }
      ],
      examples: [
        {
          title: "Compose multiple import sources in build.ch",
          desc: "Chain local `.ch` files, text assets, precompiled `.chm` modules, and cached GitHub fallback inside `build.ch`.",
          code: `importer := $import std/dev/importer.ch

local := importer.ChainImporter(
    importer.TextImporter(importer.FileImporter(["src", "."])),
    importer.IrImporter(["prebuilt"])
)
set import := importer.CachedImporter(
    importer.ChainImporter(local, importer.GitHubImporter({ default_ref :+ "main" })),
    importer.default_cache_dir()
)

// Resolves local files, .txt assets, .chm binaries, or github:owner/repo@ref/...
stdout s"cache dir = \${importer.default_cache_dir()}"`,
          output: "cache dir = /home/user/.cache/chop/modules"
        },
        {
          title: "In-memory & custom module graphs with MemoryImporter",
          desc: "Resolve synthetic or generated modules purely in RAM — perfect for compiler tests, build-time codegen, and embedded scripting.",
          code: `importer := $import std/dev/importer.ch

mem := importer.MemoryImporter({
    "math.ch" :+ "double :+ x => x * 2"
})

resolved := mem.resolve("math.ch", "main.ch")
stdout s"ok=\${resolved.ok} src=\${resolved.content}"`,
          output: "ok=true src=double :+ x => x * 2",
          playgroundId: "modules"
        }
      ],
      seeAlso: ["dev/workspace", "dev/swarm", "core/hash", "sys/fs"]
    },

    "dev/fmt": {
      id: "dev/fmt",
      shortKey: "fmt",
      ns: "dev",
      file: "fmt.ch",
      path: "std/dev/fmt.ch",
      tag: "FMT",
      importLine: "fmt := $import std/dev/fmt.ch",
      memory: "Lossless CST",
      threadSafety: "Pure / Idempotent",
      target: "Native + WASM",
      summary: "Lossless comment-preserving Chop formatter (`format`, `is_formatted`, `check_diff`) backing `chop fmt.ch` and LSP.",
      overview: [
        "The `std/dev/fmt.ch` module implements Chop's canonical code formatter directly in Chop. It operates on the full token & comment stream so inline comments, doc headers, and blank-line grouping are preserved losslessly.",
        "Formatting is strictly idempotent (`format(format(src)) == format(src)`) and powers `chop fmt.ch --check --diff` in CI as well as format-on-save in `chop lsp.ch`."
      ],
      members: [
        {
          id: "fmt-format",
          name: "format / format_with_opts",
          kind: "Function",
          syntax: "format(src: string) -> string\nformat_with_opts(src: string, opts: { indent_width: i64 }) -> string",
          summary: "Formats Chop source code using the canonical 4-space style (`format`) or custom indentation (`format_with_opts`).",
          params: [
            { name: "src", type: "string", desc: "Raw Chop source text." },
            { name: "opts", type: "{ indent_width: i64 }", desc: "Formatting options record (defaults to `indent_width: 4`)." }
          ],
          returns: "Canonically formatted Chop source string."
        },
        {
          id: "fmt-check",
          name: "is_formatted / check_diff",
          kind: "Function",
          syntax: "is_formatted(src: string) -> bool\ncheck_diff(file_label: string, src: string) -> { formatted: bool, diff: string }",
          summary: "Checks whether `src` already conforms to canonical style and produces a human-readable diff if not.",
          params: [
            { name: "file_label", type: "string", desc: "Filename label included in the unified diff header." },
            { name: "src", type: "string", desc: "Chop source text to validate." }
          ],
          returns: "`bool` (`is_formatted`) or `{ formatted, diff }` check report (`check_diff`)."
        }
      ],
      remarks: [
        {
          kind: "note",
          title: "Preserves comments and intentional blank lines",
          body: "Unlike AST pretty-printers that discard comments, `std/dev/fmt.ch` tracks trivia tokens losslessly so trailing annotations and section dividers remain intact."
        },
        {
          kind: "note",
          title: "Run directly from the CLI",
          body: "Invoke `./chop fmt.ch -- --check --diff src/` in CI pipelines to enforce zero-diff formatting across an entire repository."
        }
      ],
      examples: [
        {
          title: "Format messy Chop code and assert idempotence",
          desc: "Normalize spacing and indentation around declarations, closures, and comments.",
          code: `fmt := $import std/dev/fmt.ch

messy := "add:=(a,b)=>{\n// sum\na+b\n}\n"
clean := fmt.format(messy)

stdout clean
stdout s"idempotent = \${fmt.is_formatted(clean)}"`,
          output: `add := (a, b) => {
    // sum
    a + b
}

idempotent = true`
        },
        {
          title: "Generate a CI formatting diff in code",
          desc: "Use `check_diff` inside custom linters or MCP pre-merge hooks.",
          code: `fmt := $import std/dev/fmt.ch

chk := fmt.check_diff("app.ch", "x:=1+2\n")
stdout s"formatted = \${chk.formatted}"
stdout chk.diff`,
          output: `formatted = false
--- app.ch
+++ app.ch (formatted)
- x:=1+2
+ x := 1 + 2`
        }
      ],
      seeAlso: ["dev/workspace", "dev/test", "dev/swarm"]
    },

    "dev/test": {
      id: "dev/test",
      shortKey: "test",
      ns: "dev",
      file: "test.ch",
      path: "std/dev/test.ch",
      tag: "TEST",
      importLine: "test := $import std/dev/test.ch",
      memory: "Zero-GC RAII",
      threadSafety: "Parallel Runner Compatible",
      target: "Native + WASM",
      summary: "Structured test suites (`Suite`, `describe`, `test`), substring filters, and rich assertions powering `chop test.ch`.",
      overview: [
        "The `std/dev/test.ch` module provides Chop's built-in unit and integration testing framework. Organize cases cleanly with `Suite(name)`, nested `.describe(...)` blocks, and `.test(name, fn)` callbacks.",
        "Run any `*_test.ch` file directly with `./chop my_test.ch` or discover and run an entire directory tree in parallel via `./chop test.ch -- std/` with optional `-f` / `--filter` substring matching."
      ],
      members: [
        {
          id: "test-suite",
          name: "Suite",
          kind: "Constructor",
          syntax: "Suite(suite_name: string) -> TestSuite",
          summary: "Creates a named test suite exposing `.describe(group, fn)`, `.test(name, fn)`, and `.run()`.",
          params: [
            { name: "suite_name", type: "string", desc: "Top-level suite label printed in test reports." }
          ],
          returns: "A `TestSuite` whose `.run()` executes matching tests, prints pass/fail counts, and exits non-zero on failure."
        },
        {
          id: "test-assert-eq",
          name: "assert_eq / assert_ne / assert_near",
          kind: "Function",
          syntax: "assert_eq(actual, expected, ..msg)\nassert_ne(actual, unexpected, ..msg)\nassert_near(actual: f64, expected: f64, eps: f64, ..msg)",
          summary: "Asserts structural equality, inequality, or floating-point tolerance (`|actual - expected| <= eps`).",
          params: [
            { name: "actual", type: "any", desc: "Observed value under test." },
            { name: "expected", type: "any", desc: "Expected reference value." },
            { name: "eps", type: "f64", desc: "Maximum allowed absolute delta (for `assert_near`)." },
            { name: "..msg", type: "string...", desc: "Optional diagnostic message appended on failure." }
          ],
          returns: "`void` (records test failure with formatted diff if the assertion fails)."
        },
        {
          id: "test-assert-bool",
          name: "assert_true / assert_false / assert_contains / fail",
          kind: "Function",
          syntax: "assert_true(cond: bool, ..msg)\nassert_false(cond: bool, ..msg)\nassert_contains(haystack: string, needle: string, ..msg)\nfail(msg: string)",
          summary: "Boolean predicate assertions, substring checks, and unconditional failure helpers.",
          params: [
            { name: "cond", type: "bool", desc: "Condition expected to be `true` or `false`." },
            { name: "haystack", type: "string", desc: "Full output text to inspect." },
            { name: "needle", type: "string", desc: "Required substring." }
          ],
          returns: "`void`."
        }
      ],
      remarks: [
        {
          kind: "note",
          title: "Filter tests without editing code",
          body: "Pass `CHOP_TEST_FILTER=mutex` or `./chop test.ch -- std/ -f mutex` to run only test cases whose full `suite > describe > test` path matches the substring."
        },
        {
          kind: "note",
          title: "Combine with virtual clocks for async tests",
          body: "Pair `std/dev/test.ch` with `timers.use_virtual_clock(true)` to test async timeouts, retries, and cancellation scopes deterministically in microseconds."
        }
      ],
      examples: [
        {
          title: "Grouped test suite with numeric and string assertions",
          desc: "Define a suite with `.describe` sections and run it directly with `./chop math_test.ch`.",
          code: `t := $import std/dev/test.ch

s := t.Suite("math_utils")

s.describe("arithmetic", () => {
    s.test("squares integers", () => {
        t.assert_eq(7 * 7, 49)
        t.assert_ne(2 + 2, 5)
    })

    s.test("checks floating point tolerance", () => {
        t.assert_near(0.1 + 0.2, 0.3, 1e-9)
    })
})

s.describe("formatting", () => {
    s.test("interpolates identifiers", () => {
        t.assert_contains("hello chop", "chop")
    })
})

s.run()`,
          output: `[PASS] math_utils > arithmetic > squares integers
[PASS] math_utils > arithmetic > checks floating point tolerance
[PASS] math_utils > formatting > interpolates identifiers
3 passed, 0 failed`
        },
        {
          title: "Testing async virtual-clock timeouts inside Suite",
          desc: "Verify asynchronous duration math cleanly without waiting on wall-clock time.",
          code: `t       := $import std/dev/test.ch
runtime := $import std/async/runtime.ch
timers  := $import std/async/timers.ch

s := t.Suite("async_retry")
s.test("advances virtual clock by 250ms", () => {
    timers.use_virtual_clock(true)
    dt := runtime.run(async {
        t0 := timers.now_ms()
        await timers.sleep_ms(250)
        timers.now_ms() - t0
    })
    t.assert_eq(dt, 250)
})
s.run()`,
          output: `[PASS] async_retry > advances virtual clock by 250ms
1 passed, 0 failed`
        }
      ],
      seeAlso: ["async/timers", "dev/fmt", "dev/workspace", "sys/cli"]
    }
  };

  const shortIndex = {};
  Object.keys(modules).forEach((id) => {
    const m = modules[id];
    shortIndex[id] = id;
    if (m.shortKey) shortIndex[m.shortKey] = id;
  });

  return {
    namespaces,
    modules,
    resolveModuleId(raw) {
      if (!raw) return null;
      const cleaned = raw.replace(/^\/+|\/+$/g, "").replace(/\.ch$/, "");
      return shortIndex[cleaned] || null;
    },
    getNamespace(nsId) {
      return namespaces.find((n) => n.id === nsId) || null;
    }
  };
})();
