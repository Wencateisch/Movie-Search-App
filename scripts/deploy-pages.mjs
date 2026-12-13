#!/usr/bin/env node
/**
 * Publish the production build to the `gh-pages` branch.
 *
 * GitHub Pages serves the live site from that branch, while `master` keeps the
 * sources. The commit is written with git plumbing against a throwaway index,
 * so publishing never switches branches, stashes work, or touches the working
 * tree — safe to run with uncommitted changes present.
 *
 * Usage: npm run deploy   (runs the build first)
 */
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const branch = process.env.PAGES_BRANCH || 'gh-pages';
const remote = process.env.PAGES_REMOTE || 'origin';

const run = (args, options = {}) =>
  execFileSync('git', args, { cwd: root, encoding: 'utf8', ...options }).trim();

if (!existsSync(join(root, 'dist', 'index.html'))) {
  console.error('dist/index.html is missing — run `npm run build` first.');
  process.exit(1);
}

run(['fetch', remote, branch]);

const work = mkdtempSync(join(tmpdir(), 'moviesearch-pages-'));
const indexFile = join(work, '..', `${work.split(/[\\/]/).pop()}.index`);

try {
  for (const entry of readdirSync(join(root, 'dist'))) {
    cpSync(join(root, 'dist', entry), join(work, entry), { recursive: true });
  }
  // GitHub Pages runs Jekyll by default, which ignores files starting with `_`.
  writeFileSync(join(work, '.nojekyll'), '');

  const env = { ...process.env, GIT_INDEX_FILE: indexFile };
  execFileSync('git', ['--git-dir', join(root, '.git'), '--work-tree', '.', 'add', '--all', '--force', '.'], {
    cwd: work,
    env,
    stdio: 'inherit',
  });

  const tree = execFileSync('git', ['--git-dir', join(root, '.git'), 'write-tree'], {
    cwd: work,
    env,
    encoding: 'utf8',
  }).trim();
  const parent = run(['rev-parse', `${remote}/${branch}`]);
  const message = `Deploy ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`;
  const commit = execFileSync(
    'git',
    ['--git-dir', join(root, '.git'), 'commit-tree', tree, '-p', parent, '-m', message],
    { cwd: work, env, encoding: 'utf8' },
  ).trim();

  run(['push', remote, `${commit}:refs/heads/${branch}`]);
  console.log(`\nPublished ${tree.slice(0, 9)} to ${remote}/${branch}.`);
  console.log('GitHub Pages usually updates within a minute.');
} finally {
  rmSync(work, { recursive: true, force: true });
  rmSync(indexFile, { force: true });
}
