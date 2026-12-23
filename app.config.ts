import type { ExpoConfig } from 'expo/config';

// GitHub Actions sets GITHUB_REPOSITORY ("owner/repo"). GitHub Pages serves the
// app from "/repo", so the web export needs that prefix. Elsewhere it is unset.
const repoName = process.env.GITHUB_REPOSITORY?.split('/')[1];

const config: ExpoConfig = {
  name: 'Heft',
  slug: 'heft',
  version: '0.1.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  scheme: 'heft',
  userInterfaceStyle: 'automatic',
  ios: { supportsTablet: true },
  android: {
    adaptiveIcon: { foregroundImage: './assets/icon-foreground.png', backgroundColor: '#2447C5' },
  },
  web: { output: 'single', favicon: './assets/favicon.png' },
  plugins: [
    // One bundle on the web: tabs open instantly and nothing is fetched later.
    ['expo-router', { asyncRoutes: { web: false } }],
    'expo-sqlite',
    [
      'expo-splash-screen',
      {
        image: './assets/icon-foreground.png',
        imageWidth: 200,
        backgroundColor: '#2447C5',
      },
    ],
  ],
  experiments: {
    baseUrl: repoName ? `/${repoName}` : undefined,
  },
};

export default config;
