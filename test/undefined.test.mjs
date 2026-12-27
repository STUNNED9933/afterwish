// (2.77.2) A name that nothing defines only shows when a player reaches it. Two had: a tooltip for gear put aside for another class,
// and the first time C holds a boss. The linter reads every file for that, and a few more things that are never meant.
import { ESLint } from 'eslint';
import globals from 'globals';
const own = Object.fromEntries(['__VERSION__', '__GAME_SERVER__', '__MENDER__', '__SITE__'].map((k) => [k, 'readonly']));
const lint = new ESLint({ cwd: new URL('..', import.meta.url).pathname, overrideConfigFile: true, overrideConfig: [{ files: ['**/*.js', '**/*.mjs'], languageOptions: { ecmaVersion: 2024, sourceType: 'module', globals: { ...globals.browser, ...globals.node, ...own } }, linterOptions: { reportUnusedDisableDirectives: 'off' },
  rules: Object.fromEntries(['no-undef', 'no-const-assign', 'no-import-assign', 'no-dupe-else-if', 'no-self-assign', 'no-dupe-class-members', 'no-func-assign', 'no-unsafe-negation', 'use-isnan', 'valid-typeof', 'no-duplicate-case', 'no-self-compare', 'no-redeclare'].map((r) => [r, 'error'])) }] });
const bad = (await lint.lintFiles(['src/**/*.js', 'game-server/*.mjs'])).flatMap((f) => f.messages.map((m) => `${f.filePath.split('/').slice(-3).join('/')}:${m.line} ${m.message}`));
for (const b of bad.slice(0, 20)) console.log('FAIL ' + b);
console.log(`undefined: ${bad.length ? 0 : 1} passed, ${bad.length} failed`); process.exit(bad.length ? 1 : 0);
