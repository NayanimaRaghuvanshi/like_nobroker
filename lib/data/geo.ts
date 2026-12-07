import type { City } from "../types";

const u = (id: string, w = 1200) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=70`;

export const INTERIOR_PHOTOS = [
  "1502672260266-1c1ef2d93688",
  "1522708323590-d24dbb6b0267",
  "1560448204-e02f11c3d0e2",
  "1493809842364-78817add7ffb",
  "1484154218962-a197022b5858",
  "1505691938895-1758d7feb511",
  "1560185007-cde436f6a4d0",
  "1554995207-c18c203602cb",
  "1586023492125-27b2c045efd7",
  "1501183638710-841dd1904471",
  "1536376072261-38c75010e6c9",
  "1556911220-bff31c812dba",
  "1507089947368-19c1da9775ae",
  "1513694203232-719a280e022f",
  "1600210492486-724fe5c67fb0",
  "1600607687939-ce8a6c25118c",
];
export const EXTERIOR_PHOTOS = [
  "1545324418-cc1a3fa10c00",
  "1600585154340-be6161a56a0c",
  "1512917774080-9991f1c4c750",
  "1570129477492-45c003edd2be",
  "1580587771525-78b9dba3b914",
  "1449844908441-8829872d2607",
];
export const HERO_IMAGE = u("1600210492486-724fe5c67fb0", 2000);
export const photoUrl = u;

export const CITIES: City[] = [
  { slug: "bangalore", name: "Bangalore", state: "Karnataka", lat: 12.9716, lng: 77.5946, image: u("1596176530529-78163a4f7af2", 800) },
  { slug: "mumbai", name: "Mumbai", state: "Maharashtra", lat: 19.076, lng: 72.8777, image: u("1529253355930-ddbe423a2ac7", 800) },
  { slug: "delhi-ncr", name: "Delhi NCR", state: "Delhi", lat: 28.6139, lng: 77.209, image: u("1587474260584-136574528ed5", 800) },
  { slug: "pune", name: "Pune", state: "Maharashtra", lat: 18.5204, lng: 73.8567, image: u("1572782252655-9c8771392601", 800) },
  { slug: "hyderabad", name: "Hyderabad", state: "Telangana", lat: 17.385, lng: 78.4867, image: u("1551161242-b5af797b7233", 800) },
  { slug: "chennai", name: "Chennai", state: "Tamil Nadu", lat: 13.0827, lng: 80.2707, image: u("1582510003544-4d00b7f74220", 800) },
];

export const getCity = (slug: string) => CITIES.find((c) => c.slug === slug);

/** [name, lat, lng, 2BHK base rent, pin code] */
export const LOCALITY_SEED: Record<string, [string, number, number, number, string][]> = {
  bangalore: [
    ["Koramangala", 12.9352, 77.6245, 32000, "560034"],
    ["Indiranagar", 12.9784, 77.6408, 38000, "560038"],
    ["HSR Layout", 12.9116, 77.6474, 30000, "560102"],
    ["Whitefield", 12.9698, 77.75, 25000, "560066"],
    ["Electronic City", 12.8452, 77.6602, 17000, "560100"],
    ["Marathahalli", 12.9569, 77.7011, 23000, "560037"],
    ["BTM Layout", 12.9166, 77.6101, 22000, "560076"],
    ["JP Nagar", 12.9063, 77.5857, 24000, "560078"],
  ],
  mumbai: [
    ["Andheri West", 19.1364, 72.8296, 55000, "400058"],
    ["Bandra West", 19.0596, 72.8295, 85000, "400050"],
    ["Powai", 19.1176, 72.906, 52000, "400076"],
    ["Malad West", 19.1874, 72.8484, 40000, "400064"],
    ["Goregaon East", 19.1663, 72.8526, 42000, "400063"],
    ["Thane West", 19.2183, 72.9781, 28000, "400601"],
    ["Chembur", 19.0522, 72.9005, 45000, "400071"],
    ["Lower Parel", 18.998, 72.8302, 90000, "400013"],
  ],
  "delhi-ncr": [
    ["Saket", 28.5245, 77.2066, 42000, "110017"],
    ["Dwarka", 28.5921, 77.046, 22000, "110075"],
    ["DLF Phase 2", 28.49, 77.09, 40000, "122002"],
    ["Noida Sector 62", 28.627, 77.365, 20000, "201309"],
    ["Lajpat Nagar", 28.5677, 77.2433, 35000, "110024"],
    ["Vasant Kunj", 28.52, 77.159, 45000, "110070"],
    ["Rohini", 28.7495, 77.0565, 18000, "110085"],
    ["Sohna Road", 28.41, 77.042, 28000, "122018"],
  ],
  pune: [
    ["Hinjewadi", 18.5913, 73.7389, 22000, "411057"],
    ["Kharadi", 18.5515, 73.9348, 26000, "411014"],
    ["Baner", 18.559, 73.7868, 28000, "411045"],
    ["Wakad", 18.5975, 73.77, 21000, "411057"],
    ["Viman Nagar", 18.5679, 73.9143, 30000, "411014"],
    ["Kothrud", 18.5074, 73.8077, 24000, "411038"],
    ["Hadapsar", 18.5089, 73.926, 19000, "411028"],
    ["Aundh", 18.558, 73.8075, 29000, "411007"],
  ],
  hyderabad: [
    ["Gachibowli", 17.4401, 78.3489, 30000, "500032"],
    ["HITEC City", 17.4435, 78.3772, 32000, "500081"],
    ["Madhapur", 17.4483, 78.3915, 29000, "500081"],
    ["Kondapur", 17.47, 78.357, 26000, "500084"],
    ["Banjara Hills", 17.4126, 78.4482, 40000, "500034"],
    ["Kukatpally", 17.4849, 78.4138, 20000, "500072"],
    ["Manikonda", 17.405, 78.3866, 21000, "500089"],
    ["Jubilee Hills", 17.4305, 78.407, 45000, "500033"],
  ],
  chennai: [
    ["Thoraipakkam", 12.9416, 80.2362, 22000, "600097"],
    ["Velachery", 12.9815, 80.218, 21000, "600042"],
    ["Anna Nagar", 13.085, 80.2101, 28000, "600040"],
    ["Adyar", 13.0067, 80.2575, 32000, "600020"],
    ["T Nagar", 13.0418, 80.2341, 30000, "600017"],
    ["Porur", 13.0382, 80.1565, 18000, "600116"],
    ["Sholinganallur", 12.901, 80.2279, 20000, "600119"],
    ["Guindy", 13.0067, 80.2206, 25000, "600032"],
  ],
};

export const SOCIETY_NAMES = [
  "Sunshine Residency", "Prestige Lakeside", "Green Meadows", "Brigade Gardens", "Sobha Orchid",
  "Purva Heights", "Lodha Palava", "Godrej Woods", "Hiranandani Gardens", "Mahindra Splendour",
  "DLF Park Place", "Raheja Atlantis", "Kolte Patil Life Republic", "My Home Avatar", "Aparna Sarovar",
  "Casagrand Elan", "Embassy Pristine", "Salarpuria Greenage", "Shriram Signiaa", "Tata Primanti",
];

export const OWNER_NAMES = [
  "Ramesh Kumar", "Sunita Rao", "Anil Mehta", "Kavita Iyer", "Suresh Reddy", "Neha Kapoor",
  "Vikram Singh", "Lakshmi Narayanan", "Farhan Sheikh", "Pooja Desai", "Rajiv Malhotra", "Deepa Nair",
];
