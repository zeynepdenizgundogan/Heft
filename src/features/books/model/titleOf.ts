/** A title to start with, from the name of the file: "Der_Zug.pdf". */
export const titleOf = (fileName: string): string =>
  fileName.replace(/\.pdf$/i, '').replace(/[_\s]+/g, ' ').trim();
