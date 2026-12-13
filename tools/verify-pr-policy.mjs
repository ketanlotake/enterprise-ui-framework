// Input: PR head branch, target branch and title.
// Flow: Check task/release branch patterns and conventional title.
// Output: Policy errors, or CLI verification status.

import { pathToFileURL } from 'node:url';
const taskBranch =
    /^(feature|fix|hotfix|refactor|perf|test|docs|chore|ci|build)\/[a-z0-9-]+\/[a-zA-Z0-9-]+$/;
const releaseBranch = /^release\/[0-9]+\.[0-9]+$/;
const conventionalTitle =
    /^(feat|fix|refactor|perf|test|docs|chore|ci|build|style|revert)(\([a-zA-Z0-9_.-]+\))!?: [^\s].+$/;
export function verifyPrPolicy({ head, base, title }) {
    const errors = [];
    if (!taskBranch.test(head)) errors.push('Use <type>/<scope>/<task> for task branches.');
    if (base !== 'main' && !releaseBranch.test(base))
        errors.push('Target main or an approved release/<major>.<minor> line.');
    if (releaseBranch.test(base) && !/^(fix|hotfix|docs|test|chore|ci|build)\//.test(head))
        errors.push('Release branches accept stabilization work only.');
    if (!conventionalTitle.test(title))
        errors.push('Use a Conventional Commit PR title: type(scope): description.');
    return errors;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const errors = verifyPrPolicy({
        head: process.env.PR_HEAD ?? '',
        base: process.env.PR_BASE ?? '',
        title: process.env.PR_TITLE ?? '',
    });
    for (const error of errors) console.error(error);
    if (errors.length) process.exitCode = 1;
    else console.log('PR branch and title policy passed.');
}
