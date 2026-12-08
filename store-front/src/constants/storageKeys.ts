/** Every localStorage and sessionStorage key the app writes. Bump the version when a stored shape changes. */
export const STORAGE_KEYS = {
  /** localStorage: a guest's saved products, merged into the account on sign-in. */
  guestWishlist: 'sorrel.wishlist.v1',
  /** sessionStorage: the checkout form while it's being filled in. Never card details (CHK-07). */
  checkoutDraft: 'sorrel.checkout-draft.v1',
  /** localStorage: listing grid density. */
  gridDensity: 'sorrel.grid.v1',
  /** localStorage: inches or centimetres in the size guide. */
  sizeUnits: 'sorrel.units.v1',
} as const;
