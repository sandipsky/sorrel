import { Button } from '@/components/ui';
import type { IHeroSection } from '../home.types';
import './Hero.scss';

/** The mockup's `.hero`: one framed photograph, copy bottom-left. The page's h1. */
export const Hero = ({ section }: { section: IHeroSection }) => (
  <section className="hero" aria-labelledby="hero-title">
    <div className="hero-frame">
      <img className="hero-img" src={section.image} alt="" width={2000} height={1100} fetchPriority="high" />
      <div className="hero-body">
        {section.eyebrow && <span className="eyebrow plain">{section.eyebrow}</span>}
        <h1 className="display-l" id="hero-title">
          {section.title}
        </h1>
        {section.text && <p className="hero-lead">{section.text}</p>}
        {section.cta && (
          <Button variant="inverse" size="lg" href={section.cta.href}>
            {section.cta.label}
          </Button>
        )}
      </div>
    </div>
  </section>
);

/** The hero's frame while the content loads, so the page doesn't jump. */
export const HeroSkeleton = () => (
  <section className="hero" aria-hidden="true">
    <div className="hero-frame is-loading" />
  </section>
);
