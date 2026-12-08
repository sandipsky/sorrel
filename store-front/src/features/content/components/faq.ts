// The help centre's questions. Static: the CMS has no FAQ type yet (GET /pages/help is one block of text).

export interface IFaqGroup {
  id: string;
  title: string;
  questions: { q: string; a: string }[];
}

export const FAQ: IFaqGroup[] = [
  {
    id: 'shipping',
    title: 'Orders & delivery',
    questions: [
      {
        q: 'How long will my order take?',
        a: 'Standard delivery takes 3–5 business days and is free over $150 ($6 otherwise). Express takes 1–2 business days for $14. Orders placed before 2pm PT leave the studio the same day.',
      },
      {
        q: 'Can I change or cancel my order?',
        a: 'Yes, for one hour after you place it — open the order in your account and choose Edit or Cancel. After that it’s already being packed, but you can return it for free.',
      },
      {
        q: 'Do you ship internationally?',
        a: 'We ship to the US and Canada. Duties and taxes are calculated at checkout so there’s nothing to pay on delivery.',
      },
      {
        q: 'My tracking hasn’t updated',
        a: 'Tracking can pause for up to 48 hours between hubs. If it’s been longer than that, message us with your order number and we’ll chase the courier.',
      },
    ],
  },
  {
    id: 'returns',
    title: 'Returns & exchanges',
    questions: [
      {
        q: 'What’s your returns policy?',
        a: 'You have 30 days from delivery to return anything unworn with its tags. Returns are free — there’s a prepaid label in every box. Refunds reach your original payment method within 5 business days of the parcel arriving.',
      },
      {
        q: 'How do exchanges work?',
        a: 'Start an exchange from your order history and we ship the new size straight away — you don’t have to wait for the original to get back to us.',
      },
      {
        q: 'Can I return a gift?',
        a: 'Yes. Use the gift receipt code from the packing slip and we’ll issue store credit, so the person who bought it never needs to know.',
      },
    ],
  },
  {
    id: 'sizing',
    title: 'Sizing & fit',
    questions: [
      {
        q: 'How do I find my size?',
        a: 'Every product page has a size guide next to the size selector with measurements in inches and centimetres, plus a note on how that specific piece runs. If you’re between sizes, the fit note tells you which way to go.',
      },
      {
        q: 'Do your sizes run true?',
        a: 'Mostly. Outerwear is cut generously to layer over knitwear; tees and shirts are true to size. The reviews on each page include what size people bought and how it fit.',
      },
    ],
  },
  {
    id: 'payments',
    title: 'Payments',
    questions: [
      {
        q: 'Which payment methods do you accept?',
        a: 'Visa, Mastercard, American Express and PayPal, plus cash on delivery in selected regions.',
      },
      {
        q: 'Is my card information safe?',
        a: 'Card details go directly to our payment provider over an encrypted connection. We never see or store your full card number.',
      },
      {
        q: 'Why was my payment declined?',
        a: 'Usually a mistyped number, an expired card or your bank asking for extra verification. You won’t have been charged. Try again, approve the payment in your banking app, or use a different method.',
      },
    ],
  },
];
