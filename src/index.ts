#!/usr/bin/env node
import mojo, {jsonConfigPlugin} from '@mojojs/core';
import StreamResources, {type StreamResourcesOptions} from './models/stream-resources.ts';

export const app: ReturnType<typeof mojo> = mojo();

// config.json (or config.<mode>.json) from the working directory, if present; the default would be app.home,
// which is inside node_modules once installed
app.plugin(jsonConfigPlugin, {file: `${process.cwd()}/config.json`});

app.models.streamResources = new StreamResources(app.config as StreamResourcesOptions);

app.websocket('/v0/:key').to('resource#connect').name('connect_resource');

app.start();
