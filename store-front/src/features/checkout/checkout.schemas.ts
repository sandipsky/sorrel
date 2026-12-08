import { z } from 'zod';

const required = (label: string) => z.string().trim().min(1, `Enter ${label}.`);

/**
 * A delivery or billing address. Shared by checkout and the account's address book. The server
 * validates again and answers 422 with `fields` (prefixed "shipping." / "billing." at checkout).
 */
export const addressSchema = z
  .object({
    firstName: required('a first name'),
    lastName: required('a last name'),
    line1: required('a street address'),
    line2: z.string().trim().optional(),
    city: required('a city'),
    region: required('a state or province'),
    postalCode: required('a ZIP or postal code'),
    country: z.enum(['US', 'CA'], { error: 'Choose a country.' }),
    phone: z.string().trim().optional(),
  })
  .superRefine((a, ctx) => {
    if (a.country === 'US' && a.postalCode && !/^\d{5}(-\d{4})?$/.test(a.postalCode))
      ctx.addIssue({ code: 'custom', path: ['postalCode'], message: 'Enter a valid ZIP code, like 97209.' });
    if (a.country === 'CA' && a.postalCode && !/^[A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d$/.test(a.postalCode))
      ctx.addIssue({ code: 'custom', path: ['postalCode'], message: 'Enter a valid postal code, like V6B 1A1.' });
  });
export type IAddressValues = z.infer<typeof addressSchema>;

/** Step 1: contact and delivery. Field names match the API's error fields ("email", "shipping.city"). */
export const detailsSchema = z.object({
  email: z.email('Enter a valid email, like name@example.com.'),
  marketing: z.boolean(),
  shipping: addressSchema,
});
export type IDetailsValues = z.infer<typeof detailsSchema>;

/** The billing address, when it differs from delivery. Errors come back as "billing.city". */
export const billingSchema = z.object({ billing: addressSchema });
export type IBillingValues = z.infer<typeof billingSchema>;

/** Luhn: catches most typos in a card number before the gateway sees it. */
const luhn = (digits: string) => {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) d = d * 2 > 9 ? d * 2 - 9 : d * 2;
    sum += d;
  }
  return sum % 10 === 0;
};

/** The stand-in for the gateway's hosted card fields. Checked here; never stored or sent to our API. */
export const cardSchema = z.object({
  number: z
    .string()
    .transform((v) => v.replace(/\D/g, ''))
    .refine((v) => v.length >= 15 && v.length <= 16 && luhn(v), 'Check the card number — it should be 15 or 16 digits.'),
  expiry: z
    .string()
    .trim()
    .refine((v) => {
      const m = /^(0[1-9]|1[0-2]) ?\/ ?(\d{2})$/.exec(v);
      if (!m) return false;
      const end = new Date(2000 + Number(m[2]), Number(m[1]), 1); // the first day after the expiry month
      return end > new Date();
    }, 'Use the format MM / YY, and a date that hasn’t passed.'),
  cvc: z.string().trim().regex(/^\d{3,4}$/, 'Enter the 3 or 4 digit code.'),
  name: z.string().trim().min(1, 'Enter the name as it appears on the card.'),
});
export type ICardValues = z.input<typeof cardSchema>;

/** /checkout/payment?order=SR-…&token=… — where the gateway sends the shopper back. */
export const paymentReturnSearchSchema = z.object({
  order: z.string().optional().catch(undefined),
  token: z.string().optional().catch(undefined),
});
export type IPaymentReturnSearch = z.infer<typeof paymentReturnSearchSchema>;

/** /order/$orderNumber/confirmed?token=… — the token lets a guest see their own order. */
export const confirmationSearchSchema = z.object({
  token: z.string().optional().catch(undefined),
});
export type IConfirmationSearch = z.infer<typeof confirmationSearchSchema>;
