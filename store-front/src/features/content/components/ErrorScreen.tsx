import { useQueryErrorResetBoundary } from '@tanstack/react-query';
import { useRouter, type ErrorComponentProps } from '@tanstack/react-router';
import { Button, HrefLink, Icon } from '@/components/ui';
import { config } from '@/config/env';
import { toApiError } from '@/lib';
import { usePageTitle } from '../usePageTitle';
import './ErrorScreen.scss';

/**
 * What a page shows when it throws: an apology, "Try again", and a way home. Works with or without
 * the shop's frame around it, since it can be the root route's error component.
 */
export const ErrorScreen = ({ error, reset }: ErrorComponentProps) => {
  usePageTitle('Something went wrong');
  const router = useRouter();
  const queryReset = useQueryErrorResetBoundary();
  const offline = toApiError(error).code === 'network_error';

  const retry = () => {
    queryReset.reset();
    reset();
    void router.invalidate();
  };

  return (
    <section className="container oops" role="alert">
      <span className="oops-icon" aria-hidden="true">
        <Icon name="alert" size="lg" />
      </span>
      <h1 className="h1">{offline ? 'You seem to be offline' : 'Something went wrong'}</h1>
      <p className="lead">
        {offline
          ? 'We couldn’t reach the shop. Check your connection, then try again.'
          : 'This page hit a problem on our side. Trying again usually fixes it; if not, the rest of the shop still works.'}
      </p>
      <div className="row wrap">
        <Button size="lg" onClick={retry}>
          Try again
        </Button>
        <Button size="lg" variant="secondary" href="/">
          Back to home
        </Button>
      </div>
      <p className="small muted">
        Still stuck? <HrefLink className="link" href="/help#contact">Tell us what happened</HrefLink>.
      </p>
      {config.app.env === 'dev' && error instanceof Error && (
        <pre className="oops-detail">{error.stack ?? error.message}</pre>
      )}
    </section>
  );
};
