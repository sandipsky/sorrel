// Placeholder so the site frame has a page to wrap. Becomes the real home page in phase 4:
// the sections GET /content/home returns, in order (STOREFRONT_STRUCTURE §6.1).
export const HomePage = () => (
  <section className="section">
    <div className="container stack stack-6">
      <span className="eyebrow">Coming soon</span>
      <h1 className="h1">
        The home page goes <em>here</em>
      </h1>
      <p className="lead">The header, footer and announcement bar around this text come from ShopLayout.</p>
    </div>
  </section>
);
