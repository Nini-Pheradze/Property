import HeroSearch from '@/components/home/HeroSearch';
import { CategoriesSection, CtaSection, FeaturedSection, LatestSection } from '@/components/home/HomeSections';

export default function HomePage() {
  return (
    <>
      <HeroSearch />
      <FeaturedSection />
      <CategoriesSection />
      <LatestSection />
      <CtaSection />
    </>
  );
}
