import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import TermsAndConditionsContent from './TermsAndConditionsContent';

// Forced-read gate: "I Agree" stays disabled until the user has scrolled the
// terms body to (near) the bottom, so agreement requires actually reaching
// the end of the document rather than a blind checkbox click.
export default function TermsGateModal({ open, onClose, onAgree }) {
  const [reachedBottom, setReachedBottom] = useState(false);
  const scrollRef = useRef(null);

  // On a tall viewport the content may already fit without any scrolling —
  // don't leave "I Agree" permanently stuck in that case.
  useEffect(() => {
    if (!open || reachedBottom) return;
    const el = scrollRef.current;
    if (el && el.scrollHeight <= el.clientHeight + 24) {
      setReachedBottom(true);
    }
  }, [open, reachedBottom]);

  // Lock background scroll while the modal is open — otherwise the page
  // behind it scrolls independently, which looks like the whole page is
  // jumping around underneath a fixed-position modal.
  useEffect(() => {
    if (!open) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = original; };
  }, [open]);

  if (!open) return null;

  const handleScroll = (e) => {
    if (reachedBottom) return;
    const { scrollTop, scrollHeight, clientHeight } = e.target;
    if (scrollTop + clientHeight >= scrollHeight - 24) {
      setReachedBottom(true);
    }
  };

  // Rendered through a portal to document.body: the checkout page is wrapped
  // in .animate-fade-in-up, whose transform-based animation creates a stacking
  // context that would otherwise trap this overlay below the sticky header
  // regardless of z-index. Same approach as FormModal.jsx.
  const modal = (
    <div className="fixed inset-0 z-999 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4" data-lenis-prevent>
      {/* dvh, not vh: on mobile Safari the collapsing URL bar makes vh taller
          than the visible viewport, which would push the action button off-screen. */}
      <div className="bg-white w-full sm:max-w-2xl rounded-t-2xl sm:rounded-xl shadow-xl flex flex-col max-h-[92dvh] sm:max-h-[85dvh]">
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-border shrink-0">
          <h2 className="text-base sm:text-lg font-bold text-text">Terms &amp; Conditions</h2>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center w-10 h-10 -mr-2.5 rounded-full text-text-tertiary hover:text-text active:bg-black/5 transition-colors"
            aria-label="Close"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="overflow-y-auto overscroll-contain px-5 sm:px-6 py-5 flex-1"
          data-lenis-prevent
        >
          <TermsAndConditionsContent />
        </div>

        {/* Bottom padding folds the iOS safe-area inset into the base padding —
            the .safe-area-inset-bottom utility would otherwise replace py-4's
            padding-bottom outright, leaving the button flush on desktop. */}
        <div className="px-5 sm:px-6 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] border-t border-border shrink-0 space-y-2.5">
          {!reachedBottom && (
            <p className="text-[11px] sm:text-xs text-text-tertiary text-center">
              Scroll to the bottom to continue
            </p>
          )}
          <button
            type="button"
            onClick={onAgree}
            disabled={!reachedBottom}
            className="w-full btn-primary py-3 text-sm sm:text-base font-semibold rounded-xl disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {reachedBottom ? 'I Agree' : 'Keep reading…'}
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}
