import { HrefLink } from '@/components/ui';
import type { ITilesSection } from '../home.types';
import './PromoTiles.scss';

/** Photography and copy for the department tiles; the CMS sends only a title and a link. */
const ART: Record<string, { image: string; heading: string }> = {
  women: {
    image: 'https://images.unsplash.com/photo-1539533018447-63fcce2678e3?auto=format&fit=crop&w=1100&h=800&q=74',
    heading: 'Coats for the cold months',
  },
  men: {
    image: 'https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?auto=format&fit=crop&w=1100&h=800&q=74',
    heading: 'Soft tailoring, undone',
  },
};

const artFor = (href: string) => ART[/department=(\w+)|\/shop\/(\w+)/.exec(href)?.slice(1).find(Boolean) ?? ''];

/** The mockup's `.tiles`: two photographs side by side, each a way into a department. */
export const PromoTiles = ({ section }: { section: ITilesSection }) => (
  <section className="section flush-top" aria-label="Collections">
    <div className="container tiles">
      {section.tiles.map((tile) => {
        const art = artFor(tile.href);
        const image = tile.image ?? art?.image;
        return (
          <HrefLink key={tile.href} className="tile" href={tile.href}>
            {image && <img src={image} alt="" loading="lazy" width={1100} height={800} />}
            <div className="tile-body">
              <span className="eyebrow plain">New collections</span>
              <h2 className="h1">{art?.heading ?? tile.title}</h2>
              <p>Find your layer.</p>
              <span className="btn inverse">Shop {tile.title.toLowerCase()}</span>
            </div>
          </HrefLink>
        );
      })}
    </div>
  </section>
);
