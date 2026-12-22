import { ShellClient } from '@/components/ShellClient';
import { DocsView } from '@/components/DocsView';
import { DICT } from '@/lib/i18n';

export default function Page() {
  const t = DICT.zh;
  return (
    <ShellClient locale="zh" crumb={t.footer.docs} home="/">
      <DocsView locale="zh" />
    </ShellClient>
  );
}