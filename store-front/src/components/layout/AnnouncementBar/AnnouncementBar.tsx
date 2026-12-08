import { useEffect, useState } from 'react';
import { HrefLink } from '@/components/ui';
import type { INavLink } from '../layout.types';
import './AnnouncementBar.scss';

/** How long each message shows, and how long the outgoing one takes to slide away (as in mockup/assets/js/app.js). */
const ROTATE_MS = 4500;
const LEAVE_MS = 600;

export interface IAnnouncementBarProps {
  /** From GET /content/announcement. The bar is not rendered when there are none. */
  messages: string[];
  /** Shown on the left from 1025px up. */
  links?: INavLink[];
  /** Shown on the right from 1025px up, e.g. the market and language. */
  aside?: string[];
}

/** The thin dark strip above the header. Rotates its messages, and pauses while hovered or focused. */
export const AnnouncementBar = ({ messages, links = [], aside = [] }: IAnnouncementBarProps) => {
  const [{ active, leaving }, setSlide] = useState<{ active: number; leaving: number | null }>({
    active: 0,
    leaving: null,
  });
  const [paused, setPaused] = useState(false);
  const count = messages.length;

  useEffect(() => {
    if (count < 2 || paused) return;
    const id = setInterval(() => {
      setSlide((s) => ({ active: (s.active + 1) % count, leaving: s.active }));
    }, ROTATE_MS);
    return () => clearInterval(id);
  }, [count, paused]);

  // Once the outgoing message has slid up, drop it back below (invisibly) so it can enter from the bottom next time.
  useEffect(() => {
    if (leaving === null) return;
    const id = setTimeout(() => setSlide((s) => ({ ...s, leaving: null })), LEAVE_MS);
    return () => clearTimeout(id);
  }, [leaving]);

  if (count === 0) return null;
  const current = active % count; // guards against the list shrinking under us

  return (
    <div className="announce on-dark">
      <div className="container announce-inner">
        <div className="announce-side">
          {links.map((link) => (
            <HrefLink key={link.href} href={link.href}>
              {link.label}
            </HrefLink>
          ))}
        </div>
        <div
          className="announce-msgs"
          aria-live="off"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
        >
          {messages.map((message, i) => (
            <p key={message} className={i === current ? 'is-active' : i === leaving ? 'is-leaving' : undefined}>
              {message}
            </p>
          ))}
        </div>
        <div className="announce-side">
          {aside.map((item) => (
            <span key={item}>{item}</span>
          ))}
        </div>
      </div>
    </div>
  );
};
