import Path from '@mojojs/path';
import {test} from 'node:test';
import assert from 'node:assert/strict';

// node:test runs each file in its own process, so changing the working directory here is safe
test('config.json is read from the working directory, not from where the package is installed', async t => {
  const originalCwd = process.cwd();
  const dir = await Path.tempDir();
  t.after(async () => {
    process.chdir(originalCwd); // Windows can't remove the current directory
    await dir.destroy();
  });

  // values that match neither the defaults nor the config.json in this repo
  const config = {maxAgeMs: 1_111, endMaxTimeMs: 2_222, connectionMaxDurationMs: 3_333};
  await dir.child('config.json').writeFile(JSON.stringify(config));
  process.chdir(dir.toString());

  // imported here, not at the top: the app reads its config while loading, so chdir has to come first
  // (as with any import, the path is relative to this file, not to the working directory)
  const {app} = await import('../src/index.ts');
  const {maxAgeMs, endMaxTimeMs, connectionMaxDurationMs} = app.models.streamResources;
  assert.deepEqual({maxAgeMs, endMaxTimeMs, connectionMaxDurationMs}, config);
});
