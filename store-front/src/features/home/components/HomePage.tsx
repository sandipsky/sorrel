import { Alert, Button } from '@/components/ui';
import { usePageTitle } from '@/features/content';
import { useHome } from '../home.query';
import type { IHomeSection } from '../home.types';
import { CollectionBanner } from './CollectionBanner';
import { Hero, HeroSkeleton } from './Hero';
import { PressStrip } from './PressStrip';
import { ProductSection } from './ProductSection';
import { PromoTiles } from './PromoTiles';
import { Reviews } from './Reviews';
import { WhyChooseUs } from './WhyChooseUs';

const renderSection = (section: IHomeSection, i: number, sections: IHomeSection[]) => {
  const key = `${section.type}-${i}`;
  switch (section.type) {
    case 'hero':
      return <Hero key={key} section={section} />;
    case 'press':
      return <PressStrip key={key} section={section} />;
    case 'products': {
      const next = sections[i + 1];
      const isLastRail = !sections.slice(i + 1).some((s) => s.type === 'products');
      return (
        <ProductSection key={key} section={section} flushBottom={next?.type === 'products'} more={isLastRail} />
      );
    }
    case 'banner':
      return <CollectionBanner key={key} section={section} />;
    case 'reviews':
      return <Reviews key={key} section={section} />;
    case 'tiles':
      return <PromoTiles key={key} section={section} />;
    case 'why':
      return <WhyChooseUs key={key} section={section} />;
    default:
      // A section type this build doesn't know yet: skip it rather than break the page.
      return null;
  }
};

/** The home page: the sections GET /content/home returns, in order. */
export const HomePage = () => {
  usePageTitle(null);
  const { data, isPending, isError, refetch } = useHome();

  if (isPending) return <HeroSkeleton />;

  if (isError) {
    return (
      <div className="container section">
        <Alert tone="danger" title="The home page didn’t load.">
          <p>Check your connection and try again, or head straight to the shop.</p>
          <div className="row wrap mt-4">
            <Button size="sm" onClick={() => void refetch()}>
              Try again
            </Button>
            <Button size="sm" variant="secondary" href="/shop">
              Shop all
            </Button>
          </div>
        </Alert>
      </div>
    );
  }

  return <>{data.sections.map((s, i, all) => renderSection(s, i, all))}</>;
};
