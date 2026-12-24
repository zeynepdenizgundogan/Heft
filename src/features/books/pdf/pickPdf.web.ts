import type { PickedFile } from './pickPdf';

/** Lets the user choose a file. Null when they change their mind. */
export function pickPdf(): Promise<PickedFile | null> {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'application/pdf,.pdf';
  return new Promise((resolve, reject) => {
    input.addEventListener('cancel', () => resolve(null));
    input.addEventListener('change', () => {
      const file = input.files?.[0];
      if (!file) return resolve(null);
      file.arrayBuffer().then((data) => resolve({ name: file.name, file: data }), reject);
    });
    input.click();
  });
}
