/**
 * სატესტო მონაცემები: npm run seed
 * ⚠️ ბაზას ასუფთავებს და თავიდან ავსებს.
 *
 * ადმინი:       admin@example.com / admin123
 * მესაკუთრე:    user@example.com  / user123
 * აგენტი:       agent@example.com / agent123
 * მყიდველი:     buyer@example.com / buyer123
 */
import bcrypt from 'bcryptjs';

const IMAGES = {
  apartment: [
    'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=1200',
    'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=1200',
    'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=1200',
    'https://images.unsplash.com/photo-1484154218962-a197022b5858?w=1200',
    'https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=1200',
    'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=1200',
  ],
  house: [
    'https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=1200',
    'https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=1200',
    'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=1200',
    'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1200',
    'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=1200',
  ],
};

type Seed = {
  title: string;
  dealType: 'sale' | 'rent' | 'daily';
  propertyType: 'apartment' | 'house' | 'cottage' | 'commercial' | 'land';
  city: string;
  district: string | null;
  street: string;
  price: number;
  currency: 'USD' | 'GEL';
  area: number;
  rooms: number | null;
  floor: number | null;
  totalFloors: number | null;
  vip?: 'vip' | 'vip_plus' | 'super_vip';
  lat: number;
  lng: number;
};

const LISTINGS: Seed[] = [
  { title: 'იყიდება 3 ოთახიანი ბინა ვაკეში', dealType: 'sale', propertyType: 'apartment', city: 'თბილისი', district: 'ვაკე', street: 'ჭავჭავაძის გამზ. 45', price: 185000, currency: 'USD', area: 98, rooms: 3, floor: 7, totalFloors: 12, vip: 'super_vip', lat: 41.7095, lng: 44.7563 },
  { title: 'იყიდება 2 ოთახიანი ბინა საბურთალოზე', dealType: 'sale', propertyType: 'apartment', city: 'თბილისი', district: 'საბურთალო', street: 'პეკინის ქ. 12', price: 89000, currency: 'USD', area: 62, rooms: 2, floor: 4, totalFloors: 10, vip: 'super_vip', lat: 41.7253, lng: 44.7702 },
  { title: 'ქირავდება 2 ოთახიანი ბინა ვერაზე', dealType: 'rent', propertyType: 'apartment', city: 'თბილისი', district: 'ვერა', street: 'ბარნოვის ქ. 30', price: 1800, currency: 'GEL', area: 70, rooms: 2, floor: 3, totalFloors: 5, vip: 'super_vip', lat: 41.7085, lng: 44.7785 },
  { title: 'იყიდება კერძო სახლი წყნეთში', dealType: 'sale', propertyType: 'house', city: 'თბილისი', district: 'წყნეთი', street: 'წყნეთის გზატკეცილი 18', price: 320000, currency: 'USD', area: 260, rooms: 6, floor: null, totalFloors: 2, vip: 'super_vip', lat: 41.6889, lng: 44.6953 },
  { title: 'იყიდება 1 ოთახიანი ბინა ძველ ბათუმში', dealType: 'sale', propertyType: 'apartment', city: 'ბათუმი', district: 'ძველი ბათუმი', street: 'მემედ აბაშიძის ქ. 22', price: 62000, currency: 'USD', area: 45, rooms: 1, floor: 9, totalFloors: 16, vip: 'vip_plus', lat: 41.6510, lng: 41.6380 },
  { title: 'ქირავდება დღიურად ბინა ზღვის ხედით', dealType: 'daily', propertyType: 'apartment', city: 'ბათუმი', district: 'ახალი ბულვარი', street: 'შერიფ ხიმშიაშვილის ქ. 7', price: 120, currency: 'GEL', area: 50, rooms: 2, floor: 21, totalFloors: 40, vip: 'vip_plus', lat: 41.6290, lng: 41.6000 },
  { title: 'იყიდება 4 ოთახიანი ბინა მთაწმინდაზე', dealType: 'sale', propertyType: 'apartment', city: 'თბილისი', district: 'მთაწმინდა', street: 'მაჩაბლის ქ. 9', price: 260000, currency: 'USD', area: 140, rooms: 4, floor: 2, totalFloors: 4, vip: 'vip', lat: 41.6930, lng: 44.7960 },
  { title: 'ქირავდება კომერციული ფართი რუსთაველზე', dealType: 'rent', propertyType: 'commercial', city: 'თბილისი', district: 'მთაწმინდა', street: 'რუსთაველის გამზ. 14', price: 4500, currency: 'USD', area: 180, rooms: null, floor: 1, totalFloors: 5, vip: 'vip', lat: 41.6977, lng: 44.7985 },
  { title: 'იყიდება 2 ოთახიანი ბინა დიდუბეში', dealType: 'sale', propertyType: 'apartment', city: 'თბილისი', district: 'დიდუბე', street: 'წერეთლის გამზ. 112', price: 72000, currency: 'USD', area: 58, rooms: 2, floor: 6, totalFloors: 9, lat: 41.7365, lng: 44.7820 },
  { title: 'იყიდება 3 ოთახიანი ბინა გლდანში', dealType: 'sale', propertyType: 'apartment', city: 'თბილისი', district: 'გლდანი', street: 'ხიზანიშვილის ქ. 3', price: 58000, currency: 'USD', area: 75, rooms: 3, floor: 5, totalFloors: 9, lat: 41.7840, lng: 44.8200 },
  { title: 'ქირავდება 1 ოთახიანი ბინა საბურთალოზე', dealType: 'rent', propertyType: 'apartment', city: 'თბილისი', district: 'საბურთალო', street: 'ვაჟა-ფშაველას გამზ. 71', price: 1100, currency: 'GEL', area: 40, rooms: 1, floor: 8, totalFloors: 14, lat: 41.7260, lng: 44.7450 },
  { title: 'იყიდება 2 ოთახიანი ბინა ისანში', dealType: 'sale', propertyType: 'apartment', city: 'თბილისი', district: 'ისანი', street: 'მორეთის ქ. 15', price: 64000, currency: 'USD', area: 60, rooms: 2, floor: 3, totalFloors: 10, lat: 41.6900, lng: 44.8350 },
  { title: 'იყიდება აგარაკი ბაკურიანში', dealType: 'sale', propertyType: 'cottage', city: 'ბაკურიანი', district: null, street: 'დიდველის ქ. 4', price: 145000, currency: 'USD', area: 160, rooms: 5, floor: null, totalFloors: 2, lat: 41.7500, lng: 43.5300 },
  { title: 'ქირავდება დღიურად კოტეჯი გუდაურში', dealType: 'daily', propertyType: 'cottage', city: 'გუდაური', district: null, street: 'გუდაურის ქ. 11', price: 350, currency: 'GEL', area: 120, rooms: 4, floor: null, totalFloors: 2, lat: 42.4770, lng: 44.4800 },
  { title: 'იყიდება 3 ოთახიანი ბინა ქუთაისის ცენტრში', dealType: 'sale', propertyType: 'apartment', city: 'ქუთაისი', district: 'ცენტრი', street: 'რუსთაველის ქ. 40', price: 54000, currency: 'USD', area: 85, rooms: 3, floor: 4, totalFloors: 5, lat: 42.2700, lng: 42.7000 },
  { title: 'იყიდება მიწის ნაკვეთი დიღომში', dealType: 'sale', propertyType: 'land', city: 'თბილისი', district: 'დიღომი', street: 'დიღმის მასივი', price: 95000, currency: 'USD', area: 800, rooms: null, floor: null, totalFloors: null, lat: 41.7700, lng: 44.7500 },
  { title: 'ქირავდება სახლი ლისის ტბასთან', dealType: 'rent', propertyType: 'house', city: 'თბილისი', district: 'ლისი', street: 'ლისის ტბის ქ. 6', price: 2500, currency: 'USD', area: 220, rooms: 5, floor: null, totalFloors: 2, lat: 41.7430, lng: 44.7270 },
  { title: 'იყიდება 2 ოთახიანი ბინა რუსთავში', dealType: 'sale', propertyType: 'apartment', city: 'რუსთავი', district: 'ახალი რუსთავი', street: 'მეგობრობის გამზ. 20', price: 38000, currency: 'USD', area: 55, rooms: 2, floor: 2, totalFloors: 9, lat: 41.5490, lng: 45.0000 },
  { title: 'იყიდება 5 ოთახიანი ბინა სოლოლაკში', dealType: 'sale', propertyType: 'apartment', city: 'თბილისი', district: 'სოლოლაკი', street: 'ლერმონტოვის ქ. 8', price: 330000, currency: 'USD', area: 190, rooms: 5, floor: 3, totalFloors: 3, lat: 41.6890, lng: 44.8010 },
  { title: 'ქირავდება 3 ოთახიანი ბინა ვაკეში', dealType: 'rent', propertyType: 'apartment', city: 'თბილისი', district: 'ვაკე', street: 'აბაშიძის ქ. 50', price: 1400, currency: 'USD', area: 105, rooms: 3, floor: 5, totalFloors: 8, lat: 41.7080, lng: 44.7650 },
];

const AMENITY_SETS = [
  ['balcony', 'elevator', 'heating', 'internet'],
  ['balcony', 'parking', 'heating', 'furniture', 'air_conditioner'],
  ['elevator', 'heating', 'storage'],
  ['garden', 'parking', 'heating', 'pool'],
] as const;

const DESCRIPTION =
  'ნათელი და მყუდრო ფართი კარგ ლოკაციაზე. ახლოს არის სკოლა, სუპერმარკეტი და საზოგადოებრივი ტრანსპორტი. ' +
  'ბინა მზადაა საცხოვრებლად. დამატებითი ინფორმაციისთვის დაგვიკავშირდით.';

async function main() {
  const { db, resetDatabase, closeDatabase, databaseMode } = await import('../data');
  const { toUsd } = await import('../utils/helpers');

  // ბაზის გასუფთავება (JSON: ფაილი, MongoDB: deleteMany)
  await resetDatabase();
  console.log(`🗄️  ბაზა: ${databaseMode === 'mongo' ? 'MongoDB' : 'JSON (data/db.json)'}`);

  const admin = await db.users.create({
    name: 'ადმინი',
    email: 'admin@example.com',
    phone: '+995 555 00 00 00',
    password: await bcrypt.hash('admin123', 10),
    role: 'admin',
    accountType: 'owner',
    emailVerified: true,
  });
  const user = await db.users.create({
    name: 'გიორგი',
    email: 'user@example.com',
    phone: '+995 599 12 34 56',
    password: await bcrypt.hash('user123', 10),
    accountType: 'owner',
    emailVerified: true,
  });
  const agent = await db.users.create({
    name: 'ნათია (აგენტი)',
    email: 'agent@example.com',
    phone: '+995 577 44 55 66',
    password: await bcrypt.hash('agent123', 10),
    accountType: 'agent',
    agencyName: 'Tbilisi Homes',
    licenseNumber: 'AG-2024-118',
    bio: '8 წლის გამოცდილება ვაკე-საბურთალოს უძრავ ქონებაში. დაგეხმარებით ყიდვაში, გაყიდვასა და ქირაობაში.',
    agentVerified: true,
    emailVerified: true,
  });
  const buyer = await db.users.create({
    name: 'დავითი',
    email: 'buyer@example.com',
    phone: '+995 555 98 76 54',
    password: await bcrypt.hash('buyer123', 10),
    accountType: 'buyer',
    emailVerified: true,
  });

  for (const [i, s] of LISTINGS.entries()) {
    const pool = s.propertyType === 'apartment' || s.propertyType === 'commercial' ? IMAGES.apartment : IMAGES.house;
    const images = [0, 1, 2].map((k) => pool[(i + k) % pool.length]);
    const owner = i % 3 === 0 ? user : i % 3 === 1 ? agent : admin;

    const property = await db.properties.create({
      title: s.title,
      description: DESCRIPTION,
      dealType: s.dealType,
      propertyType: s.propertyType,
      status: s.propertyType === 'apartment' ? (i % 3 === 0 ? 'new_building' : 'old_building') : null,
      condition: s.propertyType === 'land' ? null : i % 3 === 0 ? 'newly_renovated' : 'renovated',
      price: s.price,
      currency: s.currency,
      priceUsd: toUsd(s.price, s.currency),
      city: s.city,
      district: s.district,
      street: s.street,
      lat: s.lat,
      lng: s.lng,
      area: s.area,
      rooms: s.rooms,
      bedrooms: s.rooms ? Math.max(1, s.rooms - 1) : null,
      bathrooms: s.rooms ? (s.rooms >= 4 ? 2 : 1) : null,
      floor: s.floor,
      totalFloors: s.totalFloors,
      amenities: s.propertyType === 'land' ? [] : [...AMENITY_SETS[i % AMENITY_SETS.length]],
      images,
      contactName: owner.name,
      contactPhone: owner.phone,
      ownerId: owner.id,
    });

    // თარიღები სხვადასხვა, რომ სია ბუნებრივად გამოიყურებოდეს
    const date = new Date(Date.now() - i * 5 * 60 * 60 * 1000);
    await db.properties.update(property.id, {
      bumpedAt: date,
      views: 20 + ((i * 37) % 400),
      ...(s.vip ? { vipLevel: s.vip, vipUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) } : {}),
    });
  }

  // რამდენიმე რჩეული და მოთხოვნა
  const all = await db.properties.findMany({ sort: 'newest', page: 1, limit: 6 });
  for (const p of all.items.slice(0, 3)) await db.favorites.toggle(buyer.id, p.id);
  for (const p of all.items.slice(0, 4)) {
    await db.inquiries.create({
      propertyId: p.id,
      recipientId: p.ownerId,
      senderId: buyer.id,
      name: buyer.name,
      email: buyer.email,
      phone: buyer.phone,
      message: 'გამარჯობა! ბინა ჯერ კიდევ ხელმისაწვდომია? შესაძლებელია თუ არა ნახვა ამ კვირაში?',
    });
  }

  await closeDatabase();

  console.log(`✅ Seed დასრულდა: 4 მომხმარებელი, ${LISTINGS.length} განცხადება`);
  console.log('   ადმინი:    admin@example.com / admin123');
  console.log('   მესაკუთრე: user@example.com  / user123');
  console.log('   აგენტი:    agent@example.com / agent123');
  console.log('   მყიდველი:  buyer@example.com / buyer123');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
