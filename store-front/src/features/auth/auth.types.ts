import type { ICustomer } from '@/types';

export interface ILoginBody {
  email: string;
  password: string;
}

export interface IRegisterBody {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  /** Opted in to the newsletter. */
  marketing: boolean;
}

export interface IResetPasswordBody {
  token: string;
  password: string;
}

/** GET /me: `customer` is null for a guest. */
export interface IMeResponse {
  customer: ICustomer | null;
}
