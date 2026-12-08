import type { UseFormReturn } from 'react-hook-form';
import { Icon, OptionCard, OptionGroup, PayMarks } from '@/components/ui';
import type { IPaymentMethodId } from '@/types';
import type { ICardValues } from '../checkout.schemas';
import type { IPaymentMethod } from '../checkout.types';
import { availableProviders } from '../payments';
import { CardFields } from './CardFields';

export interface IPaymentMethodsProps {
  methods: IPaymentMethod[];
  value: IPaymentMethodId | undefined;
  onChange: (method: IPaymentMethodId) => void;
  cardForm: UseFormReturn<ICardValues>;
}

/** One OptionCard per payment provider the store has switched on; the selected one opens its panel. */
export const PaymentMethods = ({ methods, value, onChange, cardForm }: IPaymentMethodsProps) => (
  <OptionGroup
    name="payment-method"
    label="Payment method"
    value={value}
    onChange={(id) => onChange(id as IPaymentMethodId)}
  >
    {availableProviders(methods).map(({ method, provider }) => (
      <OptionCard
        key={method.id}
        value={method.id}
        title={method.label}
        description={provider.collectsCard ? undefined : method.description}
        end={
          provider.marks ? <PayMarks methods={provider.marks} /> : provider.icon ? <Icon name={provider.icon} /> : undefined
        }
      >
        {provider.collectsCard ? (
          <CardFields form={cardForm} />
        ) : provider.note ? (
          <p className="small co-step-note">
            <Icon name={method.id === 'cod' ? 'cash' : 'arrow-up-right'} /> {provider.note}
          </p>
        ) : null}
      </OptionCard>
    ))}
  </OptionGroup>
);
