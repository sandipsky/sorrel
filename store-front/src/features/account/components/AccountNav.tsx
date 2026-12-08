import { useInfiniteQuery } from '@tanstack/react-query';
import { Link, useNavigate } from '@tanstack/react-router';
import { Icon } from '@/components/ui';
import { useLogout } from '@/features/auth';
import { useWishlistCount } from '@/features/wishlist';
import { toApiError } from '@/lib';
import { toast } from '@/stores';
import { ordersQuery } from '../account.query';

/** The account's sections. A column on the left from 1025px; a scrolling row of tabs below. */
export const AccountNav = () => {
  const navigate = useNavigate();
  const logout = useLogout();
  const wishlistCount = useWishlistCount();
  const { data: orders } = useInfiniteQuery(ordersQuery());
  const orderCount = orders?.pages[0]?.total;

  // Leave first, then end the session: the account pages never render signed out.
  const signOut = async () => {
    await navigate({ to: '/' });
    logout.mutate(undefined, {
      onSuccess: () => toast('You’re signed out.'),
      onError: (e) => toast(toApiError(e).message),
    });
  };

  return (
    <nav className="account-nav" aria-label="Account sections">
      <Link className="account-link" to="/account" activeOptions={{ exact: true }}>
        <Icon name="home" /> Overview
      </Link>
      <Link className="account-link" to="/account/orders">
        <Icon name="package" /> Orders
        {!!orderCount && <span className="account-count num">{orderCount}</span>}
      </Link>
      <Link className="account-link" to="/account/addresses">
        <Icon name="pin" /> Addresses
      </Link>
      <Link className="account-link" to="/account/profile">
        <Icon name="user" /> Profile &amp; password
      </Link>
      <Link className="account-link" to="/wishlist">
        <Icon name="heart" /> Wishlist
        {wishlistCount > 0 && <span className="account-count num">{wishlistCount}</span>}
      </Link>
      <button type="button" className="account-link out" onClick={signOut} disabled={logout.isPending}>
        <Icon name="logout" /> Sign out
      </button>
    </nav>
  );
};
