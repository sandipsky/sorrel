import { Icon, type IconName } from '@/components/ui';
import type { IWhySection } from '../home.types';
import './WhyChooseUs.scss';

/** An icon and a line of detail for each promise the CMS lists, matched on a keyword. */
const DETAILS: { match: RegExp; icon: IconName; text: string }[] = [
  {
    match: /deliver/i,
    icon: 'truck',
    text: 'Orders placed before 2pm leave the same day. Most arrive in two to four working days.',
  },
  {
    match: /shipping/i,
    icon: 'package',
    text: 'Standard shipping is free on every order over $150, with tracking all the way.',
  },
  {
    match: /return/i,
    icon: 'returns',
    text: 'Thirty days to decide, with a free returns label in the box. Try it at home, properly.',
  },
  { match: /repair/i, icon: 'scissors', text: 'Seams, zips and buttons mended for free, for as long as you own it.' },
];

/** The mockup's `.why`: "Why choose us", three promises with icons. */
export const WhyChooseUs = ({ section }: { section: IWhySection }) => (
  <section className="section flush-top" aria-labelledby="why-title">
    <div className="container why">
      <h2 className="eyebrow plain" id="why-title">
        Why choose us
      </h2>
      <ul className="why-list">
        {section.items.map((item) => {
          const detail = DETAILS.find((d) => d.match.test(item));
          return (
            <li key={item}>
              <span className="why-icon">
                <Icon name={detail?.icon ?? 'check'} size="sm" />
              </span>
              <div>
                <h3 className="h4">{item}</h3>
                {detail && <p className="muted">{detail.text}</p>}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  </section>
);
