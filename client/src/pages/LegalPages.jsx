export const PrivacyPolicyPage = () => (
  <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6">
    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Privacy Policy</h1>
    <p className="text-sm text-slate-600 dark:text-slate-300">
      Effective Date: December 18, 2026
    </p>
    <div className="space-y-4 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
      <section>
        <h2 className="font-semibold text-slate-900 dark:text-white mb-1">1. Information We Collect</h2>
        <p>
          PriceTrack collects only the information necessary to provide price tracking and account functionality: your name, email address, hashed password, saved wishlists, price alerts, optional delivery PIN codes, and manually logged purchase records.
        </p>
      </section>
      <section>
        <h2 className="font-semibold text-slate-900 dark:text-white mb-1">2. Location Data</h2>
        <p>
          Browser geolocation is strictly optional and is never accessed without your explicit browser permission. Coordinates are used solely to suggest a locality or PIN code for delivery comparison and are not sold or shared with third-party advertisers.
        </p>
      </section>
      <section>
        <h2 className="font-semibold text-slate-900 dark:text-white mb-1">3. Security & Retention</h2>
        <p>
          Passwords are hashed using bcrypt, and API requests are authenticated with JSON Web Tokens. You may edit your profile, remove saved locations, or delete your reviews at any time.
        </p>
      </section>
    </div>
  </div>
);

export const TermsPage = () => (
  <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6">
    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Terms and Conditions</h1>
    <p className="text-sm text-slate-600 dark:text-slate-300">
      Effective Date: December 18, 2026
    </p>
    <div className="space-y-4 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
      <section>
        <h2 className="font-semibold text-slate-900 dark:text-white mb-1">1. Price & Availability Accuracy</h2>
        <p>
          PriceTrack aggregates store listings, historical price observations, and delivery estimates for informational purposes. Retailer prices, stock status, and delivery dates may change at checkout. Sample catalog items used for demonstration are explicitly labelled.
        </p>
      </section>
      <section>
        <h2 className="font-semibold text-slate-900 dark:text-white mb-1">2. Deal Scores & Predictions</h2>
        <p>
          Deal scores and price trend estimates are statistical calculations based on recorded price history and do not constitute financial advice or a guarantee of future retailer pricing.
        </p>
      </section>
      <section>
        <h2 className="font-semibold text-slate-900 dark:text-white mb-1">3. User-Submitted Content</h2>
        <p>
          Users submitting product reviews or community deals agree not to post misleading, abusive, or spam content. Administrators reserve the right to moderate or remove reported content.
        </p>
      </section>
    </div>
  </div>
);
