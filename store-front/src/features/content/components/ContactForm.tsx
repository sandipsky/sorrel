import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Button, Field, FormGrid, Input, Select, Textarea } from '@/components/ui';
import { applyFieldErrors, toApiError } from '@/lib';
import { useSendContact } from '../content.query';
import { CONTACT_TOPICS, contactSchema, type IContactValues } from '../content.schemas';

/** "Send us a message": POST /contact. Replaces itself with the team's reply once sent. */
export const ContactForm = () => {
  const send = useSendContact();
  const [sent, setSent] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<IContactValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: { topic: CONTACT_TOPICS[0] },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(undefined);
    try {
      const result = await send.mutateAsync({ ...values, orderNumber: values.orderNumber || undefined });
      reset();
      setSent(result.message);
    } catch (e) {
      const apiError = toApiError(e);
      if (!applyFieldErrors(setError, apiError)) setFormError(apiError.message);
    }
  });

  if (sent) {
    return (
      <div className="panel contact-form" role="status">
        <h3 className="h3 mb-4">Message sent</h3>
        <p className="muted">{sent}</p>
        <Button className="mt-6" variant="secondary" onClick={() => setSent(undefined)}>
          Send another
        </Button>
      </div>
    );
  }

  return (
    <form className="panel contact-form" onSubmit={onSubmit} noValidate aria-labelledby="contact-form-title">
      <h3 className="h3 mb-6" id="contact-form-title">
        Send us a message
      </h3>
      {formError && (
        <Alert tone="danger" role="alert" className="mb-6">
          {formError}
        </Alert>
      )}
      <FormGrid>
        <Field label="Name" error={errors.name?.message}>
          <Input autoComplete="name" {...register('name')} />
        </Field>
        <Field label="Email" error={errors.email?.message}>
          <Input type="email" autoComplete="email" {...register('email')} />
        </Field>
        <Field label="Topic" error={errors.topic?.message}>
          <Select {...register('topic')}>
            {CONTACT_TOPICS.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </Select>
        </Field>
        <Field label="Order number" optional error={errors.orderNumber?.message}>
          <Input placeholder="SR-00000" {...register('orderNumber')} />
        </Field>
        <Field label="Message" className="form-grid-full" error={errors.message?.message}>
          <Textarea placeholder="Tell us what’s happening and we’ll take it from there." {...register('message')} />
        </Field>
      </FormGrid>
      <div className="row between wrap mt-6">
        <p className="small muted">We’ll only use your email to reply.</p>
        <Button size="lg" type="submit" loading={isSubmitting}>
          Send message
        </Button>
      </div>
    </form>
  );
};
