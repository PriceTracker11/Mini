require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { importAndCompareUrls } = require('../services/liveUrlExtractor');

const SEED_23_PRODUCTS = [
  {
    productName: 'LG 1.5 Ton 5-Star Inverter Split AC',
    brand: 'LG',
    modelNumber: 'LG-AC-1.5T-5S',
    categorySlug: 'home-appliances',
    size: '1.5 Ton',
    isGrocery: false,
    urls: [
      'https://www.flipkart.com/lg-2026-model-1-5-ton-5-star-split-smart-inverter-wi-fi-ac/p/itm2d3c989f69b6e',
      'https://www.croma.com/lg-6-in-1-convertible-1-5-ton-5-star-dual-inverter-split-ac-with-hd-filter-2025-model-copper-condenser-us-q19anze-anlg-/p/313064',
    ],
  },
  {
    productName: "Levi's Men's 511 Slim Fit Jeans",
    brand: "Levi's",
    modelNumber: 'LEVIS-511-SLIM',
    categorySlug: 'fashion',
    size: 'Slim Fit',
    isGrocery: false,
    urls: [
      'https://www.flipkart.com/levi-s-slim-men-blue-jeans/p/itm3fa3813fda231',
    ],
  },
  {
    productName: 'Sony PlayStation 5 Slim Disc Edition (1TB)',
    brand: 'Sony',
    modelNumber: 'CFI-2000-SLIM',
    categorySlug: 'gaming',
    storage: '1TB',
    isGrocery: false,
    urls: [
      'https://www.flipkart.com/sony-ps5-console-disc-fortnite-bundle-slim-1-tb-yes/p/itma8f2dd1b539f1',
      'https://www.croma.com/sony-playstation-5-slim-1tb-ssd-gaming-console-white-/p/305985',
    ],
  },
  {
    productName: 'Kashmiri Apples (1 kg)',
    brand: 'Fresho',
    modelNumber: 'KASHMIR-APPLE-1KG',
    categorySlug: 'fruits',
    isGrocery: true,
    quantity: 1,
    unit: 'kg',
    urls: [
      'https://www.flipkart.com/apple-kashmir/p/itm0365a1fe914d9',
      'https://www.bigbasket.com/pd/30001645/fresho-apple-kashmir-1-kg/',
    ],
  },
  {
    productName: 'Fresh Tomatoes (1 kg)',
    brand: 'Fresho',
    modelNumber: 'FRESH-TOMATO-1KG',
    categorySlug: 'vegetables',
    isGrocery: true,
    quantity: 1,
    unit: 'kg',
    urls: [
      'https://www.flipkart.com/tomato-local-1-kg/p/itmf7fj5yuu2fgdt',
      'https://www.bigbasket.com/pd/10000203/fresho-tomato-local-1-kg/',
    ],
  },
  {
    productName: 'Amul Butter (500 g)',
    brand: 'Amul',
    modelNumber: 'AMUL-BUTTER-500G',
    categorySlug: 'dairy-products',
    isGrocery: true,
    quantity: 500,
    unit: 'g',
    urls: [
      'https://www.flipkart.com/amul-pasteurised-salted-butter/p/itmd8456fd5e5276',
      'https://www.bigbasket.com/pd/104864/amul-butter-pasteurised-500-g-carton/',
      'https://www.jiomart.com/product/amul-pasteurised-butter-500-g-mffmyz-7518443',
    ],
  },
  {
    productName: 'Amul Taaza Milk (1 L)',
    brand: 'Amul',
    modelNumber: 'AMUL-TAAZA-1L',
    categorySlug: 'milk-and-milk-products',
    isGrocery: true,
    quantity: 1,
    unit: 'litre',
    urls: [
      'https://www.flipkart.com/amul-taaza-homogenised-toned-milk/p/itmbf2a1807180f5',
      'https://www.bigbasket.com/pd/40114416/amul-taaza-milk-1-l-pouch/',
      'https://www.jiomart.com/product/amul-taaza-toned-milk-1-l-pouch-mffmrj-7502329',
    ],
  },
  {
    productName: 'India Gate Basmati Rice (5 kg)',
    brand: 'India Gate',
    modelNumber: 'IG-BASMATI-5KG',
    categorySlug: 'rice-and-grains',
    isGrocery: true,
    quantity: 5,
    unit: 'kg',
    urls: [
      'https://www.flipkart.com/india-gate-basmati-rice-bag-super-5kg-full-grain-polished/p/itm54706c2a97984',
      'https://www.bigbasket.com/pd/204002/india-gate-basmati-rice-classic-5-kg-bag/',
    ],
  },
  {
    productName: 'Aashirvaad Shudh Chakki Atta (5 kg)',
    brand: 'Aashirvaad',
    modelNumber: 'AASHIRVAAD-ATTA-5KG',
    categorySlug: 'atta-and-flour',
    isGrocery: true,
    quantity: 5,
    unit: 'kg',
    urls: [
      'https://www.flipkart.com/aashirvaad-shudh-chakki-atta-5kg/p/itm80c2b95f28c2c',
      'https://www.bigbasket.com/pd/40127506/aashirvaad-shudh-chakki-atta-5-kg/',
      'https://www.jiomart.com/product/aashirvaad-shudh-whole-wheat-chakki-atta-5-kg-mr0mwm-132487249',
    ],
  },
  {
    productName: 'Tata Sampann Toor Dal (1 kg)',
    brand: 'Tata',
    modelNumber: 'TATA-TOOR-DAL-1KG',
    categorySlug: 'pulses-and-dals',
    isGrocery: true,
    quantity: 1,
    unit: 'kg',
    urls: [
      'https://www.bigbasket.com/pd/40000291/tata-sampann-unpolished-toor-dalarhar-dal-1-kg-pouch/',
    ],
  },
  {
    productName: 'Fortune Sunflower Oil (1 L)',
    brand: 'Fortune',
    modelNumber: 'FORTUNE-SUNLITE-1L',
    categorySlug: 'edible-oils',
    isGrocery: true,
    quantity: 1,
    unit: 'litre',
    urls: [
      'https://www.flipkart.com/fortune-sunlite-refined-sunflower-oil/p/itm1c36dc953ff95',
      'https://www.bigbasket.com/pd/274145/fortune-sun-lite-sunflower-refined-oil-1-l-pouch/',
    ],
  },
  {
    productName: 'Everest Garam Masala (100 g)',
    brand: 'Everest',
    modelNumber: 'EVEREST-GARAM-100G',
    categorySlug: 'spices-and-masalas',
    isGrocery: true,
    quantity: 100,
    unit: 'g',
    urls: [
      'https://www.flipkart.com/everest-garam-masala-100-gram/p/itm5402c53f18533',
      'https://www.bigbasket.com/pd/268943/everest-garam-masala-100-g-carton/',
    ],
  },
  {
    productName: "Lay's Classic Salted (52 g)",
    brand: "Lay's",
    modelNumber: 'LAYS-SALTED-52G',
    categorySlug: 'snacks',
    isGrocery: true,
    quantity: 52,
    unit: 'g',
    urls: [
      'https://www.flipkart.com/lay-s-classic-salted-chips/p/itmfc9njugzcpgcu',
    ],
  },
  {
    productName: 'Britannia Good Day Butter (200 g)',
    brand: 'Britannia',
    modelNumber: 'BRIT-GOODDAY-200G',
    categorySlug: 'biscuits-and-bakery',
    isGrocery: true,
    quantity: 200,
    unit: 'g',
    urls: [
      'https://www.flipkart.com/britannia-good-day-butter-plain/p/itmfcsb7kdygbkn2',
      'https://www.bigbasket.com/pd/40023488/britannia-good-day-butter-cookies-200-g/',
    ],
  },
  {
    productName: 'Coca-Cola Original (750 ml)',
    brand: 'Coca-Cola',
    modelNumber: 'COKE-ORIG-750ML',
    categorySlug: 'beverages',
    isGrocery: true,
    quantity: 750,
    unit: 'ml',
    urls: [
      'https://www.flipkart.com/coca-cola-original-taste-soft-drink/p/itmf002f296f2da9',
    ],
  },
  {
    productName: 'Maggi 2-Minute Noodles (70 g)',
    brand: 'Nestle',
    modelNumber: 'MAGGI-MASALA-70G',
    categorySlug: 'packaged-foods',
    isGrocery: true,
    quantity: 70,
    unit: 'g',
    urls: [
      'https://www.bigbasket.com/pd/266160/maggi-masala-instant-noodles-vegetarian-70-g-pouch/',
    ],
  },
  {
    productName: "Kellogg's Corn Flakes (500 g)",
    brand: "Kellogg's",
    modelNumber: 'KELLOGGS-CF-500G',
    categorySlug: 'breakfast-items',
    isGrocery: true,
    quantity: 500,
    unit: 'g',
    urls: [
      'https://www.flipkart.com/kellogg-s-corn-flakes-original-250g-power-breakfast-7-vitamins-protein-box/p/itmf9a7c6894fc61',
    ],
  },
  {
    productName: 'McCain French Fries (420 g)',
    brand: 'McCain',
    modelNumber: 'MCCAIN-FRIES-420G',
    categorySlug: 'frozen-foods',
    isGrocery: true,
    quantity: 420,
    unit: 'g',
    urls: [
      'https://www.bigbasket.com/pd/40016985/mccain-french-fries-420-g/',
    ],
  },
  {
    productName: 'Dove Beauty Bathing Bar (100 g)',
    brand: 'Dove',
    modelNumber: 'DOVE-BAR-100G',
    categorySlug: 'personal-care',
    isGrocery: true,
    quantity: 100,
    unit: 'g',
    urls: [
      'https://www.bigbasket.com/pd/1214672/dove-cream-beauty-bathing-bar-pack-of-3-2x100-g/',
    ],
  },
  {
    productName: 'Vim Dishwash Gel (750 ml)',
    brand: 'Vim',
    modelNumber: 'VIM-GEL-750ML',
    categorySlug: 'household-cleaning',
    isGrocery: true,
    quantity: 750,
    unit: 'ml',
    urls: [
      'https://www.flipkart.com/vim-dishwash-liquid-gel-lemon-fragrance-leaves-no-residue-750-ml-bottle-dish-cleaning/p/itm5d74719973ed7',
      'https://www.bigbasket.com/pd/307195/vim-dishwash-liquid-gel-lemon-750-ml-bottle/',
      'https://www.jiomart.com/product/vim-extra-anti-bacteria-neem-dishwash-liquid-750-ml-mffnbx-7546433',
    ],
  },
  {
    productName: 'Pampers Baby-Dry Diapers, Medium',
    brand: 'Pampers',
    modelNumber: 'PAMPERS-BD-MED',
    categorySlug: 'baby-care',
    isGrocery: true,
    size: 'Medium',
    quantity: 1,
    unit: 'pieces',
    urls: [
      'https://www.flipkart.com/pampers-baby-dry-diaper-pants-medium-m-26-pack-1/p/itmd333c909f335b',
      'https://www.firstcry.com/baby-diapers/medium-m/pampers?cid=1&scid=27&size=t2-10&brand=202',
    ],
  },
  {
    productName: 'Happilo Premium Almonds (200 g)',
    brand: 'Happilo',
    modelNumber: 'HAPPILO-ALMOND-200G',
    categorySlug: 'dry-fruits-and-nuts',
    isGrocery: true,
    quantity: 200,
    unit: 'g',
    urls: [
      'https://www.flipkart.com/happilo-100-natural-premium-californian-almonds-200gm/p/itmecc3a14541842',
      'https://www.bigbasket.com/pd/40087191/happilo-premium-natural-californian-almonds-200-g/',
    ],
  },
  {
    productName: 'Fresh Chicken Breast (500 g)',
    brand: 'Fresho',
    modelNumber: 'CHICKEN-BREAST-500G',
    categorySlug: 'meat-and-seafood',
    isGrocery: true,
    quantity: 500,
    unit: 'g',
    urls: [
      'https://www.licious.in/chicken/chicken-breast-boneless-pr_3nqjtznab5c',
      'https://www.freshtohome.com/buy-fish-meat-online/products/cochin',
      'https://www.bigbasket.com/pd/10000900/fresho-chicken-breast-boneless-antibiotic-residue-free-4-5-pcs-500-g/',
    ],
  },
];

const run = async () => {
  await connectDB();
  const results = [];
  for (const item of SEED_23_PRODUCTS) {
    try {
      const res = await importAndCompareUrls(item);
      results.push({
        category: item.categorySlug,
        productId: res.product._id,
        name: res.product.name,
        bestPrice: res.product.currentBestPrice,
        imageUrl: res.product.imageUrl,
        offers: res.offersSummary.map((o) => ({
          store: o.store,
          price: o.price,
          status: o.priceStatus,
          availability: o.availability,
        })),
      });
    } catch (err) {
      results.push({ category: item.categorySlug, name: item.productName, error: err.message });
    }
  }
  console.log(JSON.stringify(results, null, 2));
  await mongoose.connection.close();
};

if (require.main === module) {
  run().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
