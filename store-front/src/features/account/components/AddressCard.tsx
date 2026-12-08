import { useState } from 'react';
import { Badge, Panel } from '@/components/ui';
import { toApiError } from '@/lib';
import { toast } from '@/stores';
import type { IAddress } from '@/types';
import { addressLines } from '../account.format';
import { useRemoveAddress, useUpdateAddress } from '../account.query';

export interface IAddressCardProps {
  address: IAddress & { id: string };
  onEdit: () => void;
}

/** The mockup's `.address`: a saved address with Edit, Make default and Remove (asked twice). */
export const AddressCard = ({ address, onEdit }: IAddressCardProps) => {
  const update = useUpdateAddress();
  const remove = useRemoveAddress();
  const [confirming, setConfirming] = useState(false);
  const [name, ...lines] = addressLines(address);
  const onError = (e: unknown) => toast(toApiError(e).message);

  return (
    <Panel
      as="section"
      className="address"
      title={<h3 className="h5">{name}</h3>}
      action={address.isDefault ? <Badge tone="dark">Default</Badge> : undefined}
    >
      <address>
        {lines.map((line, i) => (
          <span key={i}>
            {i > 0 && <br />}
            {line}
          </span>
        ))}
        {address.phone && (
          <>
            <br />
            {address.phone}
          </>
        )}
      </address>
      <div className="address-actions">
        {confirming ? (
          <>
            <span className="small">Remove this address?</span>
            <button
              type="button"
              className="link small"
              disabled={remove.isPending}
              onClick={() =>
                remove.mutate(address.id, { onSuccess: () => toast('Address removed'), onError })
              }
            >
              Yes, remove
            </button>
            <button type="button" className="link small muted" onClick={() => setConfirming(false)}>
              Keep it
            </button>
          </>
        ) : (
          <>
            <button type="button" className="link small" onClick={onEdit}>
              Edit<span className="visually-hidden"> address for {name}</span>
            </button>
            {!address.isDefault && (
              <button
                type="button"
                className="link small"
                disabled={update.isPending}
                onClick={() =>
                  update.mutate(
                    { id: address.id, isDefault: true },
                    { onSuccess: () => toast('Default address updated'), onError },
                  )
                }
              >
                Make default
              </button>
            )}
            <button type="button" className="link small muted" onClick={() => setConfirming(true)}>
              Remove
            </button>
          </>
        )}
      </div>
    </Panel>
  );
};
