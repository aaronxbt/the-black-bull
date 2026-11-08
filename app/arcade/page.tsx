import App from '../../src/App';
import SiteLayout from '../../src/components/SiteLayout';

export default function ArcadePage() {
  return (
    <SiteLayout currentPage="arcade">
      <App />
    </SiteLayout>
  );
}
