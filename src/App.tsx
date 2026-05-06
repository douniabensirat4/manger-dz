import { useEffect, useMemo, useState, useCallback } from "react";
import * as L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  Circle,
  CircleMarker,
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";
import type { LatLngTuple } from "leaflet";
import { cn } from "./utils/cn";

type Category = "burger" | "pizza" | "healthy" | "coffee" | "traditional" | "seafood";
type PriceRange = "$" | "$$" | "$$$";
type AppView = "map" | "detail" | "list" | "favorites";
type Lang = "fr" | "en" | "ar";

type Restaurant = {
  id: string;
  name: string;
  category: Category;
  price: PriceRange;
  rating: number;
  reviewCount: number;
  hours: string;
  position: LatLngTuple;
  neighborhood: string;
  description: string;
  photos: string[];
  menu: { name: string; price: string }[];
};

const ORAN_CENTER: LatLngTuple = [35.6977, -0.6337];
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:4000";
const DEMO_USER_ID = "guest";

const categoryMeta: Record<
  Category,
  { label: Record<Lang, string>; color: string; emoji: string }
> = {
  burger:      { label: { fr: "Burger", en: "Burger", ar: "برغر" }, color: "#d65f2d", emoji: "🍔" },
  pizza:       { label: { fr: "Pizza", en: "Pizza", ar: "بيتزا" }, color: "#ef5b3b", emoji: "🍕" },
  healthy:     { label: { fr: "Healthy", en: "Healthy", ar: "صحي" }, color: "#2f8f58", emoji: "🥗" },
  coffee:      { label: { fr: "Café", en: "Coffee", ar: "قهوة" }, color: "#8a5a35", emoji: "☕" },
  traditional: { label: { fr: "Traditionnel", en: "Traditional", ar: "تقليدي" }, color: "#295f4e", emoji: "🍲" },
  seafood:     { label: { fr: "Fruits de mer", en: "Seafood", ar: "مأكولات بحرية" }, color: "#2f6f9f", emoji: "🦐" },
};

const translations = {
  fr: {
    search: "Rechercher...",
    surprise: "Surprise moi!",
    all: "Tous",
    price: "Prix",
    stars: "Étoiles",
    radius: "Rayon",
    any: "Tous",
    resultsFound: "restaurants trouvés",
    nearbyRestaurants: "restaurants à proximité",
    viewDetails: "Voir détails",
    favorites: "Favoris",
    listView: "Liste",
    signIn: "Connexion",
    signInOptional: "Connexion optionnelle",
    welcome: "Bienvenue sur Manger.dz",
    authSubtitle: "Connectez-vous pour sauvegarder vos favoris et noter les restaurants.",
    email: "Email",
    password: "Mot de passe",
    continueGoogle: "Continuer avec Google",
    createAccount: "Créer un compte",
    noAccount: "Pas encore de compte?",
    or: "OU",
    accountSoon: "Fonction compte bientôt disponible!",
    googleSoon: "Connexion Google bientôt disponible!",
    signupSoon: "Inscription bientôt disponible!",
    linkCopied: "Lien du restaurant copié.",
    copyPrompt: "Copiez ce lien du restaurant:",
    back: "Retour",
    getDirections: "Itinéraire",
    call: "Appeler",
    openingHours: "Horaires d'ouverture",
    showHours: "Voir les horaires",
    hideHours: "Masquer",
    mondayFriday: "Lundi - Vendredi",
    saturday: "Samedi",
    sunday: "Dimanche",
    closed: "Fermé",
    menu: "Menu",
    ratePlace: "Noter ce restaurant",
    noRestaurants: "Aucun restaurant trouvé.",
    noFavorites: "Aucun favori pour le moment. Appuyez sur le coeur d'un restaurant pour le sauvegarder ici.",
    myFavorites: "Mes favoris",
    openMap: "Retour à la carte",
  },
  en: {
    search: "Search...",
    surprise: "Surprise me!",
    all: "All",
    price: "Price",
    stars: "Stars",
    radius: "Radius",
    any: "Any",
    resultsFound: "restaurants found",
    nearbyRestaurants: "nearby restaurants",
    viewDetails: "View Details",
    favorites: "Favorites",
    listView: "List",
    signIn: "Sign in",
    signInOptional: "Sign in optional",
    welcome: "Welcome to Manger.dz",
    authSubtitle: "Sign in to save favorites and rate restaurants.",
    email: "Email",
    password: "Password",
    continueGoogle: "Continue with Google",
    createAccount: "Create one",
    noAccount: "Don't have an account?",
    or: "OR",
    accountSoon: "Account feature coming soon!",
    googleSoon: "Google sign-in coming soon!",
    signupSoon: "Sign up coming soon!",
    linkCopied: "Restaurant link copied.",
    copyPrompt: "Copy this restaurant link:",
    back: "Back",
    getDirections: "Get directions",
    call: "Call",
    openingHours: "Opening hours",
    showHours: "Show hours",
    hideHours: "Hide",
    mondayFriday: "Monday - Friday",
    saturday: "Saturday",
    sunday: "Sunday",
    closed: "Closed",
    menu: "Menu",
    ratePlace: "Rate this place",
    noRestaurants: "No restaurants found.",
    noFavorites: "No favorites yet. Tap the heart on a restaurant to save it here.",
    myFavorites: "My Favorites",
    openMap: "Back to map",
  },
  ar: {
    search: "ابحث...",
    surprise: "فاجئني!",
    all: "الكل",
    price: "السعر",
    stars: "النجوم",
    radius: "المسافة",
    any: "الكل",
    resultsFound: "مطاعم موجودة",
    nearbyRestaurants: "مطاعم قريبة",
    viewDetails: "عرض التفاصيل",
    favorites: "المفضلة",
    listView: "القائمة",
    signIn: "تسجيل الدخول",
    signInOptional: "تسجيل الدخول اختياري",
    welcome: "مرحبا بك في Manger.dz",
    authSubtitle: "سجل الدخول لحفظ المفضلة وتقييم المطاعم.",
    email: "البريد الإلكتروني",
    password: "كلمة المرور",
    continueGoogle: "المتابعة عبر Google",
    createAccount: "أنشئ حسابا",
    noAccount: "ليس لديك حساب؟",
    or: "أو",
    accountSoon: "ميزة الحساب قريبا!",
    googleSoon: "تسجيل Google قريبا!",
    signupSoon: "التسجيل قريبا!",
    linkCopied: "تم نسخ رابط المطعم.",
    copyPrompt: "انسخ رابط المطعم:",
    back: "رجوع",
    getDirections: "الاتجاهات",
    call: "اتصال",
    openingHours: "ساعات العمل",
    showHours: "عرض الساعات",
    hideHours: "إخفاء",
    mondayFriday: "الإثنين - الجمعة",
    saturday: "السبت",
    sunday: "الأحد",
    closed: "مغلق",
    menu: "القائمة",
    ratePlace: "قيم هذا المطعم",
    noRestaurants: "لا توجد مطاعم.",
    noFavorites: "لا توجد مفضلة بعد. اضغط على القلب لحفظ مطعم هنا.",
    myFavorites: "مفضلتي",
    openMap: "العودة للخريطة",
  },
} as const;

type TranslationKey = keyof typeof translations.fr;

function tr(lang: Lang, key: TranslationKey) {
  return translations[lang][key];
}

function categoryLabel(category: Category, lang: Lang) {
  return categoryMeta[category].label[lang];
}

async function loadRestaurantsFromBackend() {
  const response = await fetch(`${API_BASE_URL}/restaurants?radius=50`);
  if (!response.ok) throw new Error("Could not load restaurants from backend");
  const payload = await response.json();
  return Array.isArray(payload.restaurants) ? (payload.restaurants as Restaurant[]) : [];
}

async function loadFavoritesFromBackend() {
  const response = await fetch(`${API_BASE_URL}/favorites/${DEMO_USER_ID}`);
  if (!response.ok) throw new Error("Could not load favorites from backend");
  const payload = await response.json();
  return Array.isArray(payload.favorites)
    ? new Set<string>((payload.favorites as Restaurant[]).map((restaurant) => restaurant.id))
    : new Set<string>();
}

async function syncFavoriteWithBackend(restaurantId: string, shouldSave: boolean) {
  if (shouldSave) {
    await fetch(`${API_BASE_URL}/favorites`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: DEMO_USER_ID, restaurantId }),
    });
    return;
  }

  await fetch(`${API_BASE_URL}/favorites/${DEMO_USER_ID}/${restaurantId}`, {
    method: "DELETE",
  });
}

async function syncRatingWithBackend(restaurantId: string, rating: number) {
  await fetch(`${API_BASE_URL}/ratings`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId: DEMO_USER_ID, restaurantId, rating }),
  });
}

const restaurants: Restaurant[] = [
  {
    id: "burger-district",
    name: "Burger District",
    category: "burger",
    price: "$$",
    rating: 4.6,
    reviewCount: 128,
    hours: "11:30 – 00:00",
    position: [35.7041, -0.6466],
    neighborhood: "Miramar",
    description: "Fast smash burgers, crisp fries, and late-night service near the center.",
    photos: [
      "https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1541592106381-b31e9677c0e5?auto=format&fit=crop&w=900&q=80",
    ],
    menu: [
      { name: "Classic smash burger", price: "850 DA" },
      { name: "Harissa chicken burger", price: "780 DA" },
      { name: "Loaded fries", price: "420 DA" },
    ],
  },
  {
    id: "san-marco-pizza",
    name: "Napoli Express",
    category: "pizza",
    price: "$$",
    rating: 3.9,
    reviewCount: 89,
    hours: "11:30 – 00:00",
    position: [35.6996, -0.6312],
    neighborhood: "City Center",
    description: "Thin crust pizza, short menu, and quick takeaway for busy evenings.",
    photos: [
      "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1594007654729-407eedc4be65?auto=format&fit=crop&w=900&q=80",
    ],
    menu: [
      { name: "Margherita", price: "700 DA" },
      { name: "Tuna and olives", price: "920 DA" },
      { name: "Spicy merguez", price: "980 DA" },
    ],
  },
  {
    id: "green-bowl-akid",
    name: "Green Bowl Akid",
    category: "healthy",
    price: "$$$",
    rating: 4.8,
    reviewCount: 64,
    hours: "08:00 – 22:00",
    position: [35.7089, -0.5908],
    neighborhood: "Akid Lotfi",
    description: "Fresh bowls, grilled proteins, juices, and lighter lunch options.",
    photos: [
      "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=900&q=80",
    ],
    menu: [
      { name: "Chicken quinoa bowl", price: "1,050 DA" },
      { name: "Mediterranean salad", price: "850 DA" },
      { name: "Date and almond smoothie", price: "520 DA" },
    ],
  },
  {
    id: "port-view-coffee",
    name: "Port View Coffee",
    category: "coffee",
    price: "$",
    rating: 4.2,
    reviewCount: 142,
    hours: "07:00 – 23:00",
    position: [35.7066, -0.6428],
    neighborhood: "Front de Mer",
    description: "Calm espresso bar with simple pastries and a compact seaside menu.",
    photos: [
      "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=900&q=80",
    ],
    menu: [
      { name: "Espresso", price: "180 DA" },
      { name: "Cappuccino", price: "320 DA" },
      { name: "Almond croissant", price: "360 DA" },
    ],
  },
  {
    id: "dar-el-bahia",
    name: "Dar El Bahia",
    category: "traditional",
    price: "$$$",
    rating: 4.9,
    reviewCount: 211,
    hours: "12:00 – 23:30",
    position: [35.6939, -0.6254],
    neighborhood: "Sidi El Houari",
    description: "Orani classics, slow-cooked dishes, and a small family-style menu.",
    photos: [
      "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=900&q=80",
    ],
    menu: [
      { name: "Rechta with chicken", price: "1,150 DA" },
      { name: "Chorba frik", price: "430 DA" },
      { name: "Lham lahlou", price: "1,250 DA" },
    ],
  },
  {
    id: "la-sirene",
    name: "La Sirène",
    category: "seafood",
    price: "$$$",
    rating: 4.6,
    reviewCount: 97,
    hours: "12:00 – 23:00",
    position: [35.7047, -0.6125],
    neighborhood: "Hai El Yasmine",
    description: "Charcoal-grilled fish, shrimp skewers, and simple market sides.",
    photos: [
      "https://images.unsplash.com/photo-1559737558-2f5a35f4523b?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1615141982883-c7ad0e69fd62?auto=format&fit=crop&w=900&q=80",
    ],
    menu: [
      { name: "Grilled dorade", price: "1,650 DA" },
      { name: "Shrimp skewers", price: "1,300 DA" },
      { name: "Chakchouka side", price: "380 DA" },
    ],
  },
];

const foodCategories = Object.keys(categoryMeta) as Category[];
const priceRanges: (PriceRange | "All")[] = ["All", "$", "$$", "$$$"];
const ratingOptions = [0, 3, 4, 4.5];
const distanceOptions = [1, 2, 3, 5, 10, 15, 20, 50];

function toRad(v: number) { return (v * Math.PI) / 180; }

function getDistanceKm(a: LatLngTuple, b: LatLngTuple) {
  const R = 6371;
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

async function shareRestaurant(restaurant: Restaurant, lang: Lang) {
  const url = typeof window !== "undefined" ? window.location.href : "";
  const text = `${restaurant.name} - ${restaurant.neighborhood}, Oran`;
  const shareText = `${text}\n${url}`;

  try {
    if (navigator.share) {
      await navigator.share({ title: restaurant.name, text, url });
      return;
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return;
  }

  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(shareText);
      alert(tr(lang, "linkCopied"));
      return;
    }
  } catch {
    // fallback
  }

  window.prompt(tr(lang, "copyPrompt"), shareText);
}

function makeIcon(cat: Category) {
  const { emoji, color } = categoryMeta[cat];
  return L.divIcon({
    className: "",
    html: `<div class="pin" style="--c:${color}"><span class="pin-emoji">${emoji}</span><div class="pin-tip"></div></div>`,
    iconSize: [44, 52],
    iconAnchor: [22, 52],
    popupAnchor: [0, -48],
  });
}

function MapMotion({ center, flyTo }: { center: LatLngTuple; flyTo?: LatLngTuple }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo(flyTo ?? center, flyTo ? 15 : 12, { duration: 0.8 });
  }, [center, map, flyTo]);
  return null;
}

function Stars({ rating, size = 14 }: { rating: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-px">
      {Array.from({ length: 5 }, (_, i) => (
        <svg
          key={i}
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill={i < Math.round(rating) ? "#f59e0b" : "#d6d3d1"}
        >
          <path d="M12 2.8 14.8 8.5l6.2.9-4.5 4.4 1.1 6.2L12 17.1 6.4 20l1.1-6.2L3 9.4l6.2-.9L12 2.8Z" />
        </svg>
      ))}
    </span>
  );
}

function CustomSelect({ 
  label, 
  value, 
  options, 
  onChange 
}: { 
  label?: string; 
  value: string | number; 
  options: { label: string; value: string | number }[]; 
  onChange: (v: any) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative flex flex-1 flex-col gap-1">
      {label && <span className="text-[10px] font-bold uppercase tracking-widest text-stone-400">{label}</span>}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex h-10 w-full items-center justify-between gap-1 rounded-xl border border-stone-200 bg-white px-2.5 text-sm font-semibold text-stone-900 outline-none transition-all hover:border-orange-400"
      >
        <span>{options.find(o => o.value === value)?.label || value}</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className={cn("h-3 w-3 text-stone-400 transition-transform", isOpen && "rotate-180")}>
          <path d="m6 9 6 6 6-6"/>
        </svg>
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-[1001]" onClick={() => setIsOpen(false)} />
          <div className="dropdown-menu animate-slideUp absolute bottom-full mb-2 left-0 right-0 z-[1002] overflow-hidden rounded-xl border border-stone-100 bg-white/95 p-1 shadow-xl backdrop-blur-md min-w-[80px]">
            {options.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setIsOpen(false);
                }}
                className={cn(
                  "flex w-full items-center px-3 py-2 text-left text-sm font-medium transition-colors rounded-lg",
                  value === opt.value ? "bg-orange-50 text-orange-600" : "text-stone-700 hover:bg-stone-50"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function LanguageModal({ 
  current, 
  onSelect, 
  onClose 
}: { 
  current: Lang; 
  onSelect: (l: Lang) => void; 
  onClose: () => void 
}) {
  const options: { label: string; sub: string; value: Lang; flag: string }[] = [
    { label: "Français", sub: "French", value: "fr", flag: "🇫🇷" },
    { label: "English", sub: "English", value: "en", flag: "🇬🇧" },
    { label: "العربية", sub: "Arabic", value: "ar", flag: "🇩🇿" },
  ];

  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-[280px] overflow-hidden rounded-3xl bg-white shadow-2xl animate-slideUp" onClick={e => e.stopPropagation()}>
        <div className="border-b border-stone-100 px-5 py-4 flex items-center justify-between">
          <h3 className="text-sm font-bold text-stone-900">Langue</h3>
          <button onClick={onClose} className="text-stone-400 hover:text-stone-900 transition-colors">
             <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="h-4 w-4"><path d="M18 6 6 18M6 6l12 12"/></svg>
          </button>
        </div>
        <div className="p-1.5">
          {options.map((opt) => (
            <button
              key={opt.value}
              onClick={() => { onSelect(opt.value); onClose(); }}
              className={cn(
                "flex w-full items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 transition-all mb-1 last:mb-0",
                current === opt.value ? "bg-orange-50 text-orange-600" : "text-stone-700 hover:bg-stone-50"
              )}
            >
              <div className="flex items-center gap-3">
                <span className="text-xl">{opt.flag}</span>
                <div className={cn("text-left", current === "ar" && opt.value !== "ar" && "text-left")}>
                  <p className="text-sm font-bold leading-tight">{opt.label}</p>
                  <p className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold">{opt.sub}</p>
                </div>
              </div>
              {current === opt.value && (
                <div className="grid h-5 w-5 place-items-center rounded-full bg-orange-500 text-white">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" className="h-2.5 w-2.5">
                    <path d="M20 6 9 17l-5-5"/>
                  </svg>
                </div>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function CatChip({ label, emoji, active, onClick, compact }: { label: string; emoji: string; active: boolean; onClick: () => void; compact?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`cat-chip ${active ? "is-active" : ""} ${compact ? "cat-chip-compact" : ""}`}
      title={label}
    >
      <span className={compact ? "text-xl leading-none" : "text-base leading-none"}>{emoji}</span>
      {!compact && label}
    </button>
  );
}

/* =============================================
   MAP VIEW
============================================= */

function MapView({
  selected,
  restaurantList,
  setSelected,
  setView,
  userRatings,
  favorites,
  toggleFavorite,
  lang,
  setLang,
}: {
  selected?: Restaurant;
  restaurantList: Restaurant[];
  setSelected: (r: Restaurant | undefined) => void;
  setView: (v: AppView) => void;
  userRatings: Record<string, number>;
  favorites: Set<string>;
  toggleFavorite: (id: string) => void;
  lang: Lang;
  setLang: (lang: Lang) => void;
}) {
  const [userLoc, setUserLoc] = useState<LatLngTuple | undefined>();
  const [mapCenter, setMapCenter] = useState<LatLngTuple>(ORAN_CENTER);
  const [cat, setCat] = useState<Category | "All">("All");
  const [price, setPrice] = useState<PriceRange | "All">("All");
  const [minRating, setMinRating] = useState(0);
  const [radius, setRadius] = useState(3);
  const [search, setSearch] = useState("");
  const [showNearby, setShowNearby] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [showLangModal, setShowLangModal] = useState(false);

  const origin = useMemo(() => {
    if (userLoc && getDistanceKm(userLoc, ORAN_CENTER) < 150) return userLoc;
    return ORAN_CENTER;
  }, [userLoc]);

  const requestLoc = useCallback(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const loc: LatLngTuple = [p.coords.latitude, p.coords.longitude];
        setUserLoc(loc);
        if (getDistanceKm(loc, ORAN_CENTER) < 150) setMapCenter(loc);
        else setMapCenter(ORAN_CENTER);
      },
      () => setMapCenter(ORAN_CENTER),
      { enableHighAccuracy: true, timeout: 7000, maximumAge: 120000 },
    );
  }, []);

  useEffect(() => { requestLoc(); }, [requestLoc]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return restaurantList.filter((r) => {
      if (cat !== "All" && r.category !== cat) return false;
      if (price !== "All" && r.price !== price) return false;
      if (r.rating < minRating) return false;
      if (getDistanceKm(origin, r.position) > radius) return false;
      if (q && !r.name.toLowerCase().includes(q) && !categoryLabel(r.category, lang).toLowerCase().includes(q) && !r.neighborhood.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [cat, lang, minRating, origin, price, radius, restaurantList, search]);

  const nearbyHome = useMemo(() => {
    return [...filtered]
      .sort((a, b) => getDistanceKm(origin, a.position) - getDistanceKm(origin, b.position))
      .slice(0, 8);
  }, [filtered, origin]);

  useEffect(() => {
    if (selected && !filtered.some((r) => r.id === selected.id)) setSelected(undefined);
  }, [filtered, selected, setSelected]);

  const selRating = selected ? (userRatings[selected.id] ?? selected.rating) : undefined;

  return (
    <main dir={lang === "ar" ? "rtl" : "ltr"} className="relative h-[100dvh] overflow-hidden bg-stone-100 text-stone-900">
      {/* MAP */}
      <div className="absolute inset-0 z-0">
        <MapContainer center={mapCenter} zoom={12} zoomControl={false} scrollWheelZoom className="h-full w-full">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapMotion center={mapCenter} flyTo={selected?.position} />
          <Circle
            center={origin}
            radius={radius * 1000}
            pathOptions={{ color: "#ef5b3b", weight: 2.5, dashArray: "8 6", fillColor: "#ef5b3b", fillOpacity: 0.06, opacity: 0.7 }}
          />
          <CircleMarker center={origin} radius={8} pathOptions={{ color: "#fff", fillColor: "#ef5b3b", fillOpacity: 1, weight: 3 }} />
          {filtered.map((r) => (
            <Marker key={r.id} position={r.position} icon={makeIcon(r.category)} eventHandlers={{ click: () => setSelected(r) }}>
              <Popup className="custom-popup" minWidth={180} maxWidth={200} closeButton={false} autoPanPaddingTopLeft={[10, 90]} autoPanPaddingBottomRight={[10, 10]}>
                <div className="popup-inner">
                  <img src={r.photos[0]} alt={r.name} className="popup-img" />
                  <div className="popup-body">
                    <p className="popup-name">{r.name}</p>
                    <p className="popup-meta">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="#f59e0b"><path d="M12 2.8 14.8 8.5l6.2.9-4.5 4.4 1.1 6.2L12 17.1 6.4 20l1.1-6.2L3 9.4l6.2-.9L12 2.8Z"/></svg>
                      {r.rating.toFixed(1)} &nbsp;·&nbsp; {r.neighborhood}
                    </p>
                    <button type="button" className="popup-cta" onClick={() => { setSelected(r); setView("detail"); }}>
                      {tr(lang, "viewDetails")}
                    </button>
                  </div>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>

      {/* TOP BAR */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-[600]">
        <div className="pointer-events-auto top-bar mx-3 mt-3 rounded-2xl p-2 md:mx-auto md:max-w-3xl md:mt-4">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setSelected(undefined)} className="brand-mark shrink-0" aria-label="Home">
              <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" className="h-5 w-5">
                <path d="M6 3v10a2 2 0 0 0 2 2h0v5" /><path d="M10 3v6" /><path d="M8 3v6" /><path d="M17 3c-1 2-2 5-2 7s.7 3 2 3v7" />
              </svg>
            </button>
            <span className="hidden text-lg font-extrabold tracking-tight sm:block">Manger<span className="text-orange-500">.dz</span></span>
            <div className="relative min-w-0 flex-1">
              <svg className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={tr(lang, "search")} className="h-10 w-full rounded-xl border-0 bg-stone-100 pl-9 pr-3 text-sm font-medium text-stone-900 outline-none placeholder:text-stone-400 focus:ring-2 focus:ring-orange-400" />
            </div>
            <button type="button" onClick={() => setShowAuth(true)} className="signin-btn" aria-label={tr(lang, "signIn")}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-[18px] w-[18px]">
                <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M13.8 12H3"/>
              </svg>
            </button>
            <button 
              type="button" 
              onClick={() => setShowLangModal(true)} 
              className="flex h-10 min-w-[50px] items-center justify-center rounded-xl border border-stone-200 bg-white px-2.5 text-xs font-bold text-stone-900 transition-all hover:border-orange-400"
            >
              {lang.toUpperCase()}
            </button>
          </div>
          <div className="mt-2 flex items-center gap-2 overflow-x-auto scrollbar-none">
            <button type="button" onClick={() => { const pool = filtered.length > 0 ? filtered : restaurantList; setSelected(pool[Math.floor(Math.random() * pool.length)]); }} className="surprise-btn shrink-0">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="h-4 w-4"><path d="M18 4l3 3-3 3"/><path d="M3 7h4l4 5"/><path d="M18 20l3-3-3-3"/><path d="M3 17h4l4-5 6 0h4"/></svg>
              {tr(lang, "surprise")}
            </button>
            <button type="button" onClick={() => setView("favorites")} className={`action-pill ${favorites.size > 0 ? "action-pill-active" : ""}`} aria-label={tr(lang, "favorites")}>
              <svg viewBox="0 0 24 24" fill={favorites.size > 0 ? "#ef5b3b" : "none"} stroke={favorites.size > 0 ? "#ef5b3b" : "currentColor"} strokeWidth="2" className="h-[18px] w-[18px]"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 1 0-7.8 7.8l1 1.1L12 21.3l7.8-7.8 1-1.1a5.5 5.5 0 0 0 0-7.8Z"/></svg>
            </button>
            <button type="button" onClick={() => setView("list")} className="action-pill" aria-label={tr(lang, "listView")}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-[18px] w-[18px]"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>
            </button>
            <button type="button" onClick={requestLoc} className="oran-pill shrink-0">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="h-4 w-4"><path d="M12 21s7-5.1 7-11a7 7 0 0 0-14 0c0 5.9 7 11 7 11Z"/><circle cx="12" cy="10" r="2.5"/></svg>
              Oran
            </button>
          </div>
        </div>
      </div>

      {/* BOTTOM PANEL */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[600] flex flex-col gap-2 p-3 md:bottom-4 md:left-4 md:right-auto md:w-[26rem]">
        <div className="pointer-events-auto filter-card">
          <div className="grid grid-cols-4 gap-1.5 pb-1">
            <CatChip label={tr(lang, "all")} emoji="🍽️" active={cat === "All"} onClick={() => setCat("All")} compact />
            {foodCategories.map((c) => (
              <CatChip key={c} label={categoryLabel(c, lang)} emoji={categoryMeta[c].emoji} active={cat === c} onClick={() => setCat(c)} compact />
            ))}
          </div>
          <div className="mt-2 grid grid-cols-3 gap-1.5">
            <CustomSelect 
              label={tr(lang, "price")} 
              value={price} 
              onChange={setPrice} 
              options={priceRanges.map(p => ({ label: p === "All" ? tr(lang, "any") : p, value: p }))} 
            />
            <CustomSelect 
              label={tr(lang, "stars")} 
              value={minRating} 
              onChange={setMinRating} 
              options={ratingOptions.map(r => ({ label: r === 0 ? tr(lang, "any") : `${r}+`, value: r }))} 
            />
            <CustomSelect 
              label={tr(lang, "radius")} 
              value={radius} 
              onChange={setRadius} 
              options={distanceOptions.map(d => ({ label: `${d} km`, value: d }))} 
            />
          </div>
        </div>

        <button type="button" onClick={() => setShowNearby((c) => !c)} className="pointer-events-auto nearby-toggle">
          <span>{nearbyHome.length} {tr(lang, "nearbyRestaurants")}</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={`h-4 w-4 transition ${showNearby ? "rotate-180" : ""}`}><path d="M6 9l6 6 6-6" /></svg>
        </button>

        {showNearby && (
          <div className="pointer-events-auto nearby-home-panel animate-slideUp">
            {nearbyHome.map((restaurant) => (
              <button key={restaurant.id} type="button" onClick={() => setSelected(restaurant)} className="nearby-home-item">
                <span className="text-lg">{categoryMeta[restaurant.category].emoji}</span>
                <span className="min-w-0 flex-1 text-left">
                  <span className="block truncate text-sm font-bold text-stone-900">{restaurant.name}</span>
                  <span className="block text-xs text-stone-500">{getDistanceKm(origin, restaurant.position).toFixed(1)} km · {restaurant.neighborhood}</span>
                </span>
                <span className="rounded-lg bg-orange-50 px-2 py-1 text-xs font-bold text-orange-600">{restaurant.rating.toFixed(1)}</span>
              </button>
            ))}
          </div>
        )}

        {selected && (
          <div className="pointer-events-auto restaurant-card animate-slideUp">
            {/* row 1: category + name + action icons */}
            <div className="flex items-center gap-2">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-sm" style={{ background: `color-mix(in srgb, ${categoryMeta[selected.category].color} 12%, #fff)` }}>{categoryMeta[selected.category].emoji}</span>
              <div className="min-w-0 flex-1">
                <span className="inline-block rounded px-1.5 py-px text-[9px] font-bold uppercase tracking-wide text-white" style={{ background: categoryMeta[selected.category].color }}>{categoryLabel(selected.category, lang)}</span>
                <h2 className="truncate text-sm font-bold leading-none">{selected.name}</h2>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button type="button" onClick={() => shareRestaurant(selected, lang)} className="card-action-btn" aria-label="Share">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3 w-3"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.59 13.51l6.83 3.98M15.41 6.51l-6.82 3.98"/></svg>
                </button>
                <button type="button" onClick={() => toggleFavorite(selected.id)} className="card-action-btn" aria-label="Favorite">
                  <svg viewBox="0 0 24 24" fill={favorites.has(selected.id) ? "#ef5b3b" : "none"} stroke={favorites.has(selected.id) ? "#ef5b3b" : "#a8a29e"} strokeWidth="2" className="h-3 w-3"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 1 0-7.8 7.8l1 1.1L12 21.3l7.8-7.8 1-1.1a5.5 5.5 0 0 0 0-7.8Z"/></svg>
                </button>
                <button type="button" onClick={() => setSelected(undefined)} className="card-action-btn" aria-label="Close">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3 w-3"><path d="M18 6 6 18M6 6l12 12"/></svg>
                </button>
              </div>
            </div>
            {/* row 2: meta */}
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px]">
              <span className="inline-flex items-center gap-0.5">
                <Stars rating={selRating ?? selected.rating} size={10} />
                <b className="text-stone-700">{(selRating ?? selected.rating).toFixed(1)}</b>
                <span className="text-stone-400">({selected.reviewCount})</span>
              </span>
              <span className="inline-flex items-center gap-0.5 font-bold text-orange-600">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="h-2.5 w-2.5"><path d="M12 21s7-5.1 7-11a7 7 0 0 0-14 0c0 5.9 7 11 7 11Z"/><circle cx="12" cy="10" r="2.5"/></svg>
                <span dir="ltr">{getDistanceKm(origin, selected.position).toFixed(1)} km</span>
              </span>
              <span className="inline-flex items-center gap-0.5 text-stone-400">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-2.5 w-2.5"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
                <span dir="ltr">{selected.hours}</span>
              </span>
            </div>
            {/* row 3: CTA */}
            <button type="button" onClick={() => setView("detail")} className="cta-btn mt-2">{tr(lang, "viewDetails")}</button>
          </div>
        )}
      </div>

      {/* AUTH MODAL */}
      {showAuth && (
        <div className="fixed inset-0 z-[900] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm" onClick={() => setShowAuth(false)}>
          <div className="auth-modal animate-slideUp" onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => setShowAuth(false)} className="absolute right-4 top-4 grid h-8 w-8 place-items-center rounded-full bg-stone-100 text-stone-500 hover:bg-stone-200 hover:text-stone-900">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4"><path d="M18 6 6 18M6 6l12 12"/></svg>
            </button>
            <div className="text-center">
              <span className="brand-mark mx-auto">
                <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" className="h-6 w-6"><path d="M6 3v10a2 2 0 0 0 2 2h0v5" /><path d="M10 3v6" /><path d="M8 3v6" /><path d="M17 3c-1 2-2 5-2 7s.7 3 2 3v7" /></svg>
              </span>
              <h2 className="mt-4 text-xl font-bold tracking-tight">{tr(lang, "welcome")}</h2>
              <p className="mt-1 text-sm text-stone-500">{tr(lang, "authSubtitle")}</p>
            </div>
            <form className="mt-6 space-y-3" onSubmit={(e) => { e.preventDefault(); setShowAuth(false); alert(tr(lang, "accountSoon")); }}>
              <input type="email" placeholder={tr(lang, "email")} required className="auth-input" />
              <input type="password" placeholder={tr(lang, "password")} required className="auth-input" />
              <button type="submit" className="cta-btn w-full">{tr(lang, "signIn")}</button>
            </form>
            <div className="mt-4 flex items-center gap-3"><div className="h-px flex-1 bg-stone-200" /><span className="text-xs font-semibold text-stone-400">{tr(lang, "or")}</span><div className="h-px flex-1 bg-stone-200" /></div>
            <button type="button" onClick={() => { setShowAuth(false); alert(tr(lang, "googleSoon")); }} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm font-semibold transition hover:bg-stone-50">
              <svg viewBox="0 0 24 24" className="h-5 w-5"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
              {tr(lang, "continueGoogle")}
            </button>
            <p className="mt-4 text-center text-xs text-stone-400">{tr(lang, "noAccount")} <button type="button" onClick={() => alert(tr(lang, "signupSoon"))} className="font-bold text-orange-500">{tr(lang, "createAccount")}</button></p>
          </div>
        </div>
      )}

      {showLangModal && (
        <LanguageModal 
          current={lang} 
          onSelect={setLang} 
          onClose={() => setShowLangModal(false)} 
        />
      )}
    </main>
  );
}

/* =============================================
   DETAIL PAGE
============================================= */

function DetailPage({ restaurant, userRating, onRate, onBack, isFav, toggleFav, lang }: {
  restaurant: Restaurant; userRating: number; onRate: (r: number) => void; onBack: () => void; isFav: boolean; toggleFav: () => void; lang: Lang;
}) {
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${restaurant.position[0]},${restaurant.position[1]}`;
  const [currentPhoto, setCurrentPhoto] = useState(0);
  const [showHours, setShowHours] = useState(false);
  const nextPhoto = () => setCurrentPhoto((p) => (p + 1) % restaurant.photos.length);
  const prevPhoto = () => setCurrentPhoto((p) => (p - 1 + restaurant.photos.length) % restaurant.photos.length);

  return (
    <main dir={lang === "ar" ? "rtl" : "ltr"} className="min-h-screen bg-[#faf8f5] text-stone-900">
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-[#faf8f5]/95 px-4 py-3 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 py-2 text-sm font-semibold transition hover:border-stone-900">
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 18 9 12l6-6"/></svg>
            <span className="hidden sm:inline">{tr(lang, "back")}</span>
          </button>
          <div className="flex items-center gap-2">
            <button type="button" onClick={toggleFav} className="action-btn" aria-label="Favorite">
              <svg viewBox="0 0 24 24" fill={isFav ? "#ef5b3b" : "none"} stroke={isFav ? "#ef5b3b" : "currentColor"} strokeWidth="2" className="h-5 w-5"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 1 0-7.8 7.8l1 1.1L12 21.3l7.8-7.8 1-1.1a5.5 5.5 0 0 0 0-7.8Z"/></svg>
            </button>
            <button type="button" onClick={() => shareRestaurant(restaurant, lang)} className="action-btn" aria-label="Share">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.59 13.51l6.83 3.98M15.41 6.51l-6.82 3.98"/></svg>
            </button>
          </div>
        </div>
      </header>
      <section className="mx-auto max-w-5xl">
        <div className="relative">
          <img src={restaurant.photos[currentPhoto]} alt={restaurant.name} className="h-64 w-full object-cover md:h-[28rem]" />
          {restaurant.photos.length > 1 && (
            <>
              <button type="button" onClick={prevPhoto} className="carousel-arrow left-2" aria-label="Previous"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="h-5 w-5"><path d="M15 18l-6-6 6-6"/></svg></button>
              <button type="button" onClick={nextPhoto} className="carousel-arrow right-2" aria-label="Next"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="h-5 w-5"><path d="M9 18l6-6-6-6"/></svg></button>
              <div className="photo-dots">{restaurant.photos.map((_, i) => (<span key={i} className={`dot ${i === currentPhoto ? "active" : ""}`} />))}</div>
            </>
          )}
        </div>
        <div className="space-y-5 px-4 py-5 md:px-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-stone-600 shadow-sm uppercase tracking-wide">{categoryLabel(restaurant.category, lang)}</span>
              <span className="text-sm font-bold text-stone-400">{restaurant.price}</span>
            </div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight md:text-3xl">{restaurant.name}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm"><Stars rating={userRating} size={15} /><b>{userRating.toFixed(1)}</b><span className="text-stone-400">({restaurant.reviewCount})</span><span className="text-stone-400">·</span><span>{restaurant.neighborhood}</span></div>
            <p className="mt-3 text-sm leading-6 text-stone-600">{restaurant.description}</p>
          </div>
          <div className="space-y-3">
            <a href={mapsUrl} target="_blank" rel="noreferrer" className="info-card">
              <span className="info-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5"><path d="M12 21s7-5.1 7-11a7 7 0 0 0-14 0c0 5.9 7 11 7 11Z"/><circle cx="12" cy="10" r="2.5"/></svg></span>
              <div className="flex-1"><p className="font-semibold text-stone-900">{restaurant.neighborhood}, Oran</p><p className="text-xs text-stone-500">{tr(lang, "getDirections")}</p></div>
              <svg viewBox="0 0 24 24" fill="none" stroke="#ef5b3b" strokeWidth="2" className="h-5 w-5"><path d="M7 17L17 7M8 7h9v9"/></svg>
            </a>
            <a href="tel:+213555123456" className="info-card">
              <span className="info-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92Z"/></svg></span>
              <div className="flex-1"><p className="font-semibold text-stone-900">+213 555 123 456</p><p className="text-xs text-stone-500">{tr(lang, "call")}</p></div>
            </a>
            <button type="button" onClick={() => setShowHours(!showHours)} className="info-card w-full text-left">
              <span className="info-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg></span>
              <div className="flex-1"><p className="font-semibold text-stone-900">{tr(lang, "openingHours")}</p><p className="text-xs text-stone-500">{showHours ? tr(lang, "hideHours") : tr(lang, "showHours")}</p></div>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={`h-5 w-5 transition ${showHours ? "rotate-180" : ""}`}><path d="M6 9l6 6 6-6"/></svg>
            </button>
            {showHours && (
              <div className="hours-dropdown">
                <div className="hours-row"><span>{tr(lang, "mondayFriday")}</span><span className="hours-time">{restaurant.hours}</span></div>
                <div className="hours-row"><span>{tr(lang, "saturday")}</span><span className="hours-time">12:00 – 00:00</span></div>
                <div className="hours-row"><span>{tr(lang, "sunday")}</span><span className="hours-time">{tr(lang, "closed")}</span></div>
              </div>
            )}
          </div>
          <div className="border-t border-stone-200 pt-5">
            <h2 className="text-lg font-bold">{tr(lang, "menu")}</h2>
            <div className="mt-3 divide-y divide-stone-100 rounded-2xl bg-white shadow-sm">
              {restaurant.menu.map((item) => (<div key={item.name} className="flex items-center justify-between gap-3 px-4 py-3"><span className="text-sm font-medium text-stone-800">{item.name}</span><span className="shrink-0 text-sm font-bold text-stone-950">{item.price}</span></div>))}
            </div>
          </div>
          <div className="border-t border-stone-200 pt-5">
            <h2 className="text-lg font-bold">{tr(lang, "ratePlace")}</h2>
            <div className="mt-3 flex gap-2">
              {[1, 2, 3, 4, 5].map((n) => (<button key={n} type="button" onClick={() => onRate(n)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md" aria-label={`Rate ${n}`}><span className="text-lg">{n <= Math.round(userRating) ? "★" : "☆"}</span></button>))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

/* =============================================
   LIST PAGE
============================================= */

function ListPage({ restaurantList, onBack, onOpen, lang }: { restaurantList: Restaurant[]; onBack: () => void; onOpen: (r: Restaurant) => void; lang: Lang }) {
  const [search, setSearch] = useState("");
  const [activeCat, setActiveCat] = useState<Category | "All">("All");
  const results = useMemo(() => {
    const q = search.trim().toLowerCase();
    return restaurantList.filter((r) => {
      if (activeCat !== "All" && r.category !== activeCat) return false;
      if (q && !r.name.toLowerCase().includes(q) && !categoryLabel(r.category, lang).toLowerCase().includes(q) && !r.neighborhood.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [activeCat, lang, restaurantList, search]);

  return (
    <main dir={lang === "ar" ? "rtl" : "ltr"} className="min-h-screen bg-[#faf8f5] text-stone-900">
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-[#faf8f5]/95 px-4 py-4 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center gap-3">
          <button type="button" onClick={onBack} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-stone-200 bg-white text-stone-700 transition hover:border-stone-900">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5"><path d="M15 18 9 12l6-6"/></svg>
          </button>
          <div className="relative min-w-0 flex-1">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={tr(lang, "search")} className="h-11 w-full rounded-full border-2 border-orange-300 bg-white pl-10 pr-4 text-sm font-medium outline-none placeholder:text-stone-400 focus:border-orange-500" />
          </div>
        </div>
        <div className="mx-auto mt-3 grid max-w-5xl grid-cols-4 gap-2 px-1 py-1 sm:grid-cols-7">
          <CatChip label={tr(lang, "all")} emoji="🍽️" active={activeCat === "All"} onClick={() => setActiveCat("All")} compact />
          {foodCategories.map((c) => <CatChip key={c} label={categoryLabel(c, lang)} emoji={categoryMeta[c].emoji} active={activeCat === c} onClick={() => setActiveCat(c)} compact />)}
        </div>
      </header>
      <section className="mx-auto max-w-5xl px-4 py-5">
        <p className="text-sm text-stone-500">{results.length} {tr(lang, "resultsFound")}</p>
        <div className="mt-3 space-y-3">
          {results.map((r) => (
            <button key={r.id} type="button" onClick={() => onOpen(r)} className="group flex w-full items-stretch gap-4 rounded-2xl border border-stone-200 bg-white p-3 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-orange-300 hover:shadow-lg hover:shadow-orange-500/8">
              <img src={r.photos[0]} alt={r.name} className="h-24 w-24 shrink-0 rounded-xl object-cover" />
              <div className="flex min-w-0 flex-1 flex-col justify-between">
                <div><h3 className="truncate text-base font-bold">{r.name}</h3><p className="mt-0.5 line-clamp-2 text-sm text-stone-500">{r.description}</p></div>
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-md px-2 py-0.5 text-[10px] font-bold" style={{ background: `color-mix(in srgb, ${categoryMeta[r.category].color} 14%, #fff)`, color: categoryMeta[r.category].color }}>{categoryLabel(r.category, lang)}</span>
                  <span className="font-bold text-emerald-700">{r.price}</span>
                  <span className="text-stone-400">📍 {r.neighborhood}</span>
                </div>
              </div>
              <span className="inline-flex h-7 shrink-0 items-center gap-1 self-start rounded-lg bg-orange-50 px-2 text-sm font-bold text-orange-600">
                <svg viewBox="0 0 24 24" fill="currentColor" className="h-3.5 w-3.5"><path d="M12 2.8 14.8 8.5l6.2.9-4.5 4.4 1.1 6.2L12 17.1 6.4 20l1.1-6.2L3 9.4l6.2-.9L12 2.8Z"/></svg>
                {r.rating.toFixed(1)}
              </span>
            </button>
          ))}
          {results.length === 0 && <p className="py-10 text-center text-stone-400">{tr(lang, "noRestaurants")}</p>}
        </div>
      </section>
    </main>
  );
}

/* =============================================
   FAVORITES PAGE
============================================= */

function FavoritesPage({ restaurantList, favorites, toggleFavorite, onBack, onOpen, lang }: { restaurantList: Restaurant[]; favorites: Set<string>; toggleFavorite: (id: string) => void; onBack: () => void; onOpen: (r: Restaurant) => void; lang: Lang; }) {
  const favList = restaurantList.filter((r) => favorites.has(r.id));
  return (
    <main dir={lang === "ar" ? "rtl" : "ltr"} className="min-h-screen bg-[#faf8f5] text-stone-900">
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-[#faf8f5]/95 px-4 py-4 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center gap-3">
          <button type="button" onClick={onBack} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-stone-200 bg-white text-stone-700 transition hover:border-stone-900"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5"><path d="M15 18 9 12l6-6"/></svg></button>
          <h1 className="text-lg font-bold">❤️ {tr(lang, "myFavorites")}</h1>
        </div>
      </header>
      <section className="mx-auto max-w-5xl px-4 py-5">
        {favList.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-16 text-center">
            <span className="text-5xl">💔</span>
            <p className="text-stone-500">{tr(lang, "noFavorites")}</p>
            <button type="button" onClick={onBack} className="cta-btn mt-2 inline-flex">{tr(lang, "openMap")}</button>
          </div>
        ) : (
          <div className="space-y-3">
            {favList.map((r) => (
              <div key={r.id} className="flex items-stretch gap-4 rounded-2xl border border-stone-200 bg-white p-3 shadow-sm">
                <img src={r.photos[0]} alt={r.name} className="h-24 w-24 shrink-0 cursor-pointer rounded-xl object-cover" onClick={() => onOpen(r)} />
                <div className="flex min-w-0 flex-1 flex-col justify-between">
                  <div><h3 className="truncate text-base font-bold cursor-pointer" onClick={() => onOpen(r)}>{r.name}</h3><p className="mt-0.5 text-sm text-stone-500">{categoryLabel(r.category, lang)} · {r.neighborhood}</p></div>
                  <div className="flex items-center gap-3"><Stars rating={r.rating} size={14} /><b className="text-sm">{r.rating.toFixed(1)}</b></div>
                </div>
                <button type="button" onClick={() => toggleFavorite(r.id)} className="self-start rounded-full p-2 text-red-500 transition hover:bg-red-50" aria-label="Remove">
                  <svg viewBox="0 0 24 24" fill="#ef5b3b" stroke="#ef5b3b" strokeWidth="2" className="h-5 w-5"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 1 0-7.8 7.8l1 1.1L12 21.3l7.8-7.8 1-1.1a5.5 5.5 0 0 0 0-7.8Z"/></svg>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

/* =============================================
   APP ROOT
============================================= */

export default function App() {
  const [view, setView] = useState<AppView>("map");
  const [restaurantList, setRestaurantList] = useState<Restaurant[]>(restaurants);
  const [selected, setSelected] = useState<Restaurant | undefined>();
  const [userRatings, setUserRatings] = useState<Record<string, number>>({});
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [lang, setLang] = useState<Lang>("fr");

  useEffect(() => {
    loadRestaurantsFromBackend()
      .then((items) => {
        if (items.length) setRestaurantList(items);
      })
      .catch(() => {
        // Keep the bundled demo data if the local backend is not running.
      });

    loadFavoritesFromBackend()
      .then(setFavorites)
      .catch(() => {
        // Favorites remain local until the backend is available.
      });
  }, []);

  const toggleFavorite = useCallback((id: string) => {
    const shouldSave = !favorites.has(id);
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
    void syncFavoriteWithBackend(id, shouldSave).catch(() => {});
  }, [favorites]);

  const handleRate = useCallback((restaurantId: string, rating: number) => {
    setUserRatings((cur) => ({ ...cur, [restaurantId]: rating }));
    void syncRatingWithBackend(restaurantId, rating).catch(() => {});
  }, []);

  if (view === "favorites") return <FavoritesPage restaurantList={restaurantList} favorites={favorites} toggleFavorite={toggleFavorite} lang={lang} onBack={() => setView("map")} onOpen={(r) => { setSelected(r); setView("detail"); }} />;
  if (view === "list") return <ListPage restaurantList={restaurantList} lang={lang} onBack={() => setView("map")} onOpen={(r) => { setSelected(r); setView("detail"); }} />;
  if (view === "detail" && selected) return <DetailPage restaurant={selected} userRating={userRatings[selected.id] ?? selected.rating} onRate={(r) => handleRate(selected.id, r)} onBack={() => setView("map")} isFav={favorites.has(selected.id)} toggleFav={() => toggleFavorite(selected.id)} lang={lang} />;

  return <MapView selected={selected} restaurantList={restaurantList} setSelected={setSelected} setView={setView} userRatings={userRatings} favorites={favorites} toggleFavorite={toggleFavorite} lang={lang} setLang={setLang} />;
}
