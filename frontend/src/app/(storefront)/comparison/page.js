import ComparisonSection from '@/components/home/ComparisonSection';
import KitchenProcessSection from '@/components/home/KitchenProcessSection';

export const metadata = {
  title: 'Praso vs. Dry Kibble | Comparison',
  description:
    'See how Praso Fresh Meals compare against traditional extruded dry kibble across ingredients, cooking method, natural moisture, preservatives, and digestibility.',
};

export default function ComparisonPage() {
  return (
    <>
      <ComparisonSection />
      <KitchenProcessSection />
    </>
  );
}
