import { test, expect } from "vitest";

import { InlayHintKind } from "../../../src/compiler/enums";
import { formatSourceCode } from "../../../src/util/shared/sundry";
import { compile, compileIntermediate } from "../../../src/compiler/compile";

test("Compiler keeps a user provided hash id", () => {
    const result = compile(`<div></div>`, { hashId: "custom-hash" });
    expect(result.hashId).toBe("custom-hash");
});

test("Compiler works without explicit options", () => {
    expect(compile(`<div></div>`).messages).toEqual([]);
    expect(compileIntermediate(`<div></div>`).messages).toEqual([]);
});

test("Debug compile respects explicitly disabled output options", () => {
    const result = compile(
        formatSourceCode(`
            <div><!-- comment --></div>
        `),
        {
            debug: true,
            sourcemap: false,
            interpretiveComments: false,
            preserveHtmlComments: false,
        },
    );
    expect(result.code).not.toContain("<!-- comment -->");
    expect(result.code).not.toContain("/* ROOT");
});

test("Intermediate inlays distinguish class and enum declarations", () => {
    const result = compileIntermediate(
        formatSourceCode(`
            <lang-ts>
                class Klass {}
                enum Enum {}
                function fn() {}
                const value = 1
            </lang-ts>
        `),
    );
    expect(result.identifierStatusInfo.Klass.inlays.map(inlay => inlay.kind)).toEqual([
        InlayHintKind.Class,
    ]);
    expect(result.identifierStatusInfo.Enum.inlays.map(inlay => inlay.kind)).toEqual([
        InlayHintKind.Enum,
    ]);
    expect(result.identifierStatusInfo.fn.inlays.map(inlay => inlay.kind)).toEqual([
        InlayHintKind.Function,
    ]);
    expect(result.identifierStatusInfo.value.inlays.map(inlay => inlay.kind)).toEqual([
        InlayHintKind.Variable,
    ]);
});
