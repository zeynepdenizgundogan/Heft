export interface PickedFile {
  name: string;
  file: ArrayBuffer;
}

/** Phones have no books, see `openBooks`. */
export const pickPdf = async (): Promise<PickedFile | null> => null;
