import { createContext, useContext } from 'react';

export interface IFieldContext {
  id: string;
  describedBy?: string;
  invalid: boolean;
}

export const FieldContext = createContext<IFieldContext | null>(null);

/**
 * What a control inside a Field needs: its id, aria-describedby and aria-invalid.
 * Input, Select, Textarea and PasswordInput read it; a custom control can too.
 */
export const useFieldControl = () => {
  const field = useContext(FieldContext);
  if (!field) return {};
  return {
    id: field.id,
    'aria-describedby': field.describedBy,
    'aria-invalid': field.invalid || undefined,
  };
};
