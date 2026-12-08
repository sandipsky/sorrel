import './PayMarks.scss';

export interface IPayMarksProps {
  /** Display names, e.g. "VISA". Swap the text for the official artwork before launch. */
  methods: string[];
  className?: string;
}

/** The row of accepted payment methods. A list, so screen readers announce how many there are. */
export const PayMarks = ({ methods, className }: IPayMarksProps) => (
  <ul className={['pay-marks', className].filter(Boolean).join(' ')} aria-label="Accepted payment methods">
    {methods.map((method) => (
      <li key={method} className="pay-mark">
        {method}
      </li>
    ))}
  </ul>
);
