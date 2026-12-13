# Changelog

## [1.0.106](https://github.com/qingkuai-js/qingkuai/compare/v1.0.105...v1.0.106) (2026-12-14)

### Features

- add `NormalizeSlotContext` / `NormalizeSlots` types to normalize the union of same-named slot outlet contexts ([428618b](https://github.com/qingkuai-js/qingkuai/commit/428618b))

### Fixes

- correct the diagnostic anchors of component tags in check mode ([0d97e31](https://github.com/qingkuai-js/qingkuai/commit/0d97e31))

## [1.0.105](https://github.com/qingkuai-js/qingkuai/compare/v1.0.104...v1.0.105) (2026-12-06)

### Features

- add `DeclareSlot` / `DeclareSlots` helper types and typed slot outlet contexts in check mode ([81e58a6](https://github.com/qingkuai-js/qingkuai/commit/81e58a6), [b953c1e](https://github.com/qingkuai-js/qingkuai/commit/b953c1e), [936adfb](https://github.com/qingkuai-js/qingkuai/commit/936adfb), [1eacde1](https://github.com/qingkuai-js/qingkuai/commit/1eacde1))
- keep destructured slot contexts reactive ([4197669](https://github.com/qingkuai-js/qingkuai/commit/4197669), [7d54933](https://github.com/qingkuai-js/qingkuai/commit/7d54933))
- allow same-named slots in mutually exclusive branches ([8860d13](https://github.com/qingkuai-js/qingkuai/commit/8860d13), [88e9eab](https://github.com/qingkuai-js/qingkuai/commit/88e9eab))
- expose static slot directive names and parsed directive snapshots on intermediate results ([970dd8f](https://github.com/qingkuai-js/qingkuai/commit/970dd8f), [292ae8e](https://github.com/qingkuai-js/qingkuai/commit/292ae8e))
- mark context identifier positions in compile output ([c3a9859](https://github.com/qingkuai-js/qingkuai/commit/c3a9859))
- expand the delegated event set, add the `|native` modifier, and route `dblclick` through the delegated path ([c7a1e5a](https://github.com/qingkuai-js/qingkuai/commit/c7a1e5a), [1bca96b](https://github.com/qingkuai-js/qingkuai/commit/1bca96b), [040e3d8](https://github.com/qingkuai-js/qingkuai/commit/040e3d8), [22472d5](https://github.com/qingkuai-js/qingkuai/commit/22472d5))
- inherit the namespace of components and slot content, and warn when `#target` moves nodes across namespaces ([91a4df4](https://github.com/qingkuai-js/qingkuai/commit/91a4df4), [76ba84a](https://github.com/qingkuai-js/qingkuai/commit/76ba84a))
- keep the runtime alive after a callback throws ([932b886](https://github.com/qingkuai-js/qingkuai/commit/932b886))

### Refactors

- store TypeScript node context flags as a bitmask ([f068627](https://github.com/qingkuai-js/qingkuai/commit/f068627))
- carry component namespaces as flags and fold the destruction disposed bit into the flag field ([b87817c](https://github.com/qingkuai-js/qingkuai/commit/b87817c), [cba682d](https://github.com/qingkuai-js/qingkuai/commit/cba682d))
- split debug-only reactive entry points ([0ce75ee](https://github.com/qingkuai-js/qingkuai/commit/0ce75ee))
- extract regex sources into top-level constants, flatten selector operation types, and drop redundant attribute fallbacks and bundle literals ([5b0417b](https://github.com/qingkuai-js/qingkuai/commit/5b0417b), [bfcdc53](https://github.com/qingkuai-js/qingkuai/commit/bfcdc53), [ccf5d4f](https://github.com/qingkuai-js/qingkuai/commit/ccf5d4f), [92bc1b6](https://github.com/qingkuai-js/qingkuai/commit/92bc1b6), [74a082d](https://github.com/qingkuai-js/qingkuai/commit/74a082d))

### Improvements

- render list rows from plain context values and keep the row debug setter out of production builds ([5ef5b8d](https://github.com/qingkuai-js/qingkuai/commit/5ef5b8d), [e5a89a2](https://github.com/qingkuai-js/qingkuai/commit/e5a89a2))
- reduce runtime overhead by sharing accessor and proxy handler methods, dropping proxy-only wrapper fields, caching delegated event keys, settling update cascades within one microtask, and skipping the SVG property fast path ([0730dc5](https://github.com/qingkuai-js/qingkuai/commit/0730dc5), [8744e9e](https://github.com/qingkuai-js/qingkuai/commit/8744e9e), [af5f006](https://github.com/qingkuai-js/qingkuai/commit/af5f006), [1f74882](https://github.com/qingkuai-js/qingkuai/commit/1f74882), [d2ad55c](https://github.com/qingkuai-js/qingkuai/commit/d2ad55c))
- omit redundant closing tags from static fragments ([c13582b](https://github.com/qingkuai-js/qingkuai/commit/c13582b))
- run build and smoke checks on Linux, Windows and macOS, pin the e2e jobs to Ubuntu 24.04, run npm through the shell on Windows, and run lint on pre-push ([4c554e4](https://github.com/qingkuai-js/qingkuai/commit/4c554e4), [de8a61a](https://github.com/qingkuai-js/qingkuai/commit/de8a61a), [d078691](https://github.com/qingkuai-js/qingkuai/commit/d078691), [6964b4a](https://github.com/qingkuai-js/qingkuai/commit/6964b4a))

### Fixes

- refresh and initialize destructured values in plain and wrapped list rows, bind the row context argument for pattern-less plain rows, rewrite shorthand context references in list rows, avoid context pattern names when allocating row arguments, and materialize row context identifiers in debug mode ([2893c2a](https://github.com/qingkuai-js/qingkuai/commit/2893c2a), [8f22ac8](https://github.com/qingkuai-js/qingkuai/commit/8f22ac8), [1b064e2](https://github.com/qingkuai-js/qingkuai/commit/1b064e2), [efeed27](https://github.com/qingkuai-js/qingkuai/commit/efeed27), [4343cc8](https://github.com/qingkuai-js/qingkuai/commit/4343cc8), [46c387d](https://github.com/qingkuai-js/qingkuai/commit/46c387d))
- generate directive chains after the slot directive, avoid duplicate html blocks on slot content, wrap text-only default slots in check mode, and keep slot name quotes out of the intermediate index map ([f383200](https://github.com/qingkuai-js/qingkuai/commit/f383200), [1f4b042](https://github.com/qingkuai-js/qingkuai/commit/1f4b042), [f0f5a3c](https://github.com/qingkuai-js/qingkuai/commit/f0f5a3c), [32965ce](https://github.com/qingkuai-js/qingkuai/commit/32965ce))
- stop reporting unnecessary empty `qk:spread` and `#scope` when only global styles exist ([70bb4d3](https://github.com/qingkuai-js/qingkuai/commit/70bb4d3), [b02a384](https://github.com/qingkuai-js/qingkuai/commit/b02a384))
- keep conditional chains across blank text and comment nodes, preserve static text before a text separator, and report shadowed chain directives ([fdd1de9](https://github.com/qingkuai-js/qingkuai/commit/fdd1de9), [36943d8](https://github.com/qingkuai-js/qingkuai/commit/36943d8), [4722da7](https://github.com/qingkuai-js/qingkuai/commit/4722da7), [210af47](https://github.com/qingkuai-js/qingkuai/commit/210af47), [782a961](https://github.com/qingkuai-js/qingkuai/commit/782a961))
- reject assignments to read-only context bindings and duplicate context identifiers, and reject context patterns made only of omitted elements ([dc45347](https://github.com/qingkuai-js/qingkuai/commit/dc45347), [2f008ab](https://github.com/qingkuai-js/qingkuai/commit/2f008ab), [3dbabec](https://github.com/qingkuai-js/qingkuai/commit/3dbabec))
- reject top-level `await` and `return`, reserved identifiers in templates, unsupported attributes on embedded language tags, and missing event listener names ([47a5881](https://github.com/qingkuai-js/qingkuai/commit/47a5881), [9f77606](https://github.com/qingkuai-js/qingkuai/commit/9f77606), [09f6c61](https://github.com/qingkuai-js/qingkuai/commit/09f6c61), [7335d45](https://github.com/qingkuai-js/qingkuai/commit/7335d45), [fd719d4](https://github.com/qingkuai-js/qingkuai/commit/fd719d4))
- reject duplicate props after camelCase normalization and intrinsic marks in loop initializers, apply `requireReactivityMark` to uninitialized declarations, and handle missing arguments in `watchExp` and `setContextExp` ([8f1ae7b](https://github.com/qingkuai-js/qingkuai/commit/8f1ae7b), [22fea9c](https://github.com/qingkuai-js/qingkuai/commit/22fea9c), [b2d6169](https://github.com/qingkuai-js/qingkuai/commit/b2d6169), [1f43cdf](https://github.com/qingkuai-js/qingkuai/commit/1f43cdf))
- keep standalone parsers from polluting compiler state ([c46d0f7](https://github.com/qingkuai-js/qingkuai/commit/c46d0f7))
- make component types visible to quick info, surface syntax errors in export declarations, and validate component export bindings in check mode ([84a3f7b](https://github.com/qingkuai-js/qingkuai/commit/84a3f7b), [289aca1](https://github.com/qingkuai-js/qingkuai/commit/289aca1), [06543f4](https://github.com/qingkuai-js/qingkuai/commit/06543f4))
- parse slot content and `qk:spread` subtrees in the insertion point namespace, and write SVG attributes as attributes ([b0158ae](https://github.com/qingkuai-js/qingkuai/commit/b0158ae), [ad0ad8b](https://github.com/qingkuai-js/qingkuai/commit/ad0ad8b), [50d8c29](https://github.com/qingkuai-js/qingkuai/commit/50d8c29), [290e7f1](https://github.com/qingkuai-js/qingkuai/commit/290e7f1))
- return reactive elements from array methods over a store ([9a5644d](https://github.com/qingkuai-js/qingkuai/commit/9a5644d))
- align delegated events with native propagation and event object behavior, generate keyed selectors in debug builds, and escape interpolation markers in generated template literals ([2ce865e](https://github.com/qingkuai-js/qingkuai/commit/2ce865e), [f3f2770](https://github.com/qingkuai-js/qingkuai/commit/f3f2770), [20adfab](https://github.com/qingkuai-js/qingkuai/commit/20adfab))
- prevent effects created inside `noTracking` from linking dependencies to the active effect ([1fd9fb7](https://github.com/qingkuai-js/qingkuai/commit/1fd9fb7))

### Tests

- raise compiler coverage above 95% and cover delegated events, slot content selector dispatch, effect exceptions, and generated internal ids ([1e454e8](https://github.com/qingkuai-js/qingkuai/commit/1e454e8), [012d7bb](https://github.com/qingkuai-js/qingkuai/commit/012d7bb), [2c768e4](https://github.com/qingkuai-js/qingkuai/commit/2c768e4), [b404f0b](https://github.com/qingkuai-js/qingkuai/commit/b404f0b), [b28cfd8](https://github.com/qingkuai-js/qingkuai/commit/b28cfd8))

## [1.0.104](https://github.com/qingkuai-js/qingkuai/compare/v1.0.103...v1.0.104) (2026-10-29)

### Features

- add CLI and MCP server usage sections to the README ([1e1ae0e](https://github.com/qingkuai-js/qingkuai/commit/1e1ae0e))
- pin README image URLs to an immutable commit so renaming an asset cannot break published versions ([9981cd5](https://github.com/qingkuai-js/qingkuai/commit/9981cd5))

### Refactors

- replace string literal unions with enums ([157964b](https://github.com/qingkuai-js/qingkuai/commit/157964b))

### Improvements

- trim runtime overhead in keyed lists, DOM bindings and attribute updates ([c21f5e4](https://github.com/qingkuai-js/qingkuai/commit/c21f5e4))
- verify the packed npm tarball in CI and before publishing ([d09370c](https://github.com/qingkuai-js/qingkuai/commit/d09370c))

### Fixes

- annotate top-level constructions as pure so bundlers can tree-shake them ([0464162](https://github.com/qingkuai-js/qingkuai/commit/0464162))
- drop dangling type references from bundled declarations ([643db58](https://github.com/qingkuai-js/qingkuai/commit/643db58))

## [1.0.103](https://github.com/qingkuai-js/qingkuai/compare/v1.0.102...v1.0.103) (2026-10-24)

### Features

- allow hosts to inject the typescript API and drop `ts` from util ([5a477f7](https://github.com/qingkuai-js/qingkuai/commit/5a477f7))

### Refactors

- extract complex inline type literals into named type declarations ([bbc03f8](https://github.com/qingkuai-js/qingkuai/commit/bbc03f8))

### Tests

- add unit tests for the typescript api injection module ([13f9276](https://github.com/qingkuai-js/qingkuai/commit/13f9276))

## [1.0.102](https://github.com/qingkuai-js/qingkuai/compare/v1.0.101...v1.0.102) (2026-10-11)

### Fixes

- restrict keyed selectors to equality-paired reactive deps and emit initial mount writes for managed attributes ([0142b6a](https://github.com/qingkuai-js/qingkuai/commit/0142b6a))
- treat out-of-range indexes as "flag not set" in `isPositionFlagSetAtIndex` ([7b9c42a](https://github.com/qingkuai-js/qingkuai/commit/7b9c42a))
- improve symlink handling for brand declarations on Windows ([ff30ffa](https://github.com/qingkuai-js/qingkuai/commit/ff30ffa))

## [1.0.101](https://github.com/qingkuai-js/qingkuai/compare/v1.0.91...v1.0.101) (2026-10-07)

### Features

- add component context APIs ([b430f6e](https://github.com/qingkuai-js/qingkuai/commit/b430f6e))
- enhance component contract types and improve context handling ([f910744](https://github.com/qingkuai-js/qingkuai/commit/f910744))
- add `instance` intrinsic identifier ([0c17af5](https://github.com/qingkuai-js/qingkuai/commit/0c17af5))
- add intrinsic methods for lifecycle hooks ([efa822e](https://github.com/qingkuai-js/qingkuai/commit/efa822e))
- add `DeclareComponent` type and enhance `ComponentShape` definition ([e961b28](https://github.com/qingkuai-js/qingkuai/commit/e961b28))
- enhance type generation with JSDoc injection ([4dc7c66](https://github.com/qingkuai-js/qingkuai/commit/4dc7c66))
- enhance `injectCallSignatureDocs` to improve declaration handling and documentation generation ([344487b](https://github.com/qingkuai-js/qingkuai/commit/344487b))
- add `BoundSetContextFunc` and `BoundSetContextGetterFunc` for enhanced context management ([996e0fe](https://github.com/qingkuai-js/qingkuai/commit/996e0fe))
- implement lifecycle hook registration guards ([4dd0f20](https://github.com/qingkuai-js/qingkuai/commit/4dd0f20))
- add default values for optional `contexts` in documentation ([8a57c0e](https://github.com/qingkuai-js/qingkuai/commit/8a57c0e))
- expose `Prettify` utility in `__qk__lsu` namespace ([0505bc9](https://github.com/qingkuai-js/qingkuai/commit/0505bc9))
- add anchor bracket for component and slot tags with directives ([2c986f9](https://github.com/qingkuai-js/qingkuai/commit/2c986f9))
- add `raw(expr)` untracked template reads with reactivity inference exclusion and noTracking-based codegen ([15e03b5](https://github.com/qingkuai-js/qingkuai/commit/15e03b5))
- add `requireReactivityMark` option and error 1074 for unmarked declarations ([fbeb648](https://github.com/qingkuai-js/qingkuai/commit/fbeb648))
- add warning 9015 for stateful items in `#for` lists that do not use `#key` ([258ed61](https://github.com/qingkuai-js/qingkuai/commit/258ed61))
- enhance alias validation and add tests for invalid usages ([62a549c](https://github.com/qingkuai-js/qingkuai/commit/62a549c))
- classify template reads as tracked or untracked for implicit inference and propagate derived source access through nested callbacks ([e2ca925](https://github.com/qingkuai-js/qingkuai/commit/e2ca925))

### Refactors

- enhance brand handling with single source ([c6650f8](https://github.com/qingkuai-js/qingkuai/commit/c6650f8))
- rename `context` to `meta` for improved clarity and consistency across the codebase ([dd72d7e](https://github.com/qingkuai-js/qingkuai/commit/dd72d7e))
- generate `instance` intrinsic in check mode ([4297bbd](https://github.com/qingkuai-js/qingkuai/commit/4297bbd))
- replace `intrinsic` with `built-in` in comments and error messages ([9d264db](https://github.com/qingkuai-js/qingkuai/commit/9d264db))
- remove shorthand derived declaration support and related report information ([9913be0](https://github.com/qingkuai-js/qingkuai/commit/9913be0))
- consolidate utility functions into sundry module and update references ([16208fb](https://github.com/qingkuai-js/qingkuai/commit/16208fb))
- add tests for preserving generic type arguments ([adecb92](https://github.com/qingkuai-js/qingkuai/commit/adecb92))
- use `import type TS` for typescript type usages while keeping the value namespace import for runtime access ([ea5079d](https://github.com/qingkuai-js/qingkuai/commit/ea5079d))
- rename `toShallowReactive` to `toShallow` for consistency ([772edb4](https://github.com/qingkuai-js/qingkuai/commit/772edb4))
- rename `untracked reads` to `non-reactive reads` for clarity ([aa4673d](https://github.com/qingkuai-js/qingkuai/commit/aa4673d))
- classify `raw` reads by identifier status to emit `toRaw` or direct reads ([936ffd6](https://github.com/qingkuai-js/qingkuai/commit/936ffd6))

### Improvements

- compare `#for` `key` as raw values via `Map` and assign numbers to text nodes directly to avoid number-to-string conversions ([2e9dd4b](https://github.com/qingkuai-js/qingkuai/commit/2e9dd4b))

### Tests

- add `E2E` and unit tests for derived value recomputation ([7d85a00](https://github.com/qingkuai-js/qingkuai/commit/7d85a00))
- add tests for `raw` expression handling and reactivity mark requirements ([2583a51](https://github.com/qingkuai-js/qingkuai/commit/2583a51))
- replace short-timer `pending` windows with controllable `deferred` promises in async recovery tests ([f05f243](https://github.com/qingkuai-js/qingkuai/commit/f05f243))

### Fixes

- correct `stoi` mapping in `IntermediateCodeWriter` for accurate index tracking ([4f88334](https://github.com/qingkuai-js/qingkuai/commit/4f88334))
- update `ExtractEventKind` to use `HTMLElementEventMap` for accurate event type extraction ([d3015d7](https://github.com/qingkuai-js/qingkuai/commit/d3015d7))
- add `postinstall` step to `CI` and `release` workflows ([3e87e94](https://github.com/qingkuai-js/qingkuai/commit/3e87e94))
- incorrect `parentNodeContext` for nested `qk:spread` ([44f5b36](https://github.com/qingkuai-js/qingkuai/commit/44f5b36))
- render dynamic content correctly in `slot`s ([ec907d3](https://github.com/qingkuai-js/qingkuai/commit/ec907d3))
- always wrap `Exp` built-in method arguments as `getter`s and degenerate `derivedExp` function-literal initializers ([fb6d052](https://github.com/qingkuai-js/qingkuai/commit/fb6d052))
- walk nested member access chains when matching text content against the `#key` directive to omit redundant render effects ([63ee209](https://github.com/qingkuai-js/qingkuai/commit/63ee209))
- correct start position assignment for `TS` parse diagnostics to ensure distinct offsets ([4c2c101](https://github.com/qingkuai-js/qingkuai/commit/4c2c101))
- add missing export for package.json in `exports` field ([0817486](https://github.com/qingkuai-js/qingkuai/commit/0817486))
- strip residual assertion and type markers from initializer-less reactive declarations ([30d1c26](https://github.com/qingkuai-js/qingkuai/commit/30d1c26))
- strip install-time lifecycle scripts (`postinstall`, `prepare`) from the published package so plain `npm install` no longer fails on the unshipped `scripts/install-brand.ts` ([dc60e19](https://github.com/qingkuai-js/qingkuai/commit/dc60e19))

## [1.0.91](https://github.com/qingkuai-js/qingkuai/compare/v1.0.90...v1.0.91) (2026-08-15)

### Features

- add `getCurrentInstance` function to get the current component instance outside a component ([17896ac](https://github.com/qingkuai-js/qingkuai/commit/17896ac))
- export `EffectFunc` and `WatchFunc` types ([ea03992](https://github.com/qingkuai-js/qingkuai/commit/ea03992))

### Tests

- support external modules in E2E scenarios; add `effect`/`watch` external registration tests ([be49ab0](https://github.com/qingkuai-js/qingkuai/commit/be49ab0))

### Fixes

- restore the current instance when running component hooks to avoid instance context confusion inside hooks ([d86328b](https://github.com/qingkuai-js/qingkuai/commit/d86328b))
- ensure exports are defined before mounting so hooks can access the correct component instance ([7f7832f](https://github.com/qingkuai-js/qingkuai/commit/7f7832f))
- fix literal inference for non-literal `let`/`var` declarations in shallow mode before they are modified by assignments ([38adf90](https://github.com/qingkuai-js/qingkuai/commit/38adf90))
- make the `WithRequired` utility type extraction exclude properties that were already required ([504fb81](https://github.com/qingkuai-js/qingkuai/commit/504fb81))

## [1.0.90](https://github.com/qingkuai-js/qingkuai/compare/v1.0.84...v1.0.90) (2026-08-12)

### Features

- support direct rendering of async components without the `await` directive ([38ebbc3](https://github.com/qingkuai-js/qingkuai/commit/38ebbc3))
- **compiler:** add type narrowing for the `defaults` intrinsic and `props`, `refs` identifiers ([9c607f4](https://github.com/qingkuai-js/qingkuai/commit/9c607f4))

### Refactors

- **compiler:** move `&handle` binding into component context ([32c11db](https://github.com/qingkuai-js/qingkuai/commit/32c11db))
- **types:** improve type definitions for `ComponentFunc` and `AnyObject` ([9008650](https://github.com/qingkuai-js/qingkuai/commit/9008650))
- unify `defaultProps` / `defaultRefs` into a single `defaults` intrinsic ([330ff7c](https://github.com/qingkuai-js/qingkuai/commit/330ff7c))
- bind effect/watch methods to component instance and inject shadowing closures ([067be82](https://github.com/qingkuai-js/qingkuai/commit/067be82))

### Improvements

- **compiler:** call `.qk` default-import components directly, skipping the `renderComponent` call ([f75e379](https://github.com/qingkuai-js/qingkuai/commit/f75e379))

### Fixes

- **runtime:** correctly traverse destruction tree in the target directive ([1b8731d](https://github.com/qingkuai-js/qingkuai/commit/1b8731d), [9b21194](https://github.com/qingkuai-js/qingkuai/commit/9b21194))
- **runtime:** fix class name handling by introducing `getClassNameString` ([82d9e89](https://github.com/qingkuai-js/qingkuai/commit/82d9e89))
- **compiler:** apply spread argument validation to all `Exp` intrinsic variants ([2de2a8c](https://github.com/qingkuai-js/qingkuai/commit/2de2a8c))
- keep effects alive when reading non-reactive `props` / `refs` defaults ([2a7f062](https://github.com/qingkuai-js/qingkuai/commit/2a7f062))

## [1.0.84](https://github.com/qingkuai-js/qingkuai/compare/v1.0.83...v1.0.84) (2026-08-02)

### Features

- **compiler:** record TypeScript parse diagnostics and refactor error handling ([9b40a0c](https://github.com/qingkuai-js/qingkuai/commit/9b40a0c))
- **compiler:** add `replaceQkImports` option to replace `.qk` import paths with `.js` ([1283ac3](https://github.com/qingkuai-js/qingkuai/commit/1283ac3))
- **compiler:** add `allowConstReactive` option to disable reactive inference for const declarations ([f64ef3b](https://github.com/qingkuai-js/qingkuai/commit/f64ef3b))

### Fixes

- **compiler:** replace `anyValue` with `0` for default export in codegen ([1369d51](https://github.com/qingkuai-js/qingkuai/commit/1369d51))
- **compiler:** decode HTML entities for interpolated text via `setText` ([def83e3](https://github.com/qingkuai-js/qingkuai/commit/def83e3))

## [1.0.83](https://github.com/qingkuai-js/qingkuai/compare/v1.0.82...v1.0.83) (2026-07-19)

### Refactors

- **compiler:** restructure identifier reactivity status information returned by `compileIntermediate` to support language service `inlayHint` feature ([0ce7ad6](https://github.com/qingkuai-js/qingkuai/commit/0ce7ad6))
- **compiler:** restructure intermediate code format in check mode to support CLI tool for generating type declaration files ([f70c3eb](https://github.com/qingkuai-js/qingkuai/commit/f70c3eb))

## [1.0.82](https://github.com/qingkuai-js/qingkuai/compare/v1.0.81...v1.0.82) (2026-06-21)

### Features

- **runtime, compiler:** add `scope` directive to enhance scoped style control ([b9bfb32](https://github.com/qingkuai-js/qingkuai/commit/b9bfb32))
- **runtime, compiler:** support pass-through scope id behavior for the `scope` directive ([b9bfb32](https://github.com/qingkuai-js/qingkuai/commit/b9bfb32), [5220c32](https://github.com/qingkuai-js/qingkuai/commit/5220c32))

### Improvements

- **compiler:** remove constant declarations when rendering components and directly use component function call results ([3dd75c1](https://github.com/qingkuai-js/qingkuai/commit/3dd75c1))

### Fixes

- **compiler:** fix incorrect `Destruction` chain in directives and component calls ([b62fa39](https://github.com/qingkuai-js/qingkuai/commit/b62fa39))
- **compiler:** fix incorrect compilation result when components exist in slots ([ca0d4e4](https://github.com/qingkuai-js/qingkuai/commit/ca0d4e4))
- **compiler:** accessing imported identifiers themselves should not treat interpolation expressions as reactive ([a41e150](https://github.com/qingkuai-js/qingkuai/commit/a41e150))
- **compiler(check):** fix incorrect semicolon source map position at the end of embedded script blocks in check mode ([0476fdb](https://github.com/qingkuai-js/qingkuai/commit/0476fdb))

## [1.0.81](https://github.com/qingkuai-js/qingkuai/compare/v1.0.80...v1.0.81) (2026-06-14)

### Features

- **runtime, compiler:** add `scope` directive to enhance scoped style control ([b9bfb32](https://github.com/qingkuai-js/qingkuai/commit/b9bfb32))

### Improvements

- **compiler:** remove constant declarations when rendering components and directly use component function call results ([3dd75c1](https://github.com/qingkuai-js/qingkuai/commit/3dd75c1))

### Fixes

- **compiler:** fix incorrect `Destruction` chain in directives and component calls ([b62fa39](https://github.com/qingkuai-js/qingkuai/commit/b62fa39))
- **compiler:** fix incorrect compilation result when components exist in slots ([ca0d4e4](https://github.com/qingkuai-js/qingkuai/commit/ca0d4e4))
- **compiler:** accessing imported identifiers themselves should not treat interpolation expressions as reactive ([a41e150](https://github.com/qingkuai-js/qingkuai/commit/a41e150))

## [1.0.80](https://github.com/qingkuai-js/qingkuai/compare/v1.0.72...v1.0.73) (2026-06-08)

### Features

- **runtime:** reintroduce effect checks to warn and clean up when effects depend on reactive states ([900e43e](https://github.com/qingkuai-js/qingkuai/commit/900e43e))
- **runtime:** support dynamic components rendered by changing reactive state values ([cd5bfcf](https://github.com/qingkuai-js/qingkuai/commit/cd5bfcf))

### Fixes

- **compiler:** correctly compile reactive identifiers used as component tags into reactive access ([060e483](https://github.com/qingkuai-js/qingkuai/commit/060e483))
- **runtime:** avoid using `bind` when accessing methods on reactive values to preserve prototype behavior ([d3749fa](https://github.com/qingkuai-js/qingkuai/commit/d3749fa))

## [1.0.72](https://github.com/qingkuai-js/qingkuai/compare/v1.0.71...v1.0.72) (2026-06-07)

### Features

- **compiler:** support the `src` attribute on embedded style tags to reference external style files ([a020d44](https://github.com/qingkuai-js/qingkuai/commit/a020d44), [b191d2c](https://github.com/qingkuai-js/qingkuai/commit/b191d2c))
- **compiler:** support the `global` attribute on embedded style tags to prevent style rules from being scoped ([8c9370c](https://github.com/qingkuai-js/qingkuai/commit/8c9370c), [572fdaa](https://github.com/qingkuai-js/qingkuai/commit/572fdaa), [b191d2c](https://github.com/qingkuai-js/qingkuai/commit/b191d2c))

### Refactors

- **runtime:** replace proxy-based component `props`, `refs`, and `slots` with `accessor` properties ([633e751](https://github.com/qingkuai-js/qingkuai/commit/633e751))

### Fixes

- **runtime:** avoid merging a text node with a preceding text anchor node ([019798f](https://github.com/qingkuai-js/qingkuai/commit/019798f))
- **runtime:** remove reactive dependency count checks and proactive stopping from effect callbacks ([327c590](https://github.com/qingkuai-js/qingkuai/commit/327c590))
- **runtime:** return an empty object when component tags receive no props ([ec2a241](https://github.com/qingkuai-js/qingkuai/commit/ec2a241))
- **runtime:** fix component prop value fallback logic so `Getter` values are read before deciding whether to use defaults ([e4272e5](https://github.com/qingkuai-js/qingkuai/commit/e4272e5))

## [1.0.71](https://github.com/qingkuai-js/qingkuai/compare/v1.0.70...v1.0.71) (2026-05-30)

### Fixes

- **compiler:** fix missing source map generation for embedded script blocks ([666c825](https://github.com/qingkuai-js/qingkuai/commit/666c825))

## [1.0.70](https://github.com/qingkuai-js/qingkuai/compare/v1.0.67...v1.0.68) (2026-05-30)

### Improvements

- **compiler(check):** improve diagnostics for reactivity inference results ([de3a425](https://github.com/qingkuai-js/qingkuai/commit/de3a425), [ceb445d](https://github.com/qingkuai-js/qingkuai/commit/ceb445d))

### Refactors

- **compiler(parser):** migrate the script parser from `@babel/parser` to the TypeScript compiler ([470e562](https://github.com/qingkuai-js/qingkuai/commit/470e562))

### Fixes

- **compiler:** fix AST analysis and transform issues, and resolve unit/e2e regressions caused by AST shape differences after parser migration ([d8f1898](https://github.com/qingkuai-js/qingkuai/commit/d8f1898), [fa23809](https://github.com/qingkuai-js/qingkuai/commit/fa23809), [a4777f1](https://github.com/qingkuai-js/qingkuai/commit/a4777f1))

## [1.0.67](https://github.com/qingkuai-js/qingkuai/compare/v1.0.66...v1.0.67) (2026-05-19)

### Features

- **compiler(check):** adjust generated component export intermediate code format and add `ComponentInstance` type export for language service compatibility ([b3ff895](https://github.com/qingkuai-js/qingkuai/commit/b3ff895))
- **compiler:** normalize component tag format by disallowing hyphens when using member expressions as component tags, and remove `parseComponentTag` ([1099cd3](https://github.com/qingkuai-js/qingkuai/commit/1099cd3), [be2155f](https://github.com/qingkuai-js/qingkuai/commit/be2155f))

### Tests

- **unit:** add tests to ensure component tags cannot mix dots and hyphens ([1099cd3](https://github.com/qingkuai-js/qingkuai/commit/1099cd3))
- **e2e:** enhance consistency checks for component tags and component props across different syntaxes ([513c42e](https://github.com/qingkuai-js/qingkuai/commit/513c42e))

## [1.0.66](https://github.com/qingkuai-js/qingkuai/compare/v1.0.65...v1.0.66) (2026-05-17)

### Features

- **runtime, compiler:** rename `&dom` to `&handle` and support accessing component instance handles ([18a73e0](https://github.com/qingkuai-js/qingkuai/commit/18a73e0), [fc47939](https://github.com/qingkuai-js/qingkuai/commit/fc47939))
- **compiler:** support `export` syntax in component files and expose exports on the component instance ([7fdade9](https://github.com/qingkuai-js/qingkuai/commit/7fdade9))
- **compiler(check):** provide explicit reasons when inferred identifiers are considered non-reactive ([8c47ce6](https://github.com/qingkuai-js/qingkuai/commit/8c47ce6))
- **runtime:** export package version from `qingkuai` runtime (`version`) ([0ca6098](https://github.com/qingkuai-js/qingkuai/commit/0ca6098))
- **compiler:** generate source maps before and after interpolation block transforms to improve debugging experience ([8bee953](https://github.com/qingkuai-js/qingkuai/commit/8bee953))

### Fixes

- **runtime:** correctly reset `currentInstance` when directive handlers are re-executed ([c0a6fef](https://github.com/qingkuai-js/qingkuai/commit/c0a6fef))
- **compiler:** correctly transform reactive identifier access inside arrow functions ([7981fab](https://github.com/qingkuai-js/qingkuai/commit/7981fab))

### Tests

- **unit:** add error and transform tests for `export` support ([c550d49](https://github.com/qingkuai-js/qingkuai/commit/c550d49))
- **unit:** add transform tests for reactive identifier access inside arrow functions ([7981fab](https://github.com/qingkuai-js/qingkuai/commit/7981fab))
- **unit:** add tests for compiler check-mode reasons on non-reactive identifier inference ([8c47ce6](https://github.com/qingkuai-js/qingkuai/commit/8c47ce6))
- **e2e:** add tests for `currentInstance` when directive handlers are re-run ([cc6e835](https://github.com/qingkuai-js/qingkuai/commit/cc6e835))
- **e2e:** add tests for component instance access via `&handle` and exported value access from instances ([7fdade9](https://github.com/qingkuai-js/qingkuai/commit/7fdade9))

## [1.0.65](https://github.com/qingkuai-js/qingkuai/compare/v1.0.64...v1.0.65) (2026-04-27)

### Fixes

- **runtime:** ensure `splice` insert operations trigger side effects (updated unit tests) ([1422f55](https://github.com/qingkuai-js/qingkuai/commit/1422f55))
- **runtime:** remove DOM attributes when value is `null`/`undefined` (updated e2e tests) ([f82b455](https://github.com/qingkuai-js/qingkuai/commit/f82b455))
- **compiler:** fix reactivity inference mismatch for mutable identifiers accessed in reference attributes ([2efc2c0](https://github.com/qingkuai-js/qingkuai/commit/2efc2c0))

### Tests

- **e2e:** add SVG-related end-to-end tests ([f82b455](https://github.com/qingkuai-js/qingkuai/commit/f82b455))
- **e2e:** add boundary coverage for DOM attribute behavior ([1c16f6c](https://github.com/qingkuai-js/qingkuai/commit/1c16f6c))
- **e2e:** add tests for reactivity inference of mutable identifiers in reference attributes ([2efc2c0](https://github.com/qingkuai-js/qingkuai/commit/2efc2c0))

## [1.0.64](https://github.com/qingkuai-js/qingkuai/v1.0.64) (2026-04-17)

### Changes

- **runtime:** remove `onBeforeMount` lifecycle hook API ([9b5d115](https://github.com/qingkuai-js/qingkuai/commit/9b5d115))

### Refactors

- **runtime, compiler:** debugging identifier for alias bindings now uses accessor instead of raw value ([ab178e2](https://github.com/qingkuai-js/qingkuai/commit/ab178e2))

### Tests

- **e2e:** add e2e tests for directives (if, for, await, html) ([16ce250](https://github.com/qingkuai-js/qingkuai/commit/16ce250), [4dd52fd](https://github.com/qingkuai-js/qingkuai/commit/4dd52fd), [593ae6a](https://github.com/qingkuai-js/qingkuai/commit/593ae6a), [0d4e331](https://github.com/qingkuai-js/qingkuai/commit/0d4e331), [904c9f8](https://github.com/qingkuai-js/qingkuai/commit/904c9f8))
- **e2e:** add e2e tests for component, async component, and slot functionalities ([40b226e](https://github.com/qingkuai-js/qingkuai/commit/40b226e), [d2db4c4](https://github.com/qingkuai-js/qingkuai/commit/d2db4c4), [8da3bf9](https://github.com/qingkuai-js/qingkuai/commit/8da3bf9), [6df1d6f](https://github.com/qingkuai-js/qingkuai/commit/6df1d6f))
- **e2e:** add e2e tests for form handling (select, input, textarea) ([01b30c2](https://github.com/qingkuai-js/qingkuai/commit/01b30c2), [c53d37a](https://github.com/qingkuai-js/qingkuai/commit/c53d37a))
- **e2e:** add e2e tests for event binding with various modifiers ([707d222](https://github.com/qingkuai-js/qingkuai/commit/707d222))
- **e2e:** add e2e tests for reference attribute behaviors ([40b226e](https://github.com/qingkuai-js/qingkuai/commit/40b226e))
