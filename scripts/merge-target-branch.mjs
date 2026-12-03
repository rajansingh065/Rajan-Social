import { execFileSync } from 'node:child_process';

function git(args) {
  return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

try {
  const branch = git(['branch', '--show-current']);
  if (branch !== 'ronda/session-1796295178318') {
    throw new Error(`Unexpected branch: ${branch || '(detached)'}`);
  }
  const dirty = git(['status', '--porcelain']);
  if (dirty) throw new Error('Working tree is not clean; refusing to merge.');
  git(['fetch', 'origin', 'feature/finance-ledger-foundation']);
  const targetSha = git(['rev-parse', 'FETCH_HEAD']);
  if (targetSha !== 'd683e0df5ea377086c1d8a49c6478fd38b4f5e28') {
    throw new Error(`Target branch moved to ${targetSha}; inspect it before merging.`);
  }
  git(['config', 'user.name', 'Ronda Merge Bot']);
  git(['config', 'user.email', 'ronda-bot@users.noreply.github.com']);
  const output = git(['merge', '--no-edit', '-X', 'ours', 'FETCH_HEAD']);
  process.stdout.write(output + '\n');
  process.stdout.write('Resolved merge by preserving the tested session branch on overlapping files and bringing in non-conflicting target changes.\n');
} catch (error) {
  process.stderr.write((error.stderr?.toString() || error.message || String(error)) + '\n');
  try { git(['merge', '--abort']); } catch {}
  process.exitCode = 1;
}
