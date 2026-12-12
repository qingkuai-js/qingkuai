import type {
    Range,
    TemplateNode,
    ParsedExpression,
    TemplateAttribute,
    TemplateNodeContext,
} from "#type-declarations/compiler";
import type { ArbitraryFunc, GeneralFunc } from "#type-declarations/tools";

import {
    getStartTagNameLoc,
    getParsedExpression,
    getParsedEventInfo,
    getStartTagOpenLoc,
    getParsedDirective,
    getTemplateNodeContext,
    getPrevChainElementContext,
    doesNodeHasValidTextContentPart,
} from "../../../util/compiler/template";
import { CodeEditor } from "../editor";
import { eliminate } from "../eliminate";
import { LSC, SPREAD_TAG } from "../../constants";
import { IntermediateCodeWriter } from "../writer";
import { AttributeValueEnclosure } from "../../enums";
import { stringify } from "../../../util/shared/aliases";
import { isInlineEventHandler } from "../../ts-ast/assert";
import { traverseObject } from "../../../util/shared/sundry";
import { analyzeResult, inputDescriptor } from "../../state";
import { getRangeByLocation } from "../../../util/compiler/position";
import { kebab2Camel, toPropertyKey } from "../../../util/compiler/string";

export function generateIntermediateCode(nodes: TemplateNode[]) {
    let slotNamesType = "";
    traverseObject(analyzeResult.template.slots, name => {
        slotNamesType += stringify(name) + " | ";
    });
    slotNamesType = slotNamesType.slice(0, -3);

    if (slotNamesType) {
        slotNamesType = `Record<${slotNamesType}, boolean>`;
    }

    const LSU = LSC.UTIL;
    const isTS = inputDescriptor.script.isTS;
    const writer = new IntermediateCodeWriter();
    const embeddedScriptEditor = new CodeEditor(
        inputDescriptor.script.code,
        inputDescriptor.script.loc.start.index,
    );
    const defaultsCall = analyzeResult.script.defaultsCall;
    const exportBindings = analyzeResult.script.exportedBindings;
    const importDeclarations = analyzeResult.script.importDeclarations;
    const scriptTagOpenRange = inputDescriptor.script.startTagOpenRange;
    const exportSourceRange: Range | undefined = inputDescriptor.script.existing
        ? [scriptTagOpenRange[0] + 1, scriptTagOpenRange[1]]
        : undefined;

    const ANY_VALUE = `${LSU}.anyValue`;
    const SLOT_TYPE = `Readonly<${slotNamesType || `${LSU}.EmptyObject`}>`;
    const COMPONENT_TYPE = `${LSU}.QingkuaiComponent<typeof ${LSC.COMPONENT}>`;
    const INSTANCE_TYPE = `${LSU}.ComponentInstance<${LSU}.QingkuaiComponent<typeof ${LSC.COMPONENT}>>`;

    const needImportItems: string[] = [
        LSU,
        "raw",
        "alias",
        "derived",
        "derivedExp",
        "reactive",
        "shallow",
        "watchExp",
        "preWatchExp",
        "postWatchExp",
        "syncWatchExp",
        "watch",
        "preWatch",
        "postWatch",
        "syncWatch",
        "effect",
        "preEffect",
        "postEffect",
        "syncEffect",
        "defaults",
        "setContext",
        "setContextExp",
        "setContextGetter",
        "onAfterMount",
        "onBeforeUpdate",
        "onAfterUpdate",
        "onBeforeDestroy",
        "onAfterDestroy",
    ];
    eliminate(embeddedScriptEditor);
    writer.writeLine(
        `import { ${needImportItems.join(", ")} } from "qingkuai/language-service";\n`,
    );

    for (const decl of importDeclarations) {
        writer.writeScriptNode(decl).writeLine(";");
    }
    if (isTS) {
        writer.writeLine(`const slots:${SLOT_TYPE} = ${ANY_VALUE};`);
        writer.writeLine(`const instance: ${INSTANCE_TYPE} = ${ANY_VALUE};\n`);
    } else {
        writer.writeLine(`/** @type {${SLOT_TYPE} } */ const slots = 0;\n`);
        writer.writeLine(`/** @type {${INSTANCE_TYPE} } */ const instance = 0;\n`);
    }
    writer.writeLine(`${LSU}.assertDefaults(defaults, props, refs, contexts);`);
    writer.writeLine(`${LSU}.assertSetContext(setContext, contexts);`);
    writer.writeLine(`${LSU}.assertSetContextGetter(setContextGetter, contexts);`);
    writer.writeLine(`${LSU}.assertSetContextExp(setContextExp, contexts);`);

    if (defaultsCall?.arguments.length) {
        const arg = defaultsCall.arguments[0];
        const snippets: (string | { value: string; sourceRange: Range })[] = [
            `;\nconst ${LSC.DEFAULT_VALUES} = ${LSU}.extractFirstArg(${arg.getText()});`,
            `\n${LSU}.assertProps(props, ${LSC.DEFAULT_VALUES});`,
            `\n${LSU}.assertRefs(refs, ${LSC.DEFAULT_VALUES})`,
            `\n${LSU}.assertContexts(contexts, ${LSC.DEFAULT_VALUES})`,
        ];
        embeddedScriptEditor.insertMulti(defaultsCall.getEnd(), snippets);
    }
    writer.wrapLine().writeEditedScript(embeddedScriptEditor);
    writer.write(";", inputDescriptor.script.loc.end.index).wrapLine(2);

    //
    (function generate(nodes: TemplateNode[]) {
        for (const node of nodes) {
            const endInserts: GeneralFunc[] = [];
            const isComponent = !!node.componentTag;
            const isSpread = SPREAD_TAG === node.tag;
            const nodeContext = getTemplateNodeContext(node);
            const startTagOpenLoc = getStartTagOpenLoc(node);
            const componentInvalidExps: [string, Range][] = [];
            const slotNameRange = getRangeByLocation(
                nodeContext.attributesMap.name?.value.raw
                    ? nodeContext.attributesMap.name.loc
                    : startTagOpenLoc,
            );
            const startTagNameRange = getRangeByLocation(getStartTagNameLoc(node));
            const slotName = nodeContext.attributesMap.name?.value.raw ?? "default";
            const isSlot = "slot" === node.tag && !!analyzeResult.template.slots[slotName];

            const indentAndWriteStartEnclosure = (
                shouldWrapLine = true,
                closeWithSemicolon = true,
            ) => {
                if (shouldWrapLine) {
                    writer.wrapLine();
                }
                writer.write("{").indent(false);
                endInserts.push(() => writer.dedent().write(closeWithSemicolon ? "};" : "}"));
            };

            if (node.tag && node.parent?.componentTag && !nodeContext.attributesMap["#slot"]) {
                writer.wrapLine();
                writer.write("default", getRangeByLocation(startTagOpenLoc));
                writer.write(": () => ");
                endInserts.push(() => writer.write(","));
                indentAndWriteStartEnclosure(false, false);
            } else if (
                !node.tag &&
                node.parent?.componentTag &&
                doesNodeHasValidTextContentPart(node)
            ) {
                // 无标签的文本/插值子节点同样是默认插槽内容，需要包成函数
                writer.wrapLine();
                writer.write("default: () => ");
                endInserts.push(() => writer.write(","));
                indentAndWriteStartEnclosure(false, false);
            }

            for (const directive of nodeContext.sortedDirectives) {
                if (!directive.equalSign) {
                    continue;
                }

                const rawValue = directive.value.raw;
                const valueEnd = directive.value.loc.end.index;
                const valueRange = getRangeByLocation(directive.value.loc);
                const parsedExpression = getParsedExpression(directive);
                const expressionLen = parsedExpression?.source.length ?? 0;
                const directiveInfo = analyzeResult.template.parsedDirectives.get(directive);

                switch (directive.name.raw) {
                    case "#if":
                    case "#elif": {
                        writer.wrapLine().write(`if (`);
                        writer.write(rawValue, valueRange).write(") {}");
                        break;
                    }

                    case "#for": {
                        indentAndWriteStartEnclosure();

                        if (directiveInfo && !parsedExpression) {
                            writeInvalidExpression(
                                writer,
                                directiveInfo.base,
                                directiveInfo.baseStartSourceIndex,
                            );
                        }
                        if (generatePatterns(writer, directive)) {
                            writer.write(`${LSU}.getListPair(`);

                            if (parsedExpression) {
                                writer.write(parsedExpression.source, valueEnd - expressionLen);
                            }
                            writer.write(");");
                        }
                        break;
                    }

                    case "#then": {
                        const awaitDirective =
                            nodeContext.attributesMap["#await"] ??
                            getPrevChainElementContext(node)?.attributesMap["#await"];
                        const awaitDirectiveExp = getParsedExpression(awaitDirective);
                        if ((writer.wrapLine(), !awaitDirectiveExp)) {
                            writer.write(";(").indent(false);
                        } else {
                            writer.write(
                                awaitDirectiveExp.source,
                                awaitDirective.value.loc.start.index,
                            );
                            writer.write(".then((").indent(false);
                        }
                        generatePatterns(writer, directive);
                        writer.write(") => {");
                        endInserts.push(() => writer.dedent().write("});"));
                        break;
                    }

                    case "#catch": {
                        indentAndWriteStartEnclosure();

                        if (generatePatterns(writer, directive)) {
                            writer.write(ANY_VALUE).write(";");
                        } else {
                            writeInvalidExpression(writer, rawValue, valueRange);
                        }
                        break;
                    }

                    case "#html": {
                        if (!parsedExpression) {
                            writeInvalidExpression(writer, rawValue, valueRange);
                        } else {
                            writer.wrapLine().write(`${LSU}.validateHtmlBlockOptions(`);
                            writer.write(rawValue, valueRange).write(");");
                        }
                        break;
                    }

                    case "#target": {
                        if (!parsedExpression) {
                            writeInvalidExpression(writer, rawValue, valueRange);
                        } else {
                            writer.wrapLine().write(`${LSU}.validateTargetDirectiveValue(`);
                            writer.write(rawValue, valueRange).write(");");
                        }
                        break;
                    }

                    case "#slot": {
                        if (node.parent?.componentTag) {
                            writer.wrapLine();

                            if (parsedExpression) {
                                writeParsedExpression(writer, parsedExpression);
                            } else {
                                writer.write("default", getRangeByLocation(startTagOpenLoc));
                            }
                            writer.write(": (");
                            generatePatterns(writer, directive);
                            writer.write(") => ");
                            endInserts.push(() => writer.write(","));
                            indentAndWriteStartEnclosure(false, false);

                            if (directiveInfo && !parsedExpression) {
                                writeInvalidExpression(
                                    writer,
                                    directiveInfo.base,
                                    directiveInfo.baseStartSourceIndex,
                                );
                            }
                        } else if (parsedExpression) {
                            writer.wrapLine();
                            writeParsedExpression(writer, parsedExpression).write(";");
                        }
                        break;
                    }

                    default: {
                        if (!isComponent) {
                            writer.write(rawValue, valueRange).write(";");
                        } else {
                            componentInvalidExps.push([rawValue, valueRange]);
                        }
                        break;
                    }
                }
            }

            if (isComponent) {
                endInserts.push(() => {
                    writer.dedent().write("}", startTagNameRange).dedent().write("});");

                    for (const [str, range] of componentInvalidExps) {
                        writeInvalidExpression(writer, str, range);
                    }
                });
                writer.wrapLine();

                const referenceHandleAttr = nodeContext.attributesMap["&handle"];
                const referenceHandleExp = getParsedExpression(referenceHandleAttr);
                if (referenceHandleExp) {
                    writer.write(`${LSU}.validateHandleReceiver(${node.componentTag}, `);
                    writeParsedExpression(writer, referenceHandleExp).write(");").wrapLine();
                }
                if (node.rawTag !== node.tag || !getParsedExpression(node)) {
                    writer.write(ANY_VALUE);
                } else {
                    writer.write(`${LSU}.confirmComponent(`);
                    writer.write(node.componentTag, startTagNameRange).write(")");
                }
                if (node.typeArgument) {
                    const typeArgumentRange = getRangeByLocation(node.typeArgument.loc);
                    writer.write("<").write(node.typeArgument.raw, typeArgumentRange).write(">");
                }
                writer.write("(").write("{").indent();
                writer.write("props", startTagNameRange).write(": ");
                writer.write("{", startTagNameRange).indent(false);
            }

            // 标记插槽 outlet 的上下文属性，供类型检查器推断使用
            // Mark the context attributes of the slot outlet for type checker inference.
            if (isSlot) {
                writeSlotContextMarking(
                    slotName,
                    slotNameRange,
                    startTagNameRange,
                    writer,
                    nodeContext,
                );
            }

            if (isComponent) {
                for (const attribute of nodeContext.staticAttributes) {
                    const writeValue = attribute.equalSign
                        ? stringify(attribute.value.raw)
                        : "true";
                    const rawName = attribute.name.raw;
                    const camelName = kebab2Camel(rawName);
                    const property = toPropertyKey(camelName);
                    const nameRange = getRangeByLocation(attribute.name.loc);
                    const valueRange = getRangeByLocation(attribute.value.loc);
                    writer.wrapLine().write(property, nameRange);
                    writer.write(": ").write(writeValue, valueRange).write(",");
                }
            }

            for (const attribute of nodeContext.dynamicAttributes) {
                if (isSlot) {
                    continue;
                }

                const baseName = attribute.name.raw.slice(1);
                const camelName = kebab2Camel(baseName);
                const property = toPropertyKey(camelName);
                const rawValue = attribute.value.raw;
                const expression = getParsedExpression(attribute);
                const nameRange = getRangeByLocation(attribute.name.loc);
                const valueRange = getRangeByLocation(attribute.value.loc);
                const isValueValid = attribute.valueEnclosure === AttributeValueEnclosure.Curly;

                if (!attribute.equalSign) {
                    if (isComponent && !expression) {
                        continue;
                    }
                    if (property) {
                        writer.wrapLine().write(property, nameRange);
                        writer.write(isComponent ? "," : ";");
                    }
                    continue;
                }

                if (!isValueValid) {
                    if (isComponent) {
                        writer.wrapLine().write(property, nameRange).write(": ");
                        writer.write(stringify(rawValue), valueRange).write(",");
                    }
                    continue;
                }

                if (!expression && isComponent) {
                    componentInvalidExps.push([rawValue, valueRange]);
                    continue;
                }

                if (isComponent) {
                    writer.wrapLine();
                    writer.write(property, nameRange).write(": ");
                    writer.write(rawValue, valueRange).write(",");
                    continue;
                }

                writeOrphanExpression(writer, rawValue, valueRange);
            }

            for (const event of nodeContext.eventListeners) {
                const rawValue = event.value.raw;
                const eventInfo = getParsedEventInfo(event)!;
                const baseName = eventInfo.eventName.slice(1);
                const expression = getParsedExpression(event);
                const valueRange = getRangeByLocation(event.value.loc);
                const isValueValid = event.valueEnclosure === AttributeValueEnclosure.Curly;
                const property = toPropertyKey(kebab2Camel(baseName));
                const nameRange: Range = [
                    event.name.loc.start.index,
                    event.name.loc.start.index + eventInfo.eventName.length,
                ];
                const validatorCall = `${LSU}.validateEventHandler("${baseName}", `;

                if (isSpread || isSlot) {
                    writer.wrapLine();

                    if (!event.equalSign) {
                        writer.write(property).write(";");
                    } else if (isValueValid) {
                        writer.write(rawValue, valueRange).write(";");
                    }
                    continue;
                }

                if (!event.equalSign) {
                    if (isComponent && !expression) {
                        componentInvalidExps.push([property, nameRange]);
                        continue;
                    }
                    if (property) {
                        writer.wrapLine();

                        if (!isComponent) {
                            writer.write(validatorCall);
                        }
                        writer.write(property, nameRange);
                        writer.write(isComponent ? "," : ");");
                    }
                    continue;
                }

                if (!isValueValid) {
                    if (isComponent) {
                        writer.wrapLine().write(property, nameRange);
                        writer.write(": ").write(stringify(rawValue), valueRange).write(",");
                    }
                    continue;
                }

                if (!expression) {
                    if (isComponent) {
                        componentInvalidExps.push([rawValue, valueRange]);
                    } else {
                        writer.wrapLine().write(rawValue, valueRange).write(";");
                    }
                    continue;
                }

                if (!isComponent) {
                    writer.wrapLine().write(validatorCall);
                } else {
                    writer.wrapLine().write(property, nameRange).write(": ");
                }

                const isInline = isInlineEventHandler(expression.node);
                if (isInline) {
                    writer.write("$arg", nameRange).write(" => (");
                }
                writer.write(rawValue, valueRange);
                writer.write(`${isInline ? ")" : ""}${isComponent ? "," : ");"}`);
            }

            if (isComponent) {
                writer.dedent().write("}", startTagNameRange);
                writer.writeLine(",").write("refs", startTagNameRange);
                writer.write(": ").write("{", startTagNameRange).indent(false);
            }

            for (const attribute of nodeContext.referenceAttributes) {
                const rawName = attribute.name.raw;
                const rawValue = attribute.value.raw;
                const nameRange = getRangeByLocation(attribute.name.loc);
                const valueRange = getRangeByLocation(attribute.value.loc);
                const isValueValid = attribute.valueEnclosure === AttributeValueEnclosure.Curly;
                const property = toPropertyKey(kebab2Camel(rawName.slice(1)));
                const isAttributeValid =
                    analyzeResult.template.validReferenceAttributes.has(attribute);

                if (isComponent) {
                    if (!property || attribute.name.raw === "&handle") {
                        continue;
                    }

                    if (!attribute.equalSign) {
                        if (getParsedExpression(attribute)) {
                            writer.wrapLine().write(property, nameRange).write(",");
                        }
                        continue;
                    }

                    if (!isValueValid) {
                        writer.wrapLine().write(property, nameRange).write(": ");
                        writer.write(stringify(rawValue), valueRange).write(",");
                        continue;
                    }

                    if (!isAttributeValid) {
                        componentInvalidExps.push([rawValue, valueRange]);
                        continue;
                    }

                    writer.wrapLine().write(property, nameRange).write(": ");
                    writer.write(rawValue, valueRange).write(",");
                    continue;
                }

                if (!isAttributeValid) {
                    // SPREAD_TAG and slot tags will also enter
                    if (attribute.equalSign) {
                        writer.wrapLine().write(rawValue, valueRange).write(";");
                    } else if (property) {
                        writer.wrapLine().write(property, nameRange).write(";");
                    }
                    continue;
                }

                const writeValue = (vname?: string, vparm?: string, ending = "") => {
                    if ((writer.wrapLine(), vname)) {
                        writer.write(`${LSU}.validate${vname}(`);

                        if (vparm) {
                            writer.write(vparm + ", ");
                        }
                    }
                    if (!attribute.equalSign) {
                        writer.write(property, nameRange);
                    } else {
                        writer.write(rawValue, valueRange);
                    }
                    return writer.write(`${vname ? ")" : ""}${ending};`);
                };

                if ("textarea" === node.tag && rawName === "&value") {
                    writeValue("String");
                }

                if ("input" === node.tag) {
                    switch (rawName) {
                        case "&value": {
                            writeValue("String");
                            break;
                        }
                        case "&number": {
                            writeValue("Number");
                            break;
                        }
                        case "&checked": {
                            writeValue("Boolean");
                            break;
                        }
                        case "&group": {
                            writeValue("ReferenecGroup");
                            break;
                        }
                    }
                }

                if (rawName === "&handle") {
                    writeValue("HandleReceiver", stringify(node.tag));
                }

                if ("select" === node.tag && rawName === "&value") {
                    if (nodeContext.attributesMap["multiple"]) {
                        writeValue(getParsedExpression(attribute) ? "ReferenceGroup" : undefined);
                        continue;
                    }

                    // 待办：验证 option 元素的 value 属性是否可以被 select 元素的 &value 属性接受
                    // TODO: Verify whether the value attribute of the option element can be accepted by
                    // the &value attribute of the select element.
                    //
                    // walkOptionChildren(node, optionElement => {
                    //     const optionElementContext = getTemplateNodeContext(optionElement)
                    //     const staticValue = optionElementContext.attributesMap["value"]
                    //     const dyncmicValue = optionElementContext.attributesMap["!value"]
                    // })
                }

                writeValue(undefined, undefined, ` = ${ANY_VALUE}`);
            }

            for (const part of node.content) {
                if (part.isInterpolated) {
                    writer.wrapLine().write(part.value, part.loc.start.index).write(";");
                }
            }

            if (isComponent) {
                writer.dedent().write("}", startTagNameRange).writeLine(",");
                writer.write("contexts", startTagNameRange).write(": ").write(ANY_VALUE);
                writer.writeLine(",").write("slots", startTagNameRange);
                writer.write(": ").write("{", startTagNameRange).indent(false);
            }

            generate(node.children);
            forEachRight(endInserts, fn => fn());
        }
    })(nodes);

    // 生成组件函数和导出语句；返回对象同时是组件导出的语义来源和导出绑定的校验点
    // Generate component function and export statement; the returned object is both the
    // semantic source of the component export and the validation point of the export binding.
    writer.write(`\n\nconst ${LSC.COMPONENT} = (meta) => {`);

    if (exportBindings.length) {
        writer.indent().write(`return {`).indent(false);

        for (const item of exportBindings) {
            writer.wrapLine();

            if (item.local === item.exported) {
                writer.write(item.local, item.localRange);
            } else {
                writer.write(toPropertyKey(item.exported), item.exportedRange).write(": ");
                writer.write(item.local, item.localRange);
            }
            writer.write(",");
        }
        writer.dedent().write("}").dedent();
    }
    writer.write("}").wrapLine(2);

    if (isTS) {
        writer.write(`const ${LSC.COMPONENT_DEFAULT}: ${COMPONENT_TYPE} = ${ANY_VALUE};\n`);
        writer.write(`export `).write("default", exportSourceRange);
        return writer.write(` ${LSC.COMPONENT_DEFAULT};`);
    }
    writer.write(`/** @type { ${COMPONENT_TYPE} } */\nconst ${LSC.COMPONENT_DEFAULT} = 0;\n`);
    writer.write(`export `).write("default", exportSourceRange);
    return writer.write(` ${LSC.COMPONENT_DEFAULT};`);
}

function forEachRight(arr: any[], cb: ArbitraryFunc) {
    for (let i = arr.length - 1; i >= 0; i--) {
        cb(arr[i], i, arr);
    }
}

// 插槽 outlet 的上下文属性统一写入一个对象字面量，属性名与值都保留源位置映射
// Write the context attributes of a slot outlet as one object literal,
// keeping source mappings for both the property names and values.
function writeSlotContextMarking(
    slotName: string,
    slotNameRange: Range,
    tagNameRange: Range,
    writer: IntermediateCodeWriter,
    nodeContext: TemplateNodeContext,
) {
    let hasItem = false;
    const quotedName = stringify(slotName);
    writer.wrapLine();
    writer.gtdii.push(writer.length);
    writer.write(`${LSC.GET_TYPE_DELAY_MARKING}("`);
    writer.write(quotedName.slice(1, -1), slotNameRange);
    writer.write('", ').write("{", tagNameRange[0]);

    for (const attribute of nodeContext.staticAttributes) {
        if ("name" === attribute.name.raw) {
            continue;
        }

        const prefix = hasItem ? ", " : " ";
        const keyRange = getRangeByLocation(attribute.name.loc);
        const key = toPropertyKey(kebab2Camel(attribute.name.raw));
        const valueRange = getRangeByLocation(attribute.value.loc);
        const value = attribute.equalSign ? attribute.value.raw : true;
        hasItem = true;
        writer.write(prefix).write(key, keyRange);
        writer.write(": ").write(stringify(value), valueRange);
    }

    for (const attribute of nodeContext.dynamicAttributes) {
        const value = attribute.value.raw;
        const prefix = hasItem ? ", " : " ";
        const expression = getParsedExpression(attribute);
        const keyRange = getRangeByLocation(attribute.name.loc);
        const valueRange = getRangeByLocation(attribute.value.loc);
        const key = toPropertyKey(kebab2Camel(attribute.name.raw.slice(1)));
        if (!attribute.equalSign) {
            if (!expression) {
                continue;
            }
        } else if (attribute.valueEnclosure !== AttributeValueEnclosure.Curly) {
            continue;
        }
        hasItem = true;
        writer.write(prefix).write(key, keyRange).write(": ");
        writer.write(attribute.equalSign ? value : key, valueRange);
    }
    if (hasItem) {
        writer.write(" ");
    }
    return writer.write("}", tagNameRange[1] - 1).write(");");
}

function writeOrphanExpression(
    writer: IntermediateCodeWriter,
    expression: string,
    sourceIndexOrRange: number | Range,
) {
    writer.wrapLine().write("void(");

    // @ts-expect-error: match the overload
    return writer.write(expression, sourceIndexOrRange).write(");");
}

function writeInvalidExpression(
    writer: IntermediateCodeWriter,
    str: string,
    sourceIndexOrRange: number | Range,
) {
    // @ts-expect-error: match the overload
    return writer.wrapLine().write(str, sourceIndexOrRange).write(";");
}

function generatePatterns(writer: IntermediateCodeWriter, directive: TemplateAttribute) {
    const directiveName = directive.name.raw;
    const isForDirective = directiveName === "#for";
    const isCatchDirective = directiveName === "#catch";
    const patterns = getParsedDirective(directive)?.patterns;
    if (!patterns?.some(pattern => pattern)) {
        if (isForDirective || isCatchDirective) {
            writer.wrapLine();
        }
        return false;
    }
    if (isForDirective || isCatchDirective) {
        writer.wrapLine().write("const " + (isForDirective ? "[" : ""));
    }
    for (let i = 0; i < patterns.length; i++) {
        if (patterns[i].node) {
            writer.write(
                inputDescriptor.source.slice(...patterns[i].sourceRange),
                patterns[i].sourceRange[0],
            );
        }
        if (i < patterns.length - 1) {
            writer.write(", ");
        }
    }
    if (isForDirective || isCatchDirective) {
        writer.write(isCatchDirective ? " = " : "] = ");
    }
    return true;
}

function writeParsedExpression(writer: IntermediateCodeWriter, parsedExpression: ParsedExpression) {
    return writer.write(parsedExpression.source, parsedExpression.startSourceIndex);
}
