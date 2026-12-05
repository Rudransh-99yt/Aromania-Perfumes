export interface PincodeLookupResult {
  pin: string;
  city: string;
  state: string;
  isMetro: boolean;
  eta: string;
  codAvailable: boolean;
  source: "indiapost" | "fallback";
}

const METRO_CITIES = new Set([
  "mumbai",
  "delhi",
  "new delhi",
  "bengaluru",
  "bangalore",
  "hyderabad",
  "chennai",
  "kolkata",
  "pune",
  "ahmedabad",
  "gurugram",
  "gurgaon",
  "noida",
  "thane",
  "navi mumbai",
]);

const EXACT_PIN_FALLBACK: Record<
  string,
  { city: string; state: string; isMetro: boolean }
> = {
  "400001": { city: "Mumbai", state: "Maharashtra", isMetro: true },
  "400050": { city: "Mumbai", state: "Maharashtra", isMetro: true },
  "400070": { city: "Mumbai", state: "Maharashtra", isMetro: true },
  "110001": { city: "New Delhi", state: "Delhi", isMetro: true },
  "110016": { city: "New Delhi", state: "Delhi", isMetro: true },
  "122001": { city: "Gurugram", state: "Haryana", isMetro: true },
  "201301": { city: "Noida", state: "Uttar Pradesh", isMetro: true },
  "560001": { city: "Bengaluru", state: "Karnataka", isMetro: true },
  "560038": { city: "Bengaluru", state: "Karnataka", isMetro: true },
  "500001": { city: "Hyderabad", state: "Telangana", isMetro: true },
  "500081": { city: "Hyderabad", state: "Telangana", isMetro: true },
  "600001": { city: "Chennai", state: "Tamil Nadu", isMetro: true },
  "700001": { city: "Kolkata", state: "West Bengal", isMetro: true },
  "411001": { city: "Pune", state: "Maharashtra", isMetro: true },
  "380001": { city: "Ahmedabad", state: "Gujarat", isMetro: true },
  "302001": { city: "Jaipur", state: "Rajasthan", isMetro: false },
  "226001": { city: "Lucknow", state: "Uttar Pradesh", isMetro: false },
  "160001": { city: "Chandigarh", state: "Chandigarh", isMetro: false },
  "462001": { city: "Bhopal", state: "Madhya Pradesh", isMetro: false },
  "452001": { city: "Indore", state: "Madhya Pradesh", isMetro: false },
  "395001": { city: "Surat", state: "Gujarat", isMetro: false },
  "682001": { city: "Kochi", state: "Kerala", isMetro: false },
  "781001": { city: "Guwahati", state: "Assam", isMetro: false },
  "800001": { city: "Patna", state: "Bihar", isMetro: false },
};

const PREFIX_FALLBACK: Array<{
  prefix: string;
  city: string;
  state: string;
  isMetro: boolean;
}> = [
  { prefix: "110", city: "New Delhi", state: "Delhi", isMetro: true },
  { prefix: "122", city: "Gurugram", state: "Haryana", isMetro: true },
  { prefix: "201", city: "Noida", state: "Uttar Pradesh", isMetro: true },
  { prefix: "400", city: "Mumbai", state: "Maharashtra", isMetro: true },
  { prefix: "401", city: "Thane", state: "Maharashtra", isMetro: true },
  { prefix: "411", city: "Pune", state: "Maharashtra", isMetro: true },
  { prefix: "500", city: "Hyderabad", state: "Telangana", isMetro: true },
  { prefix: "560", city: "Bengaluru", state: "Karnataka", isMetro: true },
  { prefix: "600", city: "Chennai", state: "Tamil Nadu", isMetro: true },
  { prefix: "700", city: "Kolkata", state: "West Bengal", isMetro: true },
  { prefix: "380", city: "Ahmedabad", state: "Gujarat", isMetro: true },
  { prefix: "302", city: "Jaipur", state: "Rajasthan", isMetro: false },
  { prefix: "226", city: "Lucknow", state: "Uttar Pradesh", isMetro: false },
  { prefix: "160", city: "Chandigarh", state: "Chandigarh", isMetro: false },
  { prefix: "452", city: "Indore", state: "Madhya Pradesh", isMetro: false },
  { prefix: "395", city: "Surat", state: "Gujarat", isMetro: false },
  { prefix: "1", city: "Delhi NCR / North Zone", state: "Northern India", isMetro: false },
  { prefix: "2", city: "Lucknow Zone", state: "Uttar Pradesh", isMetro: false },
  { prefix: "3", city: "West Zone", state: "Gujarat / Rajasthan", isMetro: false },
  { prefix: "4", city: "West Central Zone", state: "Maharashtra / MP", isMetro: false },
  { prefix: "5", city: "Deccan Zone", state: "Telangana / Karnataka", isMetro: false },
  { prefix: "6", city: "South Zone", state: "Tamil Nadu / Kerala", isMetro: false },
  { prefix: "7", city: "East Zone", state: "West Bengal / Odisha", isMetro: false },
  { prefix: "8", city: "East Central Zone", state: "Bihar / Jharkhand", isMetro: false },
];

export function isValidIndianPin(pin: string): boolean {
  return /^[1-9][0-9]{5}$/.test(pin);
}

export function classifyMetroCity(city: string, pin?: string): boolean {
  const normalized = city.trim().toLowerCase();
  if (METRO_CITIES.has(normalized)) return true;
  if (pin && EXACT_PIN_FALLBACK[pin]?.isMetro) return true;
  if (pin) {
    const p3 = pin.slice(0, 3);
    const match = PREFIX_FALLBACK.find((entry) => entry.prefix === p3);
    if (match) return match.isMetro;
  }
  return false;
}

export function getOfflinePincodeFallback(pin: string): PincodeLookupResult {
  const exact = EXACT_PIN_FALLBACK[pin];
  if (exact) {
    return {
      pin,
      city: exact.city,
      state: exact.state,
      isMetro: exact.isMetro,
      eta: exact.isMetro ? "2–4 business days" : "4–6 business days",
      codAvailable: true,
      source: "fallback",
    };
  }

  const prefixMatch =
    PREFIX_FALLBACK.find((entry) => pin.startsWith(entry.prefix)) ?? {
      city: "Serviceable Indian Pin",
      state: "India",
      isMetro: false,
    };

  return {
    pin,
    city: prefixMatch.city,
    state: prefixMatch.state,
    isMetro: prefixMatch.isMetro,
    eta: prefixMatch.isMetro ? "2–4 business days" : "4–6 business days",
    codAvailable: true,
    source: "fallback",
  };
}
