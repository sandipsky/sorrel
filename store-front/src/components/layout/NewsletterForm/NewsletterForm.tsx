import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Icon } from '@/components/ui';
import './NewsletterForm.scss';

// Moves to features/content/content.schemas.ts (newsletterSchema) along with the API call.
const newsletterSchema = z.object({
  email: z.email('Enter a valid email address, like name@example.com.'),
});
type INewsletterValues = z.infer<typeof newsletterSchema>;

/** The footer's email sign-up. */
export const NewsletterForm = () => {
  const inputId = useId();
  const msgId = useId();
  const [subscribed, setSubscribed] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<INewsletterValues>({ resolver: zodResolver(newsletterSchema) });

  const onSubmit = handleSubmit(async () => {
    // TODO(phase 3): call POST /newsletter through useSubscribe() from @/features/content,
    // and show its error here if it fails. Until then this behaves like the mockup's demo form.
    reset();
    setSubscribed(true);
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
