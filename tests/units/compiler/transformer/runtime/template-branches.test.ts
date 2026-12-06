import { test, expect } from "vitest";
import { compile } from "../../../../../src/compiler/compile";
import { COMP_SVG_NS } from "../../../../../src/util/shared/flags";
import { formatSourceCode } from "../../../../../src/util/shared/sundry";

function compileRuntime(source: string, debug = false) {
    const result = compile(formatSourceCode(source), { debug });
    expect(result.messages.filter(item => item.type === "error")).toEqual([]);
    return result.code;
}

function compileRuntimeWithOptions(source: string, options: Parameters<typeof compile>[1]) {
    const result = compile(formatSourceCode(source), options);
    expect(result.messages.filter(item => item.type === "error")).toEqual([]);
    return result.code;
}

test("Component without context uses plain anchor call", () => {
    const code = compileRuntime(`<Comp></Comp>`);
    expect(code).toContain("_.renderComponent(Comp, _text1");
});

test("Component default-imported from .qk is called directly without renderComponent", () => {
    const code = compileRuntime(`
        <lang-js>
            import Comp from "./Foo.qk"
        </lang-js>
        <Comp />
    `);
    expect(code).toContain("Comp(_text1");
    expect(code).not.toContain("_.renderComponent(Comp");
});

test("Component default-imported from non-qk still uses renderComponent", () => {
    const code = compileRuntime(`
        <lang-js>
            import Comp from "./Foo"
        </lang-js>
        <Comp></Comp>
    `);
    expect(code).toContain("_.renderComponent(Comp, _text1");
});

test("Component #scope passes parent scope attribute in context", () => {
    const code = compileRuntime(`
        <lang-css>
            div {}
        </lang-css>
        <Comp #scope></Comp>
    `);
    expect(code).toContain("_.renderComponent(Comp, _text1, {");
    expect(code).toContain("_.getScopes(");
});

test("Root fragment uses standalone scope attribute", () => {
    const code = compileRuntime(`
        <lang-css>
            div {}
        </lang-css>
        <div></div>
    `);
    expect(code).toMatch(/createInheritedFragmentGetter\(`?<div qk-[a-f0-9]+>`?\)/);
    expect(code).toContain("return _.mount(_anchor, _fragment1)");
});

test("Slot without attrs uses UNDEF props and fallback closure", () => {
    const code = compileRuntime(`
        <Comp>
            <slot>
                <span>fallback</span>
            </slot>
        </Comp>
    `);
    expect(code).toContain('_.renderSlot("default",');
    expect(code).toContain("_.UNDEF, () => {");
});

test("Slot with dynamic and static attrs builds slot props object", () => {
    const code = compileRuntime(`
        <lang-js>
            let label = "A"
        </lang-js>
        <slot name="main" !title={label} fixed></slot>
    `);
    expect(code).toContain('_.renderSlot("main",');
    expect(code).toContain("title: __ => (label)");
    expect(code).toContain("fixed: true");
});

test("Named slot content supports condition and list directives", () => {
    const code = compileRuntime(`
        <lang-js>
            import Comp from "./Foo.qk"
            let visible = true
            let items = [1, 2]
        </lang-js>
        <Comp>
            <span #slot={"a"} #if={visible}>A</span>
            <span #slot={"b"} #for={item of items}>{item}</span>
            <span #slot={"c"}>C</span>
        </Comp>
    `);
    expect(code).toContain("a: (_anchor1, _ns1) => {");
    expect(code).toContain("b: (_anchor2, _ns1) => {");
    expect(code).toContain("c: (_anchor3, _ns1) => {");
    expect(code).toContain("_.conditionBlock([");
    expect(code).toContain("__ => (visible)");
    expect(code).toContain("_.listBlock(");
    expect(code).toContain("__ => (items.$)");
    expect(code).toContain("const _fragment3");
});

test("Named slot content with html directive generates a single html block", () => {
    const code = compileRuntime(`
        <lang-js>
            import Comp from "./Foo.qk"
            let html = "<b>x</b>"
        </lang-js>
        <Comp>
            <span #slot={"a"} #html>{html}</span>
        </Comp>
    `);
    expect(code).toContain("_.htmlBlock(");
    expect(code.match(/_\.htmlBlock\(/g)).toHaveLength(1);
});

test("Component refs skip &handle in r block and pass setter via context.h", () => {
    const code = compileRuntime(`
        <lang-js>
            let model = ""
            let handle = null
        </lang-js>
        <Comp &value={model} &handle={handle}></Comp>
    `);
    expect(code).toContain("r: {");
    expect(code).toContain("value: [");
    expect(code).toContain("h: ");
    expect(code).not.toContain("handle: [");
    expect(code).not.toContain("bindHandleReceiver");
    expect(code).toContain("_.renderComponent(Comp, _text1, {");
});

test("Await then catch without inline then keeps NIL placeholder", () => {
    const code = compileRuntime(`
        <lang-js>
            let p = Promise.resolve(1)
        </lang-js>
        <div #await={p}>pending</div>
        <div #catch={e}>error: {e}</div>
    `);
    expect(code).toContain("_.promiseBlock(");
    expect(code).toContain("_.NIL,");
});

test("Then branch without fragment content writes UNDEF", () => {
    const code = compileRuntime(`
        <lang-js>
            let p = Promise.resolve(1)
        </lang-js>
        <qk:spread #await={p}></qk:spread>
        <qk:spread #then={v}></qk:spread>
    `);
    expect(code).toContain("_.UNDEF,");
});

test("List block without key uses listBlock call", () => {
    const code = compileRuntime(`
        <lang-js>
            let items = [1, 2, 3]
        </lang-js>
        <div #for={item of items}>{item}</div>
    `);
    expect(code).toContain("_.listBlock(");
    expect(code).not.toContain("_.keyedListBlock(");
});

test("Expression event uses inline delegate block", () => {
    const code = compileRuntime(`
        <lang-js>
            const fn = 0
        </lang-js>
        <button @keyup={fn + 1}></button>
    `);
    expect(code).toContain('_.delegate(_button1, "keyup", $arg => {');
    expect(code).toContain("fn + 1");
});

test("Function literal event is passed directly", () => {
    const code = compileRuntime(`<button @click={() => 1}></button>`);
    expect(code).toContain('_.delegate(_button1, "click", () => 1)');
});

test("Inline statement handler becomes $arg block", () => {
    const code = compileRuntime(`
        <lang-js>
            let count = 0
        </lang-js>
        <button @click={count++}></button>
    `);
    expect(code).toContain("$arg => {");
    expect(code).toContain("count.$++");
});

test("Invalid slot prop key uses computed context key", () => {
    const code = compileRuntime(`
        <slot long-prop="a"></slot>
    `);
    expect(code).toContain('["long-prop"]: "a"');
});

test("Export-free template returns plain mount call", () => {
    const code = compileRuntime("");
    expect(code).toContain("return _.mount()");
    expect(code).not.toContain("defineExports");
});

test("Debug mode keeps generation parseable for same branches", () => {
    const code = compileRuntime(
        `
        <lang-js>
            let p = Promise.resolve(1)
            let label = "ok"
        </lang-js>
        <Comp title="x" @click={label = label + "!"}></Comp>
        <div #await={p}>pending</div>
        <div #then={v}>{v}</div>
    `,
        true,
    );
    expect(code).toContain("_.promiseBlock(");
    expect(code).toContain("_.renderComponent(Comp, _text1, {");
    expect(code).toContain("p: {");
    expect(code).not.toContain("r:");
});

test("Component inline event in props becomes $arg wrapper", () => {
    const code = compileRuntime(`
        <lang-js>
            let count = 0
        </lang-js>
        <Comp @click={count++}></Comp>
    `);
    expect(code).toContain("p: {");
    expect(code).toContain("click: __ => ($arg => {");
    expect(code).toContain("count.$++");
});

test("Component slot patterns generate arg list", () => {
    const code = compileRuntime(`
        <Comp>
            <div #slot={ctx from "main"}></div>
        </Comp>
    `);
    expect(code).toContain("s: {");
    expect(code).toContain("main: (");
    expect(code).toContain(", ctx");
});

test("Destructured component slot context compiles to a reactive derived projection", () => {
    const source = `
        <Comp>
            <div #slot={{ title } from "main"}>{title}</div>
        </Comp>
    `;
    const prodCode = compileRuntime(source);
    expect(prodCode).toContain(", _ctx1) => {");
    expect(prodCode).toContain("const _dctx1 = _.derived(");
    expect(prodCode).toMatch(/_\.UNDEF,\s*1\s*\)/);
    expect(prodCode).toContain("const { title } = _ctx1;");
    expect(prodCode).toContain("return { title };");
    expect(prodCode).toContain("_dctx1.$.title");
    expect(prodCode).toContain("_.renderEffect(");

    const commentedCode = compileRuntimeWithOptions(source, {
        interpretiveComments: true,
    });
    expect(commentedCode).toContain("/* NO_CHECK */ 1");

    const debugCode = compileRuntime(source, true);
    expect(debugCode).toContain("let title;");
    expect(debugCode).toContain("v => ({ title } = v)");
    expect(debugCode).toContain("/* NO_CHECK | EAGER_DEBUG */ 3");
    expect(debugCode).toContain("_dctx1.$.title");
});

test("Await with then omits NIL placeholder", () => {
    const code = compileRuntime(`
        <lang-js>
            let p = Promise.resolve(1)
        </lang-js>
        <div #await={p}>pending</div>
        <div #then={v}>ok: {v}</div>
        <div #catch={e}>err: {e}</div>
    `);
    expect(code).toContain("_.promiseBlock(");
    expect(code).not.toContain("_.NIL,");
});

test("Keyed list with text equal to key still generates setText for node text", () => {
    const code = compileRuntime(`
        <lang-js>
            let list = [{ id: 1 }, { id: 2 }]
        </lang-js>
        <div #for={item of list} #key={item.id}>{item.id}</div>
    `);
    expect(code).toContain("_.keyedListBlock(");
    expect(code).toContain("_.setText(");
});

test("Nested member access key matches key-directive optimization", () => {
    const code = compileRuntime(`
        <lang-js>
            let list = [{ nested: { id: 1 } }]
        </lang-js>
        <div #for={item of list} #key={item.nested.id}>{item.nested.id}</div>
    `);
    expect(code).toContain("_.keyedListBlock(");
    expect(code).toContain("_.setText(");
    expect(code).not.toContain("_.renderEffect(");
});

test("Keyed list with extra text keeps setText update", () => {
    const code = compileRuntime(`
        <lang-js>
            let list = [{ id: 1 }, { id: 2 }]
        </lang-js>
        <div #for={item of list} #key={item.id}>id: {item.id}</div>
    `);
    expect(code).toContain("_.keyedListBlock(");
    expect(code).toContain("_.setText(");
});

test("Non-delegatable event uses listen call", () => {
    const code = compileRuntime(`
        <lang-js>
            let y = 0
        </lang-js>
        <div @scroll={y++}></div>
    `);
    expect(code).toContain('_.listen(_div1, "scroll", $arg => {');
    expect(code).toContain("y.$++");
});

test("If-elif-else chain keeps condition block tuple", () => {
    const code = compileRuntime(`
        <lang-js>
            let a = true
            let b = false
        </lang-js>
        <div #if={a}>A</div>
        <div #elif={b}>B</div>
        <div #else>C</div>
    `);
    expect(code).toContain("_.conditionBlock([");
    expect(code).toContain("__ => (a)");
    expect(code).toContain("__ => (b)");
});

test("Await then catch chain keeps promiseBlock branches", () => {
    const code = compileRuntime(`
        <lang-js>
            let p = Promise.resolve(1)
        </lang-js>
        <div #await={p}>P</div>
        <div #then={v}>T {v}</div>
        <div #catch={e}>C {e}</div>
    `);
    expect(code).toContain("_.promiseBlock(");
    expect(code).toContain("__ => (p.$)");
    expect(code).toContain("(v) => {");
    expect(code).toContain("(e) => {");
});

test("Component refs with multiple keys emit entries", () => {
    const code = compileRuntime(`
        <lang-js>
            let a = ""
            let b = false
        </lang-js>
        <Comp &value={a} &checked={b}></Comp>
    `);
    expect(code).toContain("r: {");
    expect(code).toContain("value: [");
    expect(code).toContain("checked: [");
});

test("Component default slot without #slot directive is emitted", () => {
    const code = compileRuntime(`
        <Comp>
            <div>child</div>
        </Comp>
    `);
    expect(code).toContain("s: {");
    expect(code).toContain('["default"]: (');
});

test("Html directive with sibling directive is generated after node selection", () => {
    const code = compileRuntime(`
        <lang-js>
            let ok = true
            let html = "<b>x</b>"
        </lang-js>
        <div #if={ok} #html>{html}</div>
    `);
    expect(code).toContain("_.conditionBlock([");
    expect(code).toContain("_.htmlBlock(");
});

test("Keyed for without explicit pattern passes anchor and row context arguments", () => {
    const code = compileRuntime(`
        <lang-js>
            let list = [1, 2]
            let key = 0
        </lang-js>
        <div #for={list} #key={key}>{list.length}</div>
    `);
    expect(code).toContain("_.keyedListBlock(");
    expect(code).toContain("(_anchor1, _ctx1) => {");
    expect(code).toContain("_ctx1.u = () => {");
});

test("Class and select dynamic attributes use dedicated setters", () => {
    const code = compileRuntime(`
        <lang-js>
            let cls = "x"
            let selected = "b"
        </lang-js>
        <div class="base" !class={cls}></div>
        <select !value={selected}></select>
    `);
    expect(code).toContain("_.setHtmlClassName(");
    expect(code).toContain('["base", ');
    expect(code).toContain("_.setSelectValue(");
});

test("Complex event expression and modifiers cover wrapper and flags", () => {
    const code = compileRuntime(`
        <lang-js>
            let a = () => 1
            let b = () => 2
            let cond = true
        </lang-js>
        <button @click|stop|capture={cond ? a : b}></button>
    `);
    expect(code).toContain('_.delegate(_button1, "click", $arg => {');
    expect(code).toContain(", 18)");
});

test("Native refs generate all bind call variants", () => {
    const code = compileRuntime(`
        <lang-js>
            let n = 0
            let c = false
            let g = []
            let h = null
            let v = ""
            let sv = ""
            let sm = []
        </lang-js>
        <input &number={n} />
        <input type="checkbox" &checked={c} />
        <input type="checkbox" value="a" &group={g} />
        <div &handle={h}></div>
        <input &value={v} />
        <select &value={sv}></select>
        <select multiple &value={sm}></select>
    `);
    expect(code).toContain("_.bindInputNumber(");
    expect(code).toContain("_.bindInputChecked(");
    expect(code).toContain("_.bindInputGroup(");
    expect(code).toContain("_.bindHandleReceiver(");
    expect(code).toContain("_.bindInputValue(");
    expect(code).toContain("_.bindSelectValue(");
});

test("Dotted component name and boolean prop are emitted", () => {
    const code = compileRuntime(`
        <lang-js>
            let UI = { Button: Comp }
        </lang-js>
        <UI.Button disabled></UI.Button>
    `);
    expect(code).toContain("UI.$.Button");
    expect(code).toContain("disabled: true");
    expect(code).toContain("dynamicComponent");
});

test("Reactive identifier component tag uses accessor call", () => {
    const code = compileRuntime(`
        <lang-js>
            let Comp = reactive(Foo)
        </lang-js>
        <Comp></Comp>
    `);
    expect(code).toContain("Comp.$");
    expect(code).toContain("dynamicComponent");
});

test("Reactive base in member component tag keeps accessor on base", () => {
    const code = compileRuntime(`
        <lang-js>
            let UI = reactive({ Comp })
        </lang-js>
        <UI.Comp></UI.Comp>
    `);
    expect(code).toContain("UI.$.Comp");
    expect(code).toContain("dynamicComponent");
});

test("Component events and dynamic props use getter wrappers", () => {
    const code = compileRuntime(`
        <lang-js>
            let title = "x"
            let handler = () => 1
        </lang-js>
        <Comp @click={handler} !title={title}></Comp>
    `);
    expect(code).toContain("click: __ => (");
    expect(code).toContain("handler");
    expect(code).toContain("title: __ => (title");
});

test("Await with same-node then writes UNDEF no-render placeholder", () => {
    const code = compileRuntime(`
        <lang-js>
            let p = Promise.resolve(1)
        </lang-js>
        <div #await={p} #then={v}></div>
    `);
    expect(code).toContain("_.promiseBlock(");
    expect(code).toContain("_.UNDEF,");
});

test("For without explicit pattern receives the row context argument", () => {
    const code = compileRuntime(`
        <lang-js>
            let list = [1, 2, 3]
        </lang-js>
        <div #for={list}>x</div>
    `);
    expect(code).toContain("_.listBlock(");
    expect(code).toContain("_ctx1 => {");
});

test("For without explicit pattern updates from outer reactive values", () => {
    const code = compileRuntime(`
        <lang-js>
            let count = 0
            function inc() {
                count++
            }
        </lang-js>
        <span #for={count}>{count}</span>
    `);
    expect(code).toContain("_.listBlock(");
    expect(code).toContain("_ctx1 => {");
    expect(code).toContain("_ctx1.u = () => {");
    expect(code).toContain("_.renderEffect(_ctx1.u)");
});

test("A context pattern name is avoided when generating the row argument", () => {
    const destructured = compileRuntime(`
        <lang-js>
            let rows = [{ _ctx1: 1 }]
        </lang-js>
        <div #for={{ _ctx1 } of rows}>{_ctx1}</div>
    `);
    expect(destructured).toContain("_ctx2 => {");
    expect(destructured).toContain("let _ctx1;");
    expect(destructured).not.toContain("_ctx1 => {");

    const identifier = compileRuntime(`
        <lang-js>
            let rows = [{ _ctx1: 1 }]
        </lang-js>
        <div #for={_ctx1 of rows}>{_ctx1}</div>
    `);
    expect(identifier).toContain("_ctx2 => {");
    expect(identifier).toContain("_ctx2.m");
    expect(identifier).not.toContain("_ctx1 => {");
});

test("Interpretive comments annotate wrapper and general event flags", () => {
    const code = compileRuntimeWithOptions(
        `
            <lang-js>
                let handler = () => 1
            </lang-js>
            <input @keydown|enter|stop={handler} />
        `,
        { debug: false, interpretiveComments: true },
    );
    expect(code).toContain("_.createEventWrapper(");
    expect(code).toContain("/* enter */");
    expect(code).toContain("/* stop */");
});

test("debug mode with explicit options overrides auto-defaults", () => {
    const code = compileRuntimeWithOptions(
        `
            <lang-js>
                let x = 1
            </lang-js>
            <div>{x}</div>
        `,
        { debug: true, sourcemap: false, interpretiveComments: false, preserveHtmlComments: false },
    );
    expect(code).toContain("export default function");
});

test("nested component: child component renders as default slot", () => {
    const code = compileRuntime(`
        <Foo>
            <Bar />
        </Foo>
    `);
    expect(code).toContain("_.renderComponent(Foo, _text1, {");
    expect(code).toContain('["default"]: (_anchor');
    expect(code).toContain("_.renderComponent(Bar, _anchor");
});

test("nested component: multiple child components with different slot names", () => {
    const code = compileRuntime(`
        <Foo>
            <Bar #slot={"header"} />
            <Baz #slot={"footer"} />
        </Foo>
    `);
    expect(code).toContain("_.renderComponent(Foo, _text1, {");
    expect(code).toContain("_.renderComponent(Bar, _anchor");
    expect(code).toContain("_.renderComponent(Baz, _anchor");
});

test("nested component: child component with named and default slots", () => {
    const code = compileRuntime(`
        <Foo>
            <Bar #slot={"header"} />
            <Baz />
        </Foo>
    `);
    expect(code).toContain("header: (_anchor");
    expect(code).toContain("_.renderComponent(Bar, _anchor");
    expect(code).toContain('["default"]: (_anchor');
    expect(code).toContain("_.renderComponent(Baz, _anchor");
});

test("nested component: deeply nested three levels", () => {
    const code = compileRuntime(`
        <A>
            <B>
                <C />
            </B>
        </A>
    `);
    expect(code).toContain("_.renderComponent(A, _text1, {");
    expect(code).toContain("_.renderComponent(B, _anchor1, {");
    expect(code).toContain("_.renderComponent(C, _anchor");
});

test("nested component: component without context still uses plain call", () => {
    const code = compileRuntime(`<Foo></Foo>`);
    expect(code).toContain("_.renderComponent(Foo, _text1");
});

test("root-level component without scope inherits ancestor scope", () => {
    const code = compileRuntime(`<Foo></Foo>`);
    expect(code).toContain("_.renderComponent(Foo, _text1, {");
    expect(code).toContain("_.getScopes()");
});

test("root-level component without scope and with styles emits scopes", () => {
    const code = compileRuntime(`
        <lang-css>
            div {}
        </lang-css>
        <Foo></Foo>
    `);
    expect(code).toContain("_.renderComponent(Foo, _text1, {");
    expect(code).toContain("_.getScopes()");
});

test("fragments nested in svg use the svg namespace getter", () => {
    const code = compileRuntime(`<svg viewBox="0 0 10 10"><path #if={bool}></path></svg>`);
    expect(code).toMatch(/createSvgFragmentGetter\(`<path><\/path>`\)/);
});

test("svg namespace context is inherited through element and spread ancestors", () => {
    const code = compileRuntime(`
        <svg viewBox="0 0 10 10">
            <g>
                <path #if={bool}></path>
            </g>
            <qk:spread>
                <circle #if={bool}></circle>
            </qk:spread>
        </svg>
    `);
    expect(code).toMatch(/createSvgFragmentGetter\(`<path><\/path>`\)/);
    expect(code).toMatch(/createSvgFragmentGetter\(`<circle><\/circle>`\)/);
});

test("svg namespace context is not inherited across a component", () => {
    const code = compileRuntime(`
        <svg viewBox="0 0 10 10">
            <Comp>
                <path #if={bool}></path>
            </Comp>
        </svg>
    `);
    expect(code).toMatch(/createInheritedFragmentGetter\(`<path><\/path>`\)/);
    expect(code).toContain("const _fragment2 = _getFragment2(32, _ns1)");
    expect(code).not.toMatch(/createSvgFragmentGetter\(`<path/);
});

test("svg namespace context is inherited by slot fallback content", () => {
    const code = compileRuntime(`
        <svg viewBox="0 0 10 10">
            <slot>
                <path #if={bool}></path>
            </slot>
        </svg>
    `);
    expect(code).toMatch(/createSvgFragmentGetter\(`<path><\/path>`\)/);
});

test("svg namespace context reaches the attributes of slot fallback content", () => {
    const code = compileRuntime(`
        <svg viewBox="0 0 10 10">
            <slot>
                <path !class={label} !opacity={count}></path>
            </slot>
        </svg>
    `);
    expect(code).toMatch(/_\.setClassAttribute\(/);
    expect(code).toMatch(/_\.setAttribute\(/);
    expect(code).not.toMatch(/_\.setHtmlClassName\(/);
    expect(code).not.toMatch(/_\.setHtmlAttribute\(/);
});

test("svg namespace context stops at foreignObject regardless of tag casing", () => {
    for (const tag of ["foreignObject", "foreignobject"]) {
        const code = compileRuntime(`
            <svg viewBox="0 0 10 10">
                <${tag}>
                    <div !class={label}></div>
                    <path #if={bool}></path>
                </${tag}>
            </svg>
        `);
        expect(code).toMatch(/_\.setHtmlClassName\(/);
        expect(code).toMatch(/createHtmlFragmentGetter\(`<path>`\)/);
    }
});

test("identical fragments in svg and html contexts are not merged", () => {
    const code = compileRuntime(
        `
        <svg viewBox="0 0 10 10">
            <path #if={bool}></path>
        </svg>
        <div>
            <path #if={bool}></path>
        </div>
    `,
        true,
    );
    expect(code).toMatch(/createSvgFragmentGetter\(`<path><\/path>`\)/);
    expect(code).toMatch(/createInheritedFragmentGetter\(`<path><\/path>`\)/);
});

test("slot content uses the runtime namespace aware getter", () => {
    const code = compileRuntime(`
        <lang-js>
            import Icon from "./Icon"
            let label = "on"
            let visible = true
        </lang-js>
        <Icon><path !class={label} d="M0 0h5v5H0z"></path></Icon>
    `);
    expect(code).toMatch(/createInheritedFragmentGetter\(`<path/);
    expect(code).toMatch(/_\.setClassAttribute\(/);
});

test("slot content nested in its own svg keeps the static svg getter", () => {
    const code = compileRuntime(`
        <lang-js>
            import Icon from "./Icon"
            let visible = true
        </lang-js>
        <Icon><svg viewBox="0 0 10 10"><path #if={visible}></path></svg></Icon>
    `);
    expect(code).toMatch(/createInheritedFragmentGetter\(`<svg/);
    expect(code).toMatch(/createSvgFragmentGetter\(`<path><\/path>`\)/);
});

test("plain templates keep the plain fragment getter and class setter", () => {
    const code = compileRuntime(`
        <lang-js>
            let label = "on"
            let visible = true
        </lang-js>
        <div>
            <span !class={label}></span>
            <path #if={visible}></path>
        </div>
    `);
    expect(code).toMatch(/createInheritedFragmentGetter\(`<path><\/path>`\)/);
    expect(code).not.toMatch(/createSvgFragmentGetter/);
    expect(code).toMatch(/_\.setHtmlClassName\(/);
});

test("a component in svg carries the svg namespace in its meta", () => {
    const code = compileRuntime(`
        <lang-js>
            import Child from "./Child"
        </lang-js>
        <svg viewBox="0 0 10 10"><Child></Child></svg>
    `);
    expect(code).toContain(`l: ${COMP_SVG_NS}`);
    expect(code).toContain("_.renderComponent(Child, _text1, {");
});

test("a component inside foreignObject returns to the html namespace", () => {
    const code = compileRuntime(`
        <lang-js>
            import Child from "./Child"
        </lang-js>
        <svg viewBox="0 0 10 10"><foreignObject><Child></Child></foreignObject></svg>
    `);
    expect(code).toContain("l: 0");
});

test("a component without a static namespace emits no namespace key", () => {
    const code = compileRuntime(`
        <lang-js>
            import Child from "./Child"
        </lang-js>
        <div><Child></Child></div>
    `);
    expect(code).not.toMatch(/l: (?:\d|\()/);
});

test("a component inside slot content takes the namespace resolved by the slot", () => {
    const code = compileRuntime(`
        <lang-js>
            import Icon from "./Icon"
            import Child from "./Child"
        </lang-js>
        <Icon><Child></Child></Icon>
    `);
    expect(code).toContain("l: _ns1");
    expect(code).toContain("(_anchor1, _ns1) => {");
});

test("a slot inside svg asks for the svg namespace", () => {
    const code = compileRuntime(`<svg viewBox="0 0 10 10"><slot></slot></svg>`);
    expect(code).toContain(`_.renderSlot("default", _text1, _.UNDEF, _.UNDEF, ${COMP_SVG_NS})`);
});

test("a slot inside foreignObject asks for the html namespace", () => {
    const code = compileRuntime(`
        <svg viewBox="0 0 10 10"><foreignObject><slot></slot></foreignObject></svg>
    `);
    expect(code).toContain('_.renderSlot("default", _text1, _.UNDEF, _.UNDEF, 0)');
});

test("slot content fragments take the namespace of the slot", () => {
    const code = compileRuntime(`
        <lang-js>
            import Icon from "./Icon"
        </lang-js>
        <Icon><circle r="4"></circle></Icon>
    `);
    expect(code).toContain("const _fragment2 = _getFragment2(41, _ns1)");
    expect(code).toMatch(/createInheritedFragmentGetter\(`<circle r=4><\/circle>`\)/);
});

test("a slot without props and fallback emits no placeholder argument", () => {
    const code = compileRuntime(`<slot></slot>`);
    expect(code).toContain('_.renderSlot("default", _text1)');
    expect(code).not.toContain('_.renderSlot("default", _text1, _.UNDEF)');
});

test("a slot keeps the props placeholder when a fallback follows", () => {
    const code = compileRuntime(`<slot><span>fallback</span></slot>`);
    expect(code).toContain('_.renderSlot("default", _text1, _.UNDEF, () => {');
});

test("a plain row renders its bindings from plain context values", () => {
    const code = compileRuntime(`
        <lang-js>
            let items = []
        </lang-js>
        <ul><li #key={item.id} #for={item of items}>{item.label}</li></ul>
    `);
    expect(code).toContain("_ctx1.u = () => {");
    expect(code).toContain("_.renderEffect(_ctx1.u)");
    expect(code).toContain("_ctx1.m.label");
    expect(code).not.toContain("_ctx1.m.$");
    expect(code).toContain("}, 3)");
});

test("a plain-context row passes the used context values as interpretive flags", () => {
    const code = compileRuntime(
        `
        <lang-js>
            let items = []
        </lang-js>
        <ul><li #for={item of items}>{item.label}</li></ul>
    `,
        true,
    );
    expect(code).toContain("/* PLAIN | USES_ITEM */ 3");
});

test("a row reading only the index reports only the index usage", () => {
    const code = compileRuntime(`
        <lang-js>
            let items = []
        </lang-js>
        <ul><li #for={item, index of items}>{index}</li></ul>
    `);
    expect(code).toContain("_ctx1.u = () => {");
    expect(code).toContain("_ctx1.x");
    expect(code).toContain("}, 5)");
});

test("a row without dynamic bindings emits no updater", () => {
    const code = compileRuntime(`
        <lang-js>
            let items = []
        </lang-js>
        <ul><li #key={item.id} #for={item of items}>{item.id}</li></ul>
    `);
    expect(code).not.toContain("_ctx1.u");
    expect(code).toContain("}, 1)");
});

test("a row containing a nested directive keeps the wrapped context", () => {
    const code = compileRuntime(`
        <lang-js>
            let items = []
        </lang-js>
        <ul><li #for={item of items}><b #if={item.ok}>{item.label}</b></li></ul>
    `);
    expect(code).not.toContain("_ctx1.u");
    expect(code).toContain("_ctx1.m.$.ok");
});

test("a row with a two-way binding keeps the wrapped context", () => {
    const code = compileRuntime(`
        <lang-js>
            let items = []
        </lang-js>
        <ul><li #for={item of items}><input &value={item.name}></li></ul>
    `);
    expect(code).not.toContain("_ctx1.u");
    expect(code).toContain("_ctx1.m.$.name");
});

test("a destructured row re-destructures inside its updater", () => {
    const code = compileRuntime(`
        <lang-js>
            let items = []
        </lang-js>
        <ul><li #for={{ id, label } of items}>{id}:{label}</li></ul>
    `);
    expect(code).toContain("const _S1 = v => ({ id, label } = v.m)");
    expect(code).toMatch(/\.u = \(\) => \{\s*_S1\(_ctx1\)/);
    expect(code).not.toContain("v.m.$");
});

test("a destructured legacy row reads its values through a derived object", () => {
    const code = compileRuntime(`
        <lang-js>
            let items = []
        </lang-js>
        <ul><li #for={{ a, b } of items}><span>{b}</span><i #if={a}></i></li></ul>
    `);
    expect(code).toContain("const _dctx1 = _.derived(");
    expect(code).toContain("const { a, b } = _ctx1.m.$;");
    expect(code).toContain("return { a, b };");
    expect(code).toContain("_dctx1.$.b");
    expect(code).toContain("_dctx1.$.a");
    expect(code).not.toContain("_S1");
});

test("a keyed destructured row keeps current key params and rewrites outer refs", () => {
    const code = compileRuntime(`
        <lang-js>
            let items = []
            let shared = []
        </lang-js>
        <ul><li #for={{ id, label } of items} #key={id}>
            <Child !label={label} />
            <span #for={item of shared} #key={label + ":" + item.id}>{item.id}</span>
        </li></ul>
    `);
    expect(code).toContain("({ id, label }) => {");
    expect(code).toContain("return id");
    expect(code).toContain('_dctx1.$.label + ":" + item.id');
});

test("a destructured legacy row keeps debug locals and an eager setter", () => {
    const code = compileRuntime(
        `
        <lang-js>
            let items = []
        </lang-js>
        <ul><li #for={{ a, b } of items}><span>{b}</span><i #if={a}></i></li></ul>
    `,
        true,
    );
    expect(code).toContain("let a, b;");
    expect(code).toContain("const _dctx1 = _.derived(");
    expect(code).toContain("v => ({ a, b } = v)");
    expect(code).toContain("/* EAGER_DEBUG */ 2)[0]");
    expect(code).not.toContain("destructuringDerived");
});

test("a destructured legacy row uses the generated setter argument", () => {
    const code = compileRuntime(
        `
        <lang-js>
            let items = []
        </lang-js>
        <ul><li #for={{ v, label } of items}><Child !label={label} />{v}</li></ul>
    `,
        true,
    );
    expect(code).toContain("_v => ({ v, label } = _v)");
});

test("a destructured legacy row rewrites shorthand references", () => {
    const code = compileRuntime(`
        <lang-js>
            let items = []
        </lang-js>
        <ul><li #for={{ a, b } of items}><Child !data={{ a }} />{b}</li></ul>
    `);
    expect(code).toContain("a: _dctx1.$.a");
});

test("a row rewrites shorthand array binding references", () => {
    const code = compileRuntime(`
        <lang-js>
            let items = []
        </lang-js>
        <ul><li #for={item of items}><Child !data={{ item }} /></li></ul>
    `);
    expect(code).toContain("item: _ctx1.m.$");
});

test("a legacy destructured row with an index keeps index reads on the context", () => {
    const code = compileRuntime(`
        <lang-js>
            let items = []
        </lang-js>
        <ul><li #for={{ a }, index of items}><Child !data={a} />{index}</li></ul>
    `);
    expect(code).toContain("_dctx1.$.a");
    expect(code).toContain("_ctx1.x.$");
});

test("a plain destructured row with an index re-destructures only values", () => {
    const code = compileRuntime(`
        <lang-js>
            let items = []
        </lang-js>
        <ul><li #for={{ a }, index of items}>{a}:{index}</li></ul>
    `);
    expect(code).toContain("const _S1 = v => ([{ a }] = [v.m])");
    expect(code).toContain("_ctx1.x");
});
