import type TS from "typescript";

import type {
    InputOptions,
    AnalyzeResult,
    CompileMessage,
    InputDescriptor,
    GenerateIdentifier,
} from "#type-declarations/compiler";

import { isUndefined } from "../util/shared/assert";
import { newCleanObj } from "../util/shared/sundry";
import { objectAssign } from "../util/shared/aliases";
import { createHashId } from "../util/compiler/sundry";
import { newASTLocation } from "../util/compiler/position";
import { TestingMode, ReactivityMode, WhitespaceMode } from "./enums";

export let messages: CompileMessage[] = [];
export let analyzeResult = newAnalyzeResult();
export let inputDescriptor = newInputDescriptor({});
export let tsParsingDiagnostics: TS.Diagnostic[] = [];
export let generateIdentifiers = newGenerateIdentifier();

export function resetCompilerState(options: Partial<InputOptions>) {
    messages = [];
    tsParsingDiagnostics = [];
    analyzeResult = newAnalyzeResult();
    generateIdentifiers = newGenerateIdentifier();
    inputDescriptor = newInputDescriptor({ ...options });
}

// 临时开启检查模式，调用后清理本次产生的消息与 TS 诊断
// Temporarily enable check mode, and after the call,
// clean up the messages and TS diagnostics generated this time.
export function runWithIsolatedMessages<T>(run: () => T) {
    let error: unknown;
    let thrown = false;
    let result: T | undefined;

    const messageLength = messages.length;
    const diagnosticLength = tsParsingDiagnostics.length;
    const isCheckMode = inputDescriptor.options.checkMode;
    inputDescriptor.options.checkMode = true;

    try {
        result = run();
    } catch (cause) {
        [thrown, error] = [true, cause];
    } finally {
        inputDescriptor.options.checkMode = isCheckMode;
    }

    const collectedMessages = messages.splice(messageLength);
    const collectedDiagnostics = tsParsingDiagnostics.splice(diagnosticLength);
    if (thrown) {
        throw error;
    }
    return {
        result: result as T,
        messages: collectedMessages,
        parseDiagnostics: collectedDiagnostics,
    };
}

function newGenerateIdentifier(): GenerateIdentifier {
    return {
        meta: "",
        anchor: "",
        internal: "",
        getterArg: "",
        setterArg: "",
        component: "",
        compressStrings: "",
        suffix: newCleanObj(),
        prefix: newCleanObj(),
    };
}

function newAnalyzeResult(): AnalyzeResult {
    return {
        template: {
            delegateEvents: {
                passive: new Set(),
                nonPassive: new Set(),
            },
            slots: newCleanObj(),
            parsedEvents: new Map(),
            nodeContexts: new Map(),
            componentFragment: null,
            parsedDirectives: new Map(),
            parsedExpressions: new Map(),
            staticTextContents: new Map(),
            keyedSelectorInfos: new Map(),
            validReferenceAttributes: new Set(),
        },
        script: {
            rawReadCalls: [],
            watchExpCalls: [],
            exportedBindings: [],
            exportStatements: [],
            setContextExpCalls: [],
            importDeclarations: [],
            defaultsCall: undefined,
            usedIntrinsics: new Set(),
            eliminatedNodes: new Set(),
            fullIdentifiers: new Set(),
            reusedStringReferences: [],
            declaratorToIntrinsic: new Map(),
            topLevelReferences: newCleanObj(),
            declaratorToAliasInfos: new Map(),
            topLevelIdentifiers: newCleanObj(),
            qkDefaultImportIdentifiers: new Set(),
            preMutatedTopLevelIdentifiers: new Set(),
        },
        reusedStrings: newCleanObj(),
    };
}

// 生成一个新的输入源状态描述符
// Generate a new input source descriptor
function newInputDescriptor(options: Partial<InputOptions>) {
    const ret: InputDescriptor = {
        indent: "    ",
        source: "",
        styles: [],
        positions: [],
        script: {
            code: "",
            lineCount: 0,
            isTS: false,
            existing: false,
            loc: newASTLocation(),
            startTagOpenRange: [-1, -1],
        },
        options: {
            hashId: "",
            debug: false,
            sourcemap: false,
            checkMode: false,
            replaceQkImports: false,
            allowConstReactive: true,
            testing: TestingMode.None,
            interpretiveComments: false,
            preserveHtmlComments: false,
            requireReactivityMark: false,
            whitespace: WhitespaceMode.TrimCollapse,
            reactivityMode: ReactivityMode.Reactive,
        },
    };
    if (!options.hashId) {
        options.hashId = createHashId();
    }
    if (options.debug) {
        if (isUndefined(options.sourcemap)) {
            options.sourcemap = true;
        }
        if (isUndefined(options.interpretiveComments)) {
            options.interpretiveComments = true;
        }
        if (isUndefined(options.preserveHtmlComments)) {
            options.preserveHtmlComments = true;
        }
    }
    if (typeof process !== "undefined" && process.env?.VITEST === "true") {
        ret.options.testing = TestingMode.Unit;
    }
    return (objectAssign(ret.options, options), ret);
}
