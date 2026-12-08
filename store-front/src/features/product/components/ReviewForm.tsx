import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Button, Field, Input, Modal, Select, Textarea } from '@/components/ui';
import { applyFieldErrors, toApiError } from '@/lib';
import { toast } from '@/stores';
import { useCreateReview } from '../product.query';
import { reviewFormSchema, type IReviewFormValues } from '../product.schemas';
import './ReviewForm.scss';

export interface IReviewFormProps {
  open: boolean;
  onClose: () => void;
  slug: string;
  productName: string;
}

const DEFAULTS: IReviewFormValues = { rating: 5, fit: 'true', title: '', body: '' };

/** "Write a review", in a modal. Only customers who bought the product may post (403 otherwise); reviews are held for moderation. */
export const ReviewForm = ({ open, onClose, slug, productName }: IReviewFormProps) => {
  const create = useCreateReview(slug);
  const [formError, setFormError] = useState<string>();
  const {
    control,
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<IReviewFormValues>({ resolver: zodResolver(reviewFormSchema), defaultValues: DEFAULTS });

  const close = () => {
    setFormError(undefined);
    onClose();
  };

  const onSubmit = handleSubmit(async (values) => {
    setFormError(undefined);
    try {
      const result = await create.mutateAsync(values);
      reset(DEFAULTS);
      close();
      toast(result.message);
    } catch (e) {
      const error = toApiError(e);
      if (!applyFieldErrors(setError, error)) setFormError(error.message);
    }
  });

  return (
    <Modal open={open} onClose={close} title="Write a review" width={560}>
      <form className="stack stack-6" onSubmit={onSubmit} noValidate>
        <p className="small muted">Reviewing {productName}</p>
        {formError && (
          <Alert tone="danger" role="alert">
            {formError}
          </Alert>
        )}
        <fieldset>
          <legend className="field-label mb-4">Overall rating</legend>
          <Controller
            control={control}
            name="rating"
            render={({ field }) => (
              <div className="rate">
                {[5, 4, 3, 2, 1].map((n) => (
                  <label key={n}>
                    <input
                      className="visually-hidden"
                      type="radio"
                      name={field.name}
                      value={n}
                      checked={field.value === n}
                      onChange={() => field.onChange(n)}
                      onBlur={field.onBlur}
                      aria-label={`${n} ${n === 1 ? 'star' : 'stars'}`}
                    />
                    <span aria-hidden="true">★</span>
                  </label>
                ))}
              </div>
            )}
          />
          {errors.rating && <p className="field-error mt-2">{errors.rating.message}</p>}
        </fieldset>
        <Field label="How did it fit?" error={errors.fit?.message}>
          <Select {...register('fit')}>
            <option value="true">True to size</option>
            <option value="small">Runs small</option>
            <option value="large">Runs large</option>
          </Select>
        </Field>
        <Field label="Headline" error={errors.title?.message}>
          <Input placeholder="Sum it up in a few words" {...register('title')} />
        </Field>
        <Field label="Your review" error={errors.body?.message}>
          <Textarea placeholder="What did you like? How does it wear?" rows={5} {...register('body')} />
        </Field>
        <div className="review-form-actions">
          <Button variant="ghost" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" loading={isSubmitting}>
            Submit review
          </Button>
        </div>
      </form>
    </Modal>
  );
};
