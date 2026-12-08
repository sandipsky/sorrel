import { HrefLink, Icon } from '@/components/ui';
import './PromoTile.scss';

/** The mockup's `.promo-tile`: an editorial tile dropped into the grid on an unfiltered listing. Spans two cards. */
export const PromoTile = ({ href }: { href: string }) => (
  <HrefLink className="promo-tile on-dark" href={href}>
    <div className="promo-tile-body">
      <div>
        <span className="eyebrow">The Knit Shop</span>
        <h2 className="h2">
          Wool for the <em>cold</em> months
        </h2>
        <p>Merino and lambswool, knitted in Porto. Free repairs for life.</p>
      </div>
      <span className="link-arrow">
        Shop knitwear <Icon name="arrow-right" />
      </span>
    </div>
    <div className="media">
      <img
        src="https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=700&h=900&q=72"
        alt=""
        loading="lazy"
      />
    </div>
  </HrefLink>
);
