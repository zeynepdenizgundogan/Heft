import { fireEvent, screen } from '@testing-library/react-native';

import { ServerError, type Account } from '@/data';
import { strings } from '@/shared/strings';
import { memoryData, OWNER, renderApp } from '@/testing';

const { account: words } = strings;
const PASSWORD = 'grüner Zug im Mai';

const press = async (name: string) => fireEvent.press(await screen.findByRole('button', { name }));

async function fill(password: string) {
  await fireEvent.changeText(await screen.findByLabelText(words.email), OWNER.email);
  await fireEvent.changeText(screen.getByLabelText(words.password), password);
}

it('shows nothing of the notebook before logging in, and opens the page that was asked for', async () => {
  const logIn: Account['logIn'] = async ({ password }) => {
    if (password !== PASSWORD) throw new ServerError('wrong');
    return OWNER;
  };
  await renderApp(memoryData({ session: null, account: { logIn } }), '/library');
  expect(await screen.findByText(words.logIn.intro)).toBeTruthy();
  expect(screen.queryByText(strings.library.texts)).toBeNull();

  await press(words.logIn.submit);
  expect(await screen.findByText(words.problems.noEmail)).toBeTruthy();
  await fill('wrong password');
  await press(words.logIn.submit);
  expect(await screen.findByText(words.problems.wrong)).toBeTruthy();
  await fill(PASSWORD);
  await press(words.logIn.submit);
  expect(await screen.findByText(strings.library.texts)).toBeTruthy();
});

it('stays signed in only when the box is checked', async () => {
  const logIn = jest.fn(async () => OWNER);
  const data = memoryData({ session: null, account: { logIn } });
  const keep = jest.spyOn(data.sessions, 'keep');
  await renderApp(data, '/');
  const box = await screen.findByRole('checkbox');
  expect(box.props['aria-checked'] ?? box.props.accessibilityState?.checked).toBe(false);
  await fireEvent.press(box);
  await fill(PASSWORD);
  await press(words.logIn.submit);
  await screen.findByText(strings.tabs.today);
  expect(logIn).toHaveBeenCalledWith({ email: OWNER.email, password: PASSWORD, stay: true });
  expect(keep).toHaveBeenCalledWith(OWNER, true);
});

it('creates the account, and explains why it cannot', async () => {
  const signUp = jest
    .fn<Promise<typeof OWNER>, []>()
    .mockRejectedValueOnce(new ServerError('weak'))
    .mockRejectedValueOnce(new ServerError('notOwner'))
    .mockRejectedValueOnce(new ServerError('offline'))
    .mockResolvedValueOnce(OWNER);
  await renderApp(memoryData({ session: null, account: { signUp } }), '/');
  await press(words.logIn.other);
  expect(await screen.findByText(words.passwordHint)).toBeTruthy();
  await fill('short');
  for (const problem of ['weak', 'notOwner', 'offlineNew'] as const) {
    await press(words.signUp.submit);
    expect(await screen.findByText(words.problems[problem])).toBeTruthy();
  }
  await press(words.signUp.submit);
  expect(await screen.findByText(strings.tabs.today)).toBeTruthy();
});

it('logs out from Today, even without internet, and deletes no word', async () => {
  const word = {
    id: 'a', word: 'der Bahnhof', meaning: 'train station', sentence: '', textId: 't', createdAt: 1,
  };
  const logOut = jest.fn(() => Promise.reject(new ServerError('offline')));
  const data = memoryData({ words: [word], account: { logOut } });
  await renderApp(data, '/');
  await press(words.open);
  expect(await screen.findByText(OWNER.email)).toBeTruthy();
  await press(words.logOut);
  expect(await screen.findByText(words.logIn.intro)).toBeTruthy();
  expect(logOut).toHaveBeenCalledWith(OWNER);
  expect(await data.sessions.load()).toBeNull();
  expect(await data.words.list()).toEqual([word]);
});

it('shows the password when asked', async () => {
  await renderApp(memoryData({ session: null }), '/');
  expect((await screen.findByLabelText(words.password)).props.secureTextEntry).toBe(true);
  await press(words.showPassword);
  expect(screen.getByLabelText(words.password).props.secureTextEntry).toBe(false);
});

it('opens even when this device has no room to keep the session', async () => {
  const data = memoryData({ session: null, account: { logIn: async () => OWNER } });
  data.sessions.keep = () => Promise.reject(new Error('QuotaExceededError'));
  await renderApp(data, '/');
  await fill(PASSWORD);
  await press(words.logIn.submit);
  expect(await screen.findByText(strings.tabs.today)).toBeTruthy();
});
