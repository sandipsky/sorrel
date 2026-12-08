export { AuthLayout } from './components/AuthLayout';
export { ForgotPasswordPage } from './components/ForgotPasswordPage';
export { LoginPage } from './components/LoginPage';
export { PasswordStrength } from './components/PasswordStrength';
export { ResetPasswordPage } from './components/ResetPasswordPage';
export { VerifyEmailPage } from './components/VerifyEmailPage';
export {
  customerQuery,
  useCustomer,
  useForgotPassword,
  useLogin,
  useLogout,
  useRegister,
  useResendVerification,
  useResetPassword,
  useVerifyEmail,
} from './auth.query';
export {
  loginSearchSchema,
  newPassword,
  tokenSearchSchema,
  type IAuthTab,
  type ILoginSearch,
  type ITokenSearch,
} from './auth.schemas';
export type { ILoginBody, IMeResponse, IRegisterBody, IResetPasswordBody } from './auth.types';
