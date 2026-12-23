import { File, Paths } from 'expo-file-system';

import type { AudioFiles } from './repositories';

const audioFile = (id: string) => new File(Paths.document, 'episodes', `${id}.mp3`);

export const audioFiles: AudioFiles = {
  async write(id, audio) {
    const file = audioFile(id);
    file.create({ intermediates: true, overwrite: true });
    file.write(new Uint8Array(audio));
  },
  async read(id) {
    const file = audioFile(id);
    return file.exists ? file.arrayBuffer() : null;
  },
  uri(id) {
    const file = audioFile(id);
    return file.exists ? file.uri : null;
  },
  async remove(id) {
    const file = audioFile(id);
    if (file.exists) file.delete();
  },
};
