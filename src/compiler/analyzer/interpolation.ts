import type TS from "typescript";

import type {
    Range,
    ASTLocation,
    TemplateNode,
    ContextReference,
    ParsedExpression,
    TopLevelReferences,
    TemplateNodeContext,
    TopLevelIdentifierInfo,
} from "#type-declarations/compiler";

import ts from "../ts-api";

import {
    PositionFlag,
    ReactivityMode,
    NodeContextFlag,
    IdentifierStatus,
    AnalyzeExpressionType,
} from "../enums";
import {
    isRawCallExpression,
    isNodeContextFlagSet,
    isIdentifierAssignmentTarget,
} from "../ts-ast/assert";
import {
    InvalidExpression,
    ExpectedExpression,
    InvalidComponentTag,
    RawReadRequiresArgument,
    TopLevelAwaitNotSupported,
    RawReadRequiresCallForm,
    ContextIdentifierAssignment,
    RawReadRequiresSingleArgument,
    UsedForbiddenIdentifierFormat,
    InvalidShorthandAttributeName,
    InvalidIntrinsicMethodPlacement,
} from "../message/error";
import {
    getLocByIndex,
    markPositionFlag,
    getNonWhitespaceLocByIndex,
} from "../../util/compiler/position";
import {
    getParsedDirective,
    getParsedExpression,
    getTemplateNodeContext,
} from "../../util/compiler/template";
import {
    markNeedSourcemap,
    getStriptTypeOperationsNode,
    getStriptTypeOperationsParent,
} from "../ts-ast/sundry";
import { PRESERVED_IDPREFIX } from "../constants";
import { parseExpression } from "../parser/script";
import { newCleanObj } from "../../util/shared/sundry";
import { kebab2Camel } from "../../util/compiler/string";
import { isShadowedIdentifier } from "../ts-ast/context";
import { RedundantNestedRawCall } from "../message/warn";
import { getAttributeBaseName } from "../../util/compiler/sundry";
import { walkTsNode, walkTsNodeWithContext } from "../ts-ast/walk";
import { analyzeResult, inputDescriptor, messages } from "../state";
import { collectReusedStringReference } from "../optimizer/compress";
import { endSemicolonRE, intrinsicMethodsRE, intrinsicVariableRE } from "../regular";

// 分析插值表达式：此方法会将成功解析的语法树节点缓存进 parsedExpressions
// Analyze interpolations: this method caches successfully parsed AST nodes into `parsedExpressions`.
export function analyzeInterpolation(
    templateNode: TemplateNode,
    parsingInfoKey: any,
    source: string,
    startSourceIndex: number,
) {
    if (!source.trim()) {
        return ExpectedExpression(getLocByIndex(startSourceIndex));
    }

    const expression = parseExpression(source, startSourceIndex);
    if (!expression) {
        InvalidExpression(
            getNonWhitespaceLocByIndex(startSourceIndex, startSourceIndex + source.length),
            endSemicolonRE.test(source)
                ? "Expression with ending semicolon will be treated as statement, which is not allowed in interpolation."
                : "",
        );
        return null;
    }

    const attrRawName = parsingInfoKey?.name?.raw;
    const reactiveContextReferences: ContextReference[] = [];
    const nodeContext = getTemplateNodeContext(templateNode);
    const topLevelReferences: TopLevelReferences = newCleanObj();
    const isReferenceAttr = attrRawName?.startsWith("&") && nodeContext.attributesMap[attrRawName];

    const parsedExpression: ParsedExpression = {
        source,
        reactive: false,
        node: expression,
        startSourceIndex,
        topLevelReferences,
        rawCallExpressions: [],
        reusedStringReferences: [],
        contextReferences: reactiveContextReferences,
    };
    analyzeResult.template.parsedExpressions.set(parsingInfoKey, parsedExpression);

    // 判断标识符是否位于某个 raw 调用的参数子树内（此时其读取不计为模板访问）
    // Determine whether the identifier lies inside the argument subtree of a raw call
    // (its read does not count as a template access).
    const isInRawArgument = (node: TS.Node) => {
        return parsedExpression.rawCallExpressions.some(call => {
            if (call.arguments.length !== 1 || ts.isSpreadElement(call.arguments[0])) {
                return false;
            }

            const arg = call.arguments[0];
            const range: Range = [node.getStart(), node.getEnd()];
            return range[0] >= arg.getStart() && range[1] <= arg.getEnd();
        });
    };

    walkTsNodeWithContext(expression, node => {
        markNeedSourcemap(node, startSourceIndex);
        collectReusedStringReference(node, parsedExpression.reusedStringReferences);

        if (ts.isAwaitExpression(node) && !isNodeContextFlagSet(NodeContextFlag.InFunction, node)) {
            TopLevelAwaitNotSupported(
                getLocByIndex(node.getStart() + startSourceIndex, node.getEnd() + startSourceIndex),
            );
            return;
        }

        // 属性访问、调用表达式未被 raw 包裹时，插值块具有响应性
        // The interpolation block is reactive when property access or call expressions are not wrapped by `raw`.
        if (
            ts.isElementAccessExpression(node) ||
            ts.isPropertyAccessExpression(node) ||
            (ts.isCallExpression(node) && !isRawCallExpression(node))
        ) {
            parsedExpression.reactive ||= !isInRawArgument(node);
        }

        // 通过模板中对顶级作用域标识符不同的使用方式确定其响应式状态
        // Determine the reactive status of top-level scope identifiers
        // based on their different usage patterns in the template.
        if (ts.isIdentifier(node)) {
            const idName = node.text;
            const untracked = isInRawArgument(node);
            const nodeRange: Range = [node.getStart(), node.getEnd()];
            const contextDirective = nodeContext.contextIdentifiers[idName];
            const sourceRange = nodeRange.map(n => n + startSourceIndex) as Range;
            const topLevelIdentifier = analyzeResult.script.topLevelIdentifiers[idName];
            const isBindingReference = isNodeContextFlagSet(NodeContextFlag.BindingReference, node);
            analyzeResult.script.fullIdentifiers.add(idName);

            if (idName.startsWith(PRESERVED_IDPREFIX)) {
                return UsedForbiddenIdentifierFormat(getLocByIndex(...sourceRange));
            }

            // 被嵌套作用域遮蔽的引用：跳过 intrinsic 检测、顶层引用记录与响应性推断
            // References shadowed by a nested scope: skip intrinsic detection,
            // top-level reference recording and reactivity inference.
            if (isBindingReference && isShadowedIdentifier(node, idName)) {
                return;
            }

            // 指令上下文标识符不能被修改
            // Directive context identifiers cannot be modified.
            if (contextDirective && isBindingReference) {
                if (isIdentifierAssignmentTarget(node)) {
                    ContextIdentifierAssignment(getLocByIndex(...sourceRange), idName);
                }
                markPositionFlag(PositionFlag.ContextIdentifier, ...sourceRange);
            }

            if (
                !contextDirective &&
                !topLevelIdentifier &&
                isBindingReference &&
                intrinsicMethodsRE.test(idName)
            ) {
                if (idName === "raw") {
                    const parent = getStriptTypeOperationsParent(node);
                    if (
                        parent &&
                        ts.isCallExpression(parent) &&
                        getStriptTypeOperationsNode(parent.expression) === node
                    ) {
                        recordNonReactiveRawCall(parsedExpression, parent);
                    } else {
                        RawReadRequiresCallForm(getLocByIndex(...sourceRange));
                    }
                } else {
                    InvalidIntrinsicMethodPlacement(getLocByIndex(...sourceRange), idName);
                }
            }
            if (isBindingReference && !contextDirective) {
                if (intrinsicVariableRE.test(idName)) {
                    analyzeResult.script.usedIntrinsics.add(idName);
                }
                if (topLevelIdentifier) {
                    if (untracked) {
                        if (topLevelIdentifier.status === IdentifierStatus.Derived) {
                            markUntrackedDerivedSources(topLevelIdentifier);
                        }
                        topLevelIdentifier.untrackedAccess = true;
                    } else {
                        const status = topLevelIdentifier.status;
                        if (
                            // prettier-ignore
                            status === IdentifierStatus.Pending ||
                            (
                                status === IdentifierStatus.Literal &&
                                (isReferenceAttr || isIdentifierAssignmentTarget(node))
                            )
                        ) {
                            for (const exp of topLevelIdentifier.usedExpressions) {
                                exp.reactive = true;
                            }
                            topLevelIdentifier.status =
                                inputDescriptor.options.reactivityMode === ReactivityMode.Shallow
                                    ? IdentifierStatus.Shallow
                                    : IdentifierStatus.Reactive;
                        }
                        if (status === IdentifierStatus.Derived) {
                            propagateDerivedSourceAccess(topLevelIdentifier, parsedExpression);
                        }
                        topLevelIdentifier.usedExpressions.add(parsedExpression);
                    }
                    (topLevelReferences[idName] ??= []).push({
                        untracked,
                        declared: true,
                        range: nodeRange,
                        shorthand: ts.isShorthandPropertyAssignment(node.parent),
                    });
                }
            }
            if (
                contextDirective &&
                isBindingReference &&
                shouldContextIdentifierBeTransformed(idName, parsingInfoKey, nodeContext)
            ) {
                const pattern = contextDirective.patterns.find(parsedPattern => {
                    return parsedPattern.declaredIdentifiers.has(idName);
                })!;
                reactiveContextReferences.push({
                    pattern,
                    range: nodeRange,
                    shorthand: ts.isShorthandPropertyAssignment(node.parent),
                });
            }

            // 以下三种情况可以判断该插值表达式具有响应性；raw 参数子树内的读取不计入
            // The following four cases determine that the interpolation is reactive,
            // except for reads inside the argument subtree of a `raw` call.
            if (untracked || parsedExpression.reactive) {
                return;
            }

            // 1. 访问 `props`、`refs` 或 `contexts`
            // 1. Accessing `props`, `refs`, or `contexts`.
            if (idName === "props" || idName === "refs" || idName === "contexts") {
                parsedExpression.reactive ||= true;
            }

            // 2. 访问推导或标记为响应式的顶部作用域标识符
            // 2. Accessing a top-level scope identifier whose status is one of the reactive types
            else if (
                topLevelIdentifier &&
                topLevelIdentifier.status !== IdentifierStatus.Raw &&
                topLevelIdentifier.status !== IdentifierStatus.Literal &&
                topLevelIdentifier.status !== IdentifierStatus.Pending
            ) {
                parsedExpression.reactive ||= true;
            }

            // 3. 访问指令上下文标识符，且该指令上下文标识符所在的指令具有响应式表达式
            // 3. Accessing a directive context identifier whose directive has reactive expressions.
            else if (
                contextDirective &&
                (contextDirective.context?.slot ||
                    getParsedExpression(contextDirective.src.directive)?.reactive)
            ) {
                parsedExpression.reactive ||= true;
            }
        }
    });

    // 指令上下文标识符不可用作引用属性的写入目标
    // Directive context identifiers cannot be used as write targets for reference attributes.
    if (isReferenceAttr) {
        const referenceNode = getStriptTypeOperationsNode(expression);
        if (referenceNode && ts.isIdentifier(referenceNode)) {
            const referenceName = referenceNode.text;
            if (nodeContext.contextIdentifiers[referenceName]) {
                ContextIdentifierAssignment(
                    getLocByIndex(
                        referenceNode.getStart() + startSourceIndex,
                        referenceNode.getEnd() + startSourceIndex,
                    ),
                    referenceName,
                );
            }
        }
    }

    return expression;
}

export function analyzeTemplateAsExpression(
    node: TemplateNode,
    name: string,
    parsingKey: any,
    loc: ASTLocation,
    type: AnalyzeExpressionType,
) {
    const baseName = getAttributeBaseName(name);
    const source = type === AnalyzeExpressionType.Attribute ? kebab2Camel(baseName) : baseName;
    const expression = analyzeInterpolation(
        node,
        parsingKey,
        source,
        loc.start.index + +(type === AnalyzeExpressionType.Attribute),
    );

    // 检查模式下无需再报 “无效表达式” 的错误，转而报下方的 “无效组件名称” 或 “无效属性名称” 错误
    // In check mode, there is no need to report the "Invalid Expression" error again,
    // but instead report the "Invalid Component Name" or "Invalid Shorthand Attribute Name" error below.
    if (!expression && inputDescriptor.options.checkMode) {
        messages.pop();
    }

    if (type === AnalyzeExpressionType.Attribute) {
        if (!expression || !ts.isIdentifier(expression)) {
            return InvalidShorthandAttributeName(loc, name);
        }
    } else if (
        !expression ||
        (!ts.isIdentifier(expression) && !ts.isPropertyAccessExpression(expression))
    ) {
        return InvalidComponentTag(loc, name);
    }

    const nameSub = baseName.length - source.length;
    if (nameSub > 0) {
        const parsedExpression = getParsedExpression(parsingKey)!;
        inputDescriptor.positions[loc.start.index + source.length + 1].flag &=
            ~PositionFlag.SourcemapEnd;
        markPositionFlag(PositionFlag.SourcemapEnd, loc.end.index);
        parsedExpression.source = " ".repeat(nameSub) + parsedExpression.source;
    }
}

// 将模板对衍生值的访问传播到源：pending 源提升为当前响应性模式，衍生源沿链递归，raw 读取的源标记为非响应式访问
// Propagate template accesses of derived values to their sources: pending sources are promoted,
// derived sources recurse down the chain, and raw-read sources are marked untracked.
function propagateDerivedSourceAccess(
    derivedInfo: TopLevelIdentifierInfo,
    parsedExpression: ParsedExpression,
) {
    if (derivedInfo.propagated) {
        return;
    }
    for (const sourceName of derivedInfo.sourceReads) {
        const sourceInfo = analyzeResult.script.topLevelIdentifiers[sourceName];
        if (!sourceInfo) {
            continue;
        }
        if (sourceInfo.status === IdentifierStatus.Pending) {
            sourceInfo.usedExpressions.add(parsedExpression);
            sourceInfo.status =
                inputDescriptor.options.reactivityMode === ReactivityMode.Shallow
                    ? IdentifierStatus.Shallow
                    : IdentifierStatus.Reactive;
        } else if (sourceInfo.status === IdentifierStatus.Derived) {
            propagateDerivedSourceAccess(sourceInfo, parsedExpression);
        }
    }
    for (const sourceName of derivedInfo.untrackedSourceReads) {
        const sourceInfo = analyzeResult.script.topLevelIdentifiers[sourceName];
        if (!sourceInfo) {
            continue;
        }
        if (sourceInfo.status === IdentifierStatus.Derived) {
            markUntrackedDerivedSources(sourceInfo);
        }
        sourceInfo.untrackedAccess = true;
    }
    derivedInfo.propagated = true;
}

// 为衍生值参数内读取的源标记非响应式访问，衍生源沿链递归
// Mark sources read within a derived argument as untracked, recursing down derived chains.
function markUntrackedDerivedSources(derivedInfo: TopLevelIdentifierInfo) {
    if (derivedInfo.untrackedAccess) {
        return;
    }
    for (const sourceName of [...derivedInfo.sourceReads, ...derivedInfo.untrackedSourceReads]) {
        const sourceInfo = analyzeResult.script.topLevelIdentifiers[sourceName];
        if (!sourceInfo) {
            continue;
        }
        if (sourceInfo.status === IdentifierStatus.Derived) {
            markUntrackedDerivedSources(sourceInfo);
        }
        sourceInfo.untrackedAccess = true;
    }
    derivedInfo.untrackedAccess = true;
}

// #key 指令中访问 #for 指令声明的标识符不需要转换
// Identifiers declared by the `#for` directive accessed in the `#key` directive do not need to be transformed.
function shouldContextIdentifierBeTransformed(
    identifierName: string,
    parsingInfoKey: any,
    nodeContext: TemplateNodeContext,
) {
    const keyDirective = nodeContext.attributesMap["#key"];
    if (!keyDirective || parsingInfoKey !== keyDirective) {
        return true;
    }

    const forDirective = nodeContext.attributesMap["#for"];
    const parsedForDirective = forDirective && getParsedDirective(forDirective);
    if (!parsedForDirective) {
        return true;
    }

    return !parsedForDirective.patterns.some(parsedPattern => {
        return parsedPattern.declaredIdentifiers.has(identifierName);
    });
}

// 记录模板插值中的 raw(expr) 非响应式读取调用，并校验调用形式与嵌套冗余；
// Record non-reactive reads `raw(expr)` in template interpolations,
// validating the call forms and nested redundancy.
function recordNonReactiveRawCall(parsedExpression: ParsedExpression, call: TS.CallExpression) {
    const args = call.arguments;
    const startSourceIndex = parsedExpression.startSourceIndex;
    const calleeLoc = getLocByIndex(
        startSourceIndex + call.expression.getStart(),
        startSourceIndex + call.expression.getEnd(),
    );
    if (args.length === 0) {
        RawReadRequiresArgument(calleeLoc);
        return;
    }
    if (args.length > 1 || ts.isSpreadElement(args[0])) {
        RawReadRequiresSingleArgument(calleeLoc);
        return;
    }

    // 扫描参数子树检查是否嵌套使用了 raw
    // Scan the argument subtree for nested raw calls.
    let nestedCallee: TS.Identifier | undefined;
    walkTsNode(args[0], node => {
        if (isRawCallExpression(node) && ts.isIdentifier(node.expression)) {
            nestedCallee = node.expression;
            return true;
        }
    });
    if (nestedCallee) {
        RedundantNestedRawCall(
            getLocByIndex(
                startSourceIndex + nestedCallee.getStart(),
                startSourceIndex + nestedCallee.getEnd(),
            ),
        );
    }
    parsedExpression.rawCallExpressions.push(call);
}
