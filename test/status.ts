import {app} from '../src/index.ts';
import {spawnSync} from 'node:child_process';
import Path from '@mojojs/path';
import {test} from 'node:test';
import assert from 'node:assert/strict';

const support = Path.currentFile().sibling('support', 'status');

const ok = {status: 'ok'};
const unreadable = {status: 'unavailable', msg: 'readyFile could not be read'};
const noMatch = {status: 'unavailable', msg: 'readyFile does not match readyPattern'};

test('Status route', async t => {
  const ua = await app.newTestUserAgent();
  t.after(() => ua.stop());

  await t.test('Always ok without readyFile', async () => {
    (await ua.getOk('/status')).statusIs(200).jsonIs(ok);
  });

  await t.test('With only readyFile, the contents do not matter', async () => {
    app.config.readyFile = support.child('maintenance.txt').toString();
    (await ua.getOk('/status')).statusIs(200).jsonIs(ok);
  });

  await t.test('Missing or unreadable readyFile', async () => {
    app.config.readyFile = support.child('missing.txt').toString();
    (await ua.getOk('/status')).statusIs(503).jsonIs(unreadable);

    app.config.readyFile = support.toString(); // a directory
    (await ua.getOk('/status')).statusIs(503).jsonIs(unreadable);
  });

  await t.test('With readyPattern, the contents must also match', async () => {
    app.config.readyPattern = 'Service\\s+active';
    app.config.readyFile = support.child('active.txt').toString();
    (await ua.getOk('/status')).statusIs(200).jsonIs(ok);

    app.config.readyFile = support.child('maintenance.txt').toString();
    (await ua.getOk('/status')).statusIs(503).jsonIs(noMatch);

    app.config.readyFile = support.child('missing.txt').toString();
    (await ua.getOk('/status')).statusIs(503).jsonIs(unreadable);
  });

  await t.test('Changes to the file need no restart', async t => {
    const dir = await Path.tempDir();
    t.after(() => dir.destroy());
    const file = dir.child('ready.txt');
    app.config.readyFile = file.toString();

    await file.writeFile('Service active');
    (await ua.getOk('/status')).statusIs(200).jsonIs(ok);
    await file.writeFile('Under maintenance');
    (await ua.getOk('/status')).statusIs(503).jsonIs(noMatch);
  });

  await t.test('WebSocket connections work while unavailable', async () => {
    app.config.readyFile = support.child('maintenance.txt').toString();
    (await ua.getOk('/status')).statusIs(503);

    await ua.websocketOk('/v0/thing', {json: true});
    assert.deepEqual(await ua.messageOk(), {order: 1, data: []});
    await ua.sendOk({end: true});
    assert.deepEqual(await ua.messageOk(), {end: true});
    await ua.closedOk(1000);
  });
});

test('Invalid settings fail at startup', async t => {
  const script = app.home.child('src', 'index.ts').toString();

  for (const name of ['invalid-pattern', 'pattern-without-file']) {
    await t.test(name, () => {
      // without a command it only prints the help, so it exits by itself even if the config is accepted
      const {status, stderr} = spawnSync(process.execPath, [script], {
        cwd: support.child(name).toString(),
        encoding: 'utf8',
        timeout: 20_000
      });
      assert.equal(status, 1);
      assert.match(stderr, /readyPattern/); // the error has to name the setting to fix
    });
  }
});
