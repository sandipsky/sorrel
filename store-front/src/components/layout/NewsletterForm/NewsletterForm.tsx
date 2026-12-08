import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Icon } from '@/components/ui';
import { newsletterSchema, useSubscribe, type INewsletterValues } from '@/features/content';
import { toApiError } from '@/lib';
import './NewsletterForm.scss';

/** The footer's email sign-up. */
export const NewsletterForm = () => {
  const inputId = useId();
  const msgId = useId();
  const [subscribed, setSubscribed] = useState(false);
  const subscribe = useSubscribe();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<INewsletterValues>({ resolver: zodResolver(newsletterSchema) });

  const onSubmit = handleSubmit(async ({ email }) => {
    try {
      await subscribe.mutateAsync({ email, source: 'footer' });
      reset();
      setSubscribed(true);
    } catch (e) {
      const apiError = toApiError(e);
      setError('email', {
        message: apiError.fields?.email?.[0] ?? apiError.message,
      });
    }
  });

  const error = errors.email?.message;

  return (
    <>
      <form className="news-form" onSubmit={onSubmit} noValidate>
        <label className="visually-hidden" htmlFor={inputId}>
          Email address
        </label>
        <input
          id={inputId}
          type="email"
          placeholder="Email address"
          autoComplete="email"
          aria-invalid={error ? true : undefined}
          aria-describedby={msgId}
          {...register('email', { onChange: () => setSubscribed(false) })}
        />
        <button type="submit" disabled={isSubmitting}>
          Subscribe <Icon name="arrow-right" size="sm" />
        </button>
      </form>
      <p id={msgId} className={`news-form-msg${error ? ' error' : ''}`} role="status">
        {error ?? (subscribed ? 'You’re on the list. Check your inbox for 10% off.' : '')}
      </p>
    </>
  );
};
