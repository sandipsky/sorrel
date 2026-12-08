import { Accordion, AccordionItem, HrefLink, Icon } from '@/components/ui';
import { toast } from '@/stores';
import type { IProduct } from '@/types';
import { FitScale } from './FitScale';
import './ProductDetails.scss';

/** Shares the page, or copies its link where the browser can't share. */
const share = async (name: string) => {
  const url = window.location.href;
  try {
    if (navigator.share) await navigator.share({ title: `${name} — Sorrel`, url });
    else {
      await navigator.clipboard.writeText(url);
      toast('Link copied to clipboard');
    }
  } catch {
    // The share sheet was dismissed, or the clipboard is blocked: nothing to say
  }
};

/** The accordions under the buy box: details, fit, care, shipping and returns. */
export const ProductDetails = ({ product }: { product: IProduct }) => {
  const { details } = product;
  return (
    <>
      <Accordion className="pdp-accordion">
        <AccordionItem title="Details & materials" defaultOpen>
          <ul className="pdp-bullets">
            {details.materials.map((m) => (
              <li key={m}>{m}</li>
            ))}
            {details.origin && <li>{details.origin}</li>}
          </ul>
        </AccordionItem>
        <AccordionItem title="Size & fit">
          <p>{details.fit}</p>
          {details.modelNote && <p className="muted mt-2">{details.modelNote}.</p>}
          <FitScale value={details.fitScale} />
        </AccordionItem>
        {details.care.length > 0 && (
          <AccordionItem title="Care">
            <ul className="pdp-bullets">
              {details.care.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </AccordionItem>
        )}
        <AccordionItem title="Shipping & returns">
          <p>
            Standard delivery takes 3–5 business days, and express 1–2. Returns are free within 30 days, unworn with
            tags attached.{' '}
            <HrefLink className="link" href="/pages/shipping">
              Shipping
            </HrefLink>{' '}
            ·{' '}
            <HrefLink className="link" href="/pages/returns">
              Returns policy
            </HrefLink>
          </p>
        </AccordionItem>
      </Accordion>

      <div className="pdp-share">
        <span className="small muted">
          Style no. <span className="num">{details.styleNumber}</span>
        </span>
        <button type="button" className="link small" onClick={() => void share(product.name)}>
          <Icon name="share" size="sm" /> Share
        </button>
      </div>
    </>
  );
};
