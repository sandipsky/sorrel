import { Button, Progress } from '@/components/ui';
import './LoadMore.scss';

export interface ILoadMoreProps {
  shown: number;
  total: number;
  hasMore: boolean;
  loading: boolean;
  onLoadMore: () => void;
}

/** "You’ve seen 12 of 25 pieces", a progress bar, and "Load more". */
export const LoadMore = ({ shown, total, hasMore, loading, onLoadMore }: ILoadMoreProps) => (
  <div className="plp-more">
    <p className="small muted">
      You’ve seen <span className="num">{shown}</span> of <span className="num">{total}</span> pieces
    </p>
    <Progress value={shown} max={total} label="Pieces shown" />
    {hasMore && (
      <Button variant="secondary" size="lg" loading={loading} onClick={onLoadMore}>
        Load more
      </Button>
    )}
  </div>
);
