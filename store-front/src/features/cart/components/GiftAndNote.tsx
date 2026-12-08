import { useState } from 'react';
import { Accordion, AccordionItem, Field, Icon, Textarea } from '@/components/ui';
import type { ICart } from '@/types';
import { useCart } from '../cart.query';

const MAX = 500;

type INoteKey = 'giftNote' | 'orderNote';

/** A note saved to the bag when the field loses focus, with a quiet "Saved". */
const NoteField = ({ cart, name, label, placeholder }: { cart: ICart; name: INoteKey; label: string; placeholder: string }) => {
  const { updateNotes } = useCart();
  const [value, setValue] = useState(cart[name]);
  const [status, setStatus] = useState<'saved' | 'error' | null>(null);

  const save = () => {
    if (value === cart[name]) return;
    updateNotes.mutate(
      { [name]: value },
      {
        onSuccess: () => setStatus('saved'),
        onError: () => setStatus('error'),
      },
    );
  };

  return (
    <Field
      label={label}
      optional
      error={status === 'error' ? 'We couldn’t save that. Try again.' : undefined}
      hint={status === 'saved' ? 'Saved' : `${value.length} / ${MAX}`}
    >
      <Textarea
        maxLength={MAX}
        rows={3}
        placeholder={placeholder}
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setStatus(null);
        }}
        onBlur={save}
      />
    </Field>
  );
};

/** "Is this a gift?" and "Add a note to your order": both saved on the bag and carried to the order. */
export const GiftAndNote = ({ cart }: { cart: ICart }) => (
  <Accordion className="cart-extras">
    <AccordionItem
      defaultOpen={!!cart.giftNote}
      title={
        <span className="row cart-extras-title">
          <Icon name="gift" /> Is this a gift?
        </span>
      }
    >
      <NoteField
        cart={cart}
        name="giftNote"
        label="Gift note"
        placeholder="We’ll handwrite this on a card. Prices are left off the packing slip."
      />
    </AccordionItem>
    <AccordionItem
      defaultOpen={!!cart.orderNote}
      title={
        <span className="row cart-extras-title">
          <Icon name="edit" /> Add a note to your order
        </span>
      }
    >
      <NoteField
        cart={cart}
        name="orderNote"
        label="Order note"
        placeholder="Delivery instructions, or anything we should know."
      />
    </AccordionItem>
  </Accordion>
);
