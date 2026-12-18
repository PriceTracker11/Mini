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

const buildStoreUrl = (storeSlug, slug, model) => {
  switch (storeSlug) {
    case 'amazon-in':
      return `https://www.amazon.in/dp/${model.replace(/[^A-Z0-9]/gi, '').slice(0, 10).padEnd(10, '0')}`;
    case 'flipkart':
      return `https://www.flipkart.com/${slug}/p/itm${model.replace(/[^a-z0-9]/gi, '').toLowerCase().slice(0, 8)}`;
    case 'croma':
      return `https://www.croma.com/${slug}/p/${model.replace(/[^0-9]/g, '').slice(0, 6) || '275001'}`;
    case 'reliance-digital':
      return `https://www.reliancedigital.in/${slug}/p/${model.replace(/[^0-9]/g, '').slice(0, 6) || '491001'}`;
    case 'bigbasket':
      return `https://www.bigbasket.com/pd/${model.replace(/[^0-9]/g, '').slice(0, 6) || '100001'}/${slug}/`;
    case 'jiomart':
      return `https://www.jiomart.com/p/groceries/${slug}/${model.replace(/[^0-9]/g, '').slice(0, 6) || '590001'}`;
    case 'blinkit':
      return `https://blinkit.com/prn/${slug}/prid/${model.replace(/[^0-9]/g, '').slice(0, 6) || '400001'}`;
    case 'zepto':
      return `https://www.zeptonow.com/pn/${slug}/pvid/${model.replace(/[^0-9]/g, '').slice(0, 6) || '300001'}`;
    case 'swiggy-instamart':
      return `https://www.swiggy.com/instamart/item/${model.replace(/[^0-9]/g, '').slice(0, 6) || '200001'}`;
    default:
      return `https://www.amazon.in/dp/${model.slice(0, 10)}`;
  }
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

      items.push({
        name,
        slug,
        brand,
        modelNumber,
        categorySlug: cat.slug,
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
            productUrl: buildStoreUrl('amazon-in', slug, modelNumber),
          },
          {
            storeSlug: 'flipkart',
            price: price + 350,
            mrp,
            days: 3,
            seller: 'SuperComNet',
            productUrl: buildStoreUrl('flipkart', slug, modelNumber),
          },
          {
            storeSlug: 'croma',
            price: price + 700,
            mrp,
            days: 2,
            seller: 'Croma Retail',
            productUrl: buildStoreUrl('croma', slug, modelNumber),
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

      items.push({
        name,
        slug,
        brand,
        modelNumber,
        categorySlug: cat.slug,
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
            productUrl: buildStoreUrl('bigbasket', slug, String(counter)),
          },
          {
            storeSlug: 'jiomart',
            price: Math.max(20, price - 5),
            mrp,
            days: 1,
            seller: 'JioMart Fresh',
            productUrl: buildStoreUrl('jiomart', slug, String(counter)),
          },
          {
            storeSlug: 'blinkit',
            price: price + 4,
            mrp,
            days: 1,
            seller: 'Blinkit Express',
            productUrl: buildStoreUrl('blinkit', slug, String(counter)),
          },
          {
            storeSlug: 'zepto',
            price: price + 2,
            mrp,
            days: 1,
            seller: 'Zepto Mart',
            productUrl: buildStoreUrl('zepto', slug, String(counter)),
          },
          {
            storeSlug: 'swiggy-instamart',
            price: price + 6,
            mrp,
            days: 1,
            seller: 'Swiggy Instamart',
            productUrl: buildStoreUrl('swiggy-instamart', slug, String(counter)),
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
};
