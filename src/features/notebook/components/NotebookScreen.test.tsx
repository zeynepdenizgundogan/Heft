import { fireEvent, screen } from '@testing-library/react-native';

import type { SavedSentence } from '@/data';
import { memoryData, renderApp } from '@/testing';

const sentence: SavedSentence = {
  id: 's', createdAt: 1, text: 'Er bleibt zu Hause, weil er krank ist.', from: 'Das rote Heft',
  mark: { textId: 'gone', color: 'yellow', start: { part: 0, offset: 0 }, end: { part: 0, offset: 38 } },
};

it('explains the grammar of a kept sentence', async () => {
  await renderApp(memoryData({ sentences: [sentence] }), '/notebook?section=sentences');
  await fireEvent.press(await screen.findByRole('button', { name: /^Er bleibt zu Hause/ }));
  expect(screen.getByRole('header', { name: 'Grammar' })).toBeTruthy();
  expect(screen.getByText('weil … ist')).toBeTruthy();
});
