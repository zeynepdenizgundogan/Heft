/** A JPEG file, and where it is on the page: from the left, from below, its width and height in points. */
interface PdfPicture {
  jpeg: Buffer;
  pixels: [width: number, height: number];
  place: [x: number, y: number, width: number, height: number];
}

interface PdfPage {
  /** A line with `#` in front is large. One with a place, in points from the left and from above, moves no other. */
  lines: (string | { text: string; x: number; y: number })[];
  /** Thin lines, each from the left and from above, and how long it is. */
  rules?: [number, number, number][];
  picture?: PdfPicture;
}

const [WIDTH, HEIGHT] = [420, 595];

/** Makes a small PDF with these pages. No PDF file may be in the repo. */
export function makePdf(pages: PdfPage[]): Buffer {
  const objects: (string | Buffer)[] = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${4 + i * 3} 0 R`).join(' ')}] >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
  ];
  for (const [index, { lines, rules = [], picture }] of pages.entries()) {
    const [content, image] = [5 + index * 3, 6 + index * 3];
    let below = HEIGHT - 60;
    const write = (words: string, size: number, x: number, y: number) =>
      `BT /F1 ${size} Tf ${x} ${y} Td (${words.replace(/[()\\]/g, '\\$&')}) Tj ET`;
    const text = lines.map((line) => {
      if (typeof line !== 'string') return write(line.text, 12, line.x, HEIGHT - line.y);
      const [size, words] = line.startsWith('#') ? [22, line.slice(1)] : [12, line];
      below -= size * 1.5;
      return write(words, size, 40, below);
    });
    for (const [x, y, length] of rules) text.push(`0.7 w ${x} ${HEIGHT - y} m ${x + length} ${HEIGHT - y} l S`);
    if (picture) {
      const [x, y, width, height] = picture.place;
      text.push(`q ${width} 0 0 ${height} ${x} ${y} cm /Im Do Q`);
    }
    const stream = text.join('\n');
    const [width, height] = picture?.pixels ?? [1, 1];
    const jpeg = picture?.jpeg ?? Buffer.from([0]);
    const kind = picture ? '/ColorSpace /DeviceRGB /Filter /DCTDecode' : '/ColorSpace /DeviceGray';
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${WIDTH} ${HEIGHT}] /Contents ${content} 0 R /Resources << /Font << /F1 3 0 R >> /XObject << /Im ${image} 0 R >> >> >>`,
      `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
      Buffer.concat([
        Buffer.from(
          `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /BitsPerComponent 8 ${kind} /Length ${jpeg.length} >>\nstream\n`,
        ),
        jpeg,
        Buffer.from('\nendstream'),
      ]),
    );
  }
  const file: Buffer[] = [Buffer.from('%PDF-1.4\n')];
  let length = file[0]!.length;
  const places = objects.map((object, index) => {
    const place = length;
    const body = typeof object === 'string' ? Buffer.from(object, 'latin1') : object;
    const whole = Buffer.concat([Buffer.from(`${index + 1} 0 obj\n`), body, Buffer.from('\nendobj\n')]);
    file.push(whole);
    length += whole.length;
    return `${String(place).padStart(10, '0')} 00000 n \n`;
  });
  const table = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${places.join('')}`;
  const end = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${length}\n%%EOF\n`;
  return Buffer.concat([...file, Buffer.from(table + end)]);
}
