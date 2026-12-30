import type { ReportReason } from '@/types';

/** What can be wrong with an entry, in the words of the form. */
export const REPORT_REASONS: Record<ReportReason, string> = {
  link: 'The link does not work',
  price: 'The price is wrong',
  setup: 'The setup does not work',
  unsafe: 'It looks unsafe or fake',
  other: 'Something else',
};

// Codes of the database: a row that exists already, and more notes than one person can send in a day
const TAKEN = '23505';
const TOO_MANY = 'PT429';

/** Says why a note could not be sent. `taken` is the text for something that was sent before. */
export function noteError(code: string, taken: string): string {
  if (code === TAKEN) return taken;
  if (code === TOO_MANY) return 'You sent a lot today. Please try again tomorrow.';
  return 'Could not send it. Check your connection, then try again.';
}
