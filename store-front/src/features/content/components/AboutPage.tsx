import { Button, LinkArrow } from '@/components/ui';
import { usePageTitle } from '../usePageTitle';
import './AboutPage.scss';

// The story is editorial and designed (mockup/about.html), so it lives here rather than in GET /pages/story,
// whose body is a single block of rich text.

const img = (id: string, w: number, h: number, extra = '') =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&h=${h}&q=72${extra}`;

const STATS = [
  { value: '94', unit: '%', text: 'of the collection is organic cotton, wool or linen' },
  { value: '11', text: 'mills and workshops, each one we’ve visited in person' },
  { value: '3,208', text: 'pieces repaired for free since we opened' },
  { value: '0', text: 'unsold garments burned or sent to landfill' },
];

const MATERIALS = [
  {
    title: 'Traceable wool',
    text: 'Merino and lambswool from farms we can name, spun and knitted by a family mill outside Porto.',
    image: img('photo-1558769132-cb1aea458c5e', 900, 600, '&crop=focalpoint&fp-x=0.6&fp-y=0.6&fp-z=1.6'),
    facts: [
      ['Origin', 'Portugal · Scotland'],
      ['Certified', 'RWS'],
      ['Care', 'Air often, wash rarely'],
    ],
  },
  {
    title: 'Organic cotton',
    text: 'Long-staple and rain-fed. Heavier than you’re used to, so tees hold their shape after a hundred washes.',
    image: img('photo-1523381210434-271e8be1f52b', 900, 600),
    facts: [
      ['Origin', 'Türkiye · India'],
      ['Certified', 'GOTS'],
      ['Care', '30° wash, line dry'],
    ],
  },
  {
    title: 'Waxed cotton',
    text: 'Woven and waxed in Dundee since 1864. Sheds rain, marks with wear, and can be re-proofed indefinitely.',
    image: img('photo-1544022613-e87ca75a784a', 900, 600, '&crop=focalpoint&fp-x=0.6&fp-y=0.55&fp-z=2.2'),
    facts: [
      ['Origin', 'Scotland'],
      ['Finish', 'Beeswax blend'],
      ['Care', 'Sponge clean, rewax'],
    ],
  },
];

const REPAIR_STEPS = [
  { title: 'Tell us what’s wrong', text: 'Book from your order history or send a photo. Takes two minutes.' },
  { title: 'Post it, free', text: 'We email a prepaid label. Any box will do.' },
  { title: 'Back in about two weeks', text: 'Mended in our Portland workshop, pressed and returned.' },
];

const STORES = [
  {
    name: 'Tanner Row',
    address: ['14 Tanner Row, Portland, OR 97209', 'Mon–Sat 10–7 · Sun 11–5'],
    image: img('photo-1441984904996-e0b6ba687e04', 900, 600),
    map: 'https://maps.google.com/?q=14+Tanner+Row+Portland+OR+97209',
  },
  {
    name: 'Capitol Hill',
    address: ['902 E Pine Street, Seattle, WA 98122', 'Mon–Sat 10–7 · Sun 11–5'],
    image: img('photo-1445205170230-053b83016050', 900, 600),
    map: 'https://maps.google.com/?q=902+E+Pine+Street+Seattle+WA+98122',
  },
  {
    name: 'Hayes Valley',
    address: ['455 Linden Street, San Francisco, CA 94102', 'Tue–Sun 11–6'],
    image: img('photo-1551488831-00ddcb6c6bd3', 900, 600),
    map: 'https://maps.google.com/?q=455+Linden+Street+San+Francisco+CA+94102',
  },
];

/** /about: the brand story, materials, repairs and stores. */
export const AboutPage = () => {
  usePageTitle('Our story');
  return (
    <>
      <section className="container about-hero">
        <span className="eyebrow">Our story — Est. 2019, Portland</span>
        <h1 className="display-xl">
          We make fewer things, and we make them <em>properly</em>.
        </h1>
        <div className="about-hero-row">
          <p className="lead">
            Sorrel started with one waxed jacket and a stubborn idea: that clothes should get better the longer you
            own them. Seven years on, that’s still the whole brief.
          </p>
        </div>
      </section>

      <div className="container">
        <div className="media about-banner">
          <img
            src={img('photo-1441984904996-e0b6ba687e04', 1800, 780)}
            alt="Inside the Sorrel store on Tanner Row: rails of clothing under pendant lights"
            width={1800}
            height={780}
          />
        </div>
      </div>

      <section className="section">
        <div className="container">
          <ul className="stats">
            {STATS.map((s) => (
              <li key={s.text}>
                <span className="display-l num">
                  {s.value}
                  {s.unit && <small>{s.unit}</small>}
                </span>
                <p>{s.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section flush-top">
        <div className="container split">
          <div className="split-media">
            <div className="media ratio-4x5">
              <img
                src={img('photo-1445205170230-053b83016050', 1000, 1250)}
                alt="Cardigans and coats in the shop window at dusk"
                loading="lazy"
              />
            </div>
          </div>
          <div className="split-body">
            <span className="eyebrow">How we work</span>
            <h2 className="h1">
              Small batches, <em>on purpose</em>
            </h2>
            <div className="prose">
              <p>
                We cut what we expect to sell and not much more. When something sells out we make it again — usually
                in six weeks — rather than gambling on a warehouse full of stock we’ll have to discount.
              </p>
              <p>
                It means you’ll sometimes wait for your size. It also means nothing gets burned, the mills are paid
                properly, and the price you see is the real price for most of the year.
              </p>
            </div>
            <LinkArrow href="/shop">Shop the collection</LinkArrow>
          </div>
        </div>
      </section>

      <section className="section rule" id="materials" aria-labelledby="materials-title">
        <div className="container">
          <div className="section-head">
            <div className="section-head-title">
              <span className="eyebrow">Materials</span>
              <h2 className="h1" id="materials-title">
                Three cloths we keep coming <em>back</em> to
              </h2>
            </div>
          </div>
          <div className="materials">
            {MATERIALS.map((m, i) => (
              <article key={m.title} className="material">
                <div className="media ratio-3x2">
                  <img src={m.image} alt="" loading="lazy" />
                </div>
                <span className="index">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="h3">{m.title}</h3>
                <p>{m.text}</p>
                <dl>
                  {m.facts.map(([term, value]) => (
                    <div key={term}>
                      <dt>{term}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="repairs on-dark" id="repairs" aria-labelledby="repairs-title">
        <div className="repairs-body">
          <span className="eyebrow">Repairs for life</span>
          <h2 className="display-l" id="repairs-title">
            Wear it out. We’ll <em>mend</em> it.
          </h2>
          <p className="lead">
            Every Sorrel piece comes with free repairs for as long as you own it. Seams, zips, buttons, elbows — no
            receipt needed.
          </p>
          <ol className="repairs-steps">
            {REPAIR_STEPS.map((step, i) => (
              <li key={step.title}>
                <span className="index">{String(i + 1).padStart(2, '0')}</span>
                <div>
                  <strong>{step.title}</strong>
                  <p>{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
          <div>
            <Button variant="inverse" size="lg" href="/help#contact">
              Book a repair
            </Button>
          </div>
        </div>
        <div className="media">
          <img
            src={img('photo-1483118714900-540cf339fd46', 1200, 1300)}
            alt="Close-up of a leather glove and wool coat sleeve"
            loading="lazy"
          />
        </div>
      </section>

      <section className="section" id="stores" aria-labelledby="stores-title">
        <div className="container">
          <div className="section-head">
            <div className="section-head-title">
              <span className="eyebrow">Stores</span>
              <h2 className="h1" id="stores-title">
                Come and try it <em>on</em>
              </h2>
            </div>
          </div>
          <div className="stores">
            {STORES.map((store) => (
              <article key={store.name} className="store">
                <div className="media ratio-3x2">
                  <img src={store.image} alt="" loading="lazy" />
                </div>
                <h3 className="h3">{store.name}</h3>
                <address>
                  {store.address[0]}
                  <br />
                  {store.address[1]}
                </address>
                <div className="store-meta">
                  <span className="muted">Repairs drop-off · fittings</span>
                  <a className="link" href={store.map} target="_blank" rel="noreferrer">
                    Get directions
                  </a>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
};
