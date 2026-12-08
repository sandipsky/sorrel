import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Alert, Icon, Skeleton } from '@/components/ui';
import { toApiError } from '@/lib';
import type { IAddress } from '@/types';
import { usePageTitle } from '@/features/content';
import { addressesQuery } from '../account.query';
import { AddressCard } from './AddressCard';
import { AddressFormModal } from './AddressFormModal';

/** /account/addresses: the address book. Checkout offers these to choose from. */
export const AddressesPage = () => {
  usePageTitle('Addresses');
  const query = useQuery(addressesQuery());
  // The address stays set while the modal closes, so its title doesn't change mid-animation.
  const [modal, setModal] = useState<{ open: boolean; address?: IAddress }>({ open: false });
  const addresses = (query.data ?? []).filter((a): a is IAddress & { id: string } => !!a.id);

  return (
    <section aria-labelledby="addresses-title">
      <div className="account-section-head">
        <h2 className="h2" id="addresses-title">
          Addresses
        </h2>
      </div>

      {query.isPending ? (
        <div className="account-cards" aria-hidden="true">
          <Skeleton height={220} />
          <Skeleton height={220} />
        </div>
      ) : query.isError ? (
        <Alert tone="danger" role="alert">
          {toApiError(query.error).message}
        </Alert>
      ) : (
        <div className="account-cards">
          {addresses.map((address) => (
            <AddressCard key={address.id} address={address} onEdit={() => setModal({ open: true, address })} />
          ))}
          <button type="button" className="panel address new" onClick={() => setModal({ open: true })}>
            <span className="empty-icon">
              <Icon name="plus" size="lg" />
            </span>
            <span className="h5">Add a new address</span>
          </button>
        </div>
      )}

      <AddressFormModal
        open={modal.open}
        onClose={() => setModal((m) => ({ ...m, open: false }))}
        address={modal.address}
        isFirst={addresses.length === 0}
      />
    </section>
  );
};
