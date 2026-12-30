export interface SubCategoryItem {
  id: string;
  en: string;
  hi: string;
  query: string;
}

export interface MainCategoryDef {
  id: MainCategoryId;
  en: string;
  hi: string;
  shortEn: string;
  shortHi: string;
  taglineEn: string;
  taglineHi: string;
  iconBg: string;
  softBg: string;
  borderAccent: string;
  cardBorder: string;
  image: string;
  textAccent: string;
  directRoute?: string;
  subcategories: SubCategoryItem[];
}

export const MAIN_CATEGORY_IDS = [
  'hotels_dining',
  'hospitals_medical',
  'optical_eyecare',
  'jewellery_luxury',
  'properties',
  'jobs_career',
  'automobiles_transport',
  'electronics_appliances',
  'home_services',
  'grocery_kirana',
  'hardware_construction',
  'education_coaching',
  'salon_beauty_fashion',
  'professional_digital',
] as const;

export type MainCategoryId = (typeof MAIN_CATEGORY_IDS)[number];

export const LEGACY_CATEGORY_IDS = [
  'property',
  'hotels',
  'industrial',
  'shops',
  'repair',
  'education',
  'health',
  'electronics',
  'transport',
  'food',
  'wedding',
  'gym',
  'auto',
  'beauty',
  'more',
] as const;

export type LegacyCategoryId = (typeof LEGACY_CATEGORY_IDS)[number];

export const LEGACY_TO_MAIN_CATEGORY: Record<string, MainCategoryId> = {
  // New canonical keys map to themselves
  hotels_dining: 'hotels_dining',
  hospitals_medical: 'hospitals_medical',
  optical_eyecare: 'optical_eyecare',
  jewellery_luxury: 'jewellery_luxury',
  properties: 'properties',
  jobs_career: 'jobs_career',
  automobiles_transport: 'automobiles_transport',
  electronics_appliances: 'electronics_appliances',
  home_services: 'home_services',
  grocery_kirana: 'grocery_kirana',
  hardware_construction: 'hardware_construction',
  education_coaching: 'education_coaching',
  salon_beauty_fashion: 'salon_beauty_fashion',
  professional_digital: 'professional_digital',

  // Legacy keys mapped seamlessly so zero existing listings break
  hotels: 'hotels_dining',
  food: 'hotels_dining',
  health: 'hospitals_medical',
  property: 'properties',
  auto: 'automobiles_transport',
  transport: 'automobiles_transport',
  electronics: 'electronics_appliances',
  repair: 'home_services',
  industrial: 'hardware_construction',
  education: 'education_coaching',
  beauty: 'salon_beauty_fashion',
  gym: 'salon_beauty_fashion',
  shops: 'salon_beauty_fashion',
  wedding: 'professional_digital',
  more: 'professional_digital',
};

export function normalizeCategoryId(raw?: string): MainCategoryId {
  if (!raw) return 'salon_beauty_fashion';
  const key = raw.trim().toLowerCase();
  return LEGACY_TO_MAIN_CATEGORY[key] || 'professional_digital';
}

export const MAIN_CATEGORIES: MainCategoryDef[] = [
  {
    id: 'hotels_dining',
    en: 'Hotels, Stays & Dining',
    hi: 'होटल, स्टे और डाइनिंग',
    shortEn: 'Hotels & Dining',
    shortHi: 'होटल व डाइनिंग',
    taglineEn: 'Stays, family dining, cafes & banquets',
    taglineHi: 'होटल, रेस्टोरेंट, कैफे और बैंक्वेट हॉल',
    iconBg: 'bg-blue-900 text-white',
    softBg: 'bg-blue-50/80',
    borderAccent: 'border-blue-300 hover:border-blue-800',
    cardBorder: 'border-blue-900/75 hover:border-blue-900',
    image: '/categories/hotels_dining.jpg',
    textAccent: 'text-blue-900',
    subcategories: [
      { id: 'luxury_budget_hotels', en: 'Luxury & Budget Hotels', hi: 'लक्ज़री और बजट होटल', query: 'hotel' },
      { id: 'restaurants_dining', en: 'Restaurants & Family Dining', hi: 'रेस्टोरेंट व फैमिली डाइनिंग', query: 'restaurant' },
      { id: 'cafes_bakery', en: 'Cafes & Bakery', hi: 'कैफे और बेकरी', query: 'cafe' },
      { id: 'resorts_banquets', en: 'Resorts & Banquet Halls', hi: 'रिसॉर्ट और बैंक्वेट हॉल', query: 'banquet' },
      { id: 'sweets_fastfood', en: 'Sweets & Fast Food', hi: 'मिठाई व फास्ट फूड', query: 'sweets' },
      { id: 'catering_tiffin', en: 'Tiffin & Catering', hi: 'टिफिन और कैटरिंग', query: 'catering' },
    ],
  },
  {
    id: 'hospitals_medical',
    en: 'Hospitals, Clinics & Medical',
    hi: 'अस्पताल, क्लिनिक और मेडिकल',
    shortEn: 'Medical & Health',
    shortHi: 'अस्पताल व मेडिकल',
    taglineEn: 'Hospitals, doctors, labs & pharmacies',
    taglineHi: 'अस्पताल, डॉक्टर, लैब और मेडिकल स्टोर',
    iconBg: 'bg-rose-700 text-white',
    softBg: 'bg-rose-50/80',
    borderAccent: 'border-rose-300 hover:border-rose-700',
    cardBorder: 'border-rose-700/80 hover:border-rose-700',
    image: '/categories/hospitals_medical.jpg',
    textAccent: 'text-rose-800',
    subcategories: [
      { id: 'multispecialty_hospitals', en: 'Multi-Specialty Hospitals', hi: 'मल्टी-स्पेशलिटी अस्पताल', query: 'hospital' },
      { id: 'clinics_doctors', en: 'Clinics & Doctors', hi: 'क्लिनिक और डॉक्टर', query: 'clinic' },
      { id: 'dental_ortho', en: 'Dental & Ortho Care', hi: 'डेंटल व ऑर्थो केयर', query: 'dental' },
      { id: 'pathology_labs', en: 'Pathology Labs & Diagnostics', hi: 'पैथोलॉजी लैब व जांच', query: 'lab' },
      { id: 'pharmacy_medical', en: 'Pharmacy & Medical Stores', hi: 'फार्मेसी व मेडिकल स्टोर', query: 'medical' },
      { id: 'physio_wellness', en: 'Physiotherapy & Ayurveda', hi: 'फिजियोथेरेपी व आयुर्वेद', query: 'physio' },
    ],
  },
  {
    id: 'optical_eyecare',
    en: 'Optical & Eye Care',
    hi: 'ऑप्टिकल और आई केयर',
    shortEn: 'Optical & Eye Care',
    shortHi: 'ऑप्टिकल व आई केयर',
    taglineEn: 'Eyeglasses, eye clinics & lenses',
    taglineHi: 'चश्मे, आई क्लिनिक और कॉन्टैक्ट लेंस',
    iconBg: 'bg-cyan-700 text-white',
    softBg: 'bg-cyan-50/80',
    borderAccent: 'border-cyan-300 hover:border-cyan-700',
    cardBorder: 'border-cyan-700/80 hover:border-cyan-700',
    image: '/categories/optical_eyecare.jpg',
    textAccent: 'text-cyan-900',
    subcategories: [
      { id: 'eyeglasses_sunglasses', en: 'Eyeglasses & Sunglasses', hi: 'चश्मे और सनग्लासेस', query: 'eyeglasses' },
      { id: 'eye_clinics', en: 'Eye Clinics & Checkup', hi: 'आई क्लिनिक व जांच', query: 'eye' },
      { id: 'contact_lenses', en: 'Contact Lenses', hi: 'कॉन्टैक्ट लेंस', query: 'lens' },
      { id: 'computer_glasses', en: 'Blue-Light & Kids Frames', hi: 'कंप्यूटर व किड्स फ्रेम', query: 'frames' },
      { id: 'optical_repair', en: 'Optical Repair & Fitting', hi: 'ऑप्टिकल रिपेयर', query: 'optical' },
    ],
  },
  {
    id: 'jewellery_luxury',
    en: 'Jewellery & Luxury Showrooms',
    hi: 'ज्वेलरी और लग्जरी शोरूम',
    shortEn: 'Jewellery & Luxury',
    shortHi: 'ज्वेलरी व शोरूम',
    taglineEn: 'Gold, diamond, bridal & luxury retail',
    taglineHi: 'सोना, हीरा, ब्राइडल और लग्जरी शोरूम',
    iconBg: 'bg-amber-600 text-white',
    softBg: 'bg-amber-50/80',
    borderAccent: 'border-amber-300 hover:border-amber-600',
    cardBorder: 'border-amber-600/85 hover:border-amber-600',
    image: '/categories/jewellery_luxury.jpg',
    textAccent: 'text-amber-900',
    subcategories: [
      { id: 'gold_diamond', en: 'Gold & Diamond Jewellery', hi: 'गोल्ड व डायमंड ज्वेलरी', query: 'gold' },
      { id: 'silver_bridal', en: 'Silver & Bridal Collection', hi: 'सिल्वर व ब्राइडल कलेक्शन', query: 'bridal' },
      { id: 'luxury_watches', en: 'Luxury Watches & Gifts', hi: 'लक्ज़री घड़ियां व गिफ्ट्स', query: 'watches' },
      { id: 'designer_couture', en: 'Designer Sarees & Couture', hi: 'डिज़ाइनर साड़ी व कॉचर', query: 'saree' },
      { id: 'custom_jewellery', en: 'Hallmark & Custom Making', hi: 'हॉलमार्क व कस्टम ज्वेलरी', query: 'jewellery' },
    ],
  },
  {
    id: 'properties',
    en: 'Properties & Real Estate',
    hi: 'प्रॉपर्टी और रियल एस्टेट',
    shortEn: 'Real Estate',
    shortHi: 'प्रॉपर्टी',
    taglineEn: 'Plots, flats, homes, shops & rentals',
    taglineHi: 'प्लॉट, फ्लैट, मकान, दुकान और किराया',
    iconBg: 'bg-slate-800 text-white',
    softBg: 'bg-slate-100/80',
    borderAccent: 'border-slate-300 hover:border-slate-800',
    cardBorder: 'border-slate-800/75 hover:border-slate-800',
    image: '/categories/properties.jpg',
    textAccent: 'text-slate-900',
    directRoute: '/properties',
    subcategories: [
      { id: 'residential_plots', en: 'Residential Plots & Land', hi: 'आवासीय प्लॉट व ज़मीन', query: 'plot' },
      { id: 'flats_apartments', en: 'Flats & Apartments', hi: 'फ्लैट व अपार्टमेंट', query: 'flat' },
      { id: 'houses_villas', en: 'Houses & Duplex Villas', hi: 'मकान / डुप्लेक्स विला', query: 'house' },
      { id: 'commercial_spaces', en: 'Commercial Shops & Offices', hi: 'दुकान व ऑफिस स्पेस', query: 'commercial' },
      { id: 'rent_pg', en: 'Rent, Lease & PG Rooms', hi: 'किराया, लीज व PG रूम', query: 'rent' },
      { id: 'property_dealers', en: 'Property Dealers & Builders', hi: 'प्रॉपर्टी डीलर व बिल्डर', query: 'dealer' },
    ],
  },
  {
    id: 'jobs_career',
    en: 'Jobs & Career Opportunities',
    hi: 'नौकरी और करियर',
    shortEn: 'Jobs & Career',
    shortHi: 'नौकरी व करियर',
    taglineEn: 'Local hiring, office, tech & delivery',
    taglineHi: 'भिलाई-दुर्ग की लोकल नौकरियां व भर्ती',
    iconBg: 'bg-indigo-700 text-white',
    softBg: 'bg-indigo-50/80',
    borderAccent: 'border-indigo-300 hover:border-indigo-700',
    cardBorder: 'border-indigo-700/80 hover:border-indigo-700',
    image: '/categories/jobs_career.jpg',
    textAccent: 'text-indigo-900',
    directRoute: '/jobs',
    subcategories: [
      { id: 'sales_marketing', en: 'Sales & Marketing', hi: 'सेल्स व मार्केटिंग', query: 'sales' },
      { id: 'office_admin', en: 'Office, Admin & Accounts', hi: 'ऑफिस, एडमिन व अकाउंट्स', query: 'office' },
      { id: 'it_technical', en: 'IT & Technical Jobs', hi: 'IT और टेक्निकल', query: 'technical' },
      { id: 'driver_delivery', en: 'Driver & Delivery', hi: 'ड्राइवर व डिलीवरी', query: 'driver' },
      { id: 'teacher_faculty', en: 'Teacher & Coaching Faculty', hi: 'टीचर व फैकल्टी', query: 'teacher' },
      { id: 'parttime_intern', en: 'Part-Time & Internships', hi: 'पार्ट-टाइम व इंटर्नशिप', query: 'part-time' },
    ],
  },
  {
    id: 'automobiles_transport',
    en: 'Automobiles & Transport',
    hi: 'ऑटोमोबाइल और ट्रांसपोर्ट',
    shortEn: 'Auto & Transport',
    shortHi: 'ऑटो व ट्रांसपोर्ट',
    taglineEn: 'Cars, bikes, service, cabs & logistics',
    taglineHi: 'कार, बाइक, सर्विस, कैब और ट्रांसपोर्ट',
    iconBg: 'bg-zinc-800 text-white',
    softBg: 'bg-zinc-100/80',
    borderAccent: 'border-zinc-300 hover:border-zinc-800',
    cardBorder: 'border-zinc-800/75 hover:border-zinc-800',
    image: '/categories/automobiles_transport.jpg',
    textAccent: 'text-zinc-900',
    subcategories: [
      { id: 'cars_two_wheelers', en: 'Cars & Two-Wheelers', hi: 'कार और टू-व्हीलर', query: 'car' },
      { id: 'auto_repair', en: 'Auto Repair & Servicing', hi: 'ऑटो रिपेयर व सर्विसिंग', query: 'service' },
      { id: 'spare_tyres', en: 'Spare Parts, Tyres & Battery', hi: 'स्पेयर पार्ट्स, टायर व बैटरी', query: 'tyre' },
      { id: 'car_wash', en: 'Car Wash & Detailing', hi: 'कार वॉश व डिटेलिंग', query: 'wash' },
      { id: 'cab_taxi', en: 'Cab, Taxi & Travels', hi: 'कैब, टैक्सी व ट्रैवल', query: 'taxi' },
      { id: 'packers_logistics', en: 'Packers, Movers & Logistics', hi: 'पैकर्स, मूवर्स व लॉजिस्टिक्स', query: 'transport' },
    ],
  },
  {
    id: 'electronics_appliances',
    en: 'Electronics, Mobiles & Appliances',
    hi: 'इलेक्ट्रॉनिक्स, मोबाइल और अप्लायंसेज',
    shortEn: 'Electronics',
    shortHi: 'इलेक्ट्रॉनिक्स',
    taglineEn: 'Mobiles, laptops, CCTV & home appliances',
    taglineHi: 'मोबाइल, लैपटॉप, CCTV व घरेलू उपकरण',
    iconBg: 'bg-sky-800 text-white',
    softBg: 'bg-sky-50/80',
    borderAccent: 'border-sky-300 hover:border-sky-800',
    cardBorder: 'border-sky-800/80 hover:border-sky-800',
    image: '/categories/electronics_appliances.jpg',
    textAccent: 'text-sky-900',
    subcategories: [
      { id: 'mobiles_accessories', en: 'Mobile Phones & Accessories', hi: 'मोबाइल फोन व एक्सेसरीज़', query: 'mobile' },
      { id: 'laptops_computers', en: 'Laptops & Computers', hi: 'लैपटॉप और कंप्यूटर', query: 'laptop' },
      { id: 'tv_fridge_ac', en: 'TV, Fridge & AC Showrooms', hi: 'TV, फ्रिज व AC शोरूम', query: 'tv' },
      { id: 'cctv_security', en: 'CCTV & Security Systems', hi: 'CCTV व सिक्योरिटी सिस्टम', query: 'cctv' },
      { id: 'appliance_repair', en: 'Appliance Sales & Service', hi: 'अप्लायंसेज सेल्स व सर्विस', query: 'appliance' },
    ],
  },
  {
    id: 'home_services',
    en: 'Home Services & Repairs',
    hi: 'होम सर्विस और रिपेयर',
    shortEn: 'Home Services',
    shortHi: 'होम सर्विस',
    taglineEn: 'Electrician, plumber, AC, RO & interiors',
    taglineHi: 'इलेक्ट्रीशियन, प्लंबर, AC, RO और इंटीरियर',
    iconBg: 'bg-emerald-700 text-white',
    softBg: 'bg-emerald-50/80',
    borderAccent: 'border-emerald-300 hover:border-emerald-700',
    cardBorder: 'border-emerald-700/80 hover:border-emerald-700',
    image: '/categories/home_services.jpg',
    textAccent: 'text-emerald-900',
    directRoute: '/services',
    subcategories: [
      { id: 'electrician_plumber', en: 'Electrician & Plumber', hi: 'इलेक्ट्रीशियन व प्लंबर', query: 'electrician' },
      { id: 'ac_fridge_ro', en: 'AC, Fridge & RO Repair', hi: 'AC, फ्रिज व RO रिपेयर', query: 'ac' },
      { id: 'carpenter_painter', en: 'Carpenter & Painter', hi: 'कारपेंटर व पेंटर', query: 'carpenter' },
      { id: 'cleaning_pest', en: 'Cleaning & Pest Control', hi: 'क्लीनिंग व पेस्ट कंट्रोल', query: 'cleaning' },
      { id: 'interior_kitchen', en: 'Interior Design & Modular Kitchen', hi: 'इंटीरियर व मॉड्यूलर किचन', query: 'interior' },
    ],
  },
  {
    id: 'grocery_kirana',
    en: 'Grocery, Kirana & Daily Needs',
    hi: 'किराना और डेली नीड्स',
    shortEn: 'Grocery & Kirana',
    shortHi: 'किराना व राशन',
    taglineEn: 'Supermarkets, fruits, dairy & wholesale',
    taglineHi: 'सुपरमार्केट, सब्ज़ी, डेयरी और थोक राशन',
    iconBg: 'bg-lime-700 text-white',
    softBg: 'bg-lime-50/80',
    borderAccent: 'border-lime-300 hover:border-lime-700',
    cardBorder: 'border-lime-700/80 hover:border-lime-700',
    image: '/categories/grocery_kirana.jpg',
    textAccent: 'text-lime-900',
    subcategories: [
      { id: 'supermarkets_kirana', en: 'Supermarkets & Kirana Stores', hi: 'सुपरमार्केट व किराना स्टोर', query: 'kirana' },
      { id: 'fruits_vegetables', en: 'Fruits & Fresh Vegetables', hi: 'ताज़ा फल और सब्ज़ियां', query: 'fruits' },
      { id: 'dairy_bakery', en: 'Dairy, Milk & Bakery', hi: 'डेयरी, दूध और बेकरी', query: 'dairy' },
      { id: 'organic_dryfruits', en: 'Organic & Dry Fruits', hi: 'ऑर्गेनिक व ड्राई फ्रूट्स', query: 'organic' },
      { id: 'wholesale_grain', en: 'Ration & Wholesale Grain', hi: 'राशन व थोक अनाज', query: 'wholesale' },
    ],
  },
  {
    id: 'hardware_construction',
    en: 'Hardware, Sanitary & Construction',
    hi: 'हार्डवेयर, सैनिटरी और कंस्ट्रक्शन',
    shortEn: 'Hardware & Build',
    shortHi: 'हार्डवेयर व बिल्ड',
    taglineEn: 'Paints, sanitary, steel, tiles & welding',
    taglineHi: 'पेंट, सैनिटरी, स्टील, टाइल्स और फैब्रिकेशन',
    iconBg: 'bg-stone-700 text-white',
    softBg: 'bg-stone-100/80',
    borderAccent: 'border-stone-300 hover:border-stone-700',
    cardBorder: 'border-stone-700/80 hover:border-stone-700',
    image: '/categories/hardware_construction.jpg',
    textAccent: 'text-stone-900',
    subcategories: [
      { id: 'paints_sanitary', en: 'Paints & Sanitaryware', hi: 'पेंट्स और सैनिटरीवेयर', query: 'paint' },
      { id: 'cement_steel', en: 'Cement, Steel & Building Material', hi: 'सीमेंट, स्टील व बिल्डिंग मटेरियल', query: 'steel' },
      { id: 'tiles_marble', en: 'Tiles, Marble & Granite', hi: 'टाइल्स, मार्बल व ग्रेनाइट', query: 'tiles' },
      { id: 'electrical_plumbing', en: 'Electrical & Plumbing Supplies', hi: 'इलेक्ट्रिकल व प्लंबिंग सामान', query: 'hardware' },
      { id: 'fabrication_welding', en: 'Fabrication & Industrial', hi: 'फैब्रिकेशन व इंडस्ट्रियल', query: 'fabrication' },
    ],
  },
  {
    id: 'education_coaching',
    en: 'Education, Coaching & Training',
    hi: 'शिक्षा, कोचिंग और ट्रेनिंग',
    shortEn: 'Education',
    shortHi: 'शिक्षा व कोचिंग',
    taglineEn: 'Schools, IIT/NEET coaching & skill training',
    taglineHi: 'स्कूल, IIT/NEET कोचिंग और स्किल ट्रेनिंग',
    iconBg: 'bg-violet-800 text-white',
    softBg: 'bg-violet-50/80',
    borderAccent: 'border-violet-300 hover:border-violet-800',
    cardBorder: 'border-violet-800/80 hover:border-violet-800',
    image: '/categories/education_coaching.jpg',
    textAccent: 'text-violet-900',
    subcategories: [
      { id: 'schools_colleges', en: 'Schools & Colleges', hi: 'स्कूल और कॉलेज', query: 'school' },
      { id: 'competitive_coaching', en: 'IIT/NEET & Competitive Coaching', hi: 'IIT/NEET व कॉम्पिटिटिव कोचिंग', query: 'coaching' },
      { id: 'tuition_classes', en: 'Tuition & Home Tutors', hi: 'ट्यूशन व होम ट्यूटर', query: 'tuition' },
      { id: 'computer_english', en: 'Computer & Spoken English', hi: 'कंप्यूटर व स्पोकन इंग्लिश', query: 'computer' },
      { id: 'dance_music_sports', en: 'Dance, Music & Sports Academy', hi: 'डांस, म्यूज़िक व स्पोर्ट्स एकेडमी', query: 'academy' },
    ],
  },
  {
    id: 'salon_beauty_fashion',
    en: 'Salon, Beauty & Fashion',
    hi: 'सैलून, ब्यूटी और फैशन',
    shortEn: 'Beauty & Fashion',
    shortHi: 'ब्यूटी व फैशन',
    taglineEn: 'Salons, bridal, gyms, garments & boutiques',
    taglineHi: 'सैलून, ब्राइडल, जिम, कपड़े और बुटीक',
    iconBg: 'bg-fuchsia-700 text-white',
    softBg: 'bg-fuchsia-50/80',
    borderAccent: 'border-fuchsia-300 hover:border-fuchsia-700',
    cardBorder: 'border-fuchsia-700/80 hover:border-fuchsia-700',
    image: '/categories/salon_beauty_fashion.jpg',
    textAccent: 'text-fuchsia-900',
    subcategories: [
      { id: 'unisex_salon_spa', en: 'Unisex Salon & Spa', hi: 'यूनिसेक्स सैलून व स्पा', query: 'salon' },
      { id: 'bridal_mehendi', en: 'Bridal Makeup & Mehendi', hi: 'ब्राइडल मेकअप व मेहंदी', query: 'bridal' },
      { id: 'gym_fitness', en: 'Gym, Yoga & Fitness', hi: 'जिम, योगा और फिटनेस', query: 'gym' },
      { id: 'clothing_garments', en: 'Clothing & Family Garments', hi: 'कपड़े और गारमेंट्स', query: 'garments' },
      { id: 'footwear_boutiques', en: 'Footwear & Boutiques', hi: 'फुटवियर और बुटीक', query: 'boutique' },
    ],
  },
  {
    id: 'professional_digital',
    en: 'Professional, Legal & Digital Services',
    hi: 'प्रोफेशनल, लीगल और डिजिटल सर्विस',
    shortEn: 'Legal & Digital',
    shortHi: 'लीगल व डिजिटल',
    taglineEn: 'CA, lawyers, web, printing & events',
    taglineHi: 'CA, वकील, वेबसाइट, प्रिंटिंग और इवेंट्स',
    iconBg: 'bg-brand-navy text-white',
    softBg: 'bg-slate-100/80',
    borderAccent: 'border-slate-300 hover:border-brand-navy',
    cardBorder: 'border-brand-navy/85 hover:border-brand-navy',
    image: '/categories/professional_digital.jpg',
    textAccent: 'text-brand-navy',
    subcategories: [
      { id: 'ca_tax_accounting', en: 'CA, Tax & Accounting', hi: 'CA, टैक्स और अकाउंटिंग', query: 'tax' },
      { id: 'lawyers_legal', en: 'Lawyers & Legal Advisors', hi: 'वकील व लीगल सलाहकार', query: 'legal' },
      { id: 'digital_marketing', en: 'Digital Marketing & Websites', hi: 'डिजिटल मार्केटिंग व वेबसाइट', query: 'digital' },
      { id: 'printing_photography', en: 'Printing, Branding & Photography', hi: 'प्रिंटिंग, ब्रांडिंग व फोटोग्राफी', query: 'photography' },
      { id: 'event_wedding_planners', en: 'Event & Wedding Planners', hi: 'इवेंट व वेडिंग प्लानर', query: 'event' },
    ],
  },
];

export function getMainCategoryById(rawId?: string): MainCategoryDef {
  const canonical = normalizeCategoryId(rawId);
  return (
    MAIN_CATEGORIES.find((c) => c.id === canonical) || MAIN_CATEGORIES[0]
  );
}

export function getSubcategoriesForCategory(rawId?: string): SubCategoryItem[] {
  return getMainCategoryById(rawId).subcategories;
}

export function getCategoryLabel(rawId: string | undefined, language: 'en' | 'hi'): string {
  const cat = getMainCategoryById(rawId);
  return language === 'hi' ? cat.hi : cat.en;
}
