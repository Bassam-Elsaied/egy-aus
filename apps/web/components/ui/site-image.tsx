import Image from 'next/image';
import { mediaSrc } from '@/lib/utils';

export function SiteImage({
  src,
  alt,
  width,
  height,
  className,
  preload,
  sizes,
}: {
  src: string;
  alt: string;
  width: number;
  height: number;
  className?: string;
  preload?: boolean;
  sizes?: string;
}) {
  const resolved = mediaSrc(src);
  const remote = /^https:\/\//.test(resolved);
  return (
    <Image
      src={resolved}
      alt={alt}
      width={width}
      height={height}
      className={className}
      sizes={sizes}
      preload={preload}
      loading={preload ? 'eager' : 'lazy'}
      fetchPriority={preload ? 'high' : 'auto'}
      unoptimized={resolved.startsWith('/api/') || remote}
    />
  );
}
