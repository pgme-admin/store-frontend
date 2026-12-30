/**
 * The signed-in student's details for Zoho's payment form (`address` option of
 * `requestPaymentMethod`), so it does not stop to ask "Enter your mobile
 * number to proceed" (30 Dec 2026). The backend checkout page used by the app
 * does the same (backend src/utils/zohoCheckoutContact.util.js).
 *
 * Zoho reads `address.phone` as "+91" and a 10-digit mobile starting 6-9; for
 * anything else we send nothing and Zoho asks for the number as before. Zoho
 * drops an email it does not accept rather than refusing the payment.
 *
 * @param {{ phone_number?: string, name?: string, email?: string } | null} user
 * @returns {{ phone: string, name?: string, email?: string } | null}
 */
export function zohoContact(user) {
  if (!user) return null;
  const digits = String(user.phone_number || '').replace(/\D/g, '');
  const national = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
  if (!/^[6-9]\d{9}$/.test(national)) return null;

  const contact = { phone: `+91${national}` };
  const name = String(user.name || '').replace(/\s+/g, ' ').trim();
  if (name) contact.name = name.slice(0, 100);
  const email = String(user.email || '').trim().toLowerCase();
  if (email.length <= 254 && /^[a-z0-9][a-z0-9._+-]{0,63}@[a-z0-9.-]{2,255}\.[a-z]{2,22}$/.test(email)) {
    contact.email = email;
  }
  return contact;
}
