import { test, expect } from "vitest";
import type { TemplateNode } from "../../../../../src/types/compiler";

import { formatSourceCode } from "../../../../../src/util/shared/sundry";
import { compileIntermediate } from "../../../../../src/compiler/compile";
import { parseScript } from "../../../../../src/compiler/parser/script";

function compileSource(source: string) {
    const result = compileIntermediate(formatSourceCode(source));
    expect(() => parseScript(result.code)).not.toThrow();
    return result;
}

// 压缩空白，避免断言依赖生成代码的缩进
function normalize(code: string) {
    return code.replace(/\s+/g, " ");
}

test("Interpolation-only default slot content is wrapped in a default function", () => {
    const result = compileSource(`
        <lang-js>import Comp from "./Comp.qk"; let options = ["a"]</lang-js>
        <Comp #for={option of options}>{option}</Comp>
    `);
    const code = normalize(result.code);
    expect(code).toContain("slots: { default: () => { option; }");
    expect(code).not.toContain("slots: { option;");
});

test("Static text-only default slot is still declared", () => {
    const result = compileSource(`
        <lang-js>import Comp from "./Comp.qk"</lang-js>
        <Comp>hello</Comp>
    `);
    expect(normalize(result.code)).toContain("slots: { default: () => {");
});

test("Text and interpolation parts share a single default slot function", () => {
    const result = compileSource(`
        <lang-js>import Comp from "./Comp.qk"; let n = 1</lang-js>
        <Comp>count: {n}</Comp>
    `);
    const code = normalize(result.code);
    expect(code).toContain("slots: { default: () => { n; }");
    expect(code).not.toContain("slots: { n;");
});

test("Whitespace-only component children do not declare a default slot", () => {
    const result = compileSource(`
        <lang-js>import Comp from "./Comp.qk"</lang-js>
        <Comp>

        </Comp>
    `);
    expect(normalize(result.code)).not.toContain("default: () =>");
});

test("Tagged child default slot is unchanged", () => {
    const result = compileSource(`
        <lang-js>import Comp from "./Comp.qk"; let n = 1</lang-js>
        <Comp><span>{n}</span></Comp>
    `);
    expect(normalize(result.code)).toContain("slots: { default: () => { n; }");
});

test("Named slots are not affected", () => {
    const result = compileSource(`
        <lang-js>import Comp from "./Comp.qk"; let n = 1</lang-js>
        <Comp><span #slot={"x"}>{n}</span></Comp>
    `);
    const code = normalize(result.code);
    expect(code).toContain('slots: { "x": () => { n; }');
    expect(code).not.toContain("default: () =>");
});

test("Text-only default slot is wrapped inside conditional blocks", () => {
    const result = compileSource(`
        <lang-js>import Comp from "./Comp.qk"; let ok = true; let n = 1</lang-js>
        <div #if={ok}><Comp>{n}</Comp></div>
    `);
    expect(normalize(result.code)).toContain("slots: { default: () => { n; }");
});

test("Same-named slots in exclusive branches emit one context object each", () => {
    const result = compileSource(`
        <lang-js>let ok = true; let a = 1; let b = 2</lang-js>
        <slot #if={ok} !value={a}></slot>
        <slot #else !value={b}></slot>
    `);
    const code = normalize(result.code);
    expect(code.match(/getTypeDelayMarking\("default", \{/g)?.length).toBe(2);
    expect(code).toContain('getTypeDelayMarking("default", { value: a })');
    expect(code).toContain('getTypeDelayMarking("default", { value: b })');
    expect(result.slotNames).toEqual(["default"]);
    expect(result.getTypeDelayInterIndexes.length).toBe(2);
});

test("Single slot with context emits one context object", () => {
    const result = compileSource(`
        <lang-js>let n = 1</lang-js>
        <slot !value={n} title="x"></slot>
    `);
    const code = normalize(result.code);
    expect(code).toContain('getTypeDelayMarking("default", { title: "x", value: n })');
    expect(result.getTypeDelayInterIndexes.length).toBe(1);
});

test("Slots without context still register their outlet names", () => {
    const result = compileSource(`
        <lang-js>let ok = true</lang-js>
        <slot #if={ok}></slot>
        <slot #else></slot>
    `);
    const code = normalize(result.code);
    expect(code.match(/getTypeDelayMarking\("default", \{\}\)/g)?.length).toBe(2);
    expect(result.slotNames).toEqual(["default"]);
    expect(result.getTypeDelayInterIndexes.length).toBe(2);
});

test("Named slot without context registers its outlet name", () => {
    const result = compileSource(`
        <slot name="footer"></slot>
    `);
    const code = normalize(result.code);
    expect(code).toContain('getTypeDelayMarking("footer", {})');
    expect(result.getTypeDelayInterIndexes.length).toBe(1);
});

test("Slot registry keeps every same-named slot node", () => {
    const result = compileSource(`
        <lang-js>let ok = true; let a = 1</lang-js>
        <slot #if={ok} !value={a}></slot>
        <slot #else></slot>
    `);
    expect(result.getSlotTemplateNodes("default").length).toBe(2);
    expect(result.getSlotTemplateNodes("unknown")).toEqual([]);
    expect(result.getSlotTemplateNodes("default")[0].tag).toBe("slot");
});

test("Slot directive name is resolved from static string literals", () => {
    const getDirectiveName = (value: string) => {
        const result = compileSource(`
            <lang-js>
                import Comp from "./Comp.qk"
                let name = "x"
            </lang-js>
            <Comp>
                <div #slot={${value}}></div>
            </Comp>
        `);
        const findSlotNode = (nodes: TemplateNode[]): TemplateNode | undefined => {
            for (const node of nodes) {
                if (result.getTemplateNodeContext(node).attributesMap["#slot"]) {
                    return node;
                }
                const found = findSlotNode(node.children);
                if (found) {
                    return found;
                }
            }
        };
        return result.getSlotDirectiveName(findSlotNode(result.templateNodes)!);
    };

    expect(getDirectiveName(`"main"`)).toBe("main");
    expect(getDirectiveName(`'main'`)).toBe("main");
    expect(getDirectiveName("`main`")).toBe("main");
    expect(getDirectiveName(`ctx from "main"`)).toBe("main");
    expect(getDirectiveName(`name`)).toBeUndefined();
    expect(getDirectiveName("`a${name}`")).toBeUndefined();
    expect(getDirectiveName(`"a" + "b"`)).toBeUndefined();
});

test("Slot directive name is undefined for nodes without a #slot directive", () => {
    const result = compileSource(`
        <Comp>
            <div></div>
        </Comp>
    `);
    expect(result.getSlotDirectiveName(result.templateNodes[0])).toBeUndefined();
});

test("Slot directive name stays available after later compilations", () => {
    const result = compileSource(`
        <Comp>
            <div #slot={"main"}></div>
        </Comp>
    `);
    const findSlotNode = (nodes: TemplateNode[]): TemplateNode | undefined => {
        for (const node of nodes) {
            if (result.getTemplateNodeContext(node).attributesMap["#slot"]) {
                return node;
            }

            const found = findSlotNode(node.children);
            if (found) {
                return found;
            }
        }
    };
    const node = findSlotNode(result.templateNodes)!;
    expect(result.getSlotDirectiveName(node)).toBe("main");

    compileSource(`<div></div>`);
    expect(result.getSlotDirectiveName(node)).toBe("main");
});

test("Parsed directive snapshot stays available after later compilations", () => {
    const result = compileSource(`
        <Comp>
            <div #slot={ctx from "main"}></div>
        </Comp>
    `);

    const findSlotNode = (nodes: TemplateNode[]): TemplateNode | undefined => {
        for (const node of nodes) {
            if (result.getTemplateNodeContext(node).attributesMap["#slot"]) {
                return node;
            }

            const found = findSlotNode(node.children);
            if (found) {
                return found;
            }
        }
    };

    const slotNode = findSlotNode(result.templateNodes)!;
    const attribute = result.getTemplateNodeContext(slotNode).attributesMap["#slot"];
    const parsed = result.getParsedDirective(attribute)!;
    expect(parsed.base).toBe(`"main"`);
    expect(parsed.keywordIndex).toBeGreaterThan(-1);
    expect(parsed.patterns.length).toBe(1);

    const second = compileSource(`<div></div>`);
    const messageCount = second.messages.length;
    const later = result.getParsedDirective(attribute)!;
    expect(later).toBe(parsed);
    expect(later.base).toBe(`"main"`);
    expect(later.patterns.length).toBe(1);
    expect(result.getSlotDirectiveName(slotNode)).toBe("main");
    expect(second.messages.length).toBe(messageCount);
});

test("Parsed directive snapshot exposes patterns for #for directives", () => {
    const result = compileSource(`
        <div #for={item of list} #key={item}>{item}</div>
    `);

    const findForNode = (nodes: TemplateNode[]): TemplateNode | undefined => {
        for (const node of nodes) {
            if (result.getTemplateNodeContext(node).attributesMap["#for"]) {
                return node;
            }

            const found = findForNode(node.children);
            if (found) {
                return found;
            }
        }
    };

    const attribute = result.getTemplateNodeContext(findForNode(result.templateNodes)!)
        .attributesMap["#for"];
    const parsed = result.getParsedDirective(attribute)!;
    expect(parsed.base).toBe("list");
    expect(parsed.patterns.length).toBe(1);
});
