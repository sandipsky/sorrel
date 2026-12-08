/** A storefront list: GET /products, /me/orders, reviews … "Load more" passes nextCursor back as ?cursor=. */
export interface ICursorPage<T> {
  results: T[];
  nextCursor: string | null;
  total: number;
}

/** Every API error has this shape (API_ENDPOINTS §1). Branch on `code`; show `message`. */
export interface IApiError {
  code: string;
  message: string;
  /** Validation errors by field name. Nested fields use dots: "shipping.postalCode". */
  fields?: Record<string, string[]>;
}
