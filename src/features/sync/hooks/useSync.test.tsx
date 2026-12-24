import { act, fireEvent, screen } from '@testing-library/react-native';

import { ServerError, type SavedWord } from '@/data';
import type { Sync, SyncResult } from '@/data/sync/sync';
import { strings } from '@/shared/strings';
import { memoryData, OWNER, renderApp } from '@/testing';

const word: SavedWord = {
  id: 'w', word: 'der Zug', meaning: 'train', sentence: '', textId: 't', createdAt: 1,
};
const fine: SyncResult = { full: false };
const sync = jest.fn<Promise<SyncResult>, Parameters<Sync>>();
const pass = (ms: number) => act(async () => jest.advanceTimersByTime(ms));

beforeEach(() => {
  jest.useFakeTimers();
  sync.mockReset().mockResolvedValue(fine);
});
afterEach(() => jest.useRealTimers());

it('syncs when Heft opens, and shows what another device has saved', async () => {
  const stored = memoryData({ sync });
  await renderApp(stored, '/notebook');
  expect(sync).toHaveBeenCalledWith(OWNER, expect.anything());
  expect(await screen.findByText(strings.words.empty)).toBeTruthy();
  stored.words.list = async () => [word];
  await act(async () => sync.mock.calls[0]![1]!.onNews!());
  expect(await screen.findByText(word.meaning)).toBeTruthy();
  await pass(10_000);
  expect(sync).toHaveBeenCalledTimes(1);
});

it('sends several changes together, soon after the last one', async () => {
  const stored = memoryData({ sync });
  await renderApp(stored, '/notebook');
  await act(async () => {
    await stored.words.put(word);
    await stored.words.put({ ...word, id: 'v' });
  });
  expect(sync).toHaveBeenCalledTimes(1);
  await pass(2_000);
  expect(sync).toHaveBeenCalledTimes(2);
});

it('tries again after a while without internet, and says so next to the account', async () => {
  sync.mockRejectedValueOnce(new ServerError('offline'));
  await renderApp(memoryData({ sync }), '/');
  await fireEvent.press(await screen.findByRole('button', { name: strings.account.open }));
  expect(screen.getByText(strings.sync.waiting)).toBeTruthy();
  await pass(60_000);
  expect(sync).toHaveBeenCalledTimes(2);
  expect(screen.getByText(strings.sync.done)).toBeTruthy();
});

it('shows the log-in page when the server ended the session', async () => {
  sync.mockRejectedValueOnce(new ServerError('signedOut'));
  await renderApp(memoryData({ sync }), '/');
  expect(await screen.findByText(strings.account.expired)).toBeTruthy();
});

it('says in the library when the server is full', async () => {
  sync.mockResolvedValue({ full: true });
  await renderApp(memoryData({ sync }), '/library');
  expect(await screen.findByText(strings.sync.full)).toBeTruthy();
});
