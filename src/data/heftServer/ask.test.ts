const serverFor = (address?: string): string => {
  let server = '';
  jest.isolateModules(() => {
    if (address === undefined) delete process.env.EXPO_PUBLIC_HEFT_SERVER;
    else process.env.EXPO_PUBLIC_HEFT_SERVER = address;
    server = jest.requireActual<typeof import('./ask')>('./ask').SERVER;
  });
  return server;
};
afterEach(() => delete process.env.EXPO_PUBLIC_HEFT_SERVER);

it('talks to Heft’s server, and on a test link to the server that gave the app', () => {
  expect(serverFor()).toBe('https://heft.zeynepdenizgundogan.workers.dev');
  expect(serverFor('same')).toBe('');
});
