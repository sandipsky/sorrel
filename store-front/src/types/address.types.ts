export interface IAddress {
  /** Present on saved addresses (GET /me/addresses), absent on a checkout address. */
  id?: string;
  firstName: string;
  lastName: string;
  line1: string;
  line2?: string;
  city: string;
  /** State or province code: "OR", "BC". */
  region: string;
  postalCode: string;
  /** ISO 3166-1 alpha-2: "US", "CA". */
  country: string;
  phone?: string;
  isDefault?: boolean;
}
