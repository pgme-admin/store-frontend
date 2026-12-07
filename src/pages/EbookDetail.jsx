import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { getEbookById } from '../api/ebooks';
import { useAuth } from '../context/AuthContext';
import { usePurchase } from '../context/PurchaseContext';
import PriceDisplay from '../components/PriceDisplay';
import RecommendationRail from '../components/RecommendationRail';
import useFreeEbook from '../hooks/useFreeEbook';

export default function EbookDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { isEbookPurchased } = usePurchase();
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { getFree, busy: adding, error: addError } = useFreeEbook(id);

  useEffect(() => {
    (async () => {
      try {
        const result = await getEbookById(id);
        setBook(result.book || result);
      } catch {
        setError('Failed to load ebook');
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !book) {
    return <div className="text-center py-12 text-error text-sm">{error || 'eBook not found'}</div>;
  }

  const price = book.effective_price || book.price;
  const purchased = isEbookPurchased(book.book_id || book._id);
  const free = !!book.ebook_free; // free e-book: "Get it free", no checkout (29 Nov 2026)

  const handleBuy = () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: `/ebooks/${id}` } } });
      return;
    }
    navigate(`/checkout/ebooks/${id}`);
  };

  // A page that ends its entrance on a transform would trap the fixed buy bar
  // inside it, so this one only fades.
  return (
    <div className="animate-fade-in">
      <div className="max-w-5xl 2xl:max-w-6xl mx-auto">
        {/* Header card */}
        <div className="gradient-hero rounded-2xl sm:rounded-3xl p-8 sm:p-10 lg:p-12 text-white mb-6 sm:mb-8 relative overflow-hidden">
          <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-white opacity-[0.06]" />
          <div className="absolute bottom-0 left-0 w-36 h-36 rounded-full bg-white opacity-[0.06] -translate-x-1/3 translate-y-1/3" />
          <div className="absolute top-1/2 right-1/4 w-24 h-24 rounded-full bg-white opacity-[0.06]" />
          <div className="relative">
            <span className="inline-flex items-center text-xs font-medium bg-white/15 backdrop-blur-sm px-3 py-1 rounded-full mb-3">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-1.5">
                <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
              </svg>
              eBook
            </span>
            <h1 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl 2xl:text-5xl font-bold font-display mb-1">{book.title}</h1>
            {book.author && <p className="text-white/70 text-sm">by {book.author}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8 2xl:gap-10">
          {/* Book cover + Details */}
          <div className="lg:col-span-2 space-y-6">
            <div className="flex flex-col sm:flex-row gap-6 lg:gap-8">
              {book.thumbnail_url && (
                <div className="flex justify-center sm:justify-start shrink-0 sm:max-w-[45%]">
                  {/* Fixed 3:4 frame (like the cards), so the cover loading in
                      does not push the details down. The whole cover shows
                      (contain, never a crop): a cover of another shape sits
                      centred on the frame's tint. */}
                  <div className="h-52 sm:h-60 md:h-72 lg:h-80 aspect-3/4 max-w-full self-start rounded-2xl shadow-lg overflow-hidden bg-surface-dim">
                    <img
                      src={book.thumbnail_url}
                      alt={book.title}
                      width="240"
                      height="320"
                      decoding="async"
                      className="w-full h-full object-contain"
                    />
                  </div>
                </div>
              )}

              <div className="flex-1 min-w-0">
                <div className="bg-white rounded-xl shadow-sm border border-border p-6">
                  <h3 className="text-base font-semibold text-text mb-3 pb-2 border-b border-border">About this Book</h3>
                  {book.description && <p className="text-sm text-text-secondary leading-relaxed">{book.description}</p>}
                  {book.has_sample && (
                    <Link to={`/ebooks/${id}/sample`} className="mt-4 inline-flex lg:hidden items-center gap-2 min-h-11 text-sm font-semibold text-primary no-underline hover:underline">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" /><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" /></svg>
                      Read free sample{book.sample_pages ? ` (about ${book.sample_pages} ${book.sample_pages === 1 ? 'page' : 'pages'})` : ''}
                    </Link>
                  )}
                </div>
              </div>
            </div>

            {/* Details grid */}
            <div className="bg-white rounded-xl shadow-sm border border-border p-6">
              <h3 className="text-base font-semibold text-text mb-4 pb-2 border-b border-border">Details</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                {book.pages && (
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary shrink-0">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                        <polyline points="14 2 14 8 20 8"/>
                      </svg>
                    </div>
                    <div>
                      <div className="text-xs text-text-secondary">Pages</div>
                      <div className="text-sm font-semibold text-text">{book.pages}</div>
                    </div>
                  </div>
                )}
                {/* No file format (PDF, EPUB) for students: Aviraj, 28 Nov 2026 */}
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-success/10 rounded-xl flex items-center justify-center text-success shrink-0">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12"/>
                    </svg>
                  </div>
                  <div>
                    <div className="text-xs text-text-secondary">Delivery</div>
                    <div className="text-sm font-semibold text-text">Instant digital</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar - Desktop sticky CTA */}
          <div className="hidden lg:block">
            <div className="sticky top-24 bg-white rounded-xl border border-border p-6 shadow-md">
              {purchased ? (
                <>
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-8 h-8 rounded-full bg-success/10 flex items-center justify-center">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-success">
                        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        <polyline points="22 4 12 14.01 9 11.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </div>
                    <span className="text-sm font-semibold text-success">{free ? 'In your library' : 'Purchased'}</span>
                  </div>
                  <p className="text-xs text-text-secondary leading-relaxed">You already own this eBook. Open the PGME app to access it.</p>
                </>
              ) : (
                <>
                  <h3 className="text-base font-semibold text-text mb-4 pb-2 border-b border-border">{free ? 'Free eBook' : 'Purchase'}</h3>
                  {free ? (
                    <span className="text-xl sm:text-2xl font-bold text-primary">Free</span>
                  ) : (
                    <PriceDisplay
                      price={price}
                      originalPrice={book.original_price || book.price}
                      isOnSale={book.is_on_sale}
                      size="lg"
                    />
                  )}
                  <button onClick={free ? getFree : handleBuy} disabled={adding} className="btn-primary w-full mt-5 !py-3.5">
                    {free ? (adding ? 'Adding…' : 'Get it free') : 'Buy Now'}
                  </button>
                  {addError && <p role="alert" className="text-xs text-error mt-2">{addError}</p>}
                  {book.has_sample && (
                    <Link to={`/ebooks/${id}/sample`} className="btn-outline w-full mt-3 !py-3 no-underline">
                      Read free sample
                    </Link>
                  )}
                  <p className="text-xs text-text-tertiary mt-3 text-center">Instant digital delivery</p>
                </>
              )}
            </div>
          </div>
        </div>

        <RecommendationRail
          context="product_detail"
          productType="ebook"
          productId={id}
          className="mt-5 sm:mt-6"
        />
      </div>

      {/* Mobile sticky bottom CTA */}
      {purchased ? (
        <div data-bottom-bar className="fixed bottom-0 left-0 right-0 glass-strong border-t border-border px-4 pt-4 pb-safe-4 lg:hidden z-40">
          <div className="max-w-7xl mx-auto flex items-center justify-center gap-2">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="text-success">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <polyline points="22 4 12 14.01 9 11.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <span className="text-sm font-semibold text-success">{free ? 'In your library. Open the PGME app to read it' : 'Purchased -- Open the PGME app to access'}</span>
          </div>
        </div>
      ) : (
        <div data-bottom-bar className="fixed bottom-0 left-0 right-0 glass-strong border-t border-border px-4 pt-4 pb-safe-4 lg:hidden z-40">
          {addError && <p role="alert" className="max-w-7xl mx-auto mb-2 text-xs text-error">{addError}</p>}
          <div className="max-w-7xl mx-auto flex items-center gap-4">
            {free ? (
              <span className="text-xl sm:text-2xl font-bold text-primary">Free</span>
            ) : (
              <PriceDisplay
                price={price}
                originalPrice={book.original_price || book.price}
                isOnSale={book.is_on_sale}
                size="lg"
              />
            )}
            {book.has_sample && (
              <Link to={`/ebooks/${id}/sample`} className="btn-outline shrink-0 !px-4 !py-3 no-underline" aria-label="Read free sample">
                Sample
              </Link>
            )}
            <button onClick={free ? getFree : handleBuy} disabled={adding} className="btn-primary flex-1 !py-3 !px-4">
              {free ? (adding ? 'Adding…' : 'Get it free') : 'Buy Now'}
            </button>
          </div>
        </div>
      )}
      <div className="h-20 sm:h-24 lg:hidden" />
    </div>
  );
}
