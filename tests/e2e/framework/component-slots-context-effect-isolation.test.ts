import type { E2EScenarioInput } from "#type-declarations/testing";

import { defineE2ETestFile } from "../scenario-module";

const scenario: E2EScenarioInput = {
    input: `
        <lang-js>
            import SlotHost from "./components/SlotHost"

            let visible = true

            const check = () => {
                globalThis.__conditionChecks = (globalThis.__conditionChecks || 0) + 1
                return true
            }
        </lang-js>

        <section data-page="component-slots-context-effect-isolation">
            <h1 id="title">Slot Context Effect Isolation</h1>

            <div #if={visible && check()}>
                <SlotHost>
                    <span id="ctx-text" #slot={{ count } from "default"}>{count}</span>
                </SlotHost>
            </div>
        </section>
    `,
    components: {
        SlotHost: `
            <lang-js>
                let count = reactive(1)
            </lang-js>

            <div class="slot-host">
                <button id="increase" @click={count++}>increase</button>
                <slot !count={count} />
            </div>
        `,
    },
};

export default await defineE2ETestFile(import.meta.url, scenario, ({ test, expect }) => {
    test("slot context updates do not re-run the enclosing condition effect", async ({
        page,
        visitScenario,
    }) => {
        await visitScenario(scenario);
        await expect(page).toHaveTitle("component-slots-context-effect-isolation");
        await expect(page.locator("#ctx-text")).toContainText("1");

        const initialChecks = await page.evaluate(() => (globalThis as any).__conditionChecks || 0);
        expect(initialChecks).toBeGreaterThan(0);

        await page.locator("#increase").click();

        await expect(page.locator("#ctx-text")).toContainText("2");
        expect(await page.evaluate(() => (globalThis as any).__conditionChecks || 0)).toBe(
            initialChecks,
        );
    });
});
