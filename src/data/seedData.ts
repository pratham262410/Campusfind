import { AppNotification, ItemMatch, ItemReport } from '../types';

export const HERO_LIBRARY_IMAGE =
  '/src/assets/images/campus_hero_library_1795712381780.jpg';

function daysAgoIso(daysAgo: number, hour = 14, minute = 15): string {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  date.setHours(hour, minute, 0, 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(hour)}:${pad(minute)}`;
}

export function createSeedReports(): ItemReport[] {
  return [
    {
      id: 'CF-1001',
      type: 'lost',
      title: 'Black Nylon Backpack with Space Patch',
      category: 'Bags',
      colors: ['Black', 'Silver'],
      brand: 'Unknown',
      material: 'Nylon canvas',
      size: 'Medium (24L)',
      distinguishingFeatures: [
        'Circular embroidered space shuttle patch on front pocket',
        'Brushed silver zipper pulls',
        'Top webbing carry loop',
      ],
      description:
        'Matte black nylon campus backpack featuring a distinctive round embroidered space patch centered on the front zippered pouch and metallic zipper pulls.',
      location: 'Science Library',
      dateTime: daysAgoIso(2, 16, 30),
      contactInfo: 'aarav.sharma@university.edu · (555) 234-8910',
      reporterName: 'Aarav Sharma',
      notes: 'Left near the 2nd floor study tables before my 5 PM lab. Contains physics lab notebook inside.',
      imageUrl: '/src/assets/images/item_black_backpack_lost_1795712384876.jpg',
      status: 'Matched',
      createdAt: daysAgoIso(2, 17, 10),
    },
    {
      id: 'CF-1002',
      type: 'found',
      title: 'Black Backpack with Embroidered Rocket Patch',
      category: 'Bags',
      colors: ['Black'],
      brand: 'Unknown',
      material: 'Heavyweight nylon',
      size: 'Medium',
      distinguishingFeatures: [
        'Round embroidered rocket space patch on front compartment',
        'Dual padded shoulder straps',
        'Side compression buckle',
      ],
      description:
        'Sturdy matte black nylon backpack with a circular space-themed embroidered patch on the exterior pocket, turned in at the library counter.',
      location: 'Science Library',
      dateTime: daysAgoIso(2, 18, 5),
      contactInfo: 'priya.nair@university.edu',
      reporterName: 'Priya Nair',
      notes: 'Found tucked under a reading table near the east windows. Did not open main compartments.',
      keptAt: 'Science Library Front Desk (Locker #4)',
      imageUrl: '/src/assets/images/item_black_backpack_found_1795712383621.jpg',
      status: 'Matched',
      createdAt: daysAgoIso(2, 18, 25),
    },
    {
      id: 'CF-1003',
      type: 'lost',
      title: 'Wireless Earbuds in Matte Navy Silicone Case',
      category: 'Electronics',
      colors: ['Navy Blue', 'White', 'Silver'],
      brand: 'Sony',
      material: 'Silicone case & plastic',
      size: 'Compact',
      distinguishingFeatures: [
        'Matte navy blue silicone protective sleeve',
        'Brushed silver aluminum carabiner clip attached',
        'White earbuds inside',
      ],
      description:
        'White wireless earbuds housed in a matte navy blue silicone protective case clipped to a brushed silver carabiner.',
      location: 'Student Union',
      dateTime: daysAgoIso(1, 13, 20),
      contactInfo: 'aarav.sharma@university.edu · (555) 234-8910',
      reporterName: 'Aarav Sharma',
      notes: 'Likely slipped off my backpack strap while getting lunch on the ground floor.',
      imageUrl: '/src/assets/images/item_airpods_navy_lost_1795712386356.jpg',
      status: 'Active',
      createdAt: daysAgoIso(1, 14, 0),
    },
    {
      id: 'CF-1004',
      type: 'found',
      title: 'Navy Silicone Earbuds Case with Carabiner',
      category: 'Electronics',
      colors: ['Navy Blue', 'Silver'],
      brand: 'Unknown',
      material: 'Silicone & aluminum',
      size: 'Compact',
      distinguishingFeatures: [
        'Matte navy silicone case with front LED cutout',
        'Silver carabiner clip engraved UT Outdoors',
        'USB-C charging port at bottom',
      ],
      description:
        'Wireless earbuds charging case wrapped in a dark navy matte silicone sleeve with a silver metal carabiner clip attached on the side.',
      location: 'Student Union',
      dateTime: daysAgoIso(1, 15, 10),
      contactInfo: 'daniel.park@university.edu',
      reporterName: 'Daniel Park',
      notes: 'Spotted on a slate study table by the atrium seating area. LED still lights up when plugged in.',
      keptAt: 'Student Union Information Desk',
      imageUrl: '/src/assets/images/item_airpods_navy_found_1795712386594.jpg',
      status: 'Active',
      createdAt: daysAgoIso(1, 15, 35),
    },
    {
      id: 'CF-1005',
      type: 'found',
      title: 'Amber 32oz Insulated Water Bottle with Mountain Sticker',
      category: 'Bottles',
      colors: ['Amber', 'Yellow', 'Black'],
      brand: 'Hydro Flask',
      material: 'Stainless steel',
      size: '32 oz',
      distinguishingFeatures: [
        'Black mountain silhouette vinyl sticker near base',
        'Wide-mouth black loop carry cap',
        'Small scuff marks below rim',
      ],
      description:
        'Matte amber-yellow 32oz insulated stainless steel water bottle with a black loop handle lid and a black mountain peak sticker near the bottom.',
      location: 'Hall 204 Lecture Auditorium',
      dateTime: daysAgoIso(3, 11, 45),
      contactInfo: 'maya.lin@university.edu',
      reporterName: 'Maya Lin',
      notes: 'Left in row 4 after morning Microeconomics lecture.',
      keptAt: 'Hall 204 Podium Lost & Found Bin',
      imageUrl: '/src/assets/images/item_amber_bottle_1795712385401.jpg',
      status: 'Active',
      createdAt: daysAgoIso(3, 12, 10),
    },
    {
      id: 'CF-1006',
      type: 'lost',
      title: '14-inch Space Gray Laptop in Frosted Case',
      category: 'Electronics',
      colors: ['Space Gray', 'Silver', 'Navy Blue'],
      brand: 'Apple',
      material: 'Aluminum & polycarbonate shell',
      size: '14-inch',
      distinguishingFeatures: [
        'Translucent frosted matte protective shell',
        'Circular navy University Engineering sticker on lower left lid',
        'Dual USB-C ports on left edge',
      ],
      description:
        'Space gray 14-inch aluminum laptop protected by a frosted clear matte case with a round navy blue University Engineering sticker on the cover.',
      location: 'Campus Commons Cafe',
      dateTime: daysAgoIso(1, 10, 15),
      contactInfo: 'rohan.verma@university.edu · (555) 891-4420',
      reporterName: 'Rohan Verma',
      notes: 'Urgent — contains my senior capstone CAD files. Serial number verified on request.',
      imageUrl: '/src/assets/images/item_spacegray_laptop_1795712394035.jpg',
      status: 'Active',
      createdAt: daysAgoIso(1, 10, 45),
    },
    {
      id: 'CF-1007',
      type: 'lost',
      title: 'Dark Brown Bifold Leather Wallet with Keyring',
      category: 'Accessories',
      colors: ['Dark Brown', 'Brass'],
      brand: 'Unknown',
      material: 'Full-grain leather',
      size: 'Compact',
      distinguishingFeatures: [
        'Contrast stitched border along edges',
        'Attached brass split ring holding two small keys',
        'Light patina scuffs on exterior face',
      ],
      description:
        'Worn dark espresso brown bifold leather wallet with neat perimeter stitching and a brass keyring loop holding two keys on the spine.',
      location: 'North Quad Bench',
      dateTime: daysAgoIso(4, 15, 0),
      contactInfo: 'elena.brooks@university.edu',
      reporterName: 'Elena Brooks',
      notes: 'Dropped near the limestone benches outside Main Library archway. Campus ID inside.',
      imageUrl: '/src/assets/images/item_leather_wallet_1795712387487.jpg',
      status: 'Pending Review',
      createdAt: daysAgoIso(4, 16, 20),
    },
    {
      id: 'CF-1008',
      type: 'found',
      title: 'Dorm 3B Keys on Navy Campus Services Lanyard',
      category: 'Keys',
      colors: ['Navy Blue', 'Brass', 'Black'],
      brand: 'Campus Services',
      material: 'Woven nylon & brass',
      size: 'Standard keyring',
      distinguishingFeatures: [
        'Three keys including brass key stamped DORM 3B U42',
        'Matte black metal fob engraved UofA EST. 1876',
        'Woven navy lanyard printed CAMPUS SERVICES',
      ],
      description:
        'Set of three silver and brass keys attached to a woven deep navy Campus Services lanyard alongside a matte black rectangular university metal fob.',
      location: 'Dormitory 3B',
      dateTime: daysAgoIso(5, 9, 30),
      contactInfo: 'marcus.chen@university.edu',
      reporterName: 'Marcus Chen',
      notes: 'Found near the main stairwell entrance of Dorm 3B. Handed straight to Campus Security.',
      keptAt: 'Campus Security Office (Front Window)',
      imageUrl: '/src/assets/images/item_campus_keys_1795712387790.jpg',
      status: 'Claimed',
      createdAt: daysAgoIso(5, 9, 55),
    },
    {
      id: 'CF-1009',
      type: 'found',
      title: 'Calculus: Early Transcendentals (7th Ed.) with Study Tabs',
      category: 'Books',
      colors: ['Blue', 'Green', 'Yellow'],
      brand: 'James Stewart / Brooks Cole',
      material: 'Hardcover paper',
      size: 'Large textbook',
      distinguishingFeatures: [
        'Color-coded yellow and blue sticky tabs labeled Limits, Chain Rule, Integrals, Series',
        'Slightly worn bottom spine corner',
        'Hardcover Seventh Edition',
      ],
      description:
        'Thick hardcover copy of James Stewart Calculus: Early Transcendentals (7th Edition) extensively organized with yellow and blue chapter index tabs.',
      location: 'Main Library',
      dateTime: daysAgoIso(6, 19, 10),
      contactInfo: 'sofia.alvarez@university.edu',
      reporterName: 'Sofia Alvarez',
      notes: 'Returned to owner after verifying handwritten name inside the front cover.',
      keptAt: 'Main Library Reference Desk',
      imageUrl: '/src/assets/images/item_calculus_textbook_1795712386653.jpg',
      status: 'Returned',
      createdAt: daysAgoIso(6, 19, 30),
    },
  ];
}

export function createSeedMatches(): ItemMatch[] {
  return [
    {
      id: 'MATCH-901',
      lostReportId: 'CF-1001',
      foundReportId: 'CF-1002',
      score: 89,
      reasoning:
        'Both reports describe a medium matte black nylon backpack bearing a circular embroidered space-themed patch on the front compartment, reported at the Science Library within two hours of each other.',
      matchingAttributes: [
        'Category: Bags',
        'Matte black nylon material',
        'Circular space patch on front pocket',
        'Same building: Science Library',
        'Plausible timeline (found 1h 35m after lost)',
      ],
      status: 'pending',
      createdAt: daysAgoIso(2, 18, 28),
    },
    {
      id: 'MATCH-902',
      lostReportId: 'CF-1003',
      foundReportId: 'CF-1004',
      score: 86,
      reasoning:
        'High visual and attribute alignment: compact wireless earbuds case wrapped in a matte navy blue silicone sleeve with a brushed silver metal carabiner, both logged at the Student Union the same afternoon.',
      matchingAttributes: [
        'Category: Electronics',
        'Matte navy blue silicone sleeve',
        'Brushed silver carabiner clip',
        'Same building: Student Union',
        'Found 1h 50m after reported lost',
      ],
      status: 'pending',
      createdAt: daysAgoIso(1, 15, 40),
    },
  ];
}

export function createSeedNotifications(): AppNotification[] {
  return [
    {
      id: 'NOTIF-1',
      reportId: 'CF-1001',
      matchId: 'MATCH-901',
      recipientRole: 'student',
      title: 'Potential match found (89%)',
      message:
        'Possible match found for your lost "Black Nylon Backpack with Space Patch" (89% match).',
      read: false,
      createdAt: daysAgoIso(2, 18, 29),
      kind: 'match',
    },
    {
      id: 'NOTIF-2',
      reportId: 'CF-1003',
      matchId: 'MATCH-902',
      recipientRole: 'student',
      title: 'Potential match found (86%)',
      message:
        'Possible match found for your lost "Wireless Earbuds in Matte Navy Silicone Case" (86% match).',
      read: false,
      createdAt: daysAgoIso(1, 15, 41),
      kind: 'match',
    },
    {
      id: 'NOTIF-3',
      reportId: 'CF-1007',
      recipientRole: 'admin',
      title: 'New report awaiting review',
      message:
        '"Dark Brown Bifold Leather Wallet with Keyring" was submitted by Elena Brooks and is pending review.',
      read: false,
      createdAt: daysAgoIso(4, 16, 21),
      kind: 'status',
    },
  ];
}
