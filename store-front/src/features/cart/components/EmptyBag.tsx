import { Button, EmptyState } from '@/components/ui';

/** The bag page with nothing in it. */
export const EmptyBag = () => (
  <EmptyState
    icon="bag"
    title="Your bag is empty"
    className="cart-empty"
    action={
      <div className="cart-empty-actions">
        <Button size="lg" href="/shop?collection=new">
          Shop new arrivals
        </Button>
        <Button size="lg" variant="secondary" href="/wishlist">
          View wishlist
        </Button>
      </div>
    }
  >
    Nothing here yet. The new season has just arrived — or pick up from your wishlist.
  </EmptyState>
);
