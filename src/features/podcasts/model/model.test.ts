import { ServerError } from '@/data';
import { strings } from '@/shared/strings';

import { explain, explainListening } from './explain';
import { describeEpisode, formatTime } from './format';
import { sentenceAtTime } from './sentenceAtTime';

const sentences = [
  { start: 0, end: 2, text: 'Eins.' },
  { start: 2, end: 4, text: 'Zwei.' },
  { start: 9, end: 12, text: 'Drei.' },
];

it.each([
  [0, 0],
  [1.99, 0],
  [2, 1],
  [6, 1],
  [9, 2],
  [500, 2],
])('at %s s the current sentence is number %s', (time, index) => {
  expect(sentenceAtTime(sentences, time)).toBe(index);
});

it('has no current sentence before the first one starts, or without a transcript', () => {
  expect(sentenceAtTime([{ start: 3, end: 4, text: 'Spät.' }], 1)).toBe(-1);
  expect(sentenceAtTime([], 1)).toBe(-1);
});

it('writes times the way a player does', () => {
  expect([0, 9.7, 61, 3725].map(formatTime)).toEqual(['0:00', '0:09', '1:01', '1:02:05']);
});

it('describes an episode with what the feed knows about it', () => {
  expect(describeEpisode({ date: '2026-12-19', seconds: 1743 })).toBe('19 Dec 2026 · 29 min');
  expect(describeEpisode({ date: null, seconds: null })).toBe('');
});

it('explains a problem in words the user understands', () => {
  const { problems } = strings.podcasts;
  expect(explain(new ServerError('offline'))).toBe(problems.offline);
  expect(explain(new ServerError('quota', '22:05'))).toBe(problems.quotaUntil(22, 5));
  expect(explain(new ServerError('quota'))).toBe(problems.quota);
  expect(explain(new ServerError('other', 'The file is too large.'))).toBe('The file is too large.');
  expect(explain(new ServerError('other'))).toBe(problems.other);
  expect(explain(new ServerError('noAudio'))).toBe(problems.noAudio);
  expect(explainListening(new ServerError('offline'))).toBe(strings.listen.needsInternet);
  expect(explainListening(new ServerError('noAudio'))).toBe(problems.noAudio);
  expect(explain(new Error('QuotaExceededError'))).toBe(problems.storage);
});
