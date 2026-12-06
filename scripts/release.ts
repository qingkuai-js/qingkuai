import nodeFs from "node:fs";

import {
    run,
    readSync,
    runVisible,
    readPackageVersion,
    changelogSectionHeadingRE,
} from "../src/util/scripts/sundry";

const MAIN_BRANCH = "main";
const VERSION_RE = /^\d+\.\d+\.\d+$/;

function getCurrentBranch(): string {
    return run("git branch --show-current");
}

// 检查工作区是否存在未提交的改动
// Ensure the working tree has no uncommitted changes.
function ensureCleanWorkingTree() {
    const status = run("git status --porcelain");
    if (status) {
        throw new Error(
            `The working tree has uncommitted changes. Please commit or stash them before releasing:\n${status}`,
        );
    }
}

function switchBranch(branch: string) {
    runVisible(`git checkout ${branch}`);
}

// 确保本地 main 与远端 origin/main 保持一致
// Ensure the local main branch is in sync with origin/main.
function ensureMainInSyncWithRemote() {
    runVisible("git fetch origin main");
    const [ahead, behind] = run("git rev-list --left-right --count main...origin/main")
        .split(/\s+/)
        .map(Number);
    if (ahead || behind) {
        throw new Error(
            `Local main is out of sync with origin/main (${ahead} ahead, ${behind} behind). Please sync before releasing.`,
        );
    }
}

// 检查 CHANGELOG.md 中是否存在与版本号对应的变更记录
// Ensure CHANGELOG.md contains a changelog section for the target version.
function ensureChangelogEntryExists(version: string) {
    const changelog = readSync("CHANGELOG.md");
    const headingRE = changelogSectionHeadingRE(version, "m");
    if (!headingRE.test(changelog)) {
        throw new Error(`CHANGELOG.md does not contain a section for version ${version}`);
    }
}

// 标签一旦存在就不能重复创建，避免把已有发布覆盖成新提交
// A tag must not be recreated, otherwise an existing release would be overwritten.
function ensureTagDoesNotExist(tag: string) {
    if (run(`git tag -l "${tag}"`)) {
        throw new Error(`Tag ${tag} already exists`);
    }
}

// 将版本号最后一位 +1，如 1.0.83 → 1.0.84
// Bump the last segment of the version, e.g. 1.0.83 → 1.0.84.
function bumpVersion(version: string): string {
    const segments = version.split(".");
    const lastSegment = Number(segments[segments.length - 1]);
    if (!Number.isInteger(lastSegment)) {
        throw new Error(`Cannot bump version: ${version}`);
    }
    segments[segments.length - 1] = String(lastSegment + 1);
    return segments.join(".");
}

// 从命令行参数中解析显式指定的版本号（npm run release 1.0.66）
// Resolve an explicitly specified version from command-line arguments.
function resolveVersionArg(): string | undefined {
    return process.argv.slice(2).find(arg => VERSION_RE.test(arg));
}

function writePackageVersion(version: string) {
    const packageJsonPath = "package.json";
    const packageJson = JSON.parse(readSync(packageJsonPath));
    packageJson.version = version;
    nodeFs.writeFileSync(packageJsonPath, `${JSON.stringify(packageJson, null, 2)}\n`);
}

// 按发布 workflow 的顺序检查打包产物，结束时恢复 package.json 并删除 tarball
// Validate the package exactly as the release workflow does, then restore package.json
// and remove the tarball.
function runPreflight() {
    const packageJsonPath = "package.json";
    const originalPackageJson = readSync(packageJsonPath);
    let tarball: string | undefined;

    try {
        runVisible("npm run build");
        runVisible("pnpm exec tsx scripts/strip-install-scripts.ts");

        const packed = JSON.parse(run("npm pack --json")) as Array<{ filename: string }>;
        if (packed.length !== 1 || !packed[0]?.filename) {
            throw new Error(`Expected exactly one packed tarball, got ${JSON.stringify(packed)}`);
        }

        tarball = packed[0].filename;
        runVisible(`pnpm exec tsx scripts/verify-package.ts "${tarball}"`);
    } finally {
        if (tarball) {
            nodeFs.rmSync(tarball, { force: true });
        }
        nodeFs.writeFileSync(packageJsonPath, originalPackageJson);
    }
}

function main() {
    const dryRun = process.argv.includes("--dry-run");
    const originalBranch = getCurrentBranch();
    if (!originalBranch) {
        throw new Error(
            "You are in a detached HEAD state. Please switch to a branch before releasing",
        );
    }

    try {
        ensureCleanWorkingTree();

        if (dryRun) {
            console.log("Running release preflight: build, strip, pack and verify...");
            runPreflight();
            console.log("Release preflight passed.");
            return;
        }

        const currentBranch = getCurrentBranch();
        if (currentBranch !== MAIN_BRANCH) {
            console.log(`Current branch is ${currentBranch}, switching to ${MAIN_BRANCH}...`);
            switchBranch(MAIN_BRANCH);
        }

        ensureMainInSyncWithRemote();

        const currentVersion = readPackageVersion();
        const version = resolveVersionArg() ?? bumpVersion(currentVersion);
        if (!VERSION_RE.test(version)) {
            throw new Error(`Invalid version: ${version} (expected x.y.z format)`);
        }

        ensureChangelogEntryExists(version);

        const tag = `v${version}`;
        ensureTagDoesNotExist(tag);

        if (version === currentVersion) {
            console.log(`Version is already ${version}; skipping the bump commit`);
        } else {
            writePackageVersion(version);
            console.log(`Version bumped to ${version}`);
            runVisible("git add package.json");
            runVisible(`git commit -m "release: bump version to ${version}"`);
            runVisible(`git push origin ${MAIN_BRANCH}`);
        }

        runVisible(`git tag ${tag}`);
        runVisible(`git push origin ${tag}`);
        console.log(`Pushed tag ${tag} to trigger the release workflow`);
    } finally {
        const currentBranch = getCurrentBranch();
        if (currentBranch && currentBranch !== originalBranch) {
            console.log(`Switching back to ${originalBranch}...`);
            switchBranch(originalBranch);
        }
    }
}

main();
