// GET /content/home: the home page as an ordered list of sections, each chosen by `type`.

export interface IHomeLink {
  label: string;
  href: string;
}

export interface IHeroSection {
  type: 'hero';
  eyebrow?: string;
  title: string;
  text?: string;
  cta?: IHomeLink;
  /** An image URL. */
  image: string;
}

export interface IPressSection {
  type: 'press';
  /** Publication names, set in type: there are no logo files. */
  logos: string[];
}

export interface IProductsSection {
  type: 'products';
  title: string;
  collection: 'new' | 'best';
  limit?: number;
}

export interface IBannerSection {
  type: 'banner';
  eyebrow?: string;
  title: string;
  text?: string;
  cta?: IHomeLink;
  image: string;
}

export interface IReviewsSection {
  type: 'reviews';
  featured: { quote: string; author: string; product?: string };
}

export interface IHomeTile {
  title: string;
  href: string;
  image?: string;
}

export interface ITilesSection {
  type: 'tiles';
  tiles: IHomeTile[];
}

export interface IWhySection {
  type: 'why';
  items: string[];
}

export type IHomeSection =
  | IHeroSection
  | IPressSection
  | IProductsSection
  | IBannerSection
  | IReviewsSection
  | ITilesSection
  | IWhySection;

export interface IHomeContent {
  sections: IHomeSection[];
}

/** One review, as GET /products/{slug}/reviews lists them. Only what the home page shows. */
export interface IHomeReview {
  id: string;
  rating: number;
  title: string;
  body: string;
  author: string;
}
