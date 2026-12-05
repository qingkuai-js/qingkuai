import type { Getter, Setter } from "#type-declarations/tools";
import type { DestructuringFunc } from "#type-declarations/runtime";

import {
    derivedEffect,
    runAndUpdateEffect,
    markActiveEffectNoCheck,
    appendLinksToActiveEffect,
} from "./effect";
import { activeEffect } from "./state";
import { arrayFrom } from "../../util/shared/arrays";
import { InvalidAssignment } from "../messages/warn";
import { isUndefined } from "../../util/shared/assert";
import { TOARRAY, UNDEF, DEV_MODE } from "../constants";
import { EFFECT_DERIVED_DIRTY, EFFECT_DERIVED_READING } from "./constants";
import { DERIVED_EAGER_DEBUG, DERIVED_NO_CHECK } from "../../util/shared/flags";

export function derived(fn: Getter) {
    return derivedDebug(fn);
}

export function destructuringDerived(
    dfn: DestructuringFunc,
    getter: Getter,
    valuesLen: number,
    setters?: Setter[],
    flags: number = 0,
) {
    let initialized = false;

    const ret: any[] = [];
    const isDebugging = isUndefined(setters);
    const eagerDebugSetters = flags & DERIVED_EAGER_DEBUG;
    const targets = arrayFrom({ length: valuesLen }, () => ({ $: UNDEF }));
    const effect = derivedEffect(() => {
        if (flags & DERIVED_NO_CHECK) {
            markActiveEffectNoCheck();
        }

        const isReading = initialized && effect.l & EFFECT_DERIVED_READING;
        if (eagerDebugSetters || (isReading && effect.l & EFFECT_DERIVED_DIRTY)) {
            const values = dfn(getter());
            for (let i = 0; i < valuesLen; i++) {
                targets[i].$ = values[i];
                setters?.[i](values[i]);
            }
        }
        if (initialized) {
            if (!isReading) {
                effect.l |= EFFECT_DERIVED_DIRTY;
            }
            if (eagerDebugSetters) {
                effect.l &= ~EFFECT_DERIVED_DIRTY;
            }
        }

        // 这里不移除 EFFECT_DIREVED_READING 标志，因为依赖有效性检查需要访问它，并在结束后移除
        // The EFFECT_DIREVED_READING flag is not removed here, because the dependency
        // validity check needs to access it and remove it after the end
        //
        // See `checkDerivedEffectValidity` in `./effect.ts`

        initialized ||= true;
    });

    for (let i = 0; i < valuesLen; i++) {
        const wrapper = {
            set $(_) {
                if (DEV_MODE) {
                    InvalidAssignment("derived reactive value");
                }
            },
            get $() {
                if (effect.l & EFFECT_DERIVED_DIRTY) {
                    effect.l |= EFFECT_DERIVED_READING;
                    runAndUpdateEffect(effect);
                    effect.l &= ~EFFECT_DERIVED_DIRTY;
                    effect.l &= ~EFFECT_DERIVED_READING;
                } else {
                    if (activeEffect) {
                        appendLinksToActiveEffect(effect);
                    }
                }
                return targets[i].$;
            },
        };
        ret.push(isDebugging ? wrapper : [wrapper, UNDEF]);
    }
    return ((effect.g = getter), ret);
}

export function derivedDebug(fn: Getter, debugSetter?: Setter, flags = 0) {
    return destructuringDerived(TOARRAY, fn, 1, debugSetter && [debugSetter], flags)[0];
}
