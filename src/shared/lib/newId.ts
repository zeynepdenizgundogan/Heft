/** For a new word or sentence. A removed id never comes back, because other devices are told to remove it. */
export const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
