import { readFileSync } from 'node:fs';

export const ORIGIN = 'http://localhost:4173';
const base = /src="([^"]*)\/_expo\//.exec(readFileSync('dist/index.html', 'utf8'))?.[1] ?? '';
export const HOME = `${ORIGIN}${base}`;
