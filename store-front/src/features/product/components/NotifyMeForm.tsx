import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Button, Field, Input } from '@/components/ui';
import { useCustomer } from '@/features/auth';
import { applyFieldErrors, toApiError } from '@/lib';
import { notifySchema, type INotifyValues } from '../product.schemas';
import { useNotifyWhenBack } from '../product.query';

export interface INotifyMeFormProps {
  slug: string;
  variantId: string;
  /** "Camel, M" — what they'll be told about. */
  description: string;
}

/** A sold-out size: "Email me when it's back". Prefilled with a signed-in customer's email. */
export const NotifyMeForm = ({ slug, variantId, description }: INotifyMeFormProps) => {
  const { customer } = useCustomer();
  const notify = useNotifyWhenBack(slug);
  const [sentTo, setSentTo] = useState<string>();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<INotifyValues>({
    resolver: zodResolver(notifySchema),
    values: { email: customer?.email ?? '' },
  });

  const onSubmit = handleSubmit(async ({ email }) => {
    try {
      await notify.mutateAsync({ variantId, email });
      setSentTo(email);
    } catch (e) {
      const error = toApiError(e);
      if (!applyFieldErrors(setError, error)) setError('email', { message: error.message });
    }
  });

  if (sentTo)
    return (
      <Alert tone="success" role="status" className="pdp-notify">
        We’ll email <strong>{sentTo}</strong> as soon as {description} is back.
      </Alert>
    );

  return (
    <form className="pdp-notify" onSubmit={onSubmit} noValidate>
      <p className="small">
        <strong>{description} is sold out.</strong> Leave your email and we’ll tell you when it’s back.
      </p>
      <Field label="Email address" error={errors.email?.message} className="mt-3">
        <div className="input-join">
          <Input type="email" autoComplete="email" placeholder="name@example.com" {...register('email')} />
          <Button type="submit" variant="secondary" loading={notify.isPending}>
            Notify me
          </Button>
        </div>
      </Field>
    </form>
  );
};
