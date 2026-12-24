import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Car,
  Camera,
  Dumbbell,
  GraduationCap,
  Handshake,
  Home as HomeIcon,
  Hotel,
  MapPin,
  Search,
  Settings,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Stethoscope,
  Tag,
  Truck,
  Utensils,
  Wrench,
  Briefcase,
  ChevronRight,
} from 'lucide-react';
import Footer from '../components/Footer';
import { useLanguage } from '../context/LanguageContext';
import { useBusinesses } from '../context/BusinessContext';
import { isBusinessPubliclyLive } from '../utils/planFeatures';

interface SubItem {
  en: string;
  hi: string;
  query: string;
}

interface CategoryConfig {
  id: string;
  icon: React.ReactNode;
  color: string;
  accentBg: string;
  directRoute?: string;
  subcategories: SubItem[];
}

const BHILAI_AREAS: { en: string; hi: string }[] = [
  { en: 'Supela', hi: 'सुपेला' },
  { en: 'Nehru Nagar', hi: 'नेहरू नगर' },
  { en: 'Civic Centre', hi: 'सिविक सेंटर' },
  { en: 'Smriti Nagar', hi: 'स्मृति नगर' },
  { en: 'Sector 10', hi: 'सेक्टर 10' },
  { en: 'Power House', hi: 'पावर हाउस' },
  { en: 'Bhilai 3', hi: 'भिलाई 3' },
  { en: 'Risali', hi: 'रिसाली' },
  { en: 'Junwani', hi: 'जुनवानी' },
  { en: 'Kohka', hi: 'कोहका' },
  { en: 'Hudco', hi: 'हुडको' },
  { en: 'Sector 6', hi: 'सेक्टर 6' },
  { en: 'Durg', hi: 'दुर्ग' },
  { en: 'Rajnandgaon', hi: 'राजनांदगांव' },
];

const CATEGORY_CONFIGS: CategoryConfig[] = [
  {
    id: 'property',
    icon: <HomeIcon className="h-5 w-5" />,
    color: 'bg-indigo-900',
    accentBg: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    directRoute: '/properties',
    subcategories: [
      { en: 'Flats & Apartments', hi: 'फ्लैट व अपार्टमेंट', query: 'flat' },
      { en: 'Plots & Land', hi: 'प्लॉट व ज़मीन', query: 'plot' },
      { en: 'Independent House', hi: 'मकान / डुप्लेक्स', query: 'house' },
      { en: 'Shops & Commercial', hi: 'दुकान व कमर्शियल', query: 'shop' },
      { en: 'Rent / Lease', hi: 'किराया / लीज', query: 'rent' },
      { en: 'Property Dealer', hi: 'प्रॉपर्टी डीलर', query: 'dealer' },
    ],
  },
  {
    id: 'food',
    icon: <Utensils className="h-5 w-5" />,
    color: 'bg-orange-600',
    accentBg: 'bg-orange-50 text-orange-800 border-orange-200',
    subcategories: [
      { en: 'Restaurants', hi: 'रेस्टोरेंट', query: 'restaurant' },
      { en: 'Cafes & Bakeries', hi: 'कैफे व बेकरी', query: 'cafe' },
      { en: 'Sweets & Namkeen', hi: 'मिठाई व नमकीन', query: 'sweets' },
      { en: 'Tiffin & Catering', hi: 'टिफिन व कैटरिंग', query: 'catering' },
      { en: 'Fast Food', hi: 'फास्ट फूड', query: 'fast food' },
      { en: 'Dairy & Juice', hi: 'डेयरी व जूस', query: 'dairy' },
    ],
  },
  {
    id: 'education',
    icon: <GraduationCap className="h-5 w-5" />,
    color: 'bg-indigo-600',
    accentBg: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    subcategories: [
      { en: 'Coaching Classes', hi: 'कोचिंग क्लास', query: 'coaching' },
      { en: 'Schools & Colleges', hi: 'स्कूल व कॉलेज', query: 'school' },
      { en: 'Computer & IT', hi: 'कंप्यूटर व IT', query: 'computer' },
      { en: 'Spoken English', hi: 'स्पोकन इंग्लिश', query: 'english' },
      { en: 'Music & Dance', hi: 'म्यूज़िक व डांस', query: 'dance' },
      { en: 'Tuition / Home Tutor', hi: 'ट्यूशन', query: 'tuition' },
    ],
  },
  {
    id: 'health',
    icon: <Stethoscope className="h-5 w-5" />,
    color: 'bg-rose-600',
    accentBg: 'bg-rose-50 text-rose-800 border-rose-200',
    subcategories: [
      { en: 'Hospitals & Clinics', hi: 'अस्पताल व क्लिनिक', query: 'clinic' },
      { en: 'Medical Stores', hi: 'मेडिकल स्टोर', query: 'medical' },
      { en: 'Dental Care', hi: 'डेंटल केयर', query: 'dental' },
      { en: 'Pathology Labs', hi: 'पैथोलॉजी लैब', query: 'lab' },
      { en: 'Eye Clinic & Opticals', hi: 'आँखों का क्लिनिक', query: 'eye' },
      { en: 'Physiotherapy', hi: 'फिजियोथेरेपी', query: 'physio' },
    ],
  },
  {
    id: 'shops',
    icon: <ShoppingBag className="h-5 w-5" />,
    color: 'bg-pink-600',
    accentBg: 'bg-pink-50 text-pink-800 border-pink-200',
    subcategories: [
      { en: 'Grocery & Kirana', hi: 'किराना व सुपरमार्केट', query: 'grocery' },
      { en: 'Clothing & Fashion', hi: 'कपड़े व फैशन', query: 'clothing' },
      { en: 'Jewellery', hi: 'ज्वेलरी', query: 'jewellery' },
      { en: 'Footwear', hi: 'जूते-चप्पल', query: 'footwear' },
      { en: 'Hardware & Paints', hi: 'हार्डवेयर व पेंट', query: 'hardware' },
      { en: 'Furniture', hi: 'फर्नीचर', query: 'furniture' },
    ],
  },
  {
    id: 'repair',
    icon: <Wrench className="h-5 w-5" />,
    color: 'bg-emerald-600',
    accentBg: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    directRoute: '/services',
    subcategories: [
      { en: 'Electrician', hi: 'इलेक्ट्रीशियन', query: 'electrician' },
      { en: 'Plumber', hi: 'प्लंबर', query: 'plumber' },
      { en: 'AC & Fridge Repair', hi: 'AC व फ्रिज रिपेयर', query: 'ac' },
      { en: 'RO Water Purifier', hi: 'RO रिपेयर', query: 'ro' },
      { en: 'Carpenter & Painting', hi: 'कारपेंटर व पेंटर', query: 'carpenter' },
      { en: 'Home Cleaning', hi: 'होम क्लीनिंग', query: 'cleaning' },
    ],
  },
  {
    id: 'electronics',
    icon: <Smartphone className="h-5 w-5" />,
    color: 'bg-blue-700',
    accentBg: 'bg-blue-50 text-blue-800 border-blue-200',
    subcategories: [
      { en: 'Mobile Phones & Repair', hi: 'मोबाइल व रिपेयर', query: 'mobile' },
      { en: 'Laptop & Computers', hi: 'लैपटॉप व कंप्यूटर', query: 'laptop' },
      { en: 'CCTV & Security', hi: 'CCTV व सिक्योरिटी', query: 'cctv' },
      { en: 'TV & Appliances', hi: 'टीवी व अप्लायंसेस', query: 'appliance' },
      { en: 'Accessories', hi: 'एक्सेसरीज', query: 'accessories' },
    ],
  },
  {
    id: 'auto',
    icon: <Car className="h-5 w-5" />,
    color: 'bg-slate-800',
    accentBg: 'bg-slate-100 text-slate-800 border-slate-200',
    subcategories: [
      { en: 'Car Service & Wash', hi: 'कार सर्विस व वॉश', query: 'car' },
      { en: 'Bike Repair & Spare', hi: 'बाइक रिपेयर', query: 'bike' },
      { en: 'Tyres & Battery', hi: 'टायर व बैटरी', query: 'tyre' },
      { en: 'Used Cars / Bikes', hi: 'सेकेंड हैंड वाहन', query: 'used' },
      { en: 'Driving School', hi: 'ड्राइविंग स्कूल', query: 'driving' },
    ],
  },
  {
    id: 'hotels',
    icon: <Hotel className="h-5 w-5" />,
    color: 'bg-blue-800',
    accentBg: 'bg-blue-50 text-blue-900 border-blue-200',
    subcategories: [
      { en: 'Hotels & Lodges', hi: 'होटल व लॉज', query: 'hotel' },
      { en: 'Banquet Halls', hi: 'मैरिज / बैंक्वेट हॉल', query: 'banquet' },
      { en: 'PG & Hostels', hi: 'PG व हॉस्टल', query: 'hostel' },
      { en: 'Guest House', hi: 'गेस्ट हाउस', query: 'guest' },
    ],
  },
  {
    id: 'industrial',
    icon: <Settings className="h-5 w-5" />,
    color: 'bg-slate-700',
    accentBg: 'bg-slate-100 text-slate-800 border-slate-200',
    subcategories: [
      { en: 'Fabrication & Welding', hi: 'फैब्रिकेशन व वेल्डिंग', query: 'fabrication' },
      { en: 'Machinery & Tools', hi: 'मशीनरी व टूल्स', query: 'machinery' },
      { en: 'Building Material', hi: 'बिल्डिंग मटेरियल', query: 'material' },
      { en: 'Steel & Iron Suppliers', hi: 'स्टील व आयरन', query: 'steel' },
    ],
  },
  {
    id: 'transport',
    icon: <Truck className="h-5 w-5" />,
    color: 'bg-amber-600',
    accentBg: 'bg-amber-50 text-amber-800 border-amber-200',
    subcategories: [
      { en: 'Packers & Movers', hi: 'पैकर्स व मूवर्स', query: 'packers' },
      { en: 'Taxi & Cab Service', hi: 'टैक्सी व कैब', query: 'taxi' },
      { en: 'Goods Transport', hi: 'माल ढुलाई / ट्रांसपोर्ट', query: 'transport' },
      { en: 'Courier Service', hi: 'कूरियर सर्विस', query: 'courier' },
    ],
  },
  {
    id: 'wedding',
    icon: <Camera className="h-5 w-5" />,
    color: 'bg-fuchsia-600',
    accentBg: 'bg-fuchsia-50 text-fuchsia-800 border-fuchsia-200',
    subcategories: [
      { en: 'Photography & Video', hi: 'फोटोग्राफी व वीडियो', query: 'photo' },
      { en: 'Event Decorators', hi: 'इवेंट व डेकोरेशन', query: 'decoration' },
      { en: 'DJ & Sound', hi: 'DJ व साउंड', query: 'dj' },
      { en: 'Mehendi & Bridal', hi: 'मेहंदी व ब्राइडल', query: 'bridal' },
      { en: 'Invitation Cards', hi: 'शादी कार्ड', query: 'card' },
    ],
  },
  {
    id: 'gym',
    icon: <Dumbbell className="h-5 w-5" />,
    color: 'bg-emerald-700',
    accentBg: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    subcategories: [
      { en: 'Gyms & Fitness', hi: 'जिम व फिटनेस', query: 'gym' },
      { en: 'Yoga & Zumba', hi: 'योगा व ज़ुम्बा', query: 'yoga' },
      { en: 'Supplements', hi: 'सप्लीमेंट्स', query: 'supplement' },
      { en: 'Sports Academy', hi: 'स्पोर्ट्स एकेडमी', query: 'sports' },
    ],
  },
  {
    id: 'beauty',
    icon: <Sparkles className="h-5 w-5" />,
    color: 'bg-purple-600',
    accentBg: 'bg-purple-50 text-purple-800 border-purple-200',
    subcategories: [
      { en: 'Men Salon & Grooming', hi: 'मेन्स सैलून', query: 'salon' },
      { en: 'Beauty Parlour', hi: 'ब्यूटी पार्लर', query: 'parlour' },
      { en: 'Makeup Artist', hi: 'मेकअप आर्टिस्ट', query: 'makeup' },
      { en: 'Spa & Wellness', hi: 'स्पा व वेलनेस', query: 'spa' },
    ],
  },
];

const QUICK_HUBS = [
  {
    to: '/offers',
    labelEn: 'Local Offers',
    labelHi: 'लोकल ऑफर्स',
    icon: <Tag className="h-4 w-4" />,
    color: 'bg-emerald-600 text-white',
  },
  {
    to: '/services',
    labelEn: 'Services',
    labelHi: 'सर्विसेज',
    icon: <Wrench className="h-4 w-4" />,
    color: 'bg-teal-600 text-white',
  },
  {
    to: '/properties',
    labelEn: 'Real Estate',
    labelHi: 'रियल एस्टेट',
    icon: <Building2 className="h-4 w-4" />,
    color: 'bg-slate-700 text-white',
  },
  {
    to: '/jobs',
    labelEn: 'Local Jobs',
    labelHi: 'लोकल जॉब्स',
    icon: <Briefcase className="h-4 w-4" />,
    color: 'bg-indigo-600 text-white',
  },
  {
    to: '/opportunities',
    labelEn: 'Business Opportunity',
    labelHi: 'व्यापार अवसर',
    icon: <Handshake className="h-4 w-4" />,
    color: 'bg-amber-500 text-brand-navy',
  },
];

const Categories: React.FC = () => {
  const { t, language } = useLanguage();
  const isHi = language === 'hi';
  const { businesses } = useBusinesses();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialCat = searchParams.get('cat') || CATEGORY_CONFIGS[0].id;
  const [selectedId, setSelectedId] = useState<string>(
    CATEGORY_CONFIGS.some((c) => c.id === initialCat) ? initialCat : CATEGORY_CONFIGS[0].id
  );
  const [filterText, setFilterText] = useState('');

  const liveCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const b of businesses) {
      if (!isBusinessPubliclyLive(b)) continue;
      map[b.category] = (map[b.category] || 0) + 1;
    }
    return map;
  }, [businesses]);

  const activeCategory =
    CATEGORY_CONFIGS.find((c) => c.id === selectedId) || CATEGORY_CONFIGS[0];

  const activeLabel =
    t.categories[activeCategory.id as keyof typeof t.categories] || activeCategory.id;

  const filteredAreas = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return BHILAI_AREAS;
    return BHILAI_AREAS.filter(
      (a) => a.en.toLowerCase().includes(q) || a.hi.toLowerCase().includes(q)
    );
  }, [filterText]);

  const filteredSubs = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return activeCategory.subcategories;
    return activeCategory.subcategories.filter(
      (s) => s.en.toLowerCase().includes(q) || s.hi.toLowerCase().includes(q)
    );
  }, [filterText, activeCategory]);

  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      {/* Top Bar */}
      <div className="bg-brand-navy text-white border-b-2 border-amber-400/70">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label={isHi ? 'वापस' : 'Back'}
              className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center flex-shrink-0 transition-colors"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-xl font-black tracking-tight truncate">
                {isHi ? 'सभी कैटेगरी व भिलाई क्षेत्र' : 'All Categories & Bhilai Areas'}
              </h1>
              <p className="text-[10px] sm:text-xs text-emerald-300 font-semibold truncate">
                {isHi
                  ? 'बाएँ से कैटेगरी चुनें, दाएँ से सब-कैटेगरी या क्षेत्र देखें'
                  : 'Pick a category on the left to explore sub-categories & local areas'}
              </p>
            </div>
          </div>

          <Link
            to="/directory"
            className="hidden sm:inline-flex items-center gap-1.5 bg-amber-400 hover:bg-amber-300 text-brand-navy px-3.5 py-2 rounded-xl text-[11px] font-black uppercase tracking-wider flex-shrink-0 transition-colors"
          >
            {isHi ? 'पूरी डायरेक्टरी' : 'Full Directory'}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Quick Hubs Row */}
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pb-3 flex items-center gap-2 overflow-x-auto no-scrollbar">
          {QUICK_HUBS.map((hub) => (
            <Link
              key={hub.to}
              to={hub.to}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] font-bold text-white whitespace-nowrap flex-shrink-0 transition-colors"
            >
              <span className={`w-5 h-5 rounded-full flex items-center justify-center ${hub.color}`}>
                {hub.icon}
              </span>
              {isHi ? hub.labelHi : hub.labelEn}
            </Link>
          ))}
        </div>
      </div>

      {/* Split-Screen Main Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-0 sm:px-6 lg:px-8 sm:py-5">
        <div className="grid grid-cols-[112px_1fr] sm:grid-cols-[240px_1fr] bg-white sm:rounded-3xl sm:border sm:border-slate-200 sm:shadow-sm overflow-hidden min-h-[calc(100vh-220px)]">
          {/* LEFT: Main Categories List */}
          <aside
            aria-label={isHi ? 'मुख्य कैटेगरी' : 'Main categories'}
            className="bg-slate-50 border-r border-slate-200 overflow-y-auto max-h-[calc(100vh-180px)] divide-y divide-slate-100"
          >
            {CATEGORY_CONFIGS.map((cat) => {
              const isSelected = cat.id === activeCategory.id;
              const label =
                t.categories[cat.id as keyof typeof t.categories] || cat.id;
              const count = liveCounts[cat.id] || 0;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(cat.id);
                    setFilterText('');
                  }}
                  className={`relative w-full flex flex-col sm:flex-row items-center sm:items-center gap-1.5 sm:gap-3 px-2 py-3 sm:px-4 sm:py-3.5 text-center sm:text-left transition-all ${
                    isSelected
                      ? 'bg-white text-brand-navy font-black'
                      : 'text-slate-600 hover:bg-white/70 font-bold'
                  }`}
                >
                  {isSelected && (
                    <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-gradient-to-b from-emerald-500 to-amber-400" />
                  )}
                  <span
                    className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 text-white shadow-sm transition-transform ${cat.color} ${
                      isSelected ? 'scale-105 ring-2 ring-emerald-400/50' : 'opacity-85'
                    }`}
                  >
                    {cat.icon}
                  </span>
                  <div className="min-w-0 flex-1">
                    <span className="block text-[10px] sm:text-xs leading-tight line-clamp-2">
                      {label}
                    </span>
                    {count > 0 && (
                      <span className="hidden sm:inline-block text-[10px] font-bold text-emerald-600 mt-0.5">
                        {count} {isHi ? 'लिस्टिंग' : 'listings'}
                      </span>
                    )}
                  </div>
                  <ChevronRight
                    className={`hidden sm:block h-4 w-4 flex-shrink-0 ${
                      isSelected ? 'text-emerald-600' : 'text-slate-300'
                    }`}
                  />
                </button>
              );
            })}
          </aside>

          {/* RIGHT: Sub-Categories & Bhilai Areas */}
          <section className="p-3 sm:p-6 overflow-y-auto max-h-[calc(100vh-180px)] space-y-5">
            {/* Active Category Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div
                  className={`w-11 h-11 rounded-2xl ${activeCategory.color} text-white flex items-center justify-center shadow-md flex-shrink-0`}
                >
                  {activeCategory.icon}
                </div>
                <div>
                  <h2 className="text-base sm:text-xl font-black text-brand-navy leading-tight">
                    {activeLabel}
                  </h2>
                  <p className="text-[11px] font-bold text-slate-500 mt-0.5">
                    {liveCounts[activeCategory.id] || 0}{' '}
                    {isHi ? 'वेरिफाइड प्रोफाइल लाइव' : 'live listings in Bhilai-Durg'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {activeCategory.directRoute && (
                  <Link
                    to={activeCategory.directRoute}
                    className="inline-flex items-center gap-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 px-3 py-2 rounded-xl text-[11px] font-black transition-colors"
                  >
                    {isHi ? 'स्पेशल हब देखें' : 'Open Hub'}
                  </Link>
                )}
                <Link
                  to={`/category/${activeCategory.id}`}
                  className="inline-flex items-center gap-1.5 bg-brand-green hover:bg-emerald-700 text-white px-3.5 py-2 rounded-xl text-[11px] font-black shadow-sm transition-colors"
                >
                  {isHi ? `सभी ${activeLabel} देखें` : `See All ${activeLabel}`}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            {/* Filter Input */}
            <div className="relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder={
                  isHi
                    ? 'सब-कैटेगरी या भिलाई क्षेत्र खोजें...'
                    : 'Filter sub-categories or Bhilai areas...'
                }
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-semibold text-brand-navy placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500"
              />
            </div>

            {/* Sub-Categories */}
            <div>
              <h3 className="text-[11px] font-black uppercase tracking-wider text-slate-500 mb-2.5">
                {isHi ? 'सब-कैटेगरी' : 'Sub-Categories'}
              </h3>
              {filteredSubs.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {filteredSubs.map((sub) => (
                    <Link
                      key={sub.query}
                      to={`/directory?category=${activeCategory.id}&search=${encodeURIComponent(
                        sub.query
                      )}`}
                      className={`group flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-xs font-bold transition-all hover:shadow-sm ${activeCategory.accentBg}`}
                    >
                      <span className="truncate">{isHi ? sub.hi : sub.en}</span>
                      <ArrowRight className="h-3.5 w-3.5 opacity-60 group-hover:translate-x-0.5 transition-transform flex-shrink-0" />
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400 font-semibold">
                  {isHi ? 'कोई सब-कैटेगरी नहीं मिली।' : 'No matching sub-categories.'}
                </p>
              )}
            </div>

            {/* Bhilai-Durg-Rajnandgaon Areas */}
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="text-[11px] font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                  {isHi
                    ? 'भिलाई • दुर्ग • राजनांदगांव क्षेत्र'
                    : 'Bhilai • Durg • Rajnandgaon Areas'}
                </h3>
                <span className="text-[10px] font-bold text-slate-400">
                  {isHi ? 'एरिया के अनुसार देखें' : 'Tap to filter'}
                </span>
              </div>
              {filteredAreas.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                  {filteredAreas.map((area) => (
                    <Link
                      key={area.en}
                      to={`/directory?category=${activeCategory.id}&area=${encodeURIComponent(
                        area.en
                      )}`}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-400 text-[11px] sm:text-xs font-bold text-brand-navy transition-colors"
                    >
                      <MapPin className="h-3 w-3 text-emerald-600 flex-shrink-0" />
                      <span className="truncate">{isHi ? area.hi : area.en}</span>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400 font-semibold">
                  {isHi ? 'कोई क्षेत्र नहीं मिला।' : 'No matching areas.'}
                </p>
              )}
            </div>

            {/* VIP CTA Strip */}
            <div className="rounded-2xl bg-gradient-to-r from-brand-navy via-emerald-900 to-emerald-700 border border-amber-400/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs sm:text-sm font-black text-white">
                  {isHi
                    ? `क्या आपका ${activeLabel} बिज़नेस भिलाई में है?`
                    : `Own a ${activeLabel} business in Bhilai?`}
                </p>
                <p className="text-[11px] text-emerald-200 font-semibold mt-0.5">
                  {isHi
                    ? 'अपनी दुकान जोड़ें और सीधा कॉल व WhatsApp लीड पाएं।'
                    : 'Register free & start receiving direct calls and WhatsApp leads.'}
                </p>
              </div>
              <Link
                to="/register"
                className="inline-flex items-center justify-center gap-1.5 bg-amber-400 hover:bg-amber-300 text-brand-navy px-4 py-2 rounded-xl text-[11px] font-black uppercase tracking-wider whitespace-nowrap flex-shrink-0 transition-colors"
              >
                {isHi ? '+ बिजनेस जोड़ें' : '+ Post Business'}
              </Link>
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Categories;
