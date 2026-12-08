import { z } from 'zod';

export const LISTING_SORTS = ['featured', 'newest', 'price_asc', 'price_desc', 'rating'] as const;

/** One value or several: ?size=M arrives as a string, ?size=["M","L"] as an array. Either way, an array. */
const stringList = z
  .preprocess(
    (v) => (v === undefined || v === null || v === '' ? undefined : Array.isArray(v) ? v.map(String) : [String(v)]),
    z.array(z.string()).optional(),
  )
  .catch(undefined);

// `.catch(undefined)` on every field: a bad value in a shared link is dropped, not an error page.
export const listingSearchSchema = z.object({
  // What the visitor picks in the filter panel
  size: stringList,
  color: stringList,
  /** Minor units, as the API takes them. */
  priceMin: z.number().int().nonnegative().optional().catch(undefined),
  priceMax: z.number().int().nonnegative().optional().catch(undefined),
  inStock: z.boolean().optional().catch(undefined),
  sort: z.enum(LISTING_SORTS).optional().catch(undefined),
  /** How many "Load more" pages are showing, so Back returns to the same place. */
  page: z.number().int().min(1).optional().catch(undefined),

  // Fixed filters, when they come as query parameters: GET /navigation links to /shop?department=women
  department: z.enum(['women', 'men']).optional().catch(undefined),
  category: stringList,
  sale: z.boolean().optional().catch(undefined),
  collection: z.enum(['new', 'best']).optional().catch(undefined),
});
export type IListingSearch = z.infer<typeof listingSearchSchema>;

/** /search adds the term. */
export const searchPageSchema = listingSearchSchema.extend({
  q: z.string().trim().optional().catch(undefined),
});
export type ISearchPageSearch = z.infer<typeof searchPageSchema>;
