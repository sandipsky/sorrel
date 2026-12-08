import type { ICustomerPreferences } from '@/types';

/** PATCH /me: any of these; the rest stay as they are. */
export interface IProfileBody {
  firstName?: string;
  lastName?: string;
  /** Merged into the saved sizes: { tops: 'M' }. */
  sizes?: Record<string, string>;
  preferences?: Partial<ICustomerPreferences>;
}

export interface IChangeEmailBody {
  email: string;
  password: string;
}

export interface IChangePasswordBody {
  currentPassword: string;
  newPassword: string;
}

export interface IReturnBody {
  lines: { lineId: string; quantity: number }[];
  reason: string;
}

/** POST /me/orders/{number}/return */
export interface IReturnResult {
  returnId: string;
  instructions: string;
  labelUrl: string;
}
