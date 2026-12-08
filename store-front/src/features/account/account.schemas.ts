import { z } from 'zod';
import { newPassword } from '@/features/auth';

export const ordersSearchSchema = z.object({
  page: z.coerce.number().int().min(1).optional().catch(undefined),
});
export type IOrdersSearch = z.infer<typeof ordersSearchSchema>;

const name = (label: string) => z.string().trim().min(1, `Enter your ${label}.`);

/** Your details. Sizes are optional: '' means "not set". */
export const profileSchema = z.object({
  firstName: name('first name'),
  lastName: name('last name'),
  tops: z.string(),
  bottoms: z.string(),
});
export type IProfileValues = z.infer<typeof profileSchema>;

export const emailSchema = z.object({
  email: z.string().trim().pipe(z.email('Enter a valid email address, like name@example.com.')),
  password: z.string().min(1, 'Enter your password to confirm it’s you.'),
});
export type IEmailValues = z.infer<typeof emailSchema>;

export const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password.'),
    newPassword,
    confirm: z.string().min(1, 'Enter the new password again.'),
  })
  .refine((v) => v.newPassword === v.confirm, { path: ['confirm'], message: 'The passwords don’t match.' });
export type IPasswordValues = z.infer<typeof passwordSchema>;

export const RETURN_REASONS = [
  'Too small',
  'Too big',
  'Not as pictured',
  'Arrived damaged or faulty',
  'Changed my mind',
  'Other',
] as const;

export const returnSchema = z.object({
  lines: z.array(z.string()).min(1, 'Choose at least one item to return.'),
  reason: z.enum(RETURN_REASONS, { error: 'Choose a reason.' }),
});
export type IReturnValues = z.infer<typeof returnSchema>;

export const deleteAccountSchema = z.object({
  password: z.string().min(1, 'Enter your password to confirm.'),
});
export type IDeleteAccountValues = z.infer<typeof deleteAccountSchema>;
