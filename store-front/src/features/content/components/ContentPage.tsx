import { useQuery } from '@tanstack/react-query';
import { PageHead } from '@/components/layout';
import { Alert, Button, HrefLink, Panel, Skeleton } from '@/components/ui';
import { statusOf } from '@/lib';
import { pageQuery } from '../content.query';
import { usePageTitle } from '../usePageTitle';
import { NotFound } from './NotFound';
import './ContentPage.scss';

const POLICIES = [
  { slug: 'shipping', label: 'Shipping' },
  { slug: 'returns', label: 'Returns' },
  { slug: 'privacy', label: 'Privacy policy' },
  { slug: 'terms', label: 'Terms of sale' },
];

/** /pages/$slug: a page from the CMS — shipping, returns, privacy, terms. */
export const ContentPage = ({ slug }: { slug: string }) => {
  const { data: page, isPending, isError, error, refetch } = useQuery(pageQuery(slug));
  usePageTitle(page?.title);

  if (isError && statusOf(error) === 404) return <NotFound />;

  return (
    <div className="container text content-page">
      {isPending ? (
        <div className="page-head" aria-hidden="true">
          <Skeleton width="30%" />
          <Skeleton width="60%" height="3rem" className="mt-8" />
        </div>
      ) : (
        <PageHead
          title={page?.title ?? 'Page'}
          crumbs={[{ label: 'Home', href: '/' }, { label: page?.title ?? 'Page' }]}
        />
      )}

      {isError ? (
        <Alert tone="danger" title="This page didn’t load." role="alert">
          <p>Check your connection and try again.</p>
          <Button className="mt-4" size="sm" onClick={() => void refetch()}>
            Try again
          </Button>
        </Alert>
      ) : isPending ? (
        <div className="stack" aria-hidden="true">
          <Skeleton width="100%" />
          <Skeleton width="92%" />
          <Skeleton width="80%" />
        </div>
      ) : (
        // The CMS's own rich text: trusted, written by staff in the admin.
        <div className="prose content-page-body" dangerouslySetInnerHTML={{ __html: page.body }} />
      )}

      <Panel tone="sunken" className="content-page-more">
        <h2 className="h4">Still have a question?</h2>
        <p className="muted mt-2">
          The <HrefLink className="link" href="/help">help centre</HrefLink> answers most things, and a person reads
          every message.
        </p>
        <ul className="content-page-links">
          {POLICIES.filter((p) => p.slug !== slug).map((p) => (
            <li key={p.slug}>
              <HrefLink className="link small" href={`/pages/${p.slug}`}>
                {p.label}
              </HrefLink>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
};
