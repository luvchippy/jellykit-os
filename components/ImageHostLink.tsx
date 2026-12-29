import { Icon } from './icons';
import { IMAGEBED_URL, imagebedHost } from '@/lib/imagebed-client';

/**
 * Link to the image host configured by the build-time `imagebed` environment
 * variable (see lib/imagebed-client.ts); defaults to https://img.luvz.top.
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
  const text = labelTemplate ? labelTemplate.replace('{host}', imagebedHost(IMAGEBED_URL)) : (label || '');

  return (
    <a className={className} href={IMAGEBED_URL} target="_blank" rel="noreferrer">
      <Icon name="upload" size={iconSize} />
      {text}
    </a>
  );
}
