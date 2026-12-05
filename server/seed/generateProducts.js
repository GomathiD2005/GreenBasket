/**
 * @file server/seed/generateProducts.js
 * @description Programmatic product generator for Greencart seed data.
 * Generates 350 unique products across apparel and accessories categories.
 */

// ─── IMAGE URLS (unique per category — round-robin assigned) ────────
const IMAGES = {
  shirt: [
    'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=400',
    'https://images.unsplash.com/photo-1594938298603-c8148c4b4993?w=400',
    'https://images.unsplash.com/photo-1620012253295-c15cc3e65df4?w=400',
    'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=400',
    'https://images.unsplash.com/photo-1588359348347-9bc6cbbb689e?w=400',
    'https://images.unsplash.com/photo-1621072156002-e2fccdc0b176?w=400',
    'https://images.unsplash.com/photo-1607345366928-199ea26cfe3e?w=400',
    'https://images.unsplash.com/photo-1603252109303-2751441dd157?w=400',
    'https://images.unsplash.com/photo-1598033129183-c4f50c736c10?w=400',
    'https://images.unsplash.com/photo-1564859228273-274232fdb516?w=400',
    'https://images.unsplash.com/photo-1563389234808-a4e1c2e5f8f6?w=400',
    'https://images.unsplash.com/photo-1571455786673-9d9d6c194f90?w=400',
    'https://images.unsplash.com/photo-1618517351616-38fb9c5210c6?w=400',
    'https://images.unsplash.com/photo-1558171813-4c088753af8f?w=400',
    'https://images.unsplash.com/photo-1622445275576-721325763afe?w=400',
    'https://images.unsplash.com/photo-1608234807905-4466023792f5?w=400',
    'https://images.unsplash.com/photo-1626497764746-6dc36546b388?w=400',
    'https://images.unsplash.com/photo-1594938328870-9623159c8c99?w=400',
    'https://images.unsplash.com/photo-1560343776-97e7d202ff0e?w=400',
    'https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?w=400',
  ],
  pants: [
    'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?w=400',
    'https://images.unsplash.com/photo-1542272454315-4c01d7abdf4a?w=400',
    'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=400',
    'https://images.unsplash.com/photo-1584865288642-42078afe6942?w=400',
    'https://images.unsplash.com/photo-1475178626620-a4d074967571?w=400',
    'https://images.unsplash.com/photo-1604176354204-9268737828e4?w=400',
    'https://images.unsplash.com/photo-1582552938357-32b906df40cb?w=400',
    'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?w=400',
    'https://images.unsplash.com/photo-1560343776-97e7d202ff0e?w=400',
    'https://images.unsplash.com/photo-1473966968600-fa801b869a1a?w=400',
    'https://images.unsplash.com/photo-1519235624215-85175d5eb36e?w=400',
    'https://images.unsplash.com/photo-1548883354-94bcfe321cbb?w=400',
    'https://images.unsplash.com/photo-1506629082955-511b1aa562c8?w=400',
    'https://images.unsplash.com/photo-1602293589930-45aad59ba3ab?w=400',
    'https://images.unsplash.com/photo-1609535766689-e068b15fbf2c?w=400',
    'https://images.unsplash.com/photo-1613694572637-c0baf6d7b2c9?w=400',
    'https://images.unsplash.com/photo-1555689502-c4b22d76c56f?w=400',
    'https://images.unsplash.com/photo-1598554747436-c9293d6a588f?w=400',
    'https://images.unsplash.com/photo-1517445312882-bc9910d016b7?w=400',
    'https://images.unsplash.com/photo-1560243563-062bfc001d68?w=400',
  ],
  kids: [
    'https://images.unsplash.com/photo-1622290291468-a28f7a7dc6a8?w=400',
    'https://images.unsplash.com/photo-1471286174890-9c112ffca5b4?w=400',
    'https://images.unsplash.com/photo-1518831959646-742c3a14ebf7?w=400',
    'https://images.unsplash.com/photo-1543854589-fdd4d3a0d181?w=400',
    'https://images.unsplash.com/photo-1503944583220-79d8926ad5e2?w=400',
    'https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?w=400',
    'https://images.unsplash.com/photo-1514090458221-65bb69cf63e6?w=400',
    'https://images.unsplash.com/photo-1607453998774-d533f65dac99?w=400',
    'https://images.unsplash.com/photo-1596870230751-ebdfce98ec42?w=400',
    'https://images.unsplash.com/photo-1544776193-352d25ca82cd?w=400',
    'https://images.unsplash.com/photo-1502086223501-7ea6ecd79368?w=400',
    'https://images.unsplash.com/photo-1519457431-44ccd64a579b?w=400',
    'https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?w=400',
    'https://images.unsplash.com/photo-1596436889106-be35e843f974?w=400',
    'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=400',
    'https://images.unsplash.com/photo-1611432026032-61e5e1e4b89e?w=400',
    'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=400',
    'https://images.unsplash.com/photo-1495482108010-8a58da3ada7b?w=400',
    'https://images.unsplash.com/photo-1604467707321-70d009801bf9?w=400',
    'https://images.unsplash.com/photo-1590750783122-c4e638c1f7a7?w=400',
    'https://images.unsplash.com/photo-1567401893414-76b7b1e5a7a5?w=400',
    'https://images.unsplash.com/photo-1560506840-ec148e82a604?w=400',
    'https://images.unsplash.com/photo-1518643561450-e6adaa1e0df7?w=400',
    'https://images.unsplash.com/photo-1580477667995-2b94f01c9516?w=400',
    'https://images.unsplash.com/photo-1571210862729-78a33e9c632d?w=400',
  ],
  girls: [
    'https://images.unsplash.com/photo-1476234251651-f353703a034d?w=400',
    'https://images.unsplash.com/photo-1518831959646-742c3a14ebf7?w=400',
    'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=400',
    'https://images.unsplash.com/photo-1611432026032-61e5e1e4b89e?w=400',
    'https://images.unsplash.com/photo-1543854589-fdd4d3a0d181?w=400',
    'https://images.unsplash.com/photo-1596870230751-ebdfce98ec42?w=400',
    'https://images.unsplash.com/photo-1596436889106-be35e843f974?w=400',
    'https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?w=400',
    'https://images.unsplash.com/photo-1560506840-ec148e82a604?w=400',
    'https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?w=400',
    'https://images.unsplash.com/photo-1514090458221-65bb69cf63e6?w=400',
    'https://images.unsplash.com/photo-1607453998774-d533f65dac99?w=400',
    'https://images.unsplash.com/photo-1502086223501-7ea6ecd79368?w=400',
    'https://images.unsplash.com/photo-1503944583220-79d8926ad5e2?w=400',
    'https://images.unsplash.com/photo-1544776193-352d25ca82cd?w=400',
    'https://images.unsplash.com/photo-1567401893414-76b7b1e5a7a5?w=400',
    'https://images.unsplash.com/photo-1590750783122-c4e638c1f7a7?w=400',
    'https://images.unsplash.com/photo-1580477667995-2b94f01c9516?w=400',
    'https://images.unsplash.com/photo-1571210862729-78a33e9c632d?w=400',
    'https://images.unsplash.com/photo-1518643561450-e6adaa1e0df7?w=400',
    'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=400',
    'https://images.unsplash.com/photo-1604467707321-70d009801bf9?w=400',
    'https://images.unsplash.com/photo-1495482108010-8a58da3ada7b?w=400',
    'https://images.unsplash.com/photo-1519457431-44ccd64a579b?w=400',
    'https://images.unsplash.com/photo-1622290291468-a28f7a7dc6a8?w=400',
  ],
  watch: [
    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400',
    'https://images.unsplash.com/photo-1542496658-e33a6d0d50f6?w=400',
    'https://images.unsplash.com/photo-1434056886845-dac89ffe9b56?w=400',
    'https://images.unsplash.com/photo-1524592094714-0f0654e20314?w=400',
    'https://images.unsplash.com/photo-1539874754764-5a96559165b0?w=400',
    'https://images.unsplash.com/photo-1522312346375-d1a52e2b99b3?w=400',
    'https://images.unsplash.com/photo-1548169874-53e85f753f1e?w=400',
    'https://images.unsplash.com/photo-1533139502658-0198f920d8e8?w=400',
    'https://images.unsplash.com/photo-1587836374828-4dbafa94cf0e?w=400',
    'https://images.unsplash.com/photo-1518131672697-613becd4fab5?w=400',
    'https://images.unsplash.com/photo-1547996160-81dfa63595aa?w=400',
    'https://images.unsplash.com/photo-1557531365-e8b22d93dbd0?w=400',
    'https://images.unsplash.com/photo-1526045431048-f857369baa09?w=400',
    'https://images.unsplash.com/photo-1509048191080-d2984bad6ae5?w=400',
    'https://images.unsplash.com/photo-1594534475808-b18fc33b045e?w=400',
    'https://images.unsplash.com/photo-1579586337278-3befd40fd17a?w=400',
    'https://images.unsplash.com/photo-1617043786394-f977fa12eddf?w=400',
    'https://images.unsplash.com/photo-1585123334904-845d60e97b29?w=400',
    'https://images.unsplash.com/photo-1614164185128-e4ec99c436d7?w=400',
    'https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?w=400',
    'https://images.unsplash.com/photo-1612817159949-195b6eb9e31a?w=400',
    'https://images.unsplash.com/photo-1619134778706-7015533a6150?w=400',
    'https://images.unsplash.com/photo-1455287278107-115faab3eafa?w=400',
    'https://images.unsplash.com/photo-1600003014755-ba31aa59c4b6?w=400',
    'https://images.unsplash.com/photo-1623998022290-a74f8cc36563?w=400',
  ],
};

// ─── ROUND-ROBIN IMAGE COUNTERS (ensures unique images per category) ─
const _imageCounters = {};
/** Pick the next image in sequence for a category — no two adjacent products share an image */
const pickImage = (key) => {
  if (!_imageCounters[key]) _imageCounters[key] = 0;
  const arr = IMAGES[key];
  const img = arr[_imageCounters[key] % arr.length];
  _imageCounters[key]++;
  return img;
};

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const randF = (min, max, dec = 1) => +(Math.random() * (max - min) + min).toFixed(dec);

// ─── MEN'S SHIRTS (40) ────────────────────────────────────────────
function generateMenShirts() {
  const types = [
    { type:'Formal Plain', adj:['Classic','Premium','Executive','Elite','Signature'], colors:[['White','Sky Blue','Light Pink'],['Ivory','Silver Grey','Lavender'],['French Blue','Mint'],['Cream','Pearl White']] },
    { type:'Casual Check', adj:['Trendy','Urban','Weekend','Smart','Heritage'], colors:[['Navy Check','Red Check','Green Check'],['Blue Plaid','Grey Plaid'],['Maroon Check','Olive Check']] },
    { type:'Polo', adj:['Classic','Sport','Pro','Active','Essential'], colors:[['Navy','White','Black','Red'],['Olive Green','Mustard','Teal'],['Burgundy','Charcoal']] },
    { type:'Linen', adj:['Breezy','Natural','Resort','Summer','Coastal'], colors:[['White','Beige','Sky Blue'],['Sage Green','Sand'],['Light Grey','Blush']] },
    { type:'Printed', adj:['Trendy','Artistic','Bold','Modern','Abstract'], colors:[['Floral Blue','Geometric Black'],['Tropical Print','Abstract Navy'],['Paisley Maroon','Dotted Grey']] },
  ];
  const brands = ['Allen Solly','Peter England','Van Heusen','Wrangler','H&M'];
  const fits = ['slim fit','regular fit','tailored fit'];
  const fabrics = ['100% cotton','cotton-poly blend','premium linen','oxford cotton','poplin'];
  const products = [];
  let count = 0;
  const targets = [10, 10, 10, 5, 5];
  types.forEach(({ type, adj, colors }, ti) => {
    for (let i = 0; i < targets[ti]; i++) {
      const brand = brands[count % brands.length];
      const price = rand(499, 3999);
      const disc = rand(10, 40);
      products.push({
        name: `${brand} Men's ${pick(adj)} ${type} Shirt`,
        description: `${pick(fabrics)}, ${pick(fits)}, perfect for ${type.includes('Formal')?'office':'everyday'} wear. Breathable and comfortable. Available in multiple sizes.`,
        price, originalPrice: Math.round(price / (1 - disc / 100)), discount: disc, category: 'men-shirts',
        image: pickImage('shirt'), stock: rand(30, 150),
        rating: randF(3.8, 4.7), reviewCount: rand(100, 3000),
        brand, tags: ['shirt', 'men', type.toLowerCase().includes('formal') ? 'formal' : 'casual', brand.toLowerCase()],
        sizes: ['S','M','L','XL','XXL'], colors: pick(colors), gender: 'men', reviews: [],
      });
      count++;
    }
  });
  return products;
}

// ─── MEN'S PANTS (20) ─────────────────────────────────────────────
function generateMenPants() {
  const brands = ["Levi's","Wrangler","Allen Solly","Peter England"];
  const types = [
    { type:'Formal Trouser', count:8, desc:'Flat-front formal trousers, wrinkle-free, perfect crease' },
    { type:'Slim Fit Jeans', count:7, desc:'Stretchable denim, 5-pocket design, mid-rise fit' },
    { type:'Chinos', count:5, desc:'Cotton chinos, tapered leg, easy care, versatile casual wear' },
  ];
  const colorSets = [['Black','Navy Blue','Dark Grey','Charcoal'],['Khaki','Brown','Olive','Beige'],['Medium Wash','Dark Wash','Light Blue','Black Denim']];
  const products = [];
  let idx = 0;
  types.forEach(({ type, count, desc }) => {
    for (let i = 0; i < count; i++) {
      const brand = brands[idx % brands.length];
      const price = rand(799, 4999);
      const disc = rand(10, 35);
      const tag = type.includes('Jeans') ? 'jeans' : type.includes('Chinos') ? 'chinos' : 'formal';
      products.push({
        name: `${brand} Men's ${type} ${['Classic','Premium','Comfort','Flex','Essential'][i % 5]}`,
        description: `${desc}. By ${brand}. Available in multiple sizes and colors.`,
        price, originalPrice: Math.round(price / (1 - disc / 100)), discount: disc, category: 'men-pants',
        image: pickImage('pants'), stock: rand(25, 120),
        rating: randF(3.8, 4.6), reviewCount: rand(80, 2500),
        brand, tags: ['pants', 'trousers', 'men', tag, brand.toLowerCase()],
        sizes: ['28','30','32','34','36','38'], colors: pick(colorSets).slice(0, rand(2,4)), gender: 'men', reviews: [],
      });
      idx++;
    }
  });
  return products;
}

// ─── KIDS DRESSES (100) ────────────────────────────────────────────
function generateKidsDresses() {
  const brands = ['H&M Kids','Zara Kids','FirstCry','Mothercare','Max Fashion'];
  const types = [
    { type:'T-shirt & Shorts Set', count:25 },
    { type:'Dungaree', count:20 },
    { type:'Frock', count:20 },
    { type:'Ethnic Kurta Set', count:15 },
    { type:'School Uniform Set', count:10 },
    { type:'Party Wear', count:10 },
  ];
  const adjs = ['Adorable','Playful','Cheerful','Cute','Happy','Sunshine','Little Star','Rainbow','Dreamy','Sparkle','Cozy','Fun','Jolly','Breezy','Sweet'];
  const colors = [['Red','Blue','Yellow'],['Pink','White','Green'],['Navy','Orange','Teal'],['Multicolor','Purple','Coral'],['Sky Blue','Mint','Lemon']];
  const products = [];
  let idx = 0;
  types.forEach(({ type, count }) => {
    for (let i = 0; i < count; i++) {
      const brand = brands[idx % brands.length];
      const price = rand(299, 1999);
      const disc = rand(10, 45);
      const tag = type.includes('Party') ? 'party' : type.includes('School') ? 'school' : 'casual';
      products.push({
        name: `${brand} ${pick(adjs)} Kids ${type}`,
        description: `Comfortable ${type.toLowerCase()} for kids, soft fabric, age-appropriate design. Machine washable. By ${brand}.`,
        price, originalPrice: Math.round(price / (1 - disc / 100)), discount: disc, category: 'kids-dress',
        image: pickImage('kids'), stock: rand(30, 200),
        rating: randF(3.8, 4.8), reviewCount: rand(50, 2000),
        brand, tags: ['kids', 'children', 'dress', brand.toLowerCase(), tag],
        sizes: ['1-2Y','2-3Y','3-4Y','4-5Y','5-6Y','6-8Y','8-10Y','10-12Y'], colors: pick(colors), gender: 'kids', reviews: [],
      });
      idx++;
    }
  });
  return products;
}

// ─── GIRLS DRESSES (100) ──────────────────────────────────────────
function generateGirlsDresses() {
  const brands = ['Zara Kids','H&M','Marks & Spencer','Pantaloons','Myntra'];
  const types = [
    { type:'A-Line Frock', count:25 },
    { type:'Lehenga Set', count:20 },
    { type:'Western Casual Dress', count:20 },
    { type:'Party Gown', count:15 },
    { type:'Top & Skirt Set', count:10 },
    { type:'Jumpsuit', count:10 },
  ];
  const adjs = ['Princess','Elegant','Charming','Graceful','Lovely','Fairy','Blossom','Angelic','Dazzling','Fancy','Radiant','Pretty','Delicate','Twinkle','Enchanting'];
  const colors = [['Pink','White','Lavender'],['Red','Gold','Magenta'],['Peach','Coral','Mint'],['Royal Blue','Silver','Rose'],['Yellow','Turquoise','Lilac']];
  const products = [];
  let idx = 0;
  types.forEach(({ type, count }) => {
    for (let i = 0; i < count; i++) {
      const brand = brands[idx % brands.length];
      const price = rand(399, 3499);
      const disc = rand(10, 40);
      const tag = type.includes('Party') || type.includes('Gown') ? 'party' : type.includes('Lehenga') ? 'ethnic' : 'casual';
      products.push({
        name: `${brand} ${pick(adjs)} Girls ${type}`,
        description: `Beautiful ${type.toLowerCase()} for girls, premium fabric, cute design details. Perfect for ${tag} occasions. By ${brand}.`,
        price, originalPrice: Math.round(price / (1 - disc / 100)), discount: disc, category: 'girls-dress',
        image: pickImage('girls'), stock: rand(20, 180),
        rating: randF(3.9, 4.8), reviewCount: rand(60, 2500),
        brand, tags: ['girls', 'dress', 'frock', brand.toLowerCase(), tag],
        sizes: ['3-4Y','4-5Y','5-6Y','6-8Y','8-10Y','10-12Y','12-14Y','14-16Y'], colors: pick(colors), gender: 'girls', reviews: [],
      });
      idx++;
    }
  });
  return products;
}

// ─── WATCHES (90) ──────────────────────────────────────────────────
function generateWatches() {
  const brands = [
    { brand:'Titan', count:20 }, { brand:'Fastrack', count:20 }, { brand:'Casio', count:15 },
    { brand:'Fossil', count:15 }, { brand:'boAt', count:10 }, { brand:'Noise', count:10 },
  ];
  const typesDist = [
    { type:'Analog', count:30, desc:'Classic analog dial, stainless steel case, leather/metal strap' },
    { type:'Digital', count:25, desc:'Digital display, stopwatch, alarm, backlight, water resistant' },
    { type:'Smartwatch', count:20, desc:'AMOLED display, SpO2, heart rate, GPS, Bluetooth calling' },
    { type:'Sports', count:15, desc:'Shock resistant, 100m water resistant, chronograph, rugged build' },
  ];
  const genders = ['men','men','men','men','women','women','women','unisex','unisex','unisex'];
  const colorSets = [['Silver','Black'],['Rose Gold','Gold'],['Blue','Brown'],['Black','Green'],['Silver','Rose Gold','Blue']];
  const collections = ['Classic','Edge','Bold','Neo','Retro','Urban','Elite','Pulse','Explorer','Nexus','Revolution','Heritage','Rush','Horizon','Velocity'];
  const products = [];
  let gIdx = 0;
  let tIdx = 0;
  brands.forEach(({ brand, count }) => {
    for (let i = 0; i < count; i++) {
      const typeInfo = typesDist[tIdx % typesDist.length];
      const gender = genders[gIdx % genders.length];
      const price = brand === 'boAt' || brand === 'Noise' ? rand(799, 5999) : rand(1299, 24999);
      const disc = rand(5, 30);
      products.push({
        name: `${brand} ${pick(collections)} ${typeInfo.type} Watch`,
        description: `${typeInfo.desc}. Premium ${brand} timepiece for ${gender}. Warranty included.`,
        price, originalPrice: Math.round(price / (1 - disc / 100)), discount: disc, category: 'watches',
        image: pickImage('watch'), stock: rand(15, 150),
        rating: randF(3.7, 4.8), reviewCount: rand(100, 6000),
        brand, tags: ['watch', 'timepiece', brand.toLowerCase(), typeInfo.type.toLowerCase(), gender],
        sizes: ['Free Size'], colors: pick(colorSets), gender, reviews: [],
      });
      gIdx++;
      tIdx++;
    }
  });
  return products;
}

// ─── MAIN EXPORT ───────────────────────────────────────────────────
function generateAllProducts() {
  return [
    ...generateMenShirts(),
    ...generateMenPants(),
    ...generateKidsDresses(),
    ...generateGirlsDresses(),
    ...generateWatches(),
  ];
}

module.exports = { generateAllProducts };
