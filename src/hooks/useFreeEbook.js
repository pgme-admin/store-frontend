import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getFreeEbook } from '../api/ebooks';
import { useAuth } from '../context/AuthContext';
import { usePurchase } from '../context/PurchaseContext';

/**
 * "Get it free" for a free e-book (Aviraj, 29 Nov 2026): puts it in the
 * student's library with no payment, then reloads what they own, so the page
 * shows the e-book as theirs. Signed out: the login page first, then back to
 * the e-book.
 */
export default function useFreeEbook(bookId, { beforeSignIn } = {}) {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { refreshPurchases } = usePurchase();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const getFree = async () => {
    if (busy) return;
    if (!isAuthenticated) {
      beforeSignIn?.();
      navigate('/login', { state: { from: { pathname: `/ebooks/${bookId}` } } });
      return;
    }
    setBusy(true);
    setError('');
    try {
      await getFreeEbook(bookId);
      await refreshPurchases();
    } catch (err) {
      setError(err?.response?.data?.message || 'The e-book could not be added to your library. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return { getFree, busy, error };
}
