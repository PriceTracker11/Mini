const { buildRetailerSearchUrl } = require('./urlValidator');

const PRODUCT_CATEGORIES = [
  { name: 'Smartphones', slug: 'smartphones', iconName: 'Smartphone', displayOrder: 1 },
  { name: 'Laptops', slug: 'laptops', iconName: 'Laptop', displayOrder: 2 },
  { name: 'Tablets', slug: 'tablets', iconName: 'Tablet', displayOrder: 3 },
  { name: 'Monitors', slug: 'monitors', iconName: 'Monitor', displayOrder: 4 },
  { name: 'Headphones', slug: 'headphones', iconName: 'Headphones', displayOrder: 5 },
  { name: 'Earbuds', slug: 'earbuds', iconName: 'Headphones', displayOrder: 6 },
  { name: 'Smartwatches', slug: 'smartwatches', iconName: 'Watch', displayOrder: 7 },
  { name: 'TVs', slug: 'tvs', iconName: 'Tv', displayOrder: 8 },
  { name: 'Home Appliances', slug: 'home-appliances', iconName: 'Package', displayOrder: 9 },
  { name: 'Fashion', slug: 'fashion', iconName: 'Package', displayOrder: 10 },
  { name: 'Gaming', slug: 'gaming', iconName: 'Gamepad2', displayOrder: 11 },
];

const GROCERY_CATEGORIES = [
  { name: 'Fruits', slug: 'fruits', iconName: 'ShoppingBasket', isGrocery: true, displayOrder: 20 },
  { name: 'Vegetables', slug: 'vegetables', iconName: 'ShoppingBasket', isGrocery: true, displayOrder: 21 },
  { name: 'Dairy Products', slug: 'dairy-products', iconName: 'ShoppingBasket', isGrocery: true, displayOrder: 22 },
  { name: 'Milk and Milk Products', slug: 'milk-and-milk-products', iconName: 'ShoppingBasket', isGrocery: true, displayOrder: 23 },
  { name: 'Rice and Grains', slug: 'rice-and-grains', iconName: 'ShoppingBasket', isGrocery: true, displayOrder: 24 },
  { name: 'Atta and Flour', slug: 'atta-and-flour', iconName: 'ShoppingBasket', isGrocery: true, displayOrder: 25 },
  { name: 'Pulses and Dals', slug: 'pulses-and-dals', iconName: 'ShoppingBasket', isGrocery: true, displayOrder: 26 },
  { name: 'Edible Oils', slug: 'edible-oils', iconName: 'ShoppingBasket', isGrocery: true, displayOrder: 27 },
  { name: 'Spices and Masalas', slug: 'spices-and-masalas', iconName: 'ShoppingBasket', isGrocery: true, displayOrder: 28 },
  { name: 'Snacks', slug: 'snacks', iconName: 'ShoppingBasket', isGrocery: true, displayOrder: 29 },
  { name: 'Biscuits and Bakery', slug: 'biscuits-and-bakery', iconName: 'ShoppingBasket', isGrocery: true, displayOrder: 30 },
  { name: 'Beverages', slug: 'beverages', iconName: 'ShoppingBasket', isGrocery: true, displayOrder: 31 },
  { name: 'Packaged Foods', slug: 'packaged-foods', iconName: 'ShoppingBasket', isGrocery: true, displayOrder: 32 },
  { name: 'Breakfast Items', slug: 'breakfast-items', iconName: 'ShoppingBasket', isGrocery: true, displayOrder: 33 },
  { name: 'Frozen Foods', slug: 'frozen-foods', iconName: 'ShoppingBasket', isGrocery: true, displayOrder: 34 },
  { name: 'Personal Care', slug: 'personal-care', iconName: 'ShoppingBasket', isGrocery: true, displayOrder: 35 },
  { name: 'Household Cleaning', slug: 'household-cleaning', iconName: 'ShoppingBasket', isGrocery: true, displayOrder: 36 },
  { name: 'Baby Care', slug: 'baby-care', iconName: 'ShoppingBasket', isGrocery: true, displayOrder: 37 },
  { name: 'Dry Fruits and Nuts', slug: 'dry-fruits-and-nuts', iconName: 'ShoppingBasket', isGrocery: true, displayOrder: 38 },
  { name: 'Meat and Seafood', slug: 'meat-and-seafood', iconName: 'ShoppingBasket', isGrocery: true, displayOrder: 39 },
];

const BRANDS_BY_CATEGORY = {
  smartphones: ['Apple', 'Samsung', 'OnePlus', 'Xiaomi', 'Realme', 'Vivo', 'Nothing', 'Motorola', 'Google', 'iQOO'],
  laptops: ['Apple', 'Lenovo', 'ASUS', 'HP', 'Dell', 'Acer', 'MSI'],
  tablets: ['Apple', 'Samsung', 'Lenovo', 'Xiaomi', 'OnePlus'],
  monitors: ['LG', 'Dell', 'Samsung', 'BenQ', 'Acer', 'ASUS'],
  headphones: ['Sony', 'Bose', 'Sennheiser', 'JBL', 'Anker', 'boAt'],
  earbuds: ['Apple', 'Samsung', 'Sony', 'OnePlus', 'Nothing', 'JBL', 'boAt'],
  smartwatches: ['Apple', 'Samsung', 'Garmin', 'Amazfit', 'Noise', 'boAt'],
  tvs: ['LG', 'Samsung', 'Sony', 'Xiaomi', 'TCL', 'Hisense'],
  'home-appliances': ['LG', 'Samsung', 'Whirlpool', 'Bosch', 'Voltas', 'IFB', 'Philips'],
  fashion: ['Levi\'s', 'Nike', 'Adidas', 'Puma', 'Fossil', 'Allen Solly', 'Titan'],
  gaming: ['ASUS', 'MSI', 'Lenovo', 'Sony', 'Logitech', 'Razer', 'HyperX'],
};

const BASE_PRICES = {
  smartphones: 24999,
  laptops: 54990,
  tablets: 28999,
  monitors: 16999,
  headphones: 4999,
  earbuds: 2999,
  smartwatches: 8999,
  tvs: 36990,
  'home-appliances': 26990,
  fashion: 2499,
  gaming: 49990,
};

const ECOMMERCE_IMAGES_BY_CATEGORY = {
  smartphones: [
    'https://cdn.dummyjson.com/product-images/smartphones/iphone-13-pro/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/smartphones/samsung-galaxy-s10/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/smartphones/oppo-f19-pro-plus/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/smartphones/realme-xt/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/smartphones/vivo-x21/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/smartphones/iphone-x/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/smartphones/samsung-galaxy-s8/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/smartphones/realme-x/thumbnail.webp',
  ],
  laptops: [
    'https://cdn.dummyjson.com/product-images/laptops/apple-macbook-pro-14-inch-space-grey/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/laptops/lenovo-yoga-920/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/laptops/asus-zenbook-pro-dual-screen-laptop/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/laptops/new-dell-xps-13-9300-laptop/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/laptops/huawei-matebook-x-pro/thumbnail.webp',
  ],
  tablets: [
    'https://cdn.dummyjson.com/product-images/tablets/ipad-mini-2021-starlight/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/tablets/samsung-galaxy-tab-s8-plus-grey/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/tablets/samsung-galaxy-tab-white/thumbnail.webp',
  ],
  monitors: [
    'https://cdn.dummyjson.com/product-images/laptops/apple-macbook-pro-14-inch-space-grey/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/laptops/new-dell-xps-13-9300-laptop/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/laptops/huawei-matebook-x-pro/thumbnail.webp',
  ],
  headphones: [
    'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-airpods-max-silver/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/mobile-accessories/beats-flex-wireless-earphones/thumbnail.webp',
  ],
  earbuds: [
    'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-airpods/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/mobile-accessories/beats-flex-wireless-earphones/thumbnail.webp',
  ],
  smartwatches: [
    'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-watch-series-4-gold/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/mens-watches/rolex-submariner-watch/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/mens-watches/longines-master-collection/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/womens-watches/iwc-ingenieur-automatic-steel/thumbnail.webp',
  ],
  tvs: [
    'https://cdn.dummyjson.com/product-images/laptops/asus-zenbook-pro-dual-screen-laptop/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/laptops/huawei-matebook-x-pro/thumbnail.webp',
  ],
  'home-appliances': [
    'https://cdn.dummyjson.com/product-images/kitchen-accessories/boxed-blender/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/kitchen-accessories/electric-stove/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/kitchen-accessories/hand-blender/thumbnail.webp',
  ],
  fashion: [
    'https://cdn.dummyjson.com/product-images/mens-shirts/man-short-sleeve-shirt/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/mens-shirts/men-check-shirt/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/womens-bags/prada-women-bag/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/womens-bags/white-faux-leather-backpack/thumbnail.webp',
  ],
  gaming: [
    'https://cdn.dummyjson.com/product-images/laptops/asus-zenbook-pro-dual-screen-laptop/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-airpods-max-silver/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/laptops/lenovo-yoga-920/thumbnail.webp',
  ],
  fruits: [
    'https://cdn.dummyjson.com/product-images/groceries/apple/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/groceries/kiwi/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/groceries/lemon/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/groceries/mulberry/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/groceries/strawberry/thumbnail.webp',
  ],
  vegetables: [
    'https://cdn.dummyjson.com/product-images/groceries/cucumber/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/groceries/green-bell-pepper/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/groceries/green-chili-pepper/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/groceries/potatoes/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/groceries/red-onions/thumbnail.webp',
  ],
  'dairy-products': [
    'https://cdn.dummyjson.com/product-images/groceries/milk/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/groceries/ice-cream/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/groceries/eggs/thumbnail.webp',
  ],
  'milk-and-milk-products': [
    'https://cdn.dummyjson.com/product-images/groceries/milk/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/groceries/ice-cream/thumbnail.webp',
  ],
  'rice-and-grains': [
    'https://cdn.dummyjson.com/product-images/groceries/rice/thumbnail.webp',
  ],
  'atta-and-flour': [
    'https://cdn.dummyjson.com/product-images/groceries/rice/thumbnail.webp',
  ],
  'pulses-and-dals': [
    'https://cdn.dummyjson.com/product-images/groceries/rice/thumbnail.webp',
  ],
  'edible-oils': [
    'https://cdn.dummyjson.com/product-images/groceries/cooking-oil/thumbnail.webp',
  ],
  'spices-and-masalas': [
    'https://cdn.dummyjson.com/product-images/groceries/green-chili-pepper/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/groceries/honey-jar/thumbnail.webp',
  ],
  snacks: [
    'https://cdn.dummyjson.com/product-images/groceries/ice-cream/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/groceries/strawberry/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/groceries/apple/thumbnail.webp',
  ],
  'biscuits-and-bakery': [
    'https://cdn.dummyjson.com/product-images/groceries/honey-jar/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/groceries/ice-cream/thumbnail.webp',
  ],
  beverages: [
    'https://cdn.dummyjson.com/product-images/groceries/juice/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/groceries/nescafe-coffee/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/groceries/soft-drinks/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/groceries/water/thumbnail.webp',
  ],
  'packaged-foods': [
    'https://cdn.dummyjson.com/product-images/groceries/honey-jar/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/groceries/nescafe-coffee/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/groceries/protein-powder/thumbnail.webp',
  ],
  'breakfast-items': [
    'https://cdn.dummyjson.com/product-images/groceries/eggs/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/groceries/milk/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/groceries/juice/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/groceries/nescafe-coffee/thumbnail.webp',
  ],
  'frozen-foods': [
    'https://cdn.dummyjson.com/product-images/groceries/ice-cream/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/groceries/chicken-meat/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/groceries/fish-steak/thumbnail.webp',
  ],
  'personal-care': [
    'https://cdn.dummyjson.com/product-images/skin-care/attitude-super-leaves-hand-soap/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/skin-care/olay-ultra-moisture-shea-butter-body-wash/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/skin-care/vaseline-men-body-and-face-lotion/thumbnail.webp',
  ],
  'household-cleaning': [
    'https://cdn.dummyjson.com/product-images/groceries/tissue-paper-box/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/groceries/water/thumbnail.webp',
  ],
  'baby-care': [
    'https://cdn.dummyjson.com/product-images/groceries/milk/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/groceries/tissue-paper-box/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/skin-care/vaseline-men-body-and-face-lotion/thumbnail.webp',
  ],
  'dry-fruits-and-nuts': [
    'https://cdn.dummyjson.com/product-images/groceries/mulberry/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/groceries/honey-jar/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/groceries/kiwi/thumbnail.webp',
  ],
  'meat-and-seafood': [
    'https://cdn.dummyjson.com/product-images/groceries/chicken-meat/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/groceries/fish-steak/thumbnail.webp',
    'https://cdn.dummyjson.com/product-images/groceries/beef-steak/thumbnail.webp',
  ],
};

const BRAND_IMAGES = {
  amul: [
    'https://images.openfoodfacts.org/images/products/890/126/226/0121/front_en.52.400.jpg', // Amul Taaza Milk
    'https://images.openfoodfacts.org/images/products/890/126/226/0107/front_en.3.400.jpg', // Amul Gold Milk
    'https://images.openfoodfacts.org/images/products/890/126/201/0016/front_en.53.400.jpg', // Amul Pasteurized Butter
    'https://images.openfoodfacts.org/images/products/890/126/220/0196/front_en.54.400.jpg', // Amul Masti Spiced Buttermilk
    'https://images.openfoodfacts.org/images/products/890/126/215/0064/front_en.37.400.jpg', // Amul Taaza 1L
    'https://images.openfoodfacts.org/images/products/890/126/217/4114/front_en.25.400.jpg', // Amul Ice Cream
  ],
  'mother dairy': [
    'https://images.openfoodfacts.org/images/products/890/164/800/2444/front_en.3.400.jpg', // Mother Dairy Tadka Chach
    'https://images.openfoodfacts.org/images/products/890/164/802/2169/front_en.15.400.jpg', // Mother Dairy Classic Dahi
    'https://images.openfoodfacts.org/images/products/890/164/801/9725/front_en.4.400.jpg', // Mother Dairy Ghee
  ],
  nestle: [
    'https://images.openfoodfacts.org/images/products/890/105/890/3959/front_en.5.400.jpg', // Nestle Milkmaid
    'https://images.openfoodfacts.org/images/products/890/105/800/7060/front_en.6.400.jpg', // Nestle Milkmaid Mini
    'https://images.openfoodfacts.org/images/products/890/105/800/0290/front_en.36.400.jpg', // Nestle Maggi
    'https://images.openfoodfacts.org/images/products/890/105/801/5171/front_en.12.400.jpg', // Nestle KitKat
    'https://images.openfoodfacts.org/images/products/890/105/800/5080/front_en.18.400.jpg', // Nestle Munch Max
    'https://cdn.dummyjson.com/product-images/groceries/nescafe-coffee/thumbnail.webp', // Nescafe Coffee
  ],
  aashirvaad: [
    'https://images.openfoodfacts.org/images/products/890/172/501/6838/front_en.7.400.jpg', // Aashirvaad Superior MP Atta
    'https://images.openfoodfacts.org/images/products/890/172/512/1747/front_en.4.400.jpg', // Aashirvaad Atta Pack
    'https://images.openfoodfacts.org/images/products/890/172/512/3123/front_en.13.400.jpg', // Aashirvaad Iodized Salt
  ],
  itc: [
    'https://images.openfoodfacts.org/images/products/890/172/501/5275/front_en.51.400.jpg', // ITC Dark Fantasy Choco Fills
    'https://images.openfoodfacts.org/images/products/890/172/500/7508/front_en.3.400.jpg', // ITC Bingo! Potato Chips
  ],
  tata: [
    'https://images.openfoodfacts.org/images/products/890/404/390/1015/front_en.34.400.jpg', // Tata Salt
    'https://images.openfoodfacts.org/images/products/890/375/400/0062/front_en.3.400.jpg', // Tata Water 1L
  ],
  fortune: [
    'https://images.openfoodfacts.org/images/products/890/600/728/0242/front_en.18.400.jpg', // Fortune Refined Sunflower Oil
  ],
  britannia: [
    'https://images.openfoodfacts.org/images/products/890/106/309/3522/front_en.28.400.jpg', // Britannia Good Day
    'https://images.openfoodfacts.org/images/products/890/106/313/9329/front_en.14.400.jpg', // Britannia Bourbon
    'https://images.openfoodfacts.org/images/products/890/106/316/2914/front_en.3.400.jpg', // Britannia Marie Gold
  ],
  dabur: [
    'https://images.openfoodfacts.org/images/products/890/120/702/5365/front_en.14.400.jpg', // Dabur Honey
    'https://images.openfoodfacts.org/images/products/890/100/911/1631/front_en.3.400.jpg', // Dabur Miswak
  ],
  "haldiram's": [
    'https://images.openfoodfacts.org/images/products/890/400/440/0731/front_en.28.400.jpg', // Haldiram Aloo Bhujia
    'https://images.openfoodfacts.org/images/products/890/400/440/0236/front_en.14.400.jpg', // Haldiram Soya Sticks
    'https://images.openfoodfacts.org/images/products/890/400/440/3718/front_en.4.400.jpg', // Haldiram Moong Dal
  ],
};

const getEcommerceProductImage = (categorySlug, brand = '', index = 0) => {
  const pool = ECOMMERCE_IMAGES_BY_CATEGORY[categorySlug] || ECOMMERCE_IMAGES_BY_CATEGORY.smartphones;
  const lowerBrand = String(brand).toLowerCase().trim();

  if (lowerBrand) {
    // 1. Exact brand+category match inside category pool (e.g., Apple in smartphones/laptops/tablets)
    const catBrandMatches = pool.filter((url) => url.toLowerCase().includes(lowerBrand));
    if (catBrandMatches.length > 0) {
      return catBrandMatches[Math.abs(index) % catBrandMatches.length];
    }
    // 2. Brand-specific real product packaging pool (e.g., Amul, Nestle, Aashirvaad, ITC, Tata, etc.)
    const brandPool = BRAND_IMAGES[lowerBrand];
    if (brandPool && brandPool.length > 0) {
      return brandPool[Math.abs(index) % brandPool.length];
    }
  }

  return pool[Math.abs(index) % pool.length];
};

const buildStoreUrl = (storeSlug, queryText) => {
  const searchUrl = buildRetailerSearchUrl(storeSlug, queryText);
  return searchUrl || `https://www.amazon.in/s?k=${encodeURIComponent(String(queryText || '').trim())}`;
};

const generateRegularProducts = () => {
  const items = [];
  for (const cat of PRODUCT_CATEGORIES) {
    const brands = BRANDS_BY_CATEGORY[cat.slug] || ['Generic'];
    const base = BASE_PRICES[cat.slug] || 15000;
    for (let i = 1; i <= 16; i += 1) {
      const brand = brands[(i - 1) % brands.length];
      const seriesNum = 10 + i;
      const modelNumber = `${brand.slice(0, 3).toUpperCase().replace(/[^A-Z]/g, 'X')}-${cat.slug.slice(0, 3).toUpperCase()}${seriesNum}0${i}`;
      const name = `${brand} ${cat.name.slice(0, -1)} Series ${seriesNum} (${i % 2 === 0 ? 'Pro' : 'Standard'})`;
      const slug = `${brand}-${cat.slug}-series-${seriesNum}-${i}`.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const price = Math.round(base * (0.75 + (i % 6) * 0.14));
      const mrp = Math.round(price * 1.18);

      const imageUrl = getEcommerceProductImage(cat.slug, brand, i - 1);

      items.push({
        name,
        slug,
        brand,
        modelNumber,
        categorySlug: cat.slug,
        imageUrl,
        description: `${name} with verified specifications and multi-store price tracking.`,
        variant: { color: i % 2 === 0 ? 'Black' : 'Silver', size: cat.slug === 'fashion' ? 'L' : '' },
        isTrending: i <= 2,
        isGrocery: false,
        popularityScore: 95 - i,
        tags: [cat.name, brand],
        specs: {
          Brand: brand,
          Model: modelNumber,
          Category: cat.name,
          Warranty: '1 Year Manufacturer Warranty',
        },
        listings: [
          {
            storeSlug: 'amazon-in',
            price,
            mrp,
            days: 2,
            seller: 'Appario Retail',
            productUrl: buildStoreUrl('amazon-in', name),
          },
          {
            storeSlug: 'flipkart',
            price: price + 350,
            mrp,
            days: 3,
            seller: 'SuperComNet',
            productUrl: buildStoreUrl('flipkart', name),
          },
          {
            storeSlug: 'croma',
            price: price + 700,
            mrp,
            days: 2,
            seller: 'Croma Retail',
            productUrl: buildStoreUrl('croma', name),
          },
        ],
      });
    }
  }
  return items;
};

const GROCERY_BRANDS = ['Tata', 'Aashirvaad', 'Fortune', 'Amul', 'Mother Dairy', 'ITC', 'Britannia', 'Nestle', 'Dabur', 'Haldiram\'s', 'Fresho', 'Organic Tattva'];
const GROCERY_UNITS = [
  { qty: 500, unit: 'g', label: '500 g' },
  { qty: 1, unit: 'kg', label: '1 kg' },
  { qty: 2, unit: 'kg', label: '2 kg' },
  { qty: 500, unit: 'ml', label: '500 ml' },
  { qty: 1, unit: 'litre', label: '1 litre' },
  { qty: 6, unit: 'pieces', label: '6 pieces' },
];

const generateGroceryProducts = () => {
  const items = [];
  let counter = 1000;
  for (const cat of GROCERY_CATEGORIES) {
    for (let i = 1; i <= 21; i += 1) {
      counter += 1;
      const brand = GROCERY_BRANDS[(i + counter) % GROCERY_BRANDS.length];
      const unitObj = GROCERY_UNITS[(i - 1) % GROCERY_UNITS.length];
      const modelNumber = `GRC-${cat.slug.slice(0, 3).toUpperCase()}-${counter}`;
      const name = `${brand} ${cat.name} Pack ${i} (${unitObj.label})`;
      const slug = `${brand}-${cat.slug}-pack-${i}-${counter}`.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const price = 45 + ((i * 23 + counter) % 450);
      const mrp = Math.round(price * 1.16);

      const imageUrl = getEcommerceProductImage(cat.slug, brand, i - 1);

      items.push({
        name,
        slug,
        brand,
        modelNumber,
        categorySlug: cat.slug,
        imageUrl,
        description: `${name} for daily household grocery comparison.`,
        variant: { size: unitObj.label },
        isTrending: false,
        isGrocery: true,
        quantity: unitObj.qty,
        unit: unitObj.unit,
        popularityScore: 80 - (i % 20),
        tags: [cat.name, brand, 'Grocery'],
        specs: {
          Brand: brand,
          Quantity: unitObj.label,
          Category: cat.name,
        },
        listings: [
          {
            storeSlug: 'bigbasket',
            price,
            mrp,
            days: 1,
            seller: 'BigBasket Direct',
            productUrl: buildStoreUrl('bigbasket', `${brand} ${cat.name}`),
          },
          {
            storeSlug: 'jiomart',
            price: Math.max(20, price - 5),
            mrp,
            days: 1,
            seller: 'JioMart Fresh',
            productUrl: buildStoreUrl('jiomart', `${brand} ${cat.name}`),
          },
          {
            storeSlug: 'blinkit',
            price: price + 4,
            mrp,
            days: 1,
            seller: 'Blinkit Express',
            productUrl: buildStoreUrl('blinkit', `${brand} ${cat.name}`),
          },
          {
            storeSlug: 'zepto',
            price: price + 2,
            mrp,
            days: 1,
            seller: 'Zepto Mart',
            productUrl: buildStoreUrl('zepto', `${brand} ${cat.name}`),
          },
          {
            storeSlug: 'swiggy-instamart',
            price: price + 6,
            mrp,
            days: 1,
            seller: 'Swiggy Instamart',
            productUrl: buildStoreUrl('swiggy-instamart', `${brand} ${cat.name}`),
          },
        ],
      });
    }
  }
  return items;
};

module.exports = {
  PRODUCT_CATEGORIES,
  GROCERY_CATEGORIES,
  generateRegularProducts,
  generateGroceryProducts,
  getEcommerceProductImage,
};
