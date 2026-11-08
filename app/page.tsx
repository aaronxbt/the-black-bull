import HomePage from '../src/components/HomePage';
import SiteLayout from '../src/components/SiteLayout';

export default function Page() {
  return (
    <SiteLayout showNavigation={false}>
      <HomePage />
    </SiteLayout>
  );
}
