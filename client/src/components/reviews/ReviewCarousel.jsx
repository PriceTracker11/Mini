import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Star, ThumbsUp, ShieldCheck } from 'lucide-react';

const getInitials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0].toUpperCase())
    .join('') || 'U';

export const ReviewCarousel = ({ reviews = [], averageRating = 0, totalReviews = 0 }) => {
  const scrollRef = useRef(null);
  const [activePage, setActivePage] = useState(0);

  if (!reviews.length) {
    return null;
  }

  const scrollByAmount = (direction) => {
    if (!scrollRef.current) return;
    const width = scrollRef.current.clientWidth;
    scrollRef.current.scrollBy({
      left: direction === 'next' ? width * 0.85 : -width * 0.85,
      behavior: 'smooth',
    });
    setActivePage((prev) =>
      direction === 'next'
        ? Math.min(Math.max(0, reviews.length - 1), prev + 1)
        : Math.max(0, prev - 1)
    );
  };

  return (
    <section className="py-10">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            Customer Reviews
          </h2>
          <div className="flex items-center gap-3 mt-1 text-sm text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center gap-1 font-semibold text-slate-900 dark:text-slate-100">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              {averageRating ? averageRating.toFixed(1) : '0.0'} / 5
            </span>
            <span>({totalReviews} reviews)</span>
            <span className="rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-xs">
              Includes clearly labelled sample reviews
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => scrollByAmount('prev')}
            aria-label="Previous reviews"
            className="p-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            onClick={() => scrollByAmount('next')}
            aria-label="Next reviews"
            className="p-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <Link
            to="/reviews"
            className="ml-2 px-3 py-2 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            View All Reviews
          </Link>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="flex gap-4 overflow-x-auto pb-3 snap-x snap-mandatory scroll-smooth"
      >
        {reviews.map((review) => (
          <article
            key={review._id}
            className="snap-start shrink-0 w-[85%] sm:w-[48%] lg:w-[31%] rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`h-4 w-4 ${
                        i < review.rating
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-slate-300 dark:text-slate-700'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                  {review.source === 'sample' ? 'Sample Review' : review.sourcePlatform || 'PriceTrack'}
                </span>
              </div>

              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1.5 line-clamp-1">
                {review.title}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-4 leading-relaxed">
                {review.comment}
              </p>
            </div>

            <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-full bg-slate-900 dark:bg-emerald-700 text-white text-xs font-semibold flex items-center justify-center">
                  {getInitials(review.authorName)}
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1">
                    {review.authorName}
                    {review.isVerifiedPurchase && (
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" title="Verified Purchase" />
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {new Date(review.createdAt).toLocaleDateString('en-IN', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </div>
                </div>
              </div>

              <div className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                <ThumbsUp className="h-3.5 w-3.5" />
                <span>{review.helpfulVotes || 0}</span>
              </div>
            </div>
          </article>
        ))}
      </div>

      <div className="flex justify-center gap-1.5 mt-3">
        {reviews.slice(0, 5).map((_, idx) => (
          <span
            key={idx}
            className={`h-1.5 rounded-sm transition-all ${
              idx === activePage ? 'w-5 bg-slate-900 dark:bg-emerald-500' : 'w-2 bg-slate-300 dark:bg-slate-700'
            }`}
          />
        ))}
      </div>
    </section>
  );
};
