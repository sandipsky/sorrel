import { useState } from 'react';
import { Accordion, AccordionItem, Chip, HrefLink, Icon, Input, type IconName } from '@/components/ui';
import { usePageTitle } from '../usePageTitle';
import { ContactForm } from './ContactForm';
import { FAQ } from './faq';
import './HelpPage.scss';

const TOPICS: { id: string; icon: IconName; title: string; text: string }[] = [
  { id: 'shipping', icon: 'truck', title: 'Orders & delivery', text: 'Tracking, delivery times and changing an order' },
  { id: 'returns', icon: 'returns', title: 'Returns & exchanges', text: 'Free for 30 days — here’s how it works' },
  { id: 'sizing', icon: 'ruler', title: 'Sizing & fit', text: 'Size charts and how each piece is cut' },
  { id: 'payments', icon: 'card', title: 'Payments', text: 'Methods we accept, gift cards and refunds' },
];

const matches = (term: string, ...texts: string[]) =>
  term
    .toLowerCase()
    .split(/\s+/)
    .every((word) => texts.some((t) => t.toLowerCase().includes(word)));

/** /help: search the answers, browse them by topic, or send the team a message. */
export const HelpPage = () => {
  usePageTitle('Help & contact');
  const [term, setTerm] = useState('');
  const searching = term.trim().length >= 2;

  const groups = FAQ.map((group) => ({
    ...group,
    questions: searching ? group.questions.filter((item) => matches(term.trim(), item.q, item.a)) : group.questions,
  })).filter((group) => group.questions.length > 0);
  const found = groups.reduce((n, g) => n + g.questions.length, 0);

  return (
    <>
      <section className="container help-hero">
        <span className="eyebrow plain">Help centre</span>
        <h1 className="display-l">
          How can we <em>help?</em>
        </h1>
        <form className="help-search" role="search" onSubmit={(e) => e.preventDefault()}>
          <label className="visually-hidden" htmlFor="help-q">
            Search help articles
          </label>
          <Input
            id="help-q"
            type="search"
            leading={<Icon name="search" />}
            placeholder="Try “return a gift” or “change my address”"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            autoComplete="off"
          />
        </form>
        <div className="help-popular">
          <a className="chip sm" href="#returns">
            Start a return
          </a>
          <Chip size="sm" href="/account/orders">
            Track my order
          </Chip>
          <a className="chip sm" href="#sizing">
            Find my size
          </a>
          <a className="chip sm" href="#shipping">
            Delivery times
          </a>
        </div>
      </section>

      <div className="container">
        <nav className="topics" aria-label="Help topics">
          {TOPICS.map((t) => (
            <a key={t.id} className="topic" href={`#${t.id}`}>
              <Icon name={t.icon} size="xl" />
              <h2 className="h4">{t.title}</h2>
              <p>{t.text}</p>
            </a>
          ))}
        </nav>
      </div>

      <section className="section">
        <div className="container faq">
          <nav className="faq-nav" aria-label="FAQ sections">
            <p className="label muted">On this page</p>
            {FAQ.map((g) => (
              <a key={g.id} href={`#${g.id}`}>
                {g.title}
              </a>
            ))}
            <a href="#contact">Contact us</a>
          </nav>

          <div className="faq-groups" aria-live="polite">
            {searching && (
              <p className="muted">
                {found
                  ? `${found} ${found === 1 ? 'answer' : 'answers'} for “${term.trim()}”`
                  : `No answers match “${term.trim()}”. Try another word, or send us a message below.`}
              </p>
            )}
            {groups.map((group) => (
              <section key={group.id} className="faq-group" id={group.id} aria-labelledby={`${group.id}-title`}>
                <h2 className="h2" id={`${group.id}-title`}>
                  {group.title}
                </h2>
                <Accordion size="lg">
                  {group.questions.map((item, i) => (
                    // Remount when a search starts or ends, so matching answers open and the rest close again.
                    <AccordionItem
                      key={`${item.q}-${searching}`}
                      title={item.q}
                      defaultOpen={searching || (group.id === 'shipping' && i === 0)}
                    >
                      <p>{item.a}</p>
                    </AccordionItem>
                  ))}
                </Accordion>
              </section>
            ))}
          </div>
        </div>
      </section>

      <section className="section rule" id="contact" aria-labelledby="contact-title">
        <div className="container contact">
          <div className="contact-intro">
            <span className="eyebrow">Contact</span>
            <h2 className="h1" id="contact-title">
              Talk to a <em>person</em>
            </h2>
            <p className="lead">A small team in Portland who know the clothes. No scripts, no bots.</p>
            <ul className="contact-channels">
              <li>
                <Icon name="mail" />
                <span>
                  <strong>hello@sorrel.example</strong>
                  <span className="small">We answer within one working day</span>
                </span>
                <a className="link small" href="mailto:hello@sorrel.example">
                  Email
                </a>
              </li>
              <li>
                <Icon name="phone" />
                <span>
                  <strong>1-800-555-0142</strong>
                  <span className="small">Mon–Fri · 9–6 PT</span>
                </span>
                <a className="link small" href="tel:+18005550142">
                  Call
                </a>
              </li>
              <li>
                <Icon name="pin" />
                <span>
                  <strong>Visit a store</strong>
                  <span className="small">Portland, Seattle and San Francisco</span>
                </span>
                <HrefLink className="link small" href="/about#stores">
                  Find one
                </HrefLink>
              </li>
            </ul>
          </div>
          <ContactForm />
        </div>
      </section>
    </>
  );
};
