import { useState, type FormEvent, type MouseEvent } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { useNavigate } from '@tanstack/react-router';
import { ProductCard, ProductGrid, ProductGridSkeleton } from '@/components/commerce';
import { EmptyState, HrefLink, Icon, IconButton } from '@/components/ui';
import { useProducts, useSuggestions } from '@/features/catalog';
import { useDebouncedValue } from '@/hooks';
import './SearchPanel.scss';

export interface ISearchPanelProps {
  open: boolean;
  onClose: () => void;
}

const TRENDING = [
  { label: 'Wool coats', href: '/shop?category=outerwear' },
  { label: 'Merino knitwear', href: '/shop?category=knitwear' },
  { label: 'Poplin shirts', href: '/shop?category=shirts-and-blouses' },
  { label: 'New arrivals', href: '/shop?collection=new' },
  { label: 'Sale', href: '/shop/sale' },
];

/** The search panel: drops from the top, suggests as you type, and submits to /search?q=. */
export const SearchPanel = ({ open, onClose }: ISearchPanelProps) => (
  <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
    <Dialog.Portal>
      <Dialog.Overlay className="drawer-scrim" />
      <Dialog.Content className="search" aria-describedby={undefined}>
        <Dialog.Title className="visually-hidden">Search</Dialog.Title>
        {/* Radix unmounts this when closed, so each opening starts with an empty field. */}
        <SearchBody onClose={onClose} />
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>
);

const SearchBody = ({ onClose }: { onClose: () => void }) => {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const term = useDebouncedValue(q.trim(), 200);
  const searching = term.length >= 2;

  const popular = useProducts({ collection: 'best', limit: 4 });
  const suggestions = useSuggestions(term);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const value = q.trim();
    if (!value) return;
    onClose();
    void navigate({ to: '/search', search: { q: value } });
  };

  const products = searching ? (suggestions.data?.products ?? []).slice(0, 4) : (popular.data ?? []);
  const loading = searching ? suggestions.isPending : popular.isPending;
  const categories = searching ? (suggestions.data?.categories ?? []) : [];

  return (
    <div className="container">
      <form className="search-bar" role="search" onSubmit={onSubmit}>
        <Icon name="search" size="lg" />
        <input
          className="search-input"
          type="search"
          name="q"
          placeholder="Search for coats, knitwear, shirts…"
          aria-label="Search products"
          autoComplete="off"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <IconButton icon="close" label="Close search" onClick={onClose} />
      </form>
      <div className="search-body">
        <div className="search-aside">
          <h3 className="label">{categories.length ? 'Categories' : 'Trending'}</h3>
          <ul>
            {categories.length
              ? categories.map((c) => (
                  <li key={c.slug}>
                    <HrefLink href={`/shop?category=${c.slug}`} onClick={onClose}>
                      {c.name}
                    </HrefLink>
                  </li>
                ))
              : TRENDING.map((t) => (
                  <li key={t.href}>
                    <HrefLink href={t.href} onClick={onClose}>
                      {t.label}
                    </HrefLink>
                  </li>
                ))}
          </ul>
        </div>
        <div className="search-results" aria-live="polite">
          <div className="search-results-head">
            <h3 className="label">{searching ? `Results for “${term}”` : 'Popular right now'}</h3>
            <HrefLink
              className="small link"
              href={searching ? `/search?q=${encodeURIComponent(term)}` : '/shop'}
              onClick={onClose}
            >
              View all
            </HrefLink>
          </div>
          {loading ? (
            <ProductGridSkeleton count={4} columns={4} />
          ) : products.length ? (
            // Following a product link closes the panel.
            <div onClick={(e: MouseEvent) => (e.target as HTMLElement).closest('a') && onClose()}>
              <ProductGrid columns={4}>
                {products.map((p) => (
                  <ProductCard key={p.id} product={p} compact />
                ))}
              </ProductGrid>
            </div>
          ) : (
            <EmptyState icon="search" as="h3" title="Nothing matched that">
              Check the spelling, or try a broader word like “coat” or “knit”.
            </EmptyState>
          )}
        </div>
      </div>
    </div>
  );
};
