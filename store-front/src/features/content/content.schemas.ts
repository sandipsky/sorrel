import { z } from 'zod';

export const newsletterSchema = z.object({
  email: z.email('Enter a valid email address, like name@example.com.'),
});
export type INewsletterValues = z.infer<typeof newsletterSchema>;

export const CONTACT_TOPICS = [
  'An order',
  'A return or exchange',
  'Sizing advice',
  'A repair',
  'Something else',
] as const;

/** The help page's "Send us a message". POST /contact needs a name, an email and a message. */
export const contactSchema = z.object({
  name: z.string().trim().min(1, 'Enter your name.'),
  email: z.email('Enter a valid email address, like name@example.com.'),
  topic: z.enum(CONTACT_TOPICS),
  orderNumber: z.string().trim().optional(),
  message: z.string().trim().min(10, 'Add a short message — a sentence or two is plenty.'),
});
export type IContactValues = z.infer<typeof contactSchema>;
