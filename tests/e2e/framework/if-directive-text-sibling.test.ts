import type { E2EScenarioInput } from "#type-declarations/testing";

import { defineE2ETestFile } from "../scenario-module";

const scenario: E2EScenarioInput = {
    input: `
        <lang-js>
            let a = true
            const toggle = () => { a = !a }
        </lang-js>

        <section data-page="if-directive-text-sibling">
            <button id="toggle" @click={toggle}>toggle</button>
            <div id="before">text-before<div #if={a}>B</div></div>
            <div id="after"><div #if={a}>A</div>text-after</div>
            <div id="between"><div #if={a}>C</div>text-between<div #else>D</div></div>
        </section>
    `,
};

export default await defineE2ETestFile(import.meta.url, scenario, ({ test, expect }) => {
    test("keeps text before a condition block in its authored position", async ({
        page,
        visitScenario,
    }) => {
        await visitScenario(scenario);

        await expect(page.locator("#before")).toHaveText("text-beforeB");

        await page.locator("#toggle").click();
        await expect(page.locator("#before")).toHaveText("text-before");
    });

    test("keeps the branch content when text follows a condition block", async ({
        page,
        visitScenario,
    }) => {
        await visitScenario(scenario);

        await expect(page.locator("#after")).toHaveText("Atext-after");

        await page.locator("#toggle").click();
        await expect(page.locator("#after")).toHaveText("text-after");
    });

    test("keeps authored order when text sits between condition branches", async ({
        page,
        visitScenario,
    }) => {
        await visitScenario(scenario);

        await expect(page.locator("#between")).toHaveText("Ctext-between");

        await page.locator("#toggle").click();
        await expect(page.locator("#between")).toHaveText("text-betweenD");
    });
});
