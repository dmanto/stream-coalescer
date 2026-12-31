import {readFile} from 'node:fs/promises';
import type {MojoContext} from '@mojojs/core';

export default class StatusController {
  // only informative, nothing else in the server depends on it
  async show(ctx: MojoContext): Promise<void> {
    const msg = await unavailableReason(ctx.config.readyFile, ctx.config.readyPattern);
    if (msg === undefined) await ctx.render({json: {status: 'ok'}});
    else await ctx.render({json: {status: 'unavailable', msg}, status: 503});
  }
}

// the reasons are public, so they don't include the path or the contents of the file
async function unavailableReason(readyFile?: string, readyPattern?: string): Promise<string | undefined> {
  if (readyFile === undefined) return undefined;

  let contents: string;
  try {
    contents = await readFile(readyFile, 'utf8'); // on every request, so changes need no restart
  } catch {
    return 'readyFile could not be read';
  }

  if (readyPattern === undefined || new RegExp(readyPattern).test(contents)) return undefined;
  return 'readyFile does not match readyPattern';
}
