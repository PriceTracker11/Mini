import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { CurrencyProvider } from '../context/CurrencyContext';
import { ProductCard } from '../components/products/ProductCard';
import { ReviewCarousel } from '../components/reviews/ReviewCarousel';

describe('PriceTrack Frontend Component Tests', () => {
  it('renders ProductCard with brand, name, and sample badge', () => {
    const sampleProduct = {
      _id: '123',
      name: 'Apple iPhone 15 (128GB, Black)',
      brand: 'Apple',
      categorySlug: 'smartphones',
      currentBestPrice: 61999,
      currency: 'INR',
      averageRating: 4.5,
      reviewCount: 10,
      isSampleData: true,
      bestListing: {
        storeName: 'Amazon India',
        price: 61999,
        discount: 22,
      },
    };

    render(
      <MemoryRouter>
        <CurrencyProvider>
          <ProductCard product={sampleProduct} />
        </CurrencyProvider>
      </MemoryRouter>
    );

    expect(screen.getByText('Apple iPhone 15 (128GB, Black)')).toBeInTheDocument();
    expect(screen.getByText('Sample')).toBeInTheDocument();
    expect(screen.getByText('Amazon India')).toBeInTheDocument();
  });

  it('renders ReviewCarousel with clearly labelled sample review', () => {
    const reviews = [
      {
        _id: 'r1',
        authorName: 'Rohan Kulkarni',
        rating: 5,
        title: 'Great price tracking',
        comment: 'Saved money by waiting for the dip.',
        helpfulVotes: 5,
        source: 'sample',
        createdAt: new Date().toISOString(),
      },
    ];

    render(
      <MemoryRouter>
        <ReviewCarousel reviews={reviews} averageRating={5} totalReviews={1} />
      </MemoryRouter>
    );

    expect(screen.getByText('Customer Reviews')).toBeInTheDocument();
    expect(screen.getByText('Great price tracking')).toBeInTheDocument();
    expect(screen.getByText('Sample Review')).toBeInTheDocument();
  });
});
