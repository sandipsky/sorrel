import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from '@tanstack/react-router';
import { Alert, Button, Field, Modal, PasswordInput } from '@/components/ui';
import { applyFieldErrors, toApiError } from '@/lib';
import { toast } from '@/stores';
import { useDeleteAccount, useExportData } from '../account.query';
import { deleteAccountSchema, type IDeleteAccountValues } from '../account.schemas';

const DeleteAccountForm = ({ onCancel }: { onCancel: () => void }) => {
  const navigate = useNavigate();
  const deleteAccount = useDeleteAccount();
  const [failure, setFailure] = useState<string>();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<IDeleteAccountValues>({ resolver: zodResolver(deleteAccountSchema), defaultValues: { password: '' } });

  const onSubmit = handleSubmit(async ({ password }) => {
    setFailure(undefined);
    try {
      await deleteAccount.mutateAsync(password);
      toast('Your account has been deleted.');
      void navigate({ to: '/', replace: true });
    } catch (e) {
      const apiError = toApiError(e);
      if (apiError.code === 'invalid_credentials') setError('password', { message: apiError.message }, { shouldFocus: true });
      else if (!applyFieldErrors(setError, apiError)) setFailure(apiError.message);
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate>
      <p className="mb-6">
        This deletes your account, saved addresses, sizes and wishlist. Orders you’ve placed are kept for our records,
        without your name. It can’t be undone.
      </p>
      {failure && (
        <Alert tone="danger" role="alert" className="mb-6">
          {failure}
        </Alert>
      )}
      <Field label="Your password" error={errors.password?.message}>
        <PasswordInput autoComplete="current-password" {...register('password')} />
      </Field>
      <div className="row wrap mt-8">
        <Button type="submit" loading={isSubmitting}>
          Delete my account
        </Button>
        <Button variant="ghost" onClick={onCancel}>
          Keep my account
        </Button>
      </div>
    </form>
  );
};

/** "Email me my data" and "Delete my account" (POST /me/export, DELETE /me). */
export const PrivacyActions = () => {
  const exportData = useExportData();
  const [deleting, setDeleting] = useState(false);

  const onExport = () =>
    exportData.mutate(undefined, {
      onSuccess: ({ message }) => toast(message),
      onError: (e) => toast(toApiError(e).message),
    });

  return (
    <>
      <p className="small muted">
        Your data:{' '}
        <button type="button" className="link" onClick={onExport} disabled={exportData.isPending}>
          email me a copy
        </button>{' '}
        ·{' '}
        <button type="button" className="link" onClick={() => setDeleting(true)}>
          delete my account and data
        </button>
      </p>
      <Modal open={deleting} onClose={() => setDeleting(false)} title="Delete your account?" width={520}>
        <DeleteAccountForm onCancel={() => setDeleting(false)} />
      </Modal>
    </>
  );
};
