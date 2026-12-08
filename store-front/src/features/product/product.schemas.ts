import { z } from 'zod';

/** /products/$slug?color=olive — the colour lives in the URL, so a shared link shows the right photos (plan §6.1). */
export const productSearchSchema = z.object({
  color: z.string().optional().catch(undefined),
});
export type IProductSearch = z.infer<typeof productSearchSchema>;

/** "Write a review". The server checks the same, and that the customer bought the product. */
export const reviewFormSchema = z.object({
  rating: z.number().int().min(1, 'Choose a star rating.').max(5),
  fit: z.enum(['small', 'true', 'large']),
  title: z.string().trim().min(1, 'Add a short headline.').max(120, 'Keep the headline under 120 characters.'),
  body: z.string().trim().min(1, 'Tell us a little about it.').max(2000, 'Keep it under 2,000 characters.'),
});
export type IReviewFormValues = z.infer<typeof reviewFormSchema>;

/** "Email me when it's back" for a sold-out size. */
export const notifySchema = z.object({
  email: z.email('Enter a valid email address, like name@example.com.'),
});
export type INotifyValues = z.infer<typeof notifySchema>;
