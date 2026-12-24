import type { Account } from './account';
import type { Bookshelf } from './bookshelf';
import type { EpisodeFiles } from './episodeFiles';
import type { Notebook } from './notebook';

export interface Env {
  ACCOUNT: DurableObjectNamespace<Account>;
  NOTEBOOK: DurableObjectNamespace<Notebook>;
  EPISODE_FILES: DurableObjectNamespace<EpisodeFiles>;
  BOOKSHELF: DurableObjectNamespace<Bookshelf>;
  /** The files in `worker/dictionary/`. On a test link the app is in its `site/`. */
  DICTIONARY: Fetcher;
  ORIGINS: string;
  /** Only a test link has it. */
  TEST_LINK?: string;
  /** Secrets. Missing until they are typed into Cloudflare's dashboard. */
  OWNER_EMAIL?: string;
  HF_TOKEN?: string;
  /** Set to a new text to let the owner sign up again, for example after forgetting the password. */
  SIGN_UP_AGAIN?: string;
}

/** There is one owner, so there is one notebook and one bookshelf. */
export const notebookOf = (env: Env) => env.NOTEBOOK.get(env.NOTEBOOK.idFromName('owner'));

export const bookshelfOf = (env: Env) => env.BOOKSHELF.get(env.BOOKSHELF.idFromName('owner'));

export const filesOf = (env: Env, episodeId: string) =>
  env.EPISODE_FILES.get(env.EPISODE_FILES.idFromName(episodeId));
