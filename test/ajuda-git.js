// Test helper: runs `corpo(dir, git)` in a fresh Git repository under the system temp directory,
// then deletes it. Commits use a synthetic identity and never sign.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export function comRepositorioTemporario(corpo) {
  const dir = mkdtempSync(join(tmpdir(), 'fcampos-git-'));
  const git = (...args) =>
    execFileSync(
      'git',
      ['-c', 'user.name=Teste', '-c', 'user.email=teste@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'init.defaultBranch=principal', ...args],
      { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    );
  try {
    git('init', '-q');
    return corpo(dir, git);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
