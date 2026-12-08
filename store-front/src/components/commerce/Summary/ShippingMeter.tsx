import { Icon, Progress } from '@/components/ui';
import { cx, formatMoney } from '@/lib';
import type { IMoney } from '@/types';

export interface IShippingMeterProps {
  /** From the bag's totals: freeShippingRemaining. */
  remaining: IMoney;
  /** From GET /config: freeShippingThreshold. */
  threshold: IMoney;
  className?: string;
}

/** The mockup's `.ship-meter`: how far the bag is from free shipping. */
export const ShippingMeter = ({ remaining, threshold, className }: IShippingMeterProps) => {
  const reached = remaining.amount <= 0;
  return (
    <div className={cx('ship-meter', className)}>
      <p>
        <Icon name="truck" size="sm" />
        {reached ? (
          <span>
            <strong>You’ve unlocked free shipping.</strong>
          </span>
        ) : (
          <span>
            You’re <strong>{formatMoney(remaining)}</strong> away from free shipping
          </span>
        )}
      </p>
      <Progress
        value={threshold.amount - Math.max(remaining.amount, 0)}
        max={threshold.amount}
        tone={reached ? 'accent' : 'default'}
        label="Progress to free shipping"
      />
    </div>
  );
};
