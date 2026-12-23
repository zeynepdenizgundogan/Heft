import { fireEvent, screen } from '@testing-library/react-native';

import { strings } from '@/shared/strings';
import { memoryData, renderApp } from '@/testing';

it('offers the first text, then continues the one that was opened', async () => {
  await renderApp(memoryData(), '/');
  await fireEvent.press(await screen.findByText(strings.today.startReading));
  expect(screen).toHavePathname('/reader/das-rote-heft');
  await fireEvent.press(await screen.findByRole('button', { name: strings.common.back }));
  expect(await screen.findByText(strings.today.continueReading)).toBeTruthy();
});

it('works with an empty library', async () => {
  await renderApp(memoryData({ library: [] }), '/');
  expect(await screen.findByText(strings.today.noTexts)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: strings.today.openLibrary }));
  expect(screen).toHavePathname('/library');
  expect(screen.getByText(strings.library.empty)).toBeTruthy();
});

it('says that adding files comes later', async () => {
  await renderApp(memoryData(), '/library');
  await fireEvent.press(await screen.findByRole('button', { name: strings.library.addFile }));
  expect(screen.getByText(strings.library.addFileLater)).toBeTruthy();
});
