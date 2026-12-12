import { test, expect } from "vitest";

import { LSC } from "../../../../../src/compiler/constants";
import { formatSourceCode } from "../../../../../src/util/shared/sundry";
import { compileIntermediate } from "../../../../../src/compiler/compile";

function compileIntermediateResult(source: string) {
    return compileIntermediate(formatSourceCode(source));
}

test("Component dynamic attribute with non-curly value is stringified", () => {
    const result = compileIntermediateResult(`<Comp !foo="bar"></Comp>`);
    expect(result.code).toContain('foo: "\\"bar\\""');
});

test("Component event with non-curly value is stringified", () => {
    const result = compileIntermediateResult(`<Comp @click="handler"></Comp>`);
    expect(result.code).toContain('click: "\\"handler\\""');
});

test("Non-component shorthand event uses validateEventHandler", () => {
    const result = compileIntermediateResult(`
        <lang-js>
            let tap = () => {}
        </lang-js>
        <button @tap></button>
    `);
    expect(result.code).toContain(`${LSC.UTIL}.validateEventHandler("tap", tap);`);
});

test("Slot shorthand event does not call validateEventHandler", () => {
    const result = compileIntermediateResult(`<slot @tap></slot>`);
    expect(result.code).toContain("tap;");
    expect(result.code).not.toContain(`${LSC.UTIL}.validateEventHandler("tap"`);
});

test("Slot dynamic attribute writes getTypeDelayMarking call", () => {
    const result = compileIntermediateResult(`
        <lang-js>
            let v = 1
        </lang-js>
        <slot name="main" !label={v}></slot>
    `);
    expect(result.code).toContain(`${LSC.GET_TYPE_DELAY_MARKING}("main", { label: v });`);
});

test("Slot static name attribute is skipped in type-delay marking", () => {
    const result = compileIntermediateResult(`
        <slot name="main" title="hello"></slot>
    `);
    expect(result.code).toContain(`${LSC.GET_TYPE_DELAY_MARKING}("main", { title: "hello" });`);
    expect(result.code).not.toContain('name: "main"');
});

test("#then without #await emits fallback wrapper", () => {
    const result = compileIntermediateResult(`<div #then={value}></div>`);
    expect(result.code).toContain(";(");
    expect(result.code).toContain(") => {");
});

test("TypeScript source uses typed default export branch", () => {
    const result = compileIntermediateResult(`
        <lang-ts>
            let count = 0
        </lang-ts>
        <div>{count}</div>
    `);
    expect(result.code).toContain(
        `const ${LSC.COMPONENT_DEFAULT}: ${LSC.UTIL}.QingkuaiComponent<typeof ${LSC.COMPONENT}> = ${LSC.UTIL}.anyValue;`,
    );
    expect(result.code).toContain(`export default ${LSC.COMPONENT_DEFAULT};`);
    expect(result.code).not.toContain("/** @type");
});

test("JavaScript source uses JSDoc typed default export branch", () => {
    const result = compileIntermediateResult(`
        <lang-js>
            let count = 0
        </lang-js>
        <div>{count}</div>
    `);
    expect(result.code).toContain(
        `/** @type { ${LSC.UTIL}.QingkuaiComponent<typeof ${LSC.COMPONENT}> } */`,
    );
    expect(result.code).toContain(`const ${LSC.COMPONENT_DEFAULT} = 0;`);
    expect(result.code).toContain(`export default ${LSC.COMPONENT_DEFAULT};`);
});

test("Dotted component tag keeps property chain in confirmComponent", () => {
    const result = compileIntermediateResult(`
        <lang-js>
            const NS = { Comp: () => null }
        </lang-js>
        <NS.Comp></NS.Comp>
    `);
    expect(result.code).toContain("__qk__lsu.confirmComponent(NS.Comp)");
});

test("Generic type arguments on intrinsic declarations are preserved in intermediate code", () => {
    const result = compileIntermediateResult(`
        <lang-ts>
            let count = 0
            const a = derived<string[]>(() => [])
            const b = raw!<number[]>(count)
            console.log(a, b)
        </lang-ts>
        <div>{count}</div>
    `);
    expect(result.code).toContain("derived<string[]>(");
    expect(result.code).toContain("raw!<number[]>(");
});

test("Generic type arguments on watchExp calls are preserved in intermediate code", () => {
    const result = compileIntermediateResult(`
        <lang-ts>
            let count = 0
            watchExp<number[]>(count + 1, () => {})
        </lang-ts>
        <div>{count}</div>
    `);
    expect(result.code).toContain("watchExp<number[]>(");
});

test("Component #slot with invalid value falls back to default slot and writes invalid expression", () => {
    const result = compileIntermediateResult(`
        <lang-js>
            let bad = 1
        </lang-js>
        <Comp>
            <div #slot={}></div>
        </Comp>
    `);
    expect(result.code).toContain("default: (");
});

test("Shorthand input reference writes property for validator path", () => {
    const result = compileIntermediateResult(`<input &value>`);
    expect(result.code).toContain(`${LSC.UTIL}.validateString(value);`);
});

test("#slot on non-component writes parsed expression directly", () => {
    const result = compileIntermediateResult(`<div #slot={"main"}></div>`);
    expect(result.code).toContain('"main";');
});

test("Component unknown directive expression is flushed as invalid expression", () => {
    const result = compileIntermediateResult(`
        <lang-js>
            let bad = 1
        </lang-js>
        <Comp #unknown={bad}></Comp>
    `);
    expect(result.code).toContain("bad;");
});

test("Component dynamic attribute with valid expression writes prop expression", () => {
    const result = compileIntermediateResult(`
        <lang-js>
            let title = "ok"
        </lang-js>
        <Comp !title={title}></Comp>
    `);
    expect(result.code).toContain("title: title,");
});

test("Component event with valid expression writes event prop", () => {
    const result = compileIntermediateResult(`
        <lang-js>
            let fn = () => {}
        </lang-js>
        <Comp @click={fn}></Comp>
    `);
    expect(result.code).toContain("click: fn,");
});

test("Component event shorthand can be flushed as invalid expression", () => {
    const result = compileIntermediateResult(`<Comp @a-b></Comp>`);
    expect(result.code).toContain("aB,");
});

test("Invalid reference shorthand on normal element writes property expression", () => {
    const result = compileIntermediateResult(`<div &foo></div>`);
    expect(result.code).toContain("foo;");
});

test("Invalid reference on component is flushed as invalid expression", () => {
    const result = compileIntermediateResult(`
        <lang-js>
            let x = 1
        </lang-js>
        <Comp &foo={x}></Comp>
    `);
    expect(result.code).toContain("foo: x,");
});

test("Non-component invalid event expression writes raw value statement", () => {
    const result = compileIntermediateResult(`<button @click={}></button>`);
    expect(result.code).not.toContain("validateEventHandler");
});

test("Export declarations are stripped to declarations", () => {
    const result = compileIntermediateResult(`
        <lang-js>
            export const a = 1
            export function f() { return a }
            const b = 2
            export { b }
        </lang-js>
        <div>{a}</div>
    `);
    expect(result.code).toContain("const a = 1");
    expect(result.code).toContain("function f()");
    expect(result.code).toContain("const b = 2");
    expect(result.code).not.toContain("export const");
    expect(result.code).not.toContain("export function");
    expect(result.code).not.toContain("export { b }");
});

test("Component type argument is emitted", () => {
    const result = compileIntermediateResult(`<Comp<string>></Comp>`);
    expect(result.code).toContain("__qk__lsu.confirmComponent(Comp)<string>(");
});

test("Slot shorthand dynamic attribute writes type-delay identifier", () => {
    const result = compileIntermediateResult(`
        <slot name="main" !flag></slot>
    `);
    expect(result.code).toContain(`${LSC.GET_TYPE_DELAY_MARKING}("main", { flag: flag });`);
});

test("Component invalid dynamic expression is flushed", () => {
    const result = compileIntermediateResult(`<Comp !name={}></Comp>`);
    expect(result.code).not.toContain("name: {},");
});

test("Component invalid event expression is flushed", () => {
    const result = compileIntermediateResult(`<Comp @click={}></Comp>`);
    expect(result.code).not.toContain("click: {},");
});

test("Import declarations are preserved in generated prelude", () => {
    const result = compileIntermediateResult(`
        <lang-js>
            import { readFileSync } from "node:fs"
            const n = 1
        </lang-js>
        <div>{n}</div>
    `);
    expect(result.code).toContain('import { readFileSync } from "node:fs";');
});

test("Intrinsic derived function literal is preserved in script output", () => {
    const result = compileIntermediateResult(`
        <lang-ts>
            const d = () => 1
            const v = derived(d)
            const x = derived(() => 2)
        </lang-ts>
        <div>{v} {x}</div>
    `);
    expect(result.code).toContain("const x = derived(() => 2)");
});

test("Component implicit default slot encloses children", () => {
    const result = compileIntermediateResult(`
        <Comp>
            <div>child</div>
        </Comp>
    `);
    expect(result.code).toContain("default: () => {");
});

test("Invalid #html expression is emitted as invalid statement", () => {
    const result = compileIntermediateResult(`<div #html={}></div>`);
    expect(result.code).not.toContain(`${LSC.UTIL}.validateHtmlBlockOptions(`);
});

test("Invalid #target expression is emitted as invalid statement", () => {
    const result = compileIntermediateResult(`<div #target={}></div>`);
    expect(result.code).not.toContain(`${LSC.UTIL}.validateTargetDirectiveValue(`);
});

test("#for and #catch without patterns hit invalid pattern branch", () => {
    const result = compileIntermediateResult(`
        <lang-js>
            let p = Promise.resolve(1)
        </lang-js>
        <div #for={}></div>
        <div #catch={}></div>
    `);
    expect(result.code).not.toContain("getListPair(");
    expect(result.code).toMatch(/\n\s*;\n/);
});

test("Check codegen: defaults literal kept and props/refs asserted via default-values identifier", () => {
    const result = compileIntermediateResult(`
        <lang-ts>
            defaults({ props: { count: 0 } })
            console.log(props)
        </lang-ts>
        <div>{props.count}</div>
    `);
    expect(result.code).toContain("defaults({ props: { count: 0 } })");
    expect(result.code).toContain(`${LSC.UTIL}.assertDefaults(defaults, props, refs, contexts);`);
    expect(result.code).toContain(
        `const ${LSC.DEFAULT_VALUES} = ${LSC.UTIL}.extractFirstArg({ props: { count: 0 } })`,
    );
    expect(result.code).toContain(`${LSC.UTIL}.assertProps(props, ${LSC.DEFAULT_VALUES})`);
    expect(result.code).toContain(`${LSC.UTIL}.assertRefs(refs, ${LSC.DEFAULT_VALUES})`);
    expect(result.code).not.toContain("applyDefaults");
});

test("Check codegen: JS script also keeps defaults literal and asserts via default-values identifier", () => {
    const result = compileIntermediateResult(`
        <lang-js>
            defaults({ props: { count: 0 }, refs: { seed: 1 } })
            console.log(props, refs)
        </lang-js>
        <div>{props.count} {refs.seed}</div>
    `);
    expect(result.code).not.toContain("AssertDefaults<Props, Refs>");
    expect(result.code).toContain("defaults({ props: { count: 0 }, refs: { seed: 1 } })");
    expect(result.code).toContain(
        `const ${LSC.DEFAULT_VALUES} = ${LSC.UTIL}.extractFirstArg({ props: { count: 0 }, refs: { seed: 1 } })`,
    );
    expect(result.code).toContain(`${LSC.UTIL}.assertProps(props, ${LSC.DEFAULT_VALUES})`);
    expect(result.code).toContain(`${LSC.UTIL}.assertRefs(refs, ${LSC.DEFAULT_VALUES})`);
});

test("Check codegen: defaults spread argument is extracted via extractFirstArg", () => {
    const result = compileIntermediateResult(`
        <lang-ts>
            const config = { props: { count: 0 } }
            defaults(...[config])
            console.log(props)
        </lang-ts>
        <div>{props.count}</div>
    `);
    expect(result.code).not.toContain("= ...");
    expect(result.code).toContain("defaults(...[config])");
    expect(result.code).toContain(`${LSC.UTIL}.assertDefaults(defaults, props, refs, contexts);`);
    expect(result.code).toContain(
        `const ${LSC.DEFAULT_VALUES} = ${LSC.UTIL}.extractFirstArg(...[config])`,
    );
    expect(result.code).toContain(`${LSC.UTIL}.assertProps(props, ${LSC.DEFAULT_VALUES})`);
    expect(result.code).toContain(`${LSC.UTIL}.assertRefs(refs, ${LSC.DEFAULT_VALUES})`);
});

test("Check codegen: contexts usage emits assertDefaults with contexts and assertContexts", () => {
    const result = compileIntermediateResult(`
        <lang-ts>
            defaults({ contexts: { theme: "light" } })
            setContext("theme", 1)
            console.log(contexts.theme)
        </lang-ts>
        <div>{contexts.theme}</div>
    `);
    expect(result.code).toContain(`${LSC.UTIL}.assertDefaults(defaults, props, refs, contexts);`);
    expect(result.code).toContain(`${LSC.UTIL}.assertContexts(contexts, ${LSC.DEFAULT_VALUES})`);
});

test("Check codegen: setContext usage emits a single top-level assertSetContext assertion", () => {
    const result = compileIntermediateResult(`
        <lang-ts>
            const mode = reactive("dark")
            setContext("theme", mode)
            setContext("version", 1)
            console.log(contexts.theme)
        </lang-ts>
        <div>{contexts.theme}</div>
    `);
    expect(result.code).toContain('setContext("theme", mode)');
    expect(result.code).toContain("__qk__lsu.assertSetContext(setContext, contexts)");
});

test("Check codegen: setContextGetter usage emits a single top-level assertSetContextGetter assertion", () => {
    const result = compileIntermediateResult(`
        <lang-ts>
            const mode = reactive("dark")
            setContextGetter("theme", () => mode)
            console.log(contexts.theme)
        </lang-ts>
        <div>{contexts.theme}</div>
    `);
    expect(result.code).toContain('setContextGetter("theme", () => mode)');
    expect(result.code).toContain("__qk__lsu.assertSetContextGetter(setContextGetter, contexts)");
});

test("Check codegen: assertDefaults always passes contexts for language-service assertions", () => {
    const result = compileIntermediateResult(`
        <lang-ts>
            console.log(props)
        </lang-ts>
        <div>{props.count}</div>
    `);
    expect(result.code).not.toContain("assertContexts");
    expect(result.code).toContain(`${LSC.UTIL}.assertDefaults(defaults, props, refs, contexts);`);
});

test("Slot marking skips dynamic attribute with non-curly value", () => {
    const result = compileIntermediateResult(`<slot name="main" !foo="bar"></slot>`);
    expect(result.code).toContain(`${LSC.GET_TYPE_DELAY_MARKING}("main", {});`);
});

test("Slot marking skips invalid shorthand dynamic attribute", () => {
    const result = compileIntermediateResult(`<slot name="main" !class></slot>`);
    expect(result.code).toContain(`${LSC.GET_TYPE_DELAY_MARKING}("main", {});`);
});

test("Component invalid shorthand dynamic attribute is skipped", () => {
    const result = compileIntermediateResult(`<Comp !class></Comp>`);
    expect(result.code).toContain("confirmComponent(Comp)");
    expect(result.code).not.toContain("class");
});

test("Component invalid shorthand event is flushed as invalid expression", () => {
    const result = compileIntermediateResult(`<Comp @class></Comp>`);
    expect(result.code).toContain('"class";');
});

test("Component reference shorthand writes refs property", () => {
    const result = compileIntermediateResult(`<Comp &foo></Comp>`);
    expect(result.code).toContain("foo,");
});

test("Component invalid reference shorthand is skipped", () => {
    const result = compileIntermediateResult(`<Comp &class></Comp>`);
    expect(result.code).toContain("refs: {");
    expect(result.code).not.toContain("class,");
});

test("Component reference with non-curly value is written as string", () => {
    const result = compileIntermediateResult(`<Comp &foo="bar"></Comp>`);
    expect(result.code).toContain('foo: "\\"bar\\"",');
});

test("Component reference with non-left-value is flushed as invalid expression", () => {
    const result = compileIntermediateResult(`<Comp &foo={1 + 2}></Comp>`);
    expect(result.code).toContain("1 + 2;");
});

test("Invalid component tag name flushes anyValue", () => {
    const result = compileIntermediateResult(`<Comp!foo></Comp>`);
    expect(result.code).toContain("anyValue(");
});

test("Component shorthand dynamic attribute writes props property", () => {
    const result = compileIntermediateResult(`
        <lang-js>
            let label = 3
        </lang-js>
        <Comp !label></Comp>
    `);
    expect(result.code).toContain("label,");
});

test("Component event with non-curly value is written as string", () => {
    const result = compileIntermediateResult(`
        <lang-js>
            let handler = () => {}
        </lang-js>
        <Comp @click="handler"></Comp>
    `);
    expect(result.code).toContain('click: "\\"handler\\"",');
});

test("Non-component event with non-curly value is ignored", () => {
    const result = compileIntermediateResult(`
        <lang-js>
            let handler = () => {}
        </lang-js>
        <div @click="handler"></div>
    `);
    expect(result.code).not.toContain("validateEventHandler");
});

test("Non-component invalid reference shorthand is written as statement", () => {
    const result = compileIntermediateResult(`
        <lang-js>
            let a = 1
        </lang-js>
        <div &class></div>
    `);
    expect(result.code).toContain('"class";');
});

test("#for without a valid list expression does not emit getListPair", () => {
    const result = compileIntermediateResult(`
        <lang-js>
            let a = 1
        </lang-js>
        <div #for={a}></div>
    `);
    expect(result.code).not.toContain("getListPair");
});

test("#for with a valid list expression emits getListPair", () => {
    const result = compileIntermediateResult(`
        <lang-js>
            let list = [1]
        </lang-js>
        <div #for={item of list} #key={item}>{item}</div>
    `);
    expect(result.code).toContain("getListPair(");
});

test("Non-component dynamic attribute with non-curly value is ignored", () => {
    const result = compileIntermediateResult(`<div !foo="bar"></div>`);
    expect(result.code).not.toContain("foo");
});

test("Slot marking writes boolean static attribute", () => {
    const result = compileIntermediateResult(`<slot name="main" title></slot>`);
    expect(result.code).toContain(`${LSC.GET_TYPE_DELAY_MARKING}("main", { title: true });`);
});

test("Slot marking separates multiple dynamic attributes", () => {
    const result = compileIntermediateResult(`
        <lang-js>
            let a = 1
            let b = 2
        </lang-js>
        <slot name="main" !a={a} !b={b}></slot>
    `);
    expect(result.code).toContain(`${LSC.GET_TYPE_DELAY_MARKING}("main", { a: a, b: b });`);
});

test("Component argument member keys and braces map to the component tag name", () => {
    const source = formatSourceCode(`
        <lang-js>
            import Comp from "./Comp.qk"
        </lang-js>

        <Comp />
    `);
    const result = compileIntermediate(source);
    const nameIndex = source.indexOf("<Comp") + 1;
    const nameEndIndex = nameIndex + "Comp".length;
    const componentCallIndex = result.code.indexOf("confirmComponent");
    for (const key of ["props", "refs", "slots"]) {
        const keyIndex = result.code.indexOf(key, componentCallIndex);
        expect(result.indexMap.itos[keyIndex]).toBe(nameIndex);
        expect(result.indexMap.itos[keyIndex + key.length]).toBe(nameEndIndex);

        const openBraceIndex = result.code.indexOf("{", keyIndex + key.length);
        expect(result.indexMap.itos[openBraceIndex]).toBe(nameIndex);
        expect(result.indexMap.itos[openBraceIndex + 1]).toBe(nameEndIndex);

        const closeBraceIndex = result.code.indexOf("}", openBraceIndex);
        expect(result.indexMap.itos[closeBraceIndex]).toBe(nameIndex);
        expect(result.indexMap.itos[closeBraceIndex + 1]).toBe(nameEndIndex);
    }
    expect(result.code).toContain(`contexts: ${LSC.UTIL}.anyValue`);
});
