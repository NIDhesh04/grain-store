import { AnimatePresence, motion } from 'framer-motion';
import { Heart, ShoppingBag } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { cn } from '../../lib/cn';
import { useStore } from '../../store/useStore';

function FilmFrameMark() {
  return (
    <svg
      width="18"
      height="14"
      viewBox="0 0 18 14"
      fill="none"
      aria-hidden="true"
      className="shrink-0 text-[#111111]"
    >
      <rect
        x="0.75"
        y="0.75"
        width="16.5"
        height="12.5"
        rx="1.5"
        stroke="currentColor"
        strokeWidth="1.25"
      />
      <rect x="3" y="2.5" width="2" height="1.5" rx="0.4" fill="currentColor" />
      <rect x="8" y="2.5" width="2" height="1.5" rx="0.4" fill="currentColor" />
      <rect x="13" y="2.5" width="2" height="1.5" rx="0.4" fill="currentColor" />
      <rect x="3" y="10" width="2" height="1.5" rx="0.4" fill="currentColor" />
      <rect x="8" y="10" width="2" height="1.5" rx="0.4" fill="currentColor" />
      <rect x="13" y="10" width="2" height="1.5" rx="0.4" fill="currentColor" />
      <rect x="5" y="5.5" width="8" height="3" rx="0.5" fill="#D9381E" />
    </svg>
  );
}

export function Header() {
  const location = useLocation();
  const navigate = useNavigate();

  const bagCount = useStore((state) =>
    state.items.reduce((sum, item) => sum + item.quantity, 0)
  );
  const wishlistCount = useStore((state) => state.wishlistIds.length);

  const searchParams = new URLSearchParams(location.search);
  const wishlistOnlyActive =
    location.pathname === '/' && searchParams.get('wishlist') === '1';
  const isCatalogActive = location.pathname === '/' && !wishlistOnlyActive;
  const isCouponsActive = location.pathname === '/coupons';
  const isCheckoutRoute = location.pathname === '/checkout';

  const handleBrandClick = () => {
    navigate('/');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCatalogClick = () => {
    navigate('/');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCouponsClick = () => {
    navigate('/coupons');
  };

  const handleWishlistClick = () => {
    if (wishlistOnlyActive) {
      navigate('/');
    } else {
      navigate('/?wishlist=1');
    }
  };

  const handleBagClick = () => {
    navigate('/bag');
  };

  return (
    <header
      className={cn(
        'sticky top-0 z-40 h-16 w-full border-b border-[#111111]/[0.09] backdrop-blur-md',
        isCheckoutRoute ? 'bg-[#FAFAFA]/92' : 'bg-[#F7F5F0]/90'
      )}
    >
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand Zone */}
        <button
          type="button"
          onClick={handleBrandClick}
          className="group flex min-h-[44px] shrink-0 items-center gap-2.5 rounded-md text-left transition-opacity duration-150 hover:opacity-80"
          aria-label="GRAIN Home"
        >
          <span className="font-serif text-[27px] leading-none tracking-[-0.02em] text-[#111111] whitespace-nowrap">
            GRAIN
          </span>
          <span className="hidden items-center gap-1.5 border-l border-[#111111]/[0.14] pl-2.5 sm:inline-flex">
            <FilmFrameMark />
            <span className="font-tabular text-[10px] tracking-[0.12em] text-[#5C5A55] whitespace-nowrap">
              35MM &amp; LAB
            </span>
          </span>
        </button>

        {/* Center Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 md:flex"
        >
          <button
            type="button"
            onClick={handleCatalogClick}
            className={cn(
              'relative min-h-[44px] px-1 text-[14px] font-medium transition-colors duration-150 whitespace-nowrap shrink-0',
              isCatalogActive
                ? 'text-[#111111]'
                : 'text-[#5C5A55] hover:text-[#111111]'
            )}
          >
            Catalog
            {isCatalogActive && (
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-2.5 h-[1.5px] bg-[#111111]"
              />
            )}
          </button>

          <button
            type="button"
            onClick={handleCouponsClick}
            className={cn(
              'relative min-h-[44px] px-1 text-[14px] font-medium transition-colors duration-150 whitespace-nowrap shrink-0',
              isCouponsActive
                ? 'text-[#111111]'
                : 'text-[#5C5A55] hover:text-[#111111]'
            )}
          >
            Coupons
            {isCouponsActive && (
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-2.5 h-[1.5px] bg-[#111111]"
              />
            )}
          </button>
        </nav>

        {/* Right Actions: Mobile Coupons text + Wishlist + Bag */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={handleCouponsClick}
            className={cn(
              'inline-flex min-h-[44px] items-center rounded-lg px-2.5 text-[13px] font-medium transition-colors duration-150 whitespace-nowrap md:hidden',
              isCouponsActive
                ? 'bg-[#EFECE4] text-[#111111]'
                : 'text-[#5C5A55] hover:bg-[#EFECE4] hover:text-[#111111]'
            )}
          >
            Coupons
          </button>

          {/* Wishlist Ghost Icon Button (44x44) */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={handleWishlistClick}
            aria-label={
              wishlistOnlyActive
                ? `Showing saved items (${wishlistCount}). Click to view full catalog`
                : `Saved wishlist items (${wishlistCount})`
            }
            aria-pressed={wishlistOnlyActive}
            className={cn(
              'relative inline-flex h-11 w-11 items-center justify-center rounded-lg border transition-colors duration-150',
              wishlistOnlyActive
                ? 'border-[#D9381E]/30 bg-[#D9381E]/[0.08] text-[#D9381E]'
                : 'border-transparent text-[#111111] hover:bg-[#EFECE4]'
            )}
          >
            <Heart
              className="h-[19px] w-[19px]"
              strokeWidth={1.5}
              fill={wishlistOnlyActive ? '#D9381E' : 'none'}
            />
            <AnimatePresence mode="popLayout">
              {wishlistCount > 0 && (
                <motion.span
                  key={wishlistCount}
                  initial={{ scale: 0.7, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.7, opacity: 0 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  className={cn(
                    'font-tabular absolute top-1.5 right-1 flex h-[17px] min-w-[17px] items-center justify-center rounded-full px-1 text-[10px] font-medium leading-none',
                    wishlistOnlyActive
                      ? 'bg-[#D9381E] text-white'
                      : 'bg-[#111111] text-[#F7F5F0]'
                  )}
                >
                  {wishlistCount}
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>

          {/* Primary Bag Action */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={handleBagClick}
            aria-label={`Shopping bag with ${bagCount} ${bagCount === 1 ? 'item' : 'items'}`}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#111111] px-3.5 text-[13px] font-medium text-[#FFFFFF] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] transition-colors duration-150 hover:bg-[#262626] whitespace-nowrap shrink-0 sm:px-4"
          >
            <ShoppingBag className="h-[16px] w-[16px] shrink-0" strokeWidth={1.5} />
            <span>Bag</span>
            <motion.span
              key={bagCount}
              initial={{ scale: 0.75, opacity: 0.5 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className={cn(
                'font-tabular inline-flex h-5 min-w-[20px] items-center justify-center rounded px-1.5 text-[11px] font-medium leading-none',
                bagCount > 0
                  ? 'bg-[#D9381E] text-white'
                  : 'bg-white/15 text-white/90'
              )}
            >
              {bagCount}
            </motion.span>
          </motion.button>
        </div>
      </div>
    </header>
  );
}
