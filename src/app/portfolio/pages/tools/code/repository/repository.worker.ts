/// <reference lib="webworker" />
import { readRepo } from './git-repo';
import {
  RepoError,
  type RepoMessage_t,
  type RepoSource_t
} from './repository.types';

const PROGRESS_MS = 100;

const send = (message: RepoMessage_t) => postMessage(message);

addEventListener(
  'message',
  async ({
    data: { name, source }
  }: MessageEvent<{ name: string; source: RepoSource_t }>) => {
    let last = 0;
    try {
      const repo = await readRepo(source, (done, total) => {
        const now = performance.now();
        if (now - last < PROGRESS_MS) return;
        last = now;
        send({ kind: 'progress', done, total });
      });
      send({ kind: 'done', repo: { name, ...repo } });
    } catch (error) {
      const code = error instanceof RepoError ? error.code : 'unreadable';
      send({ kind: 'error', code });
    }
  }
);
