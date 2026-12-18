import { ShellClient } from '@/components/ShellClient';
import { HomePageView } from '@/components/HomePageView';
import { DICT } from '@/lib/i18n';

export default function Page() {
  return (
    <ShellClient locale="en" crumb={DICT.en.nav.home} home="/">
      <HomePageView locale="en" />
    </ShellClient>
  );
}
