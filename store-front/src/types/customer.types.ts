import type { IAddress } from './address.types';

export interface ICustomerPreferences {
  newCollections: boolean;
  restockAlerts: boolean;
}

/** The signed-in customer: GET /me. */
export interface ICustomer {
  id: string;
  email: string;
  emailVerified: boolean;
  firstName: string;
  lastName: string;
  addresses: IAddress[];
  /** Saved sizes by size chart: { tops: 'M', bottoms: '30' }. */
  sizes: Record<string, string>;
  preferences: ICustomerPreferences;
  createdAt: string;
}
