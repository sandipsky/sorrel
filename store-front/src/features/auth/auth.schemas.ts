import { z } from 'zod';

/** Only app paths, so ?redirect= can't send anyone off-site. */
const appPath = z
  .string()
  .refine((v) => v.startsWith('/') && !v.startsWith('//'))
  .optional()
  .catch(undefined);

export const loginSearchSchema = z.object({
  redirect: appPath,
  tab: z.enum(['signin', 'register']).optional().catch(undefined),
});
export type ILoginSearch = z.infer<typeof loginSearchSchema>;
export type IAuthTab = NonNullable<ILoginSearch['tab']>;

export const tokenSearchSchema = z.object({
  token: z.string().optional().catch(undefined),
});
export type ITokenSearch = z.infer<typeof tokenSearchSchema>;

const email = z.string().trim().pipe(z.email('Enter a valid email address, like name@example.com.'));

/** The server's rule (API §2.1): at least 8 characters. PasswordStrength suggests more. */
export const newPassword = z.string().min(8, 'Use at least 8 characters.');

export const signInSchema = z.object({
  email,
  password: z.string().min(1, 'Enter your password.'),
});
export type ISignInValues = z.infer<typeof signInSchema>;

export const registerSchema = z.object({
  firstName: z.string().trim().min(1, 'Enter your first name.'),
  lastName: z.string().trim().min(1, 'Enter your last name.'),
  email,
  password: newPassword,
  marketing: z.boolean(),
});
export type IRegisterValues = z.infer<typeof registerSchema>;

export const forgotPasswordSchema = z.object({ email });
export type IForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({
    password: newPassword,
    confirm: z.string().min(1, 'Enter the password again.'),
  })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'The passwords don’t match.' });
export type IResetPasswordValues = z.infer<typeof resetPasswordSchema>;
