import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const operation = process.argv[2];
const commands = {
  up: ['compose', 'up', '--build', '--detach', '--wait', '--wait-timeout', '180', 'web'],
  down: ['compose', 'down', '--remove-orphans'],
  gates: ['compose', '--profile', 'tools', 'run', '--build', '--rm', 'gates'],
  seed: ['compose', 'run', '--build', '--rm', 'init'],
};

if (!Object.hasOwn(commands, operation)) {
  console.error('Uso: npm run up|down|gates|seed');
  process.exit(1);
}
const result = spawnSync('docker', commands[operation], { cwd: root, stdio: 'inherit' });
if (result.error) {
  console.error(`Não foi possível executar Docker: ${result.error.message}`);
}
process.exit(result.status ?? 1);
