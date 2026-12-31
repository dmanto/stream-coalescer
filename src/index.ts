#!/usr/bin/env node
import {realpathSync} from 'node:fs';
import mojo, {jsonConfigPlugin} from '@mojojs/core';
import StreamResources, {type StreamResourcesOptions} from './models/stream-resources.ts';

export const app: ReturnType<typeof mojo> = mojo();

// config.json (or config.<mode>.json) from the working directory, if present; the default would be app.home,
// which is inside node_modules once installed
app.plugin(jsonConfigPlugin, {file: `${process.cwd()}/config.json`});

// a wrong setting should stop the server here, not make it look unavailable later
const {readyFile, readyPattern} = app.config;
if (readyPattern !== undefined) {
  if (readyFile === undefined) throw new Error('readyPattern in config.json needs a readyFile');
  try {
    new RegExp(readyPattern);
  } catch (error) {
    throw new Error('readyPattern in config.json is not a valid regular expression', {cause: error});
  }
}

app.models.streamResources = new StreamResources(app.config as StreamResourcesOptions);

app.websocket('/v0/:key').to('resource#connect').name('connect_resource');
app.get('/status').to('status#show').name('status');

// npm runs the command through a symlink, which app.start() would take for an import and do nothing
if (process.argv[1] !== undefined) process.argv[1] = realpathSync(process.argv[1]);

app.start();
