import { useState, useEffect, useRef, useCallback } from 'react';
import { getUserProfile } from '../api/auth';
import client from '../api/client';

const STATE_MAP = {
  'Andaman and Nicobar Islands': 'AN',
  'Andhra Pradesh': 'AP',
  'Arunachal Pradesh': 'AR',
  'Assam': 'AS',
  'Bihar': 'BR',
  'Chandigarh': 'CH',
  'Chhattisgarh': 'CG',
  'Dadra and Nagar Haveli and Daman and Diu': 'DD',
  'Delhi': 'DL',
  'Goa': 'GA',
  'Gujarat': 'GJ',
  'Haryana': 'HR',
  'Himachal Pradesh': 'HP',
  'Jammu and Kashmir': 'JK',
  'Jharkhand': 'JH',
  'Karnataka': 'KA',
  'Kerala': 'KL',
  'Ladakh': 'LA',
  'Lakshadweep': 'LD',
  'Madhya Pradesh': 'MP',
  'Maharashtra': 'MH',
  'Manipur': 'MN',
  'Meghalaya': 'ML',
  'Mizoram': 'MZ',
  'Nagaland': 'NL',
  'Odisha': 'OD',
  'Puducherry': 'PY',
  'Punjab': 'PB',
  'Rajasthan': 'RJ',
  'Sikkim': 'SK',
  'Tamil Nadu': 'TN',
  'Telangana': 'TG',
  'Tripura': 'TR',
  'Uttar Pradesh': 'UP',
  'Uttarakhand': 'UK',
  'West Bengal': 'WB',
};

const STATE_NAMES = Object.keys(STATE_MAP).sort();

// Find the matching state name from our STATE_MAP for an API-returned state string
function matchStateName(apiState) {
  if (!apiState) return null;
  const lower = apiState.toLowerCase().trim();
  return STATE_NAMES.find((s) => s.toLowerCase() === lower) || null;
}

export default function BillingAddressForm({ onSubmit, loading, termsAccepted, onOpenTerms }) {
  const [address, setAddress] = useState({
    street: '',
    street2: '',
    city: '',
    state: '',
    state_code: '',
    pincode: '',
    country: 'India',
  });
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [lookingUpPincode, setLookingUpPincode] = useState(false);
  const [pincodeAutoFilled, setPincodeAutoFilled] = useState(false);
  const pincodeAbortRef = useRef(null);
  // Track whether the saved address pincode has already been loaded (skip auto-lookup for it)
  const savedPincodeRef = useRef('');

  useEffect(() => {
    (async () => {
      try {
        // GET /users/profile answers { user }; the saved address lives on the user.
        const res = await getUserProfile();
        const profile = res?.user ?? res;
        if (profile?.billing_address) {
          const saved = profile.billing_address;
          savedPincodeRef.current = saved.pincode || '';
          setAddress((prev) => ({
            ...prev,
            street: saved.street || '',
            street2: saved.street2 || '',
            city: saved.city || '',
            state: saved.state || '',
            state_code: saved.state_code || (saved.state ? STATE_MAP[saved.state] || '' : ''),
            pincode: saved.pincode || '',
            country: saved.country || 'India',
          }));
        }
      } catch {
        // Profile load failed, use empty form
      } finally {
        setLoadingProfile(false);
      }
    })();
  }, []);

  const lookupPincode = useCallback(async (pincode) => {
    // Cancel any in-flight lookup
    if (pincodeAbortRef.current) pincodeAbortRef.current.abort();
    const controller = new AbortController();
    pincodeAbortRef.current = controller;

    setLookingUpPincode(true);
    setPincodeAutoFilled(false);
    try {
      const { data } = await client.get(`/pincode/${pincode}`, {
        signal: controller.signal,
      });
      if (data?.success && data.data) {
        const { city, state: apiState } = data.data;
        const matchedState = matchStateName(apiState);
        setAddress((prev) => ({
          ...prev,
          city: prev.city || city || '',
          state: matchedState || prev.state,
          state_code: matchedState ? STATE_MAP[matchedState] : prev.state_code,
        }));
        setPincodeAutoFilled(true);
      }
    } catch (err) {
      if (err.name !== 'AbortError' && err.code !== 'ERR_CANCELED') {
        // Silently fail — user can still manually select
      }
    } finally {
      setLookingUpPincode(false);
    }
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'state') {
      setAddress((prev) => ({ ...prev, state: value, state_code: STATE_MAP[value] || '' }));
      setPincodeAutoFilled(false);
    } else if (name === 'pincode') {
      const cleaned = value.replace(/\D/g, '').slice(0, 6);
      setAddress((prev) => ({ ...prev, pincode: cleaned }));
      setPincodeAutoFilled(false);
      // Auto-lookup when 6 digits entered and different from saved pincode
      if (cleaned.length === 6 && /^[1-9]\d{5}$/.test(cleaned) && cleaned !== savedPincodeRef.current) {
        lookupPincode(cleaned);
      }
    } else {
      setAddress((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(address);
  };

  const isValid = address.street && address.city && address.state && address.state_code && address.pincode;

  if (loadingProfile) {
    // Same shape as the form below, so the order summary under it (on phones)
    // does not jump when the saved address arrives.
    const field = (w) => (
      <div>
        <div className={`skeleton h-3.5 ${w} mb-2`} />
        <div className="skeleton h-11 sm:h-12 w-full rounded-lg" />
      </div>
    );
    return (
      <div className="space-y-4 sm:space-y-5" role="status" aria-live="polite">
        <span className="sr-only">Loading address...</span>
        <div className="skeleton h-5 sm:h-6 w-36 mb-1 sm:mb-2" />
        <div className="space-y-3 sm:space-y-4">
          {field('w-28')}
          {field('w-28')}
          {field('w-20')}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            {field('w-12')}
            {field('w-14')}
          </div>
        </div>
        <div className="skeleton h-24 sm:h-16 w-full rounded-lg" />
        <div className="skeleton h-12 sm:h-14 w-full rounded-xl mt-3 sm:mt-4" />
      </div>
    );
  }

  const inputClass = "w-full min-h-11 px-3.5 sm:px-4 py-2.5 sm:py-3 border border-border rounded-lg text-sm sm:text-base bg-surface text-text placeholder:text-text-tertiary focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-[border-color,box-shadow]";

  return (
    <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
      <h3 className="text-base sm:text-lg font-bold text-text mb-1 sm:mb-2">Billing Address</h3>

      <div className="space-y-3 sm:space-y-4">
        <div>
          <label className="block text-xs sm:text-sm font-semibold text-text mb-1.5 sm:mb-2" htmlFor="billing-street">Address Line 1 *</label>
          <input
            id="billing-street"
            name="street"
            autoComplete="address-line1"
            value={address.street}
            onChange={handleChange}
            placeholder="Street address"
            required
            className={inputClass}
          />
        </div>

        <div>
          <label className="block text-xs sm:text-sm font-semibold text-text mb-1.5 sm:mb-2" htmlFor="billing-street2">Address Line 2</label>
          <input
            id="billing-street2"
            name="street2"
            autoComplete="address-line2"
            value={address.street2}
            onChange={handleChange}
            placeholder="Apartment, suite, etc. (optional)"
            className={inputClass}
          />
        </div>

        {/* Pincode first — auto-fills city & state below */}
        <div>
          <label className="block text-xs sm:text-sm font-semibold text-text mb-1.5 sm:mb-2" htmlFor="billing-pincode">Pincode *</label>
          <div className="relative">
            <input
              id="billing-pincode"
              name="pincode"
              autoComplete="postal-code"
              value={address.pincode}
              onChange={handleChange}
              placeholder="6-digit pincode"
              required
              pattern="[1-9][0-9]{5}"
              inputMode="numeric"
              maxLength={6}
              className={inputClass}
            />
            {lookingUpPincode && (
              <div className="absolute right-3.5 top-1/2 -translate-y-1/2">
                <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            )}
          </div>
          {pincodeAutoFilled && (
            <p className="text-[10px] sm:text-xs text-success mt-1.5 flex items-center gap-1">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
              City & state auto-filled from pincode
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
          <div>
            <label className="block text-xs sm:text-sm font-semibold text-text mb-1.5 sm:mb-2" htmlFor="billing-city">City *</label>
            <input
              id="billing-city"
              name="city"
              autoComplete="address-level2"
              value={address.city}
              onChange={handleChange}
              placeholder="City"
              required
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs sm:text-sm font-semibold text-text mb-1.5 sm:mb-2" htmlFor="billing-state">State *</label>
            <select
              id="billing-state"
              name="state"
              autoComplete="address-level1"
              value={address.state}
              onChange={handleChange}
              required
              className={inputClass}
            >
              <option value="">Select State</option>
              {STATE_NAMES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Terms & Conditions gate — "agreed" only comes from actually reading
          the forced-read modal (see TermsGateModal), never a bare checkbox. */}
      <div className="rounded-lg border border-border p-3.5 sm:p-4">
        {termsAccepted ? (
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs sm:text-sm font-medium text-success">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
              You've agreed to the Terms &amp; Conditions
            </span>
            <button type="button" onClick={onOpenTerms} className="inline-flex items-center min-h-10 -my-2 px-2 -mr-2 text-xs text-text-tertiary hover:text-primary underline shrink-0">
              View
            </button>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
            <span className="text-xs sm:text-sm text-text-secondary">
              Please read and accept our Terms &amp; Conditions to continue
            </span>
            <button
              type="button"
              onClick={onOpenTerms}
              className="w-full sm:w-auto min-h-11 text-xs sm:text-sm font-semibold text-primary border border-primary rounded-lg px-4 py-2 hover:bg-primary/5 active:bg-primary/10 transition-colors shrink-0"
            >
              Read &amp; Agree
            </button>
          </div>
        )}
      </div>

      <button
        type="submit"
        disabled={!isValid || loading || !termsAccepted}
        className="btn-primary w-full !py-3.5 sm:!py-4 disabled:opacity-50 disabled:cursor-not-allowed mt-3 sm:mt-4 text-sm sm:text-base font-semibold"
      >
        {loading ? (
          <span className="flex items-center justify-center gap-2">
            <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            Processing...
          </span>
        ) : !termsAccepted ? (
          'Accept Terms to Continue'
        ) : (
          'Proceed to Payment'
        )}
      </button>
    </form>
  );
}
