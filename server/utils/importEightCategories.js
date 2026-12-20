require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { importAndCompareUrls } = require('../services/liveUrlExtractor');

const SEED_PRODUCTS = [
  {
    productName: 'Samsung Galaxy S25 5G (12GB RAM, 256GB)',
    brand: 'Samsung',
    modelNumber: 'SM-S931B',
    categorySlug: 'smartphones',
    ram: '12GB',
    storage: '256GB',
    urls: [
      'https://www.amazon.in/dp/B0DVC5K38J',
      'https://www.flipkart.com/samsung-galaxy-s25-5g-snapdragon-navy-256-gb/p/itm21a6fef66d537',
      'https://www.croma.com/samsung-galaxy-s25-5g-12gb-ram-256gb-icyblue-/p/313341',
    ],
  },
  {
    productName: 'HP Laptop 15s 12th Gen Intel Core i5-1235U (16GB RAM, 512GB SSD)',
    brand: 'HP',
    modelNumber: '15s-fq5112TU',
    categorySlug: 'laptops',
    ram: '16GB',
    storage: '512GB',
    urls: [
      'https://www.flipkart.com/hp-15s-intel-core-i5-1235u-12th-gen-16-gb-512-gb-ssd-windows-11-home-15s-fq5112tu-thin-light-laptop/p/itm67dcbfa87df66',
      'https://www.croma.com/hp-15s-fq5112tu-intel-core-i5-12th-gen-15-6-inch-16gb-512gb-windows-11-home-ms-office-home-and-student-2021-intel-iris-xe-graphics-full-hd-display-natural-silver-6q2m3pa-acj-/p/259476',
    ],
  },
  {
    productName: 'Redmi Pad 2 (Wi-Fi+4G, 128GB)',
    brand: 'Xiaomi',
    modelNumber: 'REDMI-PAD-2-4G',
    categorySlug: 'tablets',
    storage: '128GB',
    urls: [
      'https://www.flipkart.com/redmi-pad-2-6-gb-ram-128-rom-11-0-inch-wi-fi-4g-gaming-tablet-graphite-grey/p/itm1de7f1a645750',
      'https://www.croma.com/redmi-pad-2-wi-fi+4g-android-tablet-11-inch-6gb-ram-128gb-rom-graphite-grey-/p/316268',
    ],
  },
  {
    productName: 'HP Series 5 27-inch Full HD IPS Monitor',
    brand: 'HP',
    modelNumber: 'HP-527da',
    categorySlug: 'monitors',
    urls: [
      'https://www.flipkart.com/hp-series-5-68-58-cm-27-inch-full-hd-ips-panel-monitor-527da/p/itmd540af9d10f90',
      'https://www.croma.com/hp-series-5-527sf-68-58-cm-27-inch-full-hd-ips-panel-monitor-with-3-sided-micro-edge-bezel/p/318986',
    ],
  },
  {
    productName: 'Sony WH-1000XM5 Wireless Noise Cancelling Headphones',
    brand: 'Sony',
    modelNumber: 'WH-1000XM5',
    categorySlug: 'headphones',
    urls: [
      'https://www.flipkart.com/sony-wh-1000xm5-wireless-noise-cancellation-ai-reduction-bluetooth/p/itm7f07dcc8df256',
    ],
  },
  {
    productName: 'pTron Bassbuds Eon TWS Earbuds',
    brand: 'pTron',
    modelNumber: 'BASSBUDS-EON',
    categorySlug: 'earbuds',
    urls: [
      'https://www.flipkart.com/ptron-bassbuds-eon-w-45hrs-playtime-13mm-drivers-ai-enc-calls-custom-eq-mobile-app-bluetooth/p/itm800bba2bc07e4',
    ],
  },
  {
    productName: 'Samsung Galaxy Watch7 (44mm, LTE)',
    brand: 'Samsung',
    modelNumber: 'SM-L315F',
    categorySlug: 'smartwatches',
    urls: [
      'https://www.flipkart.com/samsung-galaxy-watch7-44mm-lte/p/itm5584e379562ba',
    ],
  },
  {
    productName: 'Xiaomi X Pro QLED 4K Ultra HD Google TV (55-inch)',
    brand: 'Xiaomi',
    modelNumber: 'X-PRO-QLED-55',
    categorySlug: 'tvs',
    urls: [
      'https://www.flipkart.com/mi-xiaomi-x-pro-qled-138-cm-55-inch-ultra-hd-4k-smart-google-tv-4k-dolby-vision-audio-dts-virtual-vivid-picture-engine-2-adaptive-brightness/p/itmbac07e95191ad',
    ],
  },
];

const run = async () => {
  await connectDB();
  const results = [];
  for (const item of SEED_PRODUCTS) {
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
