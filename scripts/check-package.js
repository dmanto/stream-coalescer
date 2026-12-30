// Install the packed package into empty projects and use it the way consumers will
import assert from 'node:assert/strict';
import {execFileSync, spawn} from 'node:child_process';
import {on, once} from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createInterface} from 'node:readline';

// npm links the command with a symlink, pnpm with a shell script
const installers = {npm: ['install', '--no-audit', '--no-fund'], pnpm: ['add']};

const signal = AbortSignal.timeout(90_000); // nothing below may hang CI
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stream-coalescer-'));
const run = (cmd, args, cwd) => execFileSync(cmd, args, {cwd, stdio: ['ignore', 'ignore', 'inherit']});

try {
  run('pnpm', ['pack', '--pack-destination', dir], process.cwd());
  const tarball = path.join(dir, fs.readdirSync(dir)[0]);

  for (const [name, args] of Object.entries(installers)) {
    console.log(`== ${name}`);
    const project = path.join(dir, name);
    fs.mkdirSync(project);
    fs.writeFileSync(path.join(project, 'package.json'), '{"private": true}');
    run(name, [...args, tarball], project);
    await checkProject(project);
  }
} finally {
  fs.rmSync(dir, {recursive: true, force: true});
}

async function checkProject(cwd) {
  // short enough to see it applied, long enough for the exchange below to finish first
  fs.writeFileSync(path.join(cwd, 'config.json'), '{"endMaxTimeMs": 2000}');
  const server = spawn('node_modules/.bin/stream-coalescer', ['server', '-l', 'http://127.0.0.1:0'], {
    cwd,
    stdio: ['ignore', 'pipe', 'inherit']
  });

  try {
    const url = await serverUrl(server);

    const writer = connect(`${url}/v0/thing`);
    assert.deepEqual(await writer.next(), {order: 1, data: []});
    const reader = connect(`${url}/v0/thing`);
    assert.deepEqual(await reader.next(), {order: 2, data: []});
    writer.send({chunk: 'hello'});
    assert.deepEqual(await reader.next(), {data: [{chunk: 'hello'}]});
    writer.send({end: true});
    assert.deepEqual(await reader.next(), {end: true});
    console.log('Writer and reader work');

    // the default is 30 seconds, so config.json was ignored if this takes longer than 10
    const idle = connect(`${url}/v0/idle`, AbortSignal.timeout(10_000));
    assert.deepEqual(await idle.next(), {order: 1, data: []});
    assert.equal((await idle.next()).error.code, 'END_TIMEOUT');
    console.log('config.json works');
  } finally {
    if (server.exitCode === null && server.signalCode === null) {
      server.kill();
      await once(server, 'exit');
    }
  }
}

async function serverUrl(child) {
  for await (const [line] of on(createInterface({input: child.stdout}), 'line', {signal, close: ['close']})) {
    const match = line.match(/http:\/\/\S+?:\d+/);
    if (match !== null) return match[0].replace('http:', 'ws:');
  }
  throw new Error('Server exited before it was ready');
}

function connect(url, timeout = signal) {
  const ws = new WebSocket(url);
  const messages = on(ws, 'message', {signal: timeout});
  return {
    next: async () => JSON.parse((await messages.next()).value[0].data),
    send: data => ws.send(JSON.stringify(data))
  };
}
