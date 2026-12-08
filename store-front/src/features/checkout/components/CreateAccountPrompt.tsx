import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { Alert, Button, Field, HrefLink, Panel, PasswordInput } from '@/components/ui';
import { useRegister } from '@/features/auth';
import { applyFieldErrors, toApiError } from '@/lib';
import { toast } from '@/stores';
import type { IOrder } from '@/types';
import { checkoutKeys } from '../checkout.query';

const schema = z.object({ password: z.string().min(8, 'Use at least 8 characters.') });
type IValues = z.infer<typeof schema>;

/**
 * Guests only, and only after the purchase: one password turns the order into an account.
 * The server moves this email's guest orders into the new account (API §2.1).
 */
export const CreateAccountPrompt = ({ order }: { order: IOrder }) => {
  const queryClient = useQueryClient();
  const register = useRegister();
  const form = useForm<IValues>({ resolver: zodResolver(schema), defaultValues: { password: '' } });
  const {
    handleSubmit,
    setError,
    formState: { errors },
  } = form;

  const onSubmit = handleSubmit((values) =>
    register.mutateAsync(
      {
        email: order.email,
        password: values.password,
        firstName: order.shippingAddress.firstName,
        lastName: order.shippingAddress.lastName,
        marketing: false,
      },
      {
        onSuccess: () => {
          toast('Account created — you’re signed in.');
          void queryClient.invalidateQueries({ queryKey: checkoutKeys.order(order.number) });
        },
        onError: (e) => {
          const apiError = toApiError(e);
          if (apiError.code !== 'email_taken') applyFieldErrors(setError, apiError);
        },
      },
    ).catch(() => undefined),
  );

  const taken = register.isError && toApiError(register.error).code === 'email_taken';

  return (
    <Panel as="section" tone="sunken" className="confirm-account">
      <div>
        <span className="eyebrow">One more thing</span>
        <h2 className="h3 mt-4">Save your details for next time</h2>
        <p className="muted mt-3">
          Add a password and this order moves into an account: track it, start a return in two clicks, and skip the
          address form next time.
        </p>
      </div>
      <form className="stack" onSubmit={onSubmit} noValidate>
        <Field label="Choose a password" error={errors.password?.message}>
          <PasswordInput autoComplete="new-password" placeholder="At least 8 characters" {...form.register('password')} />
        </Field>
        {taken && (
          <Alert tone="warning" role="alert">
            There’s already an account for {order.email}.{' '}
            <HrefLink className="link" href={`/login?redirect=/account/orders/${order.number}`}>
              Sign in
            </HrefLink>{' '}
            to see this order there.
          </Alert>
        )}
        {register.isError && !taken && !errors.password && (
          <Alert tone="danger" role="alert">
            {toApiError(register.error).message}
          </Alert>
        )}
        <Button type="submit" block loading={register.isPending}>
          Create account
        </Button>
      </form>
    </Panel>
  );
};
