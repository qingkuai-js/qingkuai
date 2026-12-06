import { traverseObject } from "../shared/sundry";
import { inputDescriptor } from "../../compiler/state";

export function getFlagInterpretiveComment(
    flags: number,
    flagMap: Readonly<Record<number, string>>,
) {
    if (!flags) {
        return "";
    }

    const names: string[] = [];
    traverseObject(flagMap, (flag, name) => {
        if (flags & flag) {
            names.push(name);
        }
    });
    return getInterpretiveComment(names);
}

export function getInterpretiveComment(names: string[]) {
    if (!names.length || !inputDescriptor.options.interpretiveComments) {
        return "";
    }
    return `/* ${names.join(" | ")} */ `;
}
