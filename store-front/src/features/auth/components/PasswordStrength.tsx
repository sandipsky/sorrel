import { cx } from '@/lib';

const RULES = [
  { key: 'len', label: '8+ characters', test: (v: string) => v.length >= 8 },
  { key: 'case', label: 'Upper & lower case', test: (v: string) => /[a-z]/.test(v) && /[A-Z]/.test(v) },
  { key: 'num', label: 'A number', test: (v: string) => /\d/.test(v) },
  { key: 'sym', label: 'A symbol', test: (v: string) => /[^A-Za-z0-9]/.test(v) },
] as const;

export interface IPasswordStrengthProps {
  value: string;
  /** Point the password input's aria-describedby here so the rules are read with it. */
  id?: string;
}

/** The mockup's `.strength`: four bars and the rules they count. Only 8+ characters is required. */
export const PasswordStrength = ({ value, id }: IPasswordStrengthProps) => {
  const met = RULES.map((rule) => rule.test(value));
  const level = value ? met.filter(Boolean).length : 0;
  return (
    <div className="strength" data-level={level}>
      <div className="strength-bars" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </div>
      <ul className="strength-rules" id={id}>
        {RULES.map((rule, i) => (
          <li key={rule.key} className={cx(met[i] && 'is-met')}>
            {rule.label}
            {met[i] && <span className="visually-hidden"> (done)</span>}
          </li>
        ))}
      </ul>
    </div>
  );
};
