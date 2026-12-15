import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readlinkSync,
  realpathSync, rmSync, statSync, symlinkSync, unlinkSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SCRIPTS_DIR = join(dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT_FILES = ['worktree-common.sh', 'worktree-new.sh', 'worktree-done.sh'];
const GIT_BIN_DIR = dirname(execFileSync('sh', ['-c', 'command -v git'], { encoding: 'utf8' }).trim());
const SECRET = 'sk-test-SECRET-DO-NOT-PRINT';
const GITIGNORE = ['node_modules', 'dist', '.astro', '.sanity', '.vercel', '.env', '.env.*', '!.env.example', '*.local', '*-notes.txt', ''].join('\n');

function git(cwd, args, env) {
  return execFileSync('git', args, { cwd, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

// These commit objects are synthetic fixture data, not authored changes.
// Plumbing avoids configuring or overriding anyone's Git identity in CI.
function fixtureCommit(cwd, env, message, parents) {
  assert.ok(cwd.includes('/worktree-helpers-'), 'history fixtures must remain isolated');
  const tree = git(cwd, ['write-tree'], env);
  if (!parents) {
    const head = spawnSync('git', ['rev-parse', '--verify', 'HEAD'], { cwd, env, encoding: 'utf8' });
    parents = head.status === 0 ? [head.stdout.trim()] : [];
  }
  const object = [
    `tree ${tree}`,
    ...parents.map(parent => `parent ${parent}`),
    'author Fixture <fixture@example.test> 1700000000 +0000',
    'committer Fixture <fixture@example.test> 1700000000 +0000',
    '', message, '',
  ].join('\n');
  const sha = execFileSync('git', ['hash-object', '-t', 'commit', '-w', '--stdin'],
    { cwd, env, input: object, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }).trim();
  git(cwd, ['update-ref', 'HEAD', sha], env);
  return sha;
}

function writeFile(root, rel, content) {
  const p = join(root, rel);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, content);
}

function writeExec(path, body) {
  writeFileSync(path, `#!/bin/sh\n${body}`);
  chmodSync(path, 0o755);
}

const out = (r) => `${r.stdout ?? ''}${r.stderr ?? ''}`;

function makeFixture() {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'worktree-helpers-')));
  const home = join(root, 'home');
  const bin = join(root, 'bin');
  const main = join(home, 'Code/clients/NewWorld/rebuild');
  const managed = join(home, 'Code/clients/NewWorld/rebuild-wt');
  const origin = join(root, 'origin.git');
  const seed = join(root, 'seed');
  mkdirSync(bin, { recursive: true });
  mkdirSync(join(home, 'Code/clients/NewWorld'), { recursive: true });

  writeExec(join(bin, 'gh'), `echo "$*" >> "$GH_STUB_LOG"
if [ -n "$GH_STUB_FAIL" ]; then echo "error: network unreachable" >&2; exit 1; fi
cat "$GH_STUB_JSON"
`);
  writeExec(join(bin, 'pnpm'), `echo "$PWD: $*" >> "$PNPM_STUB_LOG"
if [ -n "$PNPM_STUB_FAIL" ]; then echo "stub: frozen install failed" >&2; exit 1; fi
exit 0
`);

  const env = {
    HOME: home,
    NODE_PATH: join(SCRIPTS_DIR, '../apps/studio/node_modules'),
    PATH: `${bin}:${GIT_BIN_DIR}:${dirname(process.execPath)}:/usr/bin:/bin`,
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_TERMINAL_PROMPT: '0',
    GH_STUB_LOG: join(root, 'gh.log'),
    GH_STUB_JSON: join(root, 'pr.json'),
    PNPM_STUB_LOG: join(root, 'pnpm.log'),
  };
  const g = (args, cwd = root) => git(cwd, args, env);

  g(['init', '--bare', '-q', '-b', 'main', origin]);
  g(['init', '-q', '-b', 'main', seed]);
  writeFile(seed, '.gitignore', GITIGNORE);
  writeFile(seed, 'package.json', '{"name":"fixture","private":true}\n');
  writeFile(seed, 'pnpm-lock.yaml', 'lockfileVersion: 9.0\n');
  writeFile(seed, 'apps/web/package.json', '{"name":"web"}\n');
  writeFile(seed, 'apps/web/src/index.txt', 'main\n');
  writeFile(seed, 'apps/studio/package.json', '{"name":"studio"}\n');
  mkdirSync(join(seed, 'scripts'), { recursive: true });
  for (const f of SCRIPT_FILES) {
    copyFileSync(join(SCRIPTS_DIR, f), join(seed, 'scripts', f));
    chmodSync(join(seed, 'scripts', f), 0o755);
  }
  g(['remote', 'add', 'origin', origin], seed);
  g(['add', '-A'], seed);
  fixtureCommit(seed, env, 'fixture main');
  g(['push', '-q', 'origin', 'main'], seed);
  g(['checkout', '-q', '-b', 'staging'], seed);
  writeFile(seed, 'apps/web/src/staging.txt', 'staging\n');
  g(['add', '-A'], seed);
  fixtureCommit(seed, env, 'fixture staging');
  g(['push', '-q', 'origin', 'staging'], seed);

  g(['clone', '-q', origin, main]);
  writeFile(main, 'apps/web/.env', `SANITY_PROJECT_ID=fixture\nSANITY_DATASET=staging\nSANITY_API_TOKEN=${SECRET}\n`);
  writeFile(main, 'apps/studio/.env', 'SANITY_STUDIO_PROJECT_ID=fixture\nSANITY_STUDIO_DATASET=staging\n');

  const fx = {
    root, home, main, managed, origin, env, g,
    commit: (cwd, message, parents) => fixtureCommit(cwd, env, message, parents),
    dest: (branch) => join(managed, branch),
    branchExists(branch) {
      try {
        g(['show-ref', '--verify', '--quiet', `refs/heads/${branch}`], main);
        return true;
      } catch {
        return false;
      }
    },
    run(script, args, { cwd = root, extraEnv = {} } = {}) {
      return spawnSync('sh', [join(main, 'scripts', script), ...args], {
        cwd, env: { ...env, ...extraEnv }, encoding: 'utf8',
      });
    },
    setPr(overrides = {}) {
      const base = {
        number: this.pr ?? 7, state: 'MERGED', mergedAt: '2026-12-09T00:00:00Z', headRefName: 'feat/x',
        headRefOid: '', headRepositoryOwner: { login: 'toolnyc' }, headRepository: { name: 'rebuild_us' },
        isCrossRepository: false, baseRefName: 'staging', mergeCommit: { oid: '' },
      };
      const current = existsSync(env.GH_STUB_JSON) ? JSON.parse(readFileSync(env.GH_STUB_JSON, 'utf8')) : base;
      writeFileSync(env.GH_STUB_JSON, JSON.stringify({ ...current, ...overrides }));
    },
    createFeature(branch, { mode = 'squash', pr = 7, base = 'staging' } = {}) {
      this.pr = pr;
      const args = base === 'main' ? [branch, '--hotfix'] : [branch];
      const r = this.run('worktree-new.sh', args);
      assert.equal(r.status, 0, out(r));
      const dest = join(managed, branch);
      writeFile(dest, 'apps/web/src/feature.txt', `${branch}\n`);
      g(['add', '-A'], dest);
      fixtureCommit(dest, env, `feature ${branch}`);
      const head = g(['rev-parse', 'HEAD'], dest);
      g(['push', '-q', 'origin', `HEAD:refs/heads/${branch}`], dest);
      const pusher = join(root, `pusher-${branch.replace('/', '-')}-${pr}`);
      g(['clone', '-q', origin, pusher]);
      g(['checkout', '-q', base], pusher);
      if (mode === 'squash') {
        writeFile(pusher, `apps/web/src/landed-${pr}.txt`, `${branch}\n`);
        g(['add', '-A'], pusher);
        fixtureCommit(pusher, env, `squash ${branch}`);
      } else {
        g(['fetch', '-q', 'origin', `refs/heads/${branch}:refs/remotes/origin/${branch}`], pusher);
        const baseHead = g(['rev-parse', 'HEAD'], pusher);
        g(['read-tree', '--reset', '-u', head], pusher);
        fixtureCommit(pusher, env, `merge ${branch}`, [baseHead, head]);
      }
      g(['push', '-q', 'origin', `HEAD:refs/heads/${base}`], pusher);
      const mergeOid = g(['rev-parse', 'HEAD'], pusher);
      this.setPr({ number: pr, headRefName: branch, headRefOid: head, baseRefName: base, mergeCommit: { oid: mergeOid } });
      return { dest, head, mergeOid };
    },
  };
  return fx;
}

function fixture(t) {
  const fx = makeFixture();
  t.after(() => rmSync(fx.root, { recursive: true, force: true }));
  return fx;
}

function assertRefused(fx, r, pattern, dest, branch) {
  assert.notEqual(r.status, 0, out(r));
  assert.match(out(r), pattern);
  assert.equal(existsSync(dest), true, 'worktree must be retained');
  assert.equal(fx.branchExists(branch), true, 'branch must be retained');
}

describe('worktree-scripts', () => {
  test('fixture history works without a Git identity and never configures one', (t) => {
    const fx = fixture(t);
    const identity = spawnSync('git', ['var', 'GIT_AUTHOR_IDENT'], { cwd: fx.main, env: fx.env, encoding: 'utf8' });
    assert.notEqual(identity.status, 0);
    assert.match(fx.g(['rev-parse', 'HEAD'], fx.main), /^[a-f0-9]{40}$/);
    const userConfig = spawnSync('git', ['config', '--local', '--get-regexp', '^user\\.'],
      { cwd: fx.main, env: fx.env, encoding: 'utf8' });
    assert.notEqual(userConfig.status, 0);
  });

  test('scripts parse as POSIX sh and are executable', () => {
    for (const f of SCRIPT_FILES) {
      const p = join(SCRIPTS_DIR, f);
      const r = spawnSync('sh', ['-n', p], { encoding: 'utf8' });
      assert.equal(r.status, 0, out(r));
      assert.notEqual(statSync(p).mode & 0o111, 0, `${f} must be executable`);
    }
  });
});

describe('worktree-new.sh', () => {
  test('creates a managed worktree from origin/staging when run from another directory', (t) => {
    const fx = fixture(t);
    const mainHead = fx.g(['rev-parse', 'HEAD'], fx.main);
    const r = fx.run('worktree-new.sh', ['feat/alpha'], { cwd: fx.root });
    assert.equal(r.status, 0, out(r));
    const dest = fx.dest('feat/alpha');
    assert.equal(fx.g(['rev-parse', 'HEAD'], dest), fx.g(['rev-parse', 'origin/staging'], fx.main));
    assert.equal(fx.g(['symbolic-ref', '--short', 'HEAD'], dest), 'feat/alpha');
    assert.throws(() => fx.g(['rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{u}'], dest), 'no upstream expected');
    assert.equal(readlinkSync(join(dest, 'apps/web/.env')), join(fx.main, 'apps/web/.env'));
    assert.equal(readlinkSync(join(dest, 'apps/studio/.env')), join(fx.main, 'apps/studio/.env'));
    assert.match(readFileSync(fx.env.PNPM_STUB_LOG, 'utf8'), /install --frozen-lockfile/);
    assert.equal(fx.g(['rev-parse', 'HEAD'], fx.main), mainHead);
    assert.equal(out(r).includes(SECRET), false);
  });

  test('feat and fix branches with the same slug use separate paths', (t) => {
    const fx = fixture(t);
    for (const b of ['feat/shared', 'fix/shared']) {
      const r = fx.run('worktree-new.sh', [b]);
      assert.equal(r.status, 0, out(r));
    }
    assert.ok(existsSync(fx.dest('feat/shared')));
    assert.ok(existsSync(fx.dest('fix/shared')));
    assert.notEqual(fx.dest('feat/shared'), fx.dest('fix/shared'));
  });

  test('hotfix requires --hotfix and bases on origin/main, not staging', (t) => {
    const fx = fixture(t);
    const noFlag = fx.run('worktree-new.sh', ['hotfix/urgent']);
    assert.notEqual(noFlag.status, 0);
    assert.match(out(noFlag), /require --hotfix/);
    const wrongType = fx.run('worktree-new.sh', ['feat/x', '--hotfix']);
    assert.notEqual(wrongType.status, 0);
    assert.match(out(wrongType), /only valid for hotfix/);
    const ok = fx.run('worktree-new.sh', ['hotfix/urgent', '--hotfix']);
    assert.equal(ok.status, 0, out(ok));
    const head = fx.g(['rev-parse', 'HEAD'], fx.dest('hotfix/urgent'));
    assert.equal(head, fx.g(['rev-parse', 'origin/main'], fx.main));
    assert.notEqual(head, fx.g(['rev-parse', 'origin/staging'], fx.main));
  });

  test('sync branches base on origin/staging', (t) => {
    const fx = fixture(t);
    const r = fx.run('worktree-new.sh', ['sync/main-abc1234']);
    assert.equal(r.status, 0, out(r));
    assert.equal(fx.g(['rev-parse', 'HEAD'], fx.dest('sync/main-abc1234')), fx.g(['rev-parse', 'origin/staging'], fx.main));
  });

  test('rejects malformed arguments before creating anything', (t) => {
    const fx = fixture(t);
    const cases = [
      [], ['Feat/Alpha'], ['feat/../escape'], ['feat/a b'], ['feat/a/b'], ['nope/alpha'],
      ['feat/-alpha'], ['feat/alpha-'], ['feat/'], ['/alpha'], ['feat'], ['feat/alpha', '--force'],
      ['feat/alpha', 'extra'], ['feat/alpha', '--hotfix', 'x'], ['main'], ['staging'],
    ];
    for (const args of cases) {
      const r = fx.run('worktree-new.sh', args);
      assert.notEqual(r.status, 0, JSON.stringify(args));
    }
    assert.equal(existsSync(fx.managed), false);
  });

  test('refuses an existing local branch, remote branch, or destination', (t) => {
    const fx = fixture(t);
    fx.g(['branch', 'feat/local-taken', 'origin/staging'], fx.main);
    let r = fx.run('worktree-new.sh', ['feat/local-taken']);
    assert.notEqual(r.status, 0);
    assert.match(out(r), /local branch already exists/);
    fx.g(['push', '-q', 'origin', 'origin/staging:refs/heads/feat/remote-taken'], fx.main);
    r = fx.run('worktree-new.sh', ['feat/remote-taken']);
    assert.notEqual(r.status, 0);
    assert.match(out(r), /remote branch already exists/);
    mkdirSync(fx.dest('feat/dir-taken'), { recursive: true });
    r = fx.run('worktree-new.sh', ['feat/dir-taken']);
    assert.notEqual(r.status, 0);
    assert.match(out(r), /destination already exists/);
    assert.equal(existsSync(fx.dest('feat/remote-taken')), false);
  });

  test('refuses when origin cannot be fetched and creates nothing', (t) => {
    const fx = fixture(t);
    fx.g(['remote', 'set-url', 'origin', join(fx.root, 'missing.git')], fx.main);
    const r = fx.run('worktree-new.sh', ['feat/offline']);
    assert.notEqual(r.status, 0);
    assert.match(out(r), /fetch of origin\/main and origin\/staging failed/);
    assert.equal(fx.branchExists('feat/offline'), false);
    assert.equal(existsSync(fx.dest('feat/offline')), false);
  });

  test('refuses missing or non-staging shared env without printing values', (t) => {
    const fx = fixture(t);
    const webEnv = join(fx.main, 'apps/web/.env');
    const studioEnv = join(fx.main, 'apps/studio/.env');
    writeFileSync(webEnv, `SANITY_PROJECT_ID=fixture\nSANITY_DATASET=production\nSANITY_API_TOKEN=${SECRET}\n`);
    let r = fx.run('worktree-new.sh', ['feat/env']);
    assert.notEqual(r.status, 0);
    assert.match(out(r), /SANITY_DATASET in .*must be staging/);
    assert.equal(out(r).includes(SECRET), false);

    writeFileSync(webEnv, `SANITY_DATASET=staging\nSANITY_API_TOKEN=${SECRET}\n`);
    unlinkSync(studioEnv);
    r = fx.run('worktree-new.sh', ['feat/env']);
    assert.notEqual(r.status, 0);
    assert.match(out(r), /shared env source is missing/);

    writeFileSync(studioEnv, 'SANITY_STUDIO_DATASET=staging\n');
    writeFileSync(join(fx.main, 'apps/web/.env.local'), 'SANITY_DATASET=staging\n  SANITY_DATASET=production\n');
    r = fx.run('worktree-new.sh', ['feat/env']);
    assert.notEqual(r.status, 0);
    assert.match(out(r), /override in .* must be staging/);
    unlinkSync(join(fx.main, 'apps/web/.env.local'));
    writeFileSync(studioEnv, 'SANITY_STUDIO_DATASET=staging\n\tSANITY_STUDIO_DATASET: "production"\n');
    r = fx.run('worktree-new.sh', ['feat/env']);
    assert.notEqual(r.status, 0);
    assert.match(out(r), /SANITY_STUDIO_DATASET in .*must be staging/);
    assert.equal(out(r).includes(SECRET), false);
    assert.equal(fx.branchExists('feat/env'), false);
    assert.equal(existsSync(fx.dest('feat/env')), false);
  });

  test('keeps the worktree and branch when frozen install fails', (t) => {
    const fx = fixture(t);
    const r = fx.run('worktree-new.sh', ['feat/broken'], { extraEnv: { PNPM_STUB_FAIL: '1' } });
    assert.notEqual(r.status, 0);
    assert.match(out(r), /worktree retained at/);
    assert.equal(existsSync(fx.dest('feat/broken')), true);
    assert.equal(fx.branchExists('feat/broken'), true);
  });
});

describe('worktree-done.sh', () => {
  test('removes a squash-merged worktree and local branch from another directory', (t) => {
    const fx = fixture(t);
    const { dest } = fx.createFeature('feat/squash', { mode: 'squash', pr: 11 });
    writeFile(dest, 'node_modules/pkg/index.js', 'x\n');
    writeFile(dest, 'apps/web/dist/index.html', 'x\n');
    const r = fx.run('worktree-done.sh', ['feat/squash', '11'], { cwd: fx.root });
    assert.equal(r.status, 0, out(r));
    assert.equal(existsSync(dest), false);
    assert.equal(fx.branchExists('feat/squash'), false);
    assert.match(readFileSync(fx.env.GH_STUB_LOG, 'utf8'), /pr view 11 --repo toolnyc\/rebuild_us/);
    assert.match(out(r), /remote branch: retained at/);
    assert.ok(fx.g(['ls-remote', '--heads', 'origin', 'refs/heads/feat/squash'], fx.main).length > 0);
    assert.equal(readFileSync(join(fx.main, 'apps/web/.env'), 'utf8').includes(SECRET), true);
  });

  test('removes a merge-commit landed feature worktree', (t) => {
    const fx = fixture(t);
    const { dest } = fx.createFeature('feat/merged', { mode: 'merge', pr: 12 });
    const r = fx.run('worktree-done.sh', ['feat/merged', '12']);
    assert.equal(r.status, 0, out(r));
    assert.equal(existsSync(dest), false);
    assert.equal(fx.branchExists('feat/merged'), false);
  });

  test('removes a hotfix worktree proven by a squash into main', (t) => {
    const fx = fixture(t);
    const { dest } = fx.createFeature('hotfix/fix1', { mode: 'squash', pr: 13, base: 'main' });
    const r = fx.run('worktree-done.sh', ['hotfix/fix1', '13']);
    assert.equal(r.status, 0, out(r));
    assert.equal(existsSync(dest), false);
    assert.equal(fx.branchExists('hotfix/fix1'), false);
  });

  const refusals = [
    { name: 'open PR', mutate: (fx) => fx.setPr({ state: 'OPEN', mergedAt: null }), want: /not MERGED/ },
    { name: 'closed unmerged PR', mutate: (fx) => fx.setPr({ state: 'CLOSED', mergedAt: null }), want: /not MERGED/ },
    { name: 'unrelated head branch', mutate: (fx) => fx.setPr({ headRefName: 'feat/other' }), want: /head branch/ },
    { name: 'wrong base branch', mutate: (fx) => fx.setPr({ baseRefName: 'main' }), want: /expected staging/ },
    {
      name: 'hotfix PR into staging', branch: 'hotfix/case', base: 'main',
      mutate: (fx) => fx.setPr({ baseRefName: 'staging' }), want: /expected main/,
    },
    { name: 'other repository', mutate: (fx) => fx.setPr({ headRepository: { name: 'rebuild_us_fork' } }), want: /head repository/ },
    { name: 'cross-repository head', mutate: (fx) => fx.setPr({ isCrossRepository: true }), want: /head repository/ },
    {
      name: 'moved PR head',
      mutate: (fx) => fx.setPr({ headRefOid: fx.g(['rev-parse', 'origin/main'], fx.main) }),
      want: /differs from PR head/,
    },
    { name: 'unreachable merge commit', mutate: (fx) => fx.setPr({ mergeCommit: { oid: '1'.repeat(40) } }), want: /not reachable/ },
    { name: 'network failure from gh', extraEnv: { GH_STUB_FAIL: '1' }, want: /gh pr view failed/ },
    {
      name: 'later unpushed commit',
      mutate: (fx, dest) => {
        writeFile(dest, 'apps/web/src/later.txt', 'later\n');
        fx.g(['add', '-A'], dest);
        fx.commit(dest, 'later');
      },
      want: /differs from PR head/,
    },
    {
      name: 'origin fetch failure',
      mutate: (fx) => fx.g(['remote', 'set-url', 'origin', join(fx.root, 'missing.git')], fx.main),
      want: /fetch failed/,
    },
    { name: 'modified tracked file', mutate: (fx, dest) => writeFile(dest, 'apps/web/package.json', '{"name":"changed"}\n'), want: /user work present/ },
    { name: 'untracked file', mutate: (fx, dest) => writeFile(dest, 'scratch.txt', 'x\n'), want: /user work present/ },
    { name: 'ignored .env.local', mutate: (fx, dest) => writeFile(dest, 'apps/web/.env.local', 'SANITY_DATASET=production\n'), want: /user work present/ },
    { name: 'ignored notes file', mutate: (fx, dest) => writeFile(dest, 'ops-notes.txt', 'private\n'), want: /user work present/ },
    {
      name: 'regular file replacing the shared .env symlink',
      mutate: (fx, dest) => {
        unlinkSync(join(dest, 'apps/web/.env'));
        writeFile(dest, 'apps/web/.env', 'SANITY_DATASET=staging\n');
      },
      want: /user work present/,
    },
    {
      name: 'symlink to a foreign target',
      mutate: (fx, dest) => {
        unlinkSync(join(dest, 'apps/studio/.env'));
        symlinkSync(join(fx.root, 'elsewhere.txt'), join(dest, 'apps/studio/.env'));
      },
      want: /user work present/,
    },
    { name: 'locked worktree', mutate: (fx, dest) => fx.g(['worktree', 'lock', dest], fx.main), want: /locked/ },
  ];

  for (const c of refusals) {
    test(`refuses ${c.name}`, (t) => {
      const fx = fixture(t);
      const branch = c.branch ?? 'feat/case';
      const { dest } = fx.createFeature(branch, { pr: 21, base: c.base ?? 'staging' });
      c.mutate?.(fx, dest);
      const r = fx.run('worktree-done.sh', [branch, '21'], { extraEnv: c.extraEnv ?? {} });
      assertRefused(fx, r, c.want, dest, branch);
      assert.equal(fx.g(['status', '--porcelain'], fx.main), '');
    });
  }

  test('refuses a detached worktree at the managed path', (t) => {
    const fx = fixture(t);
    const dest = fx.dest('feat/detached');
    mkdirSync(join(fx.managed, 'feat'), { recursive: true });
    fx.g(['branch', 'feat/detached', 'origin/staging'], fx.main);
    fx.g(['worktree', 'add', '--detach', dest, 'origin/staging'], fx.main);
    const sha = fx.g(['rev-parse', 'origin/staging'], fx.main);
    fx.setPr({ number: 22, headRefName: 'feat/detached', headRefOid: sha, mergeCommit: { oid: sha } });
    const r = fx.run('worktree-done.sh', ['feat/detached', '22']);
    assertRefused(fx, r, /detached/, dest, 'feat/detached');
  });

  test('refuses a branch checked out at a foreign path', (t) => {
    const fx = fixture(t);
    const foreign = join(fx.root, 'elsewhere');
    mkdirSync(fx.managed, { recursive: true });
    fx.g(['worktree', 'add', '-b', 'feat/foreign', foreign, 'origin/staging'], fx.main);
    const r = fx.run('worktree-done.sh', ['feat/foreign', '23']);
    assert.notEqual(r.status, 0);
    assert.match(out(r), /foreign path/);
    assert.equal(existsSync(foreign), true);
    assert.equal(fx.branchExists('feat/foreign'), true);
  });

  test('refuses to run from inside the worktree being removed', (t) => {
    const fx = fixture(t);
    const { dest } = fx.createFeature('feat/inside', { pr: 24 });
    const r = fx.run('worktree-done.sh', ['feat/inside', '24'], { cwd: dest });
    assertRefused(fx, r, /outside the worktree/, dest, 'feat/inside');
  });

  test('refuses protected and malformed arguments', (t) => {
    const fx = fixture(t);
    for (const args of [['main', '1'], ['staging', '1'], ['feat/x', 'abc'], ['feat/x', '0'], ['feat/x']]) {
      const r = fx.run('worktree-done.sh', args);
      assert.notEqual(r.status, 0, JSON.stringify(args));
    }
    const r = fx.run('worktree-done.sh', ['main', '1']);
    assert.match(out(r), /expected <type>\/<slug>/);
  });
});
