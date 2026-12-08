import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Button, Checkbox, Field, Icon, Modal, Select } from '@/components/ui';
import { toApiError } from '@/lib';
import type { IOrder } from '@/types';
import { useRequestReturn } from '../account.query';
import { RETURN_REASONS, returnSchema, type IReturnValues } from '../account.schemas';
import type { IReturnResult } from '../account.types';

const ReturnDone = ({ result, onClose }: { result: IReturnResult; onClose: () => void }) => (
  <div className="stack stack-6" role="status">
    <Alert tone="success" title={`Return ${result.returnId} is booked.`}>
      {result.instructions}
    </Alert>
    <div className="row wrap">
      <Button href={result.labelUrl} target="_blank" rel="noreferrer" icon="download">
        Download return label
      </Button>
      <Button variant="ghost" onClick={onClose}>
        Done
      </Button>
    </div>
  </div>
);

const ReturnForm = ({ order, onClose }: { order: IOrder; onClose: () => void }) => {
  const formId = useId();
  const requestReturn = useRequestReturn();
  const [result, setResult] = useState<IReturnResult>();
  const [failure, setFailure] = useState<string>();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<IReturnValues>({ resolver: zodResolver(returnSchema), defaultValues: { lines: [] } });

  if (result) return <ReturnDone result={result} onClose={onClose} />;

  const onSubmit = handleSubmit(async ({ lines, reason }) => {
    setFailure(undefined);
    try {
      setResult(
        await requestReturn.mutateAsync({
          number: order.number,
          reason,
          lines: lines.map((lineId) => ({
            lineId,
            quantity: order.lines.find((l) => l.id === lineId)?.quantity ?? 1,
          })),
        }),
      );
    } catch (e) {
      setFailure(toApiError(e).message);
    }
  });

  return (
    <form id={formId} onSubmit={onSubmit} noValidate>
      <p className="muted mb-6">
        Returns are free within 30 days of delivery. Choose what’s going back and we’ll email a prepaid label.
      </p>
      {failure && (
        <Alert tone="danger" role="alert" className="mb-6">
          {failure}
        </Alert>
      )}
      <fieldset className="return-lines" aria-describedby={errors.lines ? `${formId}-lines-error` : undefined}>
        <legend className="label muted">Items</legend>
        {order.lines.map((line) => (
          <Checkbox
            key={line.id}
            value={line.id}
            label={
              <>
                {line.name}
                <span className="small muted">
                  {' '}
                  · {line.colorName}, {line.size} · Qty {line.quantity}
                </span>
              </>
            }
            {...register('lines')}
          />
        ))}
        {errors.lines && (
          <p className="field-error" id={`${formId}-lines-error`}>
            <Icon name="alert" /> {errors.lines.message}
          </p>
        )}
      </fieldset>
      <Field label="Reason" error={errors.reason?.message}>
        <Select defaultValue="" {...register('reason')}>
          <option value="" disabled>
            Choose a reason
          </option>
          {RETURN_REASONS.map((reason) => (
            <option key={reason}>{reason}</option>
          ))}
        </Select>
      </Field>
      <div className="row wrap mt-8">
        <Button type="submit" loading={isSubmitting}>
          Request return
        </Button>
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
      </div>
    </form>
  );
};

export interface IReturnRequestModalProps {
  order: IOrder;
  open: boolean;
  onClose: () => void;
}

/** Choose the lines and a reason; the API answers with the label and instructions. */
export const ReturnRequestModal = ({ order, open, onClose }: IReturnRequestModalProps) => (
  <Modal open={open} onClose={onClose} title={`Return items from ${order.number}`} width={560}>
    {/* The Modal unmounts its body when closed, so each opening starts a fresh request. */}
    <ReturnForm order={order} onClose={onClose} />
  </Modal>
);
