import SiteLayout from '../../src/components/SiteLayout';
import WalletLookupPage from '../../src/components/WalletLookupPage';

export default function BalanceLookupRoute() {
  return (
    <SiteLayout currentPage="balance-lookup">
      <WalletLookupPage />
    </SiteLayout>
  );
}
