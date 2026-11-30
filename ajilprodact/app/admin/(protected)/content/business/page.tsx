import { getBusinessInfo } from '@/lib/cms/content';
import BusinessInfoEditor from './BusinessInfoEditor';

export default async function BusinessInfoPage() {
  const info = await getBusinessInfo();
  return <BusinessInfoEditor info={info} />;
}
