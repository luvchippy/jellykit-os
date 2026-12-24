'use client';

import { useEffect, useState } from 'react';
import { Icon } from './icons';
import { FALLBACK_IMAGEBED, fetchImagebed, imagebedHost } from '@/lib/imagebed-client';

/**
 * Link to the image host. The URL comes from the Worker's `imagebed` variable
 * (see lib/imagebed-client.ts); the placeholder is shown until it loads.
 * `labelTemplate` may contain `{host}`, replaced with the configured hostname.
 */
export function ImageHostLink({
  className,
  label,
  labelTemplate,
  iconSize = 15,
}: {
  className?: string;
  label?: string;
  labelTemplate?: string;
  iconSize?: number;
}) {
  const [url, setUrl] = useState(FALLBACK_IMAGEBED);

  useEffect(() => {
    let cancelled = false;
    fetchImagebed().then((next) => {
      if (!cancelled) setUrl(next);
    });
    return () => { cancelled = true; };
  }, []);

  const text = labelTemplate ? labelTemplate.replace('{host}', imagebedHost(url)) : (label || '');

  return (
    <a className={className} href={url} target="_blank" rel="noreferrer">
      <Icon name="upload" size={iconSize} />
      {text}
    </a>
  );
}
