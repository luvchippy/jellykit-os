import { ShellClient } from '@/components/ShellClient';
import { HomePageView } from '@/components/HomePageView';
import { DICT } from '@/lib/i18n';

export default function Page() {
  return (
    <ShellClient locale="zh" crumb={DICT.zh.nav.home} home="/">
      <HomePageView locale="zh" />
    </ShellClient>
  );
}
