import { describe, test } from "vitest";
import { analyzeTemplateAndMatchMessages } from "./_match";
import { formatSourceCode } from "../../../../src/util/shared/sundry";

describe("#html", () => {
    test("Without child", () => {
        analyzeTemplateAndMatchMessages(`<div #html></div>`, [
            {
                type: "error",
                range: [0, 17],
                value: `A tag with the "#html" directive must have exactly one text node as its child.`,
            },
        ]);
    });

    test("Static child", () => {
        analyzeTemplateAndMatchMessages(`<div #html={_}>...</div>`);

        analyzeTemplateAndMatchMessages(
            formatSourceCode(`
                <div #html>
                    <p></p>
                    <span></span>
                </div>
            `),
            [
                {
                    type: "error",
                    range: [0, 48],
                    value: `A tag with the "#html" directive must have exactly one text node as its child.`,
                },
            ],
        );
    });

    test("Invalid placement", () => {
        analyzeTemplateAndMatchMessages(`<slot #html></slot>`, [
            {
                type: "error",
                range: [6, 11],
                value: `The "#html" directive cannot be used on <slot> tags.`,
            },
        ]);

        analyzeTemplateAndMatchMessages(`<Comp #html></Comp>`, [
            {
                type: "error",
                range: [6, 11],
                value: `The "#html" directive cannot be used on components.`,
            },
        ]);
    });

    test("Unnecessary directive", () => {
        analyzeTemplateAndMatchMessages(`<div #html>...</div>`, [
            {
                type: "warning",
                range: [5, 10],
                value: `The "#html" directive without a value has no effect because the element content is entirely static.`,
            },
        ]);
    });
});

describe("#slot", () => {
    test("Invalid placement", () => {
        analyzeTemplateAndMatchMessages(`<div #slot={ item from "xxx" }></div>`, [
            {
                type: "error",
                range: [5, 10],
                value: `The "#slot" directive can only be used on direct child elements of a component node.`,
            },
        ]);
    });

    test(`Keyword inside pattern`, () => {
        analyzeTemplateAndMatchMessages(`
            <Comp>
                <div #slot={ from from "xxx" }></div>
            </Comp>
        `);
        analyzeTemplateAndMatchMessages(`
            <Comp>
                <div #slot={ [from] from "xxx" }></div>
            </Comp>
        `);
        analyzeTemplateAndMatchMessages(`
            <Comp>
                <div #slot={ { from } from "xxx" }></div>
            </Comp>
        `);
        analyzeTemplateAndMatchMessages(`
            <Comp>
                <div #slot={ { a: from } from "xxx" }></div>
            </Comp>
        `);
        analyzeTemplateAndMatchMessages(`
            <Comp>
                <div #slot={ { from: { from } } from "xxx" }></div>
            </Comp>
        `);
    });

    test("Without pattern", () => {
        analyzeTemplateAndMatchMessages(`
            <Comp>
                <div #slot={"from"}></div>
            </Comp>
        `);
        analyzeTemplateAndMatchMessages(`
            <Comp>
                <div #slot={"default"}></div>
            </Comp>
        `);

        analyzeTemplateAndMatchMessages(
            formatSourceCode(`
                <Comp>
                    <div #slot={a}></div>
                </Comp>
            `),
            [
                {
                    type: "error",
                    range: [23, 24],
                    value: `Expected a string literal.`,
                },
            ],
        );
    });

    test(`Expression is missing after keyword`, () => {
        analyzeTemplateAndMatchMessages(
            formatSourceCode(`
                <Comp>
                    <div #slot={ item from   }></div>
                </Comp>
            `),
            [
                {
                    type: "error",
                    range: [34, 34],
                    value: `Expected a string literal.`,
                },
            ],
        );
    });

    test("More than one binding pattern was provided", () => {
        analyzeTemplateAndMatchMessages(
            formatSourceCode(`
                <Comp>
                    <div #slot={ ,[] from "xxx" }></div>
                </Comp>
            `),
            [
                {
                    type: "error",
                    range: [24, 27],
                    value: `The "#slot" directive accepts at most 1 context pattern, but got 2.`,
                },
                {
                    type: "error",
                    range: [25, 27],
                    value: `The context pattern is empty and does not declare any binding identifiers.`,
                },
            ],
        );

        analyzeTemplateAndMatchMessages(
            formatSourceCode(`
                <Comp>
                    <div #slot={ a, b from "xxx" }></div>
                </Comp>
            `),
            [
                {
                    type: "error",
                    range: [24, 28],
                    value: `The "#slot" directive accepts at most 1 context pattern, but got 2.`,
                },
            ],
        );
    });

    test("Invalid slot name: non-static string", () => {
        analyzeTemplateAndMatchMessages(
            formatSourceCode(`
                <Comp>
                    <div #slot={_}></div>
                </Comp>
            `),
            [
                {
                    type: "error",
                    range: [23, 24],
                    value: `Expected a string literal.`,
                },
            ],
        );

        analyzeTemplateAndMatchMessages(
            formatSourceCode(`
                <Comp>
                    <div #slot={ item from someVar }></div>
                    <div #slot={ item from \`dynamic\${x}\` }></div>
                </Comp>
            `),
            [
                {
                    type: "error",
                    range: [34, 41],
                    value: `The "#slot" directive requires a string literal slot name after "from" keyword.`,
                },
                {
                    type: "error",
                    range: [78, 91],
                    value: `The "#slot" directive requires a string literal slot name after "from" keyword.`,
                },
            ],
        );
    });

    test("No context identifiers were declared by the binding pattern", () => {
        analyzeTemplateAndMatchMessages(
            formatSourceCode(`
                <Comp>
                    <div #slot={ {} from "xxx" }></div>
                </Comp>
            `),
            [
                {
                    type: "error",
                    range: [24, 26],
                    value: `The context pattern is empty and does not declare any binding identifiers.`,
                },
            ],
        );

        analyzeTemplateAndMatchMessages(
            formatSourceCode(`
                <Comp>
                    <div #slot={ [] from "xxx" }></div>
                </Comp>
            `),
            [
                {
                    type: "error",
                    range: [24, 26],
                    value: `The context pattern is empty and does not declare any binding identifiers.`,
                },
            ],
        );

        analyzeTemplateAndMatchMessages(
            formatSourceCode(`
                <Comp>
                    <div #slot={ { a: [{}] } from "xxx" }></div>
                </Comp>
            `),
            [
                {
                    type: "error",
                    range: [24, 35],
                    value: `The context pattern is empty and does not declare any binding identifiers.`,
                },
            ],
        );

        analyzeTemplateAndMatchMessages(
            formatSourceCode(`
                <Comp>
                    <div #slot={ { a: [{}, ,] } from "xxx" }></div>
                </Comp>
            `),
            [
                {
                    type: "error",
                    range: [24, 38],
                    value: `The context pattern is empty and does not declare any binding identifiers.`,
                },
            ],
        );

        analyzeTemplateAndMatchMessages(`<Comp><div #slot={ , from "xxx" }></div></Comp>`, [
            {
                type: "error",
                range: [19, 20],
                value: `The context pattern is empty and does not declare any binding identifiers.`,
            },
        ]);
    });

    test("Duplicate context identifiers are rejected", () => {
        analyzeTemplateAndMatchMessages(`<Comp><div #slot={{ a, a } from "xxx" }></div></Comp>`, [
            {
                type: "error",
                range: [23, 24],
                value: `The context identifier "a" is declared more than once in the "#slot" directive.`,
            },
        ]);
    });
});

describe("#scope", () => {
    test("Invalid placement on non-component", () => {
        analyzeTemplateAndMatchMessages(`<div #scope></div>`, [
            {
                type: "error",
                range: [5, 11],
                value: `The "#scope" directive can only be used on components.`,
            },
        ]);
    });

    test("Invalid placement inside actual parent element", () => {
        analyzeTemplateAndMatchMessages(`<div><Comp #scope></Comp></div>`, [
            {
                type: "warning",
                range: [11, 17],
                value: `The "#scope" directive is unnecessary here because this component already has an actual ancestor element.`,
            },
        ]);
    });

    test("Valid input", () => {
        analyzeTemplateAndMatchMessages(
            formatSourceCode(`
                <Comp #scope></Comp>
                <lang-css>
                    div {}
                </lang-css>
            `),
        );
    });

    test("Only global styles", () => {
        analyzeTemplateAndMatchMessages(
            formatSourceCode(`
                <Comp #scope></Comp>
                <lang-css global>
                    div {}
                </lang-css>
            `),
            [
                {
                    type: "warning",
                    range: [6, 12],
                    value: `The "#scope" directive has no effect because the current component has no scoped styles.`,
                },
            ],
        );
    });

    test("Global styles with scoped styles", () => {
        analyzeTemplateAndMatchMessages(
            formatSourceCode(`
                <Comp #scope></Comp>
                <lang-css global>
                    div {}
                </lang-css>
                <lang-css>
                    span {}
                </lang-css>
            `),
        );
    });

    test("Redundant value", () => {
        analyzeTemplateAndMatchMessages(`<Comp #scope={1}></Comp>`, [
            {
                type: "warning",
                range: [6, 16],
                value: `The "#scope" directive does not need a value, and the redundant directive value will be ignored.`,
            },
            {
                type: "warning",
                range: [6, 16],
                value: `The "#scope" directive has no effect because the current component has no scoped styles.`,
            },
        ]);
    });
});

describe(`#for`, () => {
    test(`Keyword inside pattern or base`, () => {
        analyzeTemplateAndMatchMessages(`<div #for={ of of arr }></div>`);
        analyzeTemplateAndMatchMessages(`<div #for={ { of } of arr }></div>`);
        analyzeTemplateAndMatchMessages(`<div #for={ { a: of } of arr }></div>`);
        analyzeTemplateAndMatchMessages(`<div #for={ item of arr.of }></div>`);
        analyzeTemplateAndMatchMessages(`<div #for={ item of of(arr) }></div>`);
        analyzeTemplateAndMatchMessages(`<div #for={ item of "of" }></div>`);
        analyzeTemplateAndMatchMessages(`<div #for={ item of \`of\` }></div>`);
        analyzeTemplateAndMatchMessages(`<div #for={ item of { of: 1 } }></div>`);
        analyzeTemplateAndMatchMessages(`<div #for={ of of arr.of }></div>`);
        analyzeTemplateAndMatchMessages(`<div #for={ { of } of of(of) }></div>`);
        analyzeTemplateAndMatchMessages(`<div #for={ { a: of } of { of: 1 } }></div>`);
        analyzeTemplateAndMatchMessages(`<div #for={ { of: { of } } of \`of\` }></div>`);
    });

    test("Expression is missing after keyword", () => {
        analyzeTemplateAndMatchMessages(`<div #for={ item of   }></div>`, [
            {
                type: "error",
                range: [20, 20],
                value: `Expected an expression.`,
            },
        ]);
    });

    test("More than 2 binding patterns were provided", () => {
        analyzeTemplateAndMatchMessages(`<div #for={ a, b, c of arr }></div>`, [
            {
                type: "error",
                range: [12, 19],
                value: `The "#for" directive accepts at most 2 context patterns, but got 3.`,
            },
        ]);
    });

    test("No context identifiers were declared by the binding patterns", () => {
        analyzeTemplateAndMatchMessages(`<div #for={ {} of arr }></div>`, [
            {
                type: "error",
                range: [12, 14],
                value: `The context pattern is empty and does not declare any binding identifiers.`,
            },
        ]);

        analyzeTemplateAndMatchMessages(`<div #for={ [] of arr }></div>`, [
            {
                type: "error",
                range: [12, 14],
                value: `The context pattern is empty and does not declare any binding identifiers.`,
            },
        ]);

        analyzeTemplateAndMatchMessages(`<div #for={ [,] of arr }></div>`, [
            {
                type: "error",
                range: [12, 15],
                value: `The context pattern is empty and does not declare any binding identifiers.`,
            },
        ]);

        analyzeTemplateAndMatchMessages(`<div #for={ { a: {} } of arr }></div>`, [
            {
                type: "error",
                range: [12, 21],
                value: `The context pattern is empty and does not declare any binding identifiers.`,
            },
        ]);

        analyzeTemplateAndMatchMessages(`<div #for={ ,{ a: [] } of arr }></div>`, [
            {
                type: "error",
                range: [13, 22],
                value: `The context pattern is empty and does not declare any binding identifiers.`,
            },
        ]);

        analyzeTemplateAndMatchMessages(`<div #for={ a, { b: { c: [] } } of arr }></div>`, [
            {
                type: "error",
                range: [15, 31],
                value: `The context pattern is empty and does not declare any binding identifiers.`,
            },
        ]);
    });

    test("Omitted-only binding patterns are rejected", () => {
        analyzeTemplateAndMatchMessages(`<div #for={ , of arr }></div>`, [
            {
                type: "error",
                range: [12, 13],
                value: `The context pattern is empty and does not declare any binding identifiers.`,
            },
        ]);

        analyzeTemplateAndMatchMessages(`<div #for={ , , of arr }></div>`, [
            {
                type: "error",
                range: [12, 15],
                value: `The context pattern is empty and does not declare any binding identifiers.`,
            },
        ]);

        analyzeTemplateAndMatchMessages(`<div #for={ , index of arr }></div>`, []);
    });

    test("Duplicate context identifiers are rejected", () => {
        analyzeTemplateAndMatchMessages(`<div #for={ a, a of arr }></div>`, [
            {
                type: "error",
                range: [15, 16],
                value: `The context identifier "a" is declared more than once in the "#for" directive.`,
            },
        ]);

        analyzeTemplateAndMatchMessages(`<div #for={{ a, a } of arr }></div>`, [
            {
                type: "error",
                range: [16, 17],
                value: `The context identifier "a" is declared more than once in the "#for" directive.`,
            },
        ]);

        analyzeTemplateAndMatchMessages(`<div #for={{ a }, { a } of arr }></div>`, [
            {
                type: "error",
                range: [20, 21],
                value: `The context identifier "a" is declared more than once in the "#for" directive.`,
            },
        ]);

        analyzeTemplateAndMatchMessages(`<div #for={ a, b of arr }></div>`, []);
    });

    test("Identifiers with the reserved prefix are rejected", () => {
        analyzeTemplateAndMatchMessages(`<div #for={__qk__item of arr}></div>`, [
            {
                type: "error",
                range: [11, 21],
                value: `Identifiers starting with "__qk__" are reserved for internal use.`,
            },
        ]);

        analyzeTemplateAndMatchMessages(`<div #for={{ __qk__item } of arr}></div>`, [
            {
                type: "error",
                range: [13, 23],
                value: `Identifiers starting with "__qk__" are reserved for internal use.`,
            },
        ]);
    });

    test(`Invalid expression at the first non-whitespace character after keyword`, () => {
        analyzeTemplateAndMatchMessages(`<div #for={ item of    ? }></div>`, [
            {
                type: "error",
                range: [23, 24],
                value: `Invalid expression.`,
            },
        ]);
    });
});

describe("#then", () => {
    test("Missing preceding directive", () => {
        analyzeTemplateAndMatchMessages(`<div #then={_}></div>`, [
            {
                type: "error",
                range: [5, 10],
                value: `The "#then" directive requires one of the following preceding directives: "#await".`,
            },
        ]);

        analyzeTemplateAndMatchMessages(
            formatSourceCode(`
                <Comp>
                    <div #slot={"a"} #await={_}></div>
                    <div #slot={"b"} #then></div>
                </Comp>
            `),
            [
                {
                    type: "error",
                    range: [67, 72],
                    value: `The "#then" directive cannot be used here because it is shadowed by the higher-priority "#slot" directive on the same element.`,
                },
            ],
        );

        analyzeTemplateAndMatchMessages(
            formatSourceCode(`
                <Comp>
                    <div #await={_}></div>
                    <div #slot={"b"} #then></div>
                </Comp>
            `),
            [
                {
                    type: "error",
                    range: [55, 60],
                    value: `The "#then" directive cannot be used here because it is shadowed by the higher-priority "#slot" directive on the same element.`,
                },
            ],
        );

        analyzeTemplateAndMatchMessages(
            formatSourceCode(`
                <div #await={_}></div>
                <div #then={_}></div>
            `),
        );
        analyzeTemplateAndMatchMessages(
            formatSourceCode(`
                <Comp>
                    <div></div>
                    <div #slot={"b"} #await={_} #then></div>
                </Comp>
            `),
            [],
        );
        analyzeTemplateAndMatchMessages(`<div #await={_} #then={_}></div>`);
    });

    test("Invalid binding pattern", () => {
        analyzeTemplateAndMatchMessages(`<div #await={_} #then={call()}></div>`, [
            {
                type: "error",
                range: [23, 29],
                value: `Invalid context pattern.`,
            },
        ]);

        analyzeTemplateAndMatchMessages(`<div #await={_} #then={context=undefined}></div>`, [
            {
                type: "error",
                range: [23, 40],
                value: `Invalid context pattern.`,
            },
        ]);

        analyzeTemplateAndMatchMessages(`<div #await={_} #then={[],{}}></div>`, [
            {
                type: "error",
                range: [23, 28],
                value: `The "#then" directive accepts at most 1 context pattern, but got 2.`,
            },
            {
                type: "error",
                range: [23, 25],
                value: `The context pattern is empty and does not declare any binding identifiers.`,
            },
            {
                type: "error",
                range: [26, 28],
                value: `The context pattern is empty and does not declare any binding identifiers.`,
            },
        ]);
    });

    test("No context identifiers were declared by the binding pattern", () => {
        analyzeTemplateAndMatchMessages(`<div #await={_} #then={{ a: [] }}></div>`, [
            {
                type: "error",
                range: [23, 32],
                value: `The context pattern is empty and does not declare any binding identifiers.`,
            },
        ]);

        analyzeTemplateAndMatchMessages(`<div #await={_} #then={ , }></div>`, [
            {
                type: "error",
                range: [24, 25],
                value: `The context pattern is empty and does not declare any binding identifiers.`,
            },
        ]);
    });

    test("Duplicate context identifiers are rejected", () => {
        analyzeTemplateAndMatchMessages(`<div #await={_} #then={{ a, a }}></div>`, [
            {
                type: "error",
                range: [28, 29],
                value: `The context identifier "a" is declared more than once in the "#then" directive.`,
            },
        ]);
    });

    test(`A promise block can only use the "#then" directive once`, () => {
        analyzeTemplateAndMatchMessages(
            formatSourceCode(`
                <dit #await={_} #then></dit>
                <div #then></div>
            `),
            [
                {
                    type: "error",
                    range: [34, 39],
                    value: `The "#then" directive can only appear once in a promise block.`,
                },
                {
                    type: "error",
                    range: [16, 21],
                    value: `The "#then" directive can only appear once in a promise block.`,
                },
            ],
        );
    });

    test("After an in-place catch", () => {
        analyzeTemplateAndMatchMessages(`<div #await={_} #catch></div><div #then={_}></div>`, [
            {
                type: "error",
                range: [34, 39],
                value: `The "#then" directive requires one of the following preceding directives: "#await".`,
            },
        ]);
    });

    test("After a non-anchor element", () => {
        analyzeTemplateAndMatchMessages(`<div #await={_}></div><div></div><div #then={_}></div>`, [
            {
                type: "error",
                range: [38, 43],
                value: `The "#then" directive requires one of the following preceding directives: "#await".`,
            },
        ]);
    });

    test("Previous element's highest-priority directive is not a chain directive", () => {
        analyzeTemplateAndMatchMessages(
            formatSourceCode(`
                <div #slot={"a"} #await={_}></div>
                <div #then={_}></div>
            `),
            [
                {
                    type: "error",
                    range: [5, 10],
                    value: `The "#slot" directive can only be used on direct child elements of a component node.`,
                },
                {
                    type: "error",
                    range: [40, 45],
                    value: `The "#then" directive requires one of the following preceding directives: "#await".`,
                },
            ],
        );

        analyzeTemplateAndMatchMessages(
            formatSourceCode(`
                <Comp>
                    <div #slot={"a"} #await={_}></div>
                    <div #then={_}></div>
                </Comp>
            `),
            [
                {
                    type: "error",
                    range: [55, 60],
                    value: `The "#then" directive cannot be used here because it is shadowed by the implicit "#slot" directive on the same element.`,
                },
            ],
        );
    });

    test("Shadowed by the implicit slot of a component child", () => {
        analyzeTemplateAndMatchMessages(`<Comp><div #then></div></Comp>`, [
            {
                type: "error",
                range: [11, 16],
                value: `The "#then" directive cannot be used here because it is shadowed by the implicit "#slot" directive on the same element.`,
            },
        ]);

        analyzeTemplateAndMatchMessages(`<Comp><div #await={_} #then></div></Comp>`);
    });
});

describe("#catch", () => {
    test("Missing preceding directive", () => {
        analyzeTemplateAndMatchMessages(`<span #catch={_}></span>`, [
            {
                type: "error",
                range: [6, 12],
                value: `The "#catch" directive requires one of the following preceding directives: "#await", "#then".`,
            },
        ]);

        analyzeTemplateAndMatchMessages(
            formatSourceCode(`
                <Comp>
                    <p #slot={"a"} #await={_}></p>
                    <p #slot={"b"} #catch></p>
                </Comp>
            `),
            [
                {
                    type: "error",
                    range: [61, 67],
                    value: `The "#catch" directive cannot be used here because it is shadowed by the higher-priority "#slot" directive on the same element.`,
                },
            ],
        );

        analyzeTemplateAndMatchMessages(
            formatSourceCode(`
                <Comp>
                    <p #await={_}></p>
                    <p #slot={"b"} #catch></p>
                </Comp>
            `),
            [
                {
                    type: "error",
                    range: [49, 55],
                    value: `The "#catch" directive cannot be used here because it is shadowed by the higher-priority "#slot" directive on the same element.`,
                },
            ],
        );

        analyzeTemplateAndMatchMessages(
            formatSourceCode(`
                <p #await={_}></p>
                <p #then={_}></p>
            `),
        );
        analyzeTemplateAndMatchMessages(
            formatSourceCode(`
                <Comp>
                    <div></div>
                    <div #slot={"b"} #await={_} #catch></div>
                </Comp>
            `),
            [],
        );
        analyzeTemplateAndMatchMessages(`<p #await={_} #then={_}></p>`);
    });

    test("Invalid binding pattern", () => {
        analyzeTemplateAndMatchMessages(`<div #await={_} #catch={a + b}></div>`, [
            {
                type: "error",
                range: [24, 29],
                value: `Invalid context pattern.`,
            },
        ]);
        analyzeTemplateAndMatchMessages(`<div #await={_} #catch={a ? b : c}></div>`, [
            {
                type: "error",
                range: [24, 33],
                value: `Invalid context pattern.`,
            },
        ]);
        analyzeTemplateAndMatchMessages(`<div #await={_} #catch={[], {}}></div>`, [
            {
                type: "error",
                range: [24, 30],
                value: `The "#catch" directive accepts at most 1 context pattern, but got 2.`,
            },
            {
                type: "error",
                range: [24, 26],
                value: `The context pattern is empty and does not declare any binding identifiers.`,
            },
            {
                type: "error",
                range: [28, 30],
                value: `The context pattern is empty and does not declare any binding identifiers.`,
            },
        ]);
    });

    test("No context identifiers were declared by the binding pattern", () => {
        analyzeTemplateAndMatchMessages(`<div #await={_} #catch={[,{ a: [] },]}></div>`, [
            {
                type: "error",
                range: [24, 37],
                value: `The context pattern is empty and does not declare any binding identifiers.`,
            },
        ]);

        analyzeTemplateAndMatchMessages(`<div #await={_} #catch={ , }></div>`, [
            {
                type: "error",
                range: [25, 26],
                value: `The context pattern is empty and does not declare any binding identifiers.`,
            },
        ]);
    });

    test("Duplicate context identifiers are rejected", () => {
        analyzeTemplateAndMatchMessages(`<div #await={_} #catch={{ a, a }}></div>`, [
            {
                type: "error",
                range: [29, 30],
                value: `The context identifier "a" is declared more than once in the "#catch" directive.`,
            },
        ]);
    });

    test(`A promise block can only use the "#catch" directive once`, () => {
        analyzeTemplateAndMatchMessages(
            formatSourceCode(`
                <dit #await={_} #catch></dit>
                <div #catch></div>
            `),
            [
                {
                    type: "error",
                    range: [35, 41],
                    value: `The "#catch" directive can only appear once in a promise block.`,
                },
                {
                    type: "error",
                    range: [16, 22],
                    value: `The "#catch" directive can only appear once in a promise block.`,
                },
            ],
        );
    });

    test("After a non-anchor element", () => {
        analyzeTemplateAndMatchMessages(`<div #await={_}></div><div></div><div #catch></div>`, [
            {
                type: "error",
                range: [38, 44],
                value: `The "#catch" directive requires one of the following preceding directives: "#await", "#then".`,
            },
        ]);
    });

    test("Shadowed by the implicit slot of a component child", () => {
        analyzeTemplateAndMatchMessages(`<Comp><div #catch></div></Comp>`, [
            {
                type: "error",
                range: [11, 17],
                value: `The "#catch" directive cannot be used here because it is shadowed by the implicit "#slot" directive on the same element.`,
            },
        ]);

        analyzeTemplateAndMatchMessages(`<Comp><div #await={_} #catch></div></Comp>`);
    });
});

describe("#else", () => {
    test("Redundant value", () => {
        analyzeTemplateAndMatchMessages(
            formatSourceCode(`
            <div #if={_}></div>
            <div #else = {_}></div>
        `),
            [
                {
                    type: "warning",
                    range: [25, 36],
                    value: `The "#else" directive does not need a value, and the redundant directive value will be ignored.`,
                },
            ],
        );
    });

    test("Missing preceding directive", () => {
        analyzeTemplateAndMatchMessages(`<div #else></div>`, [
            {
                type: "error",
                range: [5, 10],
                value: `The "#else" directive requires a preceding sibling element with one of the following directives: "#if", "#elif".`,
            },
        ]);

        analyzeTemplateAndMatchMessages(
            formatSourceCode(`
                <Comp>
                    <div #slot={"a"} #if={_}></div>
                    <div #slot={"b"} #else></div>
                </Comp>
            `),
            [
                {
                    type: "error",
                    range: [64, 69],
                    value: `The "#else" directive cannot be used here because it is shadowed by the higher-priority "#slot" directive on the same element.`,
                },
            ],
        );

        analyzeTemplateAndMatchMessages(
            formatSourceCode(`
                <Comp>
                    <div #if={_}></div>
                    <div #slot={"b"} #else></div>
                </Comp>
            `),
            [
                {
                    type: "error",
                    range: [52, 57],
                    value: `The "#else" directive cannot be used here because it is shadowed by the higher-priority "#slot" directive on the same element.`,
                },
            ],
        );

        analyzeTemplateAndMatchMessages(`<div #await={_} #if={_}></div><div #else></div>`, [
            {
                type: "error",
                range: [35, 40],
                value: `The "#else" directive requires a preceding sibling element with one of the following directives: "#if", "#elif". Note that the preceding element's "#if" directive is not its highest-priority directive ("#await" takes precedence); a chain can only continue from the highest-priority directive.`,
            },
        ]);

        analyzeTemplateAndMatchMessages(
            formatSourceCode(`
                <div #slot={"a"} #if={_}></div>
                <div #else></div>
            `),
            [
                {
                    type: "error",
                    range: [5, 10],
                    value: `The "#slot" directive can only be used on direct child elements of a component node.`,
                },
                {
                    type: "error",
                    range: [37, 42],
                    value: `The "#else" directive requires a preceding sibling element with one of the following directives: "#if", "#elif".`,
                },
            ],
        );

        analyzeTemplateAndMatchMessages(
            formatSourceCode(`
                <Comp>
                    <div #slot={"a"} #if={_}></div>
                    <div #else></div>
                </Comp>
            `),
            [
                {
                    type: "error",
                    range: [52, 57],
                    value: `The "#else" directive cannot be used here because it is shadowed by the implicit "#slot" directive on the same element.`,
                },
            ],
        );
    });
});

test("#key: used without #for directive", () => {
    analyzeTemplateAndMatchMessages(`<div #for={0} #key={_}></div>`);

    analyzeTemplateAndMatchMessages(`<div #key={_}></div>`, [
        {
            type: "error",
            range: [5, 9],
            value: `The "#key" directive is only allowed on a tag with the "#for" directive.`,
        },
    ]);
});

test("#elif: missing preceding directive", () => {
    analyzeTemplateAndMatchMessages(`<div #elif={_}></div>`, [
        {
            type: "error",
            range: [5, 10],
            value: `The "#elif" directive requires a preceding sibling element with one of the following directives: "#if", "#elif".`,
        },
    ]);

    analyzeTemplateAndMatchMessages(
        formatSourceCode(`
            <Comp>
                <div #slot={"a"} #if={_}></div>
                <div #slot={"b"} #elif={_}></div>
            </Comp>
        `),
        [
            {
                type: "error",
                range: [64, 69],
                value: `The "#elif" directive cannot be used here because it is shadowed by the higher-priority "#slot" directive on the same element.`,
            },
        ],
    );

    analyzeTemplateAndMatchMessages(
        formatSourceCode(`
            <Comp>
                <div #if={_}></div>
                <div #slot={"b"} #elif={_}></div>
            </Comp>
        `),
        [
            {
                type: "error",
                range: [52, 57],
                value: `The "#elif" directive cannot be used here because it is shadowed by the higher-priority "#slot" directive on the same element.`,
            },
        ],
    );
});

describe("Comments between chain branches", () => {
    test("#if/#else chain continues across a comment", () => {
        analyzeTemplateAndMatchMessages(
            formatSourceCode(`
                <div #if={_}></div>
                <!-- comment -->
                <div #else></div>
            `),
        );
    });

    test("#await/#then chain continues across a comment", () => {
        analyzeTemplateAndMatchMessages(
            formatSourceCode(`
                <div #await={_}></div>
                <!-- comment -->
                <div #then={_}></div>
            `),
        );
    });
});

describe("Non-blank text between chain branches", () => {
    test("#then after non-blank text reports missing preceding directive", () => {
        analyzeTemplateAndMatchMessages(
            formatSourceCode(`
                <div #await={_}></div>
                plain text
                <div #then={_}></div>
            `),
            [
                {
                    type: "error",
                    range: [39, 44],
                    value: `The "#then" directive requires one of the following preceding directives: "#await".`,
                },
            ],
        );
    });
});

test("#then with invalid context pattern element reports invalid pattern", () => {
    analyzeTemplateAndMatchMessages(
        formatSourceCode(`
            <div #await={_}></div>
            <div #then={[a, 1]}></div>
        `),
        [
            {
                type: "error",
                range: [35, 41],
                value: `Invalid context pattern.`,
            },
        ],
    );
});

test("#target: invalid placement", () => {
    analyzeTemplateAndMatchMessages(`<div #target={_}></div>`);
    analyzeTemplateAndMatchMessages(`<Comp #target={"body"} />`);

    analyzeTemplateAndMatchMessages(
        formatSourceCode(`
            <Comp>
                <div #target={_}></div>
            </Comp>
        `),
        [
            {
                type: "error",
                range: [16, 23],
                value: `The "#target" directive cannot be used on direct component children because they are slot content, which would make the mount target ambiguous. Use it on the <slot> element instead.`,
            },
        ],
    );
});

test("Missing directive value", () => {
    analyzeTemplateAndMatchMessages(`<div #if #for #await #key #target></div>`, [
        {
            type: "error",
            range: [14, 20],
            value: `Directive "#await" requires a value.`,
        },
        {
            type: "error",
            range: [5, 8],
            value: `Directive "#if" requires a value.`,
        },
        {
            type: "error",
            range: [26, 33],
            value: `Directive "#target" requires a value.`,
        },
        {
            type: "error",
            range: [9, 13],
            value: `Directive "#for" requires a value.`,
        },
        {
            type: "error",
            range: [21, 25],
            value: `Directive "#key" requires a value.`,
        },
    ]);

    analyzeTemplateAndMatchMessages(
        formatSourceCode(`
            <p #if></p>
            <p #elif></p>
            <p #else></p>
        `),
        [
            {
                type: "error",
                range: [3, 6],
                value: `Directive "#if" requires a value.`,
            },
            {
                type: "error",
                range: [15, 20],
                value: `Directive "#elif" requires a value.`,
            },
        ],
    );

    analyzeTemplateAndMatchMessages(
        formatSourceCode(`
            <Comp>
                <div #slot></div>
            </Comp>
        `),
        [
            {
                type: "error",
                range: [16, 21],
                value: `Directive "#slot" requires a value.`,
            },
        ],
    );

    analyzeTemplateAndMatchMessages("<div #html>{_}</div>");
    analyzeTemplateAndMatchMessages(`<div #await={_} #then></div>`);
    analyzeTemplateAndMatchMessages(`<div #await={_} #catch></div>`);
});

test("Unrecognized directives", () => {
    analyzeTemplateAndMatchMessages(`<div #custom={_}></div>`, [
        {
            type: "error",
            range: [5, 12],
            value: `An attribute name beginning with "#" is treated as a directive, but "#custom" is not a recognized directive.`,
        },
    ]);
});

test("Conflicting directives", () => {
    analyzeTemplateAndMatchMessages(`<div #await={_} #then #catch></div>`, [
        {
            type: "error",
            range: [22, 28],
            value: `Conflicting directives: "#catch" and "#then" cannot be used together.`,
        },
        {
            type: "error",
            range: [16, 21],
            value: `Conflicting directives: "#catch" and "#then" cannot be used together.`,
        },
    ]);

    analyzeTemplateAndMatchMessages(`<div #await={_} #catch #then={res}></div>`, [
        {
            type: "error",
            range: [16, 22],
            value: `Conflicting directives: "#catch" and "#then" cannot be used together.`,
        },
        {
            type: "error",
            range: [23, 28],
            value: `Conflicting directives: "#catch" and "#then" cannot be used together.`,
        },
    ]);

    analyzeTemplateAndMatchMessages(`<div #if={_} #elif={_} #else></div>`, [
        {
            type: "error",
            range: [13, 18],
            value: `Conflicting directives: "#elif" and "#if" cannot be used together.`,
        },
        {
            type: "error",
            range: [5, 8],
            value: `Conflicting directives: "#elif" and "#if" cannot be used together.`,
        },
        {
            type: "error",
            range: [13, 18],
            value: `The "#elif" directive requires a preceding sibling element with one of the following directives: "#if", "#elif".`,
        },
        {
            type: "error",
            range: [23, 28],
            value: `Conflicting directives: "#else" and "#if" cannot be used together.`,
        },
        {
            type: "error",
            range: [5, 8],
            value: `Conflicting directives: "#else" and "#if" cannot be used together.`,
        },
        {
            type: "error",
            range: [23, 28],
            value: `The "#else" directive requires a preceding sibling element with one of the following directives: "#if", "#elif".`,
        },
    ]);

    analyzeTemplateAndMatchMessages(
        formatSourceCode(`
            <div #if={_}></div>
            <div #await={_} #else></div>
        `),
        [
            {
                type: "error",
                range: [36, 41],
                value: `The "#else" directive cannot be used here because it is shadowed by the higher-priority "#await" directive on the same element.`,
            },
        ],
    );

    analyzeTemplateAndMatchMessages(
        formatSourceCode(`
            <div #if={_}></div>
            <div #await={_} #elif={_}></div>
        `),
        [
            {
                type: "error",
                range: [36, 41],
                value: `The "#elif" directive cannot be used here because it is shadowed by the higher-priority "#await" directive on the same element.`,
            },
        ],
    );
});
