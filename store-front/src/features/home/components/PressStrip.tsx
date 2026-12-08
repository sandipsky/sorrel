import { cx } from '@/lib';
import type { IPressSection } from '../home.types';
import './PressStrip.scss';

/** Each name is set in its own type, in turn, so the strip reads as a row of mastheads. */
const STYLES = ['serif', 'wide', 'italic', 'mono'] as const;

/** The mockup's `.press`: "As featured in", six bordered tiles. */
export const PressStrip = ({ section }: { section: IPressSection }) => (
  <section className="press" aria-label="As featured in">
    <ul className="press-list">
      {section.logos.map((name, i) => {
        const style = STYLES[i % STYLES.length];
        return (
          <li key={name} className={cx('press-item', style)}>
            {style === 'wide' || style === 'mono' ? name.toUpperCase() : name}
          </li>
        );
      })}
    </ul>
  </section>
);
