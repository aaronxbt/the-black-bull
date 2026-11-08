import SiteLayout from '../../src/components/SiteLayout';
import TokenDataPage from '../../src/components/TokenDataPage';

export default function TokenDataRoute() {
  return (
    <SiteLayout currentPage="token-data">
      <TokenDataPage />
    </SiteLayout>
  );
}
