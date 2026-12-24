import { useEffect, useRef } from 'react';

import type { Size } from '../hooks/useSize.web';

/** The size is known before the picture is there, so the text around it does not move. */
export function Picture({ file, alt, width, height }: Size & { file: ArrayBuffer; alt: string }) {
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const address = URL.createObjectURL(new Blob([file], { type: 'image/jpeg' }));
    image.current!.src = address;
    return () => URL.revokeObjectURL(address);
  }, [file]);
  return <img ref={image} alt={alt} width={width} height={height} style={{ display: 'block' }} />;
}
