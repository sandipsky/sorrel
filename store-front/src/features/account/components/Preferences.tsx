import { Panel, Switch } from '@/components/ui';
import { toApiError } from '@/lib';
import { toast } from '@/stores';
import type { ICustomer, ICustomerPreferences } from '@/types';
import { useUpdateProfile } from '../account.query';

const OPTIONS: { key: keyof ICustomerPreferences; label: string; description: string }[] = [
  { key: 'newCollections', label: 'New collections', description: 'About twice a month.' },
  { key: 'restockAlerts', label: 'Restock alerts', description: 'Only for pieces on your wishlist.' },
];

/** The mockup's `.prefs`: email switches that save as they're flipped. */
export const Preferences = ({ customer }: { customer: ICustomer }) => {
  const update = useUpdateProfile();
  const pending = update.isPending ? update.variables?.preferences : undefined;

  const toggle = (key: keyof ICustomerPreferences, on: boolean) =>
    update.mutate(
      { preferences: { [key]: on } },
      {
        onSuccess: () => toast(on ? 'Subscribed' : 'Unsubscribed'),
        onError: (e) => toast(toApiError(e).message),
      },
    );

  return (
    <Panel as="section" title={<h3 className="h4">Email preferences</h3>}>
      <div className="prefs">
        <Switch
          label="Order updates"
          description="Confirmations, tracking and returns. Always on."
          checked
          disabled
          readOnly
        />
        {OPTIONS.map((option) => (
          <Switch
            key={option.key}
            label={option.label}
            description={option.description}
            checked={pending?.[option.key] ?? customer.preferences[option.key]}
            disabled={update.isPending}
            onChange={(e) => toggle(option.key, e.target.checked)}
          />
        ))}
      </div>
    </Panel>
  );
};
