// Grove: map quizzes for AP Human Geography.
// This file has every country Grove asks about, the regions you can quiz on,
// and a few helpers used by both Grove pages.

// ===== Countries =====
// [name on the map data, name we show, capital, regions it is quizzed in, other accepted names]
// The first value must match the "name" in the world-atlas map file exactly.
// A capital of null means the country is left out of capital quizzes.
// Regions: af = Africa, as = Asia, eu = Europe, me = Middle East,
//          na = North America, ca = Central America & Caribbean, sa = South America, oc = Oceania
var COUNTRY_LIST = [
  // Africa
  ["Algeria", "Algeria", "Algiers", "af"],
  ["Angola", "Angola", "Luanda", "af"],
  ["Benin", "Benin", "Porto-Novo", "af"],
  ["Botswana", "Botswana", "Gaborone", "af"],
  ["Burkina Faso", "Burkina Faso", "Ouagadougou", "af"],
  ["Burundi", "Burundi", "Gitega", "af"],
  ["Cabo Verde", "Cabo Verde", "Praia", "af", ["Cape Verde"]],
  ["Cameroon", "Cameroon", "Yaoundé", "af"],
  ["Central African Rep.", "Central African Republic", "Bangui", "af", ["CAR"]],
  ["Chad", "Chad", "N'Djamena", "af"],
  ["Comoros", "Comoros", "Moroni", "af"],
  ["Congo", "Republic of the Congo", "Brazzaville", "af", ["Congo", "Congo-Brazzaville", "Congo Republic"]],
  ["Dem. Rep. Congo", "Democratic Republic of the Congo", "Kinshasa", "af", ["DRC", "DR Congo", "Congo-Kinshasa", "Zaire"]],
  ["Djibouti", "Djibouti", "Djibouti", "af"],
  ["Egypt", "Egypt", "Cairo", "af me"],
  ["Eq. Guinea", "Equatorial Guinea", "Malabo", "af"],
  ["Eritrea", "Eritrea", "Asmara", "af"],
  ["eSwatini", "Eswatini", "Mbabane", "af", ["Swaziland"]],
  ["Ethiopia", "Ethiopia", "Addis Ababa", "af"],
  ["Gabon", "Gabon", "Libreville", "af"],
  ["Gambia", "The Gambia", "Banjul", "af", ["Gambia"]],
  ["Ghana", "Ghana", "Accra", "af"],
  ["Guinea", "Guinea", "Conakry", "af"],
  ["Guinea-Bissau", "Guinea-Bissau", "Bissau", "af"],
  ["Côte d'Ivoire", "Côte d'Ivoire", "Yamoussoukro", "af", ["Ivory Coast"]],
  ["Kenya", "Kenya", "Nairobi", "af"],
  ["Lesotho", "Lesotho", "Maseru", "af"],
  ["Liberia", "Liberia", "Monrovia", "af"],
  ["Libya", "Libya", "Tripoli", "af"],
  ["Madagascar", "Madagascar", "Antananarivo", "af"],
  ["Malawi", "Malawi", "Lilongwe", "af"],
  ["Mali", "Mali", "Bamako", "af"],
  ["Mauritania", "Mauritania", "Nouakchott", "af"],
  ["Mauritius", "Mauritius", "Port Louis", "af"],
  ["Morocco", "Morocco", "Rabat", "af"],
  ["Mozambique", "Mozambique", "Maputo", "af"],
  ["Namibia", "Namibia", "Windhoek", "af"],
  ["Niger", "Niger", "Niamey", "af"],
  ["Nigeria", "Nigeria", "Abuja", "af"],
  ["Rwanda", "Rwanda", "Kigali", "af"],
  ["São Tomé and Principe", "São Tomé and Príncipe", "São Tomé", "af", ["Sao Tome"]],
  ["Senegal", "Senegal", "Dakar", "af"],
  ["Seychelles", "Seychelles", "Victoria", "af"],
  ["Sierra Leone", "Sierra Leone", "Freetown", "af"],
  ["Somalia", "Somalia", "Mogadishu", "af"],
  ["South Africa", "South Africa", "Pretoria", "af", [], ["Cape Town"]],
  ["S. Sudan", "South Sudan", "Juba", "af"],
  ["Sudan", "Sudan", "Khartoum", "af"],
  ["Tanzania", "Tanzania", "Dodoma", "af"],
  ["Togo", "Togo", "Lomé", "af"],
  ["Tunisia", "Tunisia", "Tunis", "af"],
  ["Uganda", "Uganda", "Kampala", "af"],
  ["W. Sahara", "Western Sahara", null, "af"],
  ["Zambia", "Zambia", "Lusaka", "af"],
  ["Zimbabwe", "Zimbabwe", "Harare", "af"],

  // Europe
  ["Albania", "Albania", "Tirana", "eu"],
  ["Andorra", "Andorra", "Andorra la Vella", "eu"],
  ["Austria", "Austria", "Vienna", "eu"],
  ["Belarus", "Belarus", "Minsk", "eu"],
  ["Belgium", "Belgium", "Brussels", "eu"],
  ["Bosnia and Herz.", "Bosnia and Herzegovina", "Sarajevo", "eu", ["Bosnia"]],
  ["Bulgaria", "Bulgaria", "Sofia", "eu"],
  ["Croatia", "Croatia", "Zagreb", "eu"],
  ["Cyprus", "Cyprus", "Nicosia", "eu me"],
  ["Czechia", "Czechia", "Prague", "eu", ["Czech Republic"]],
  ["Denmark", "Denmark", "Copenhagen", "eu"],
  ["Estonia", "Estonia", "Tallinn", "eu"],
  ["Finland", "Finland", "Helsinki", "eu"],
  ["France", "France", "Paris", "eu"],
  ["Germany", "Germany", "Berlin", "eu"],
  ["Greece", "Greece", "Athens", "eu"],
  ["Hungary", "Hungary", "Budapest", "eu"],
  ["Iceland", "Iceland", "Reykjavík", "eu"],
  ["Ireland", "Ireland", "Dublin", "eu"],
  ["Italy", "Italy", "Rome", "eu"],
  ["Kosovo", "Kosovo", "Pristina", "eu"],
  ["Latvia", "Latvia", "Riga", "eu"],
  ["Liechtenstein", "Liechtenstein", "Vaduz", "eu"],
  ["Lithuania", "Lithuania", "Vilnius", "eu"],
  ["Luxembourg", "Luxembourg", "Luxembourg", "eu"],
  ["Malta", "Malta", "Valletta", "eu"],
  ["Moldova", "Moldova", "Chișinău", "eu"],
  ["Monaco", "Monaco", "Monaco", "eu"],
  ["Montenegro", "Montenegro", "Podgorica", "eu"],
  ["Netherlands", "Netherlands", "Amsterdam", "eu", ["Holland", "The Netherlands"]],
  ["Macedonia", "North Macedonia", "Skopje", "eu", ["Macedonia"]],
  ["Norway", "Norway", "Oslo", "eu"],
  ["Poland", "Poland", "Warsaw", "eu"],
  ["Portugal", "Portugal", "Lisbon", "eu"],
  ["Romania", "Romania", "Bucharest", "eu"],
  ["Russia", "Russia", "Moscow", "eu as", ["Russian Federation"]],
  ["San Marino", "San Marino", "San Marino", "eu"],
  ["Serbia", "Serbia", "Belgrade", "eu"],
  ["Slovakia", "Slovakia", "Bratislava", "eu"],
  ["Slovenia", "Slovenia", "Ljubljana", "eu"],
  ["Spain", "Spain", "Madrid", "eu"],
  ["Sweden", "Sweden", "Stockholm", "eu"],
  ["Switzerland", "Switzerland", "Bern", "eu", [], ["Berne"]],
  ["Ukraine", "Ukraine", "Kyiv", "eu", [], ["Kiev"]],
  ["United Kingdom", "United Kingdom", "London", "eu", ["UK", "Great Britain", "Britain", "England"]],
  ["Vatican", "Vatican City", "Vatican City", "eu", ["Vatican", "Holy See"]],

  // Asia (the Middle East countries are here too)
  ["Afghanistan", "Afghanistan", "Kabul", "as"],
  ["Armenia", "Armenia", "Yerevan", "as eu"],
  ["Azerbaijan", "Azerbaijan", "Baku", "as eu"],
  ["Bahrain", "Bahrain", "Manama", "as me"],
  ["Bangladesh", "Bangladesh", "Dhaka", "as"],
  ["Bhutan", "Bhutan", "Thimphu", "as"],
  ["Brunei", "Brunei", "Bandar Seri Begawan", "as"],
  ["Cambodia", "Cambodia", "Phnom Penh", "as"],
  ["China", "China", "Beijing", "as"],
  ["Georgia", "Georgia", "Tbilisi", "as eu"],
  ["India", "India", "New Delhi", "as"],
  ["Indonesia", "Indonesia", "Jakarta", "as"],
  ["Iran", "Iran", "Tehran", "as me"],
  ["Iraq", "Iraq", "Baghdad", "as me"],
  ["Israel", "Israel", "Jerusalem", "as me"],
  ["Japan", "Japan", "Tokyo", "as"],
  ["Jordan", "Jordan", "Amman", "as me"],
  ["Kazakhstan", "Kazakhstan", "Astana", "as"],
  ["Kuwait", "Kuwait", "Kuwait City", "as me"],
  ["Kyrgyzstan", "Kyrgyzstan", "Bishkek", "as"],
  ["Laos", "Laos", "Vientiane", "as"],
  ["Lebanon", "Lebanon", "Beirut", "as me"],
  ["Malaysia", "Malaysia", "Kuala Lumpur", "as"],
  ["Maldives", "Maldives", "Malé", "as"],
  ["Mongolia", "Mongolia", "Ulaanbaatar", "as"],
  ["Myanmar", "Myanmar", "Naypyidaw", "as", ["Burma"], ["Nay Pyi Taw"]],
  ["Nepal", "Nepal", "Kathmandu", "as"],
  ["North Korea", "North Korea", "Pyongyang", "as"],
  ["Oman", "Oman", "Muscat", "as me"],
  ["Pakistan", "Pakistan", "Islamabad", "as"],
  ["Palestine", "Palestine", null, "as me", ["West Bank", "Gaza"]],
  ["Philippines", "Philippines", "Manila", "as"],
  ["Qatar", "Qatar", "Doha", "as me"],
  ["Saudi Arabia", "Saudi Arabia", "Riyadh", "as me"],
  ["Singapore", "Singapore", "Singapore", "as"],
  ["South Korea", "South Korea", "Seoul", "as"],
  ["Sri Lanka", "Sri Lanka", "Sri Jayawardenepura Kotte", "as", [], ["Colombo", "Kotte"]],
  ["Syria", "Syria", "Damascus", "as me"],
  ["Taiwan", "Taiwan", "Taipei", "as"],
  ["Tajikistan", "Tajikistan", "Dushanbe", "as"],
  ["Thailand", "Thailand", "Bangkok", "as"],
  ["Timor-Leste", "Timor-Leste", "Dili", "as", ["East Timor"]],
  ["Turkey", "Turkey", "Ankara", "as eu me", ["Turkiye", "Türkiye"]],
  ["Turkmenistan", "Turkmenistan", "Ashgabat", "as"],
  ["United Arab Emirates", "United Arab Emirates", "Abu Dhabi", "as me", ["UAE"]],
  ["Uzbekistan", "Uzbekistan", "Tashkent", "as"],
  ["Vietnam", "Vietnam", "Hanoi", "as"],
  ["Yemen", "Yemen", "Sanaa", "as me"],

  // North America
  ["Canada", "Canada", "Ottawa", "na"],
  ["United States of America", "United States", "Washington, D.C.", "na", ["USA", "US", "America", "United States of America"], ["Washington", "Washington DC"]],
  ["Mexico", "Mexico", "Mexico City", "na"],

  // Central America and the Caribbean (also part of the North America quiz)
  ["Belize", "Belize", "Belmopan", "na ca"],
  ["Costa Rica", "Costa Rica", "San José", "na ca"],
  ["El Salvador", "El Salvador", "San Salvador", "na ca"],
  ["Guatemala", "Guatemala", "Guatemala City", "na ca"],
  ["Honduras", "Honduras", "Tegucigalpa", "na ca"],
  ["Nicaragua", "Nicaragua", "Managua", "na ca"],
  ["Panama", "Panama", "Panama City", "na ca"],
  ["Antigua and Barb.", "Antigua and Barbuda", "St. John's", "na ca", ["Antigua"], ["Saint John's"]],
  ["Bahamas", "The Bahamas", "Nassau", "na ca", ["Bahamas"]],
  ["Barbados", "Barbados", "Bridgetown", "na ca"],
  ["Cuba", "Cuba", "Havana", "na ca"],
  ["Dominica", "Dominica", "Roseau", "na ca"],
  ["Dominican Rep.", "Dominican Republic", "Santo Domingo", "na ca"],
  ["Grenada", "Grenada", "St. George's", "na ca", [], ["Saint George's"]],
  ["Haiti", "Haiti", "Port-au-Prince", "na ca"],
  ["Jamaica", "Jamaica", "Kingston", "na ca"],
  ["St. Kitts and Nevis", "Saint Kitts and Nevis", "Basseterre", "na ca", ["St Kitts and Nevis", "St Kitts"]],
  ["Saint Lucia", "Saint Lucia", "Castries", "na ca", ["St Lucia"]],
  ["St. Vin. and Gren.", "Saint Vincent and the Grenadines", "Kingstown", "na ca", ["St Vincent and the Grenadines", "Saint Vincent", "St Vincent"]],
  ["Trinidad and Tobago", "Trinidad and Tobago", "Port of Spain", "na ca", ["Trinidad"]],

  // South America
  ["Argentina", "Argentina", "Buenos Aires", "sa"],
  ["Bolivia", "Bolivia", "Sucre", "sa", [], ["La Paz"]],
  ["Brazil", "Brazil", "Brasília", "sa"],
  ["Chile", "Chile", "Santiago", "sa"],
  ["Colombia", "Colombia", "Bogotá", "sa"],
  ["Ecuador", "Ecuador", "Quito", "sa"],
  ["Guyana", "Guyana", "Georgetown", "sa"],
  ["Paraguay", "Paraguay", "Asunción", "sa"],
  ["Peru", "Peru", "Lima", "sa"],
  ["Suriname", "Suriname", "Paramaribo", "sa"],
  ["Uruguay", "Uruguay", "Montevideo", "sa"],
  ["Venezuela", "Venezuela", "Caracas", "sa"],

  // Oceania
  ["Australia", "Australia", "Canberra", "oc"],
  ["Fiji", "Fiji", "Suva", "oc"],
  ["Kiribati", "Kiribati", "Tarawa", "oc", [], ["South Tarawa"]],
  ["Marshall Is.", "Marshall Islands", "Majuro", "oc"],
  ["Micronesia", "Micronesia", "Palikir", "oc", ["Federated States of Micronesia"]],
  ["Nauru", "Nauru", "Yaren", "oc"],
  ["New Zealand", "New Zealand", "Wellington", "oc"],
  ["Palau", "Palau", "Ngerulmud", "oc"],
  ["Papua New Guinea", "Papua New Guinea", "Port Moresby", "oc", ["PNG"]],
  ["Samoa", "Samoa", "Apia", "oc"],
  ["Solomon Is.", "Solomon Islands", "Honiara", "oc"],
  ["Tonga", "Tonga", "Nukuʻalofa", "oc"],
  ["Vanuatu", "Vanuatu", "Port Vila", "oc"]
];

// China's provinces, for the China maps: [name (same as in data/china-provinces.json), capital, other accepted names]
var PROVINCE_LIST = [
  ["Anhui", "Hefei"],
  ["Beijing", null],
  ["Chongqing", null],
  ["Fujian", "Fuzhou"],
  ["Gansu", "Lanzhou"],
  ["Guangdong", "Guangzhou", ["Canton"]],
  ["Guangxi", "Nanning"],
  ["Guizhou", "Guiyang"],
  ["Hainan", "Haikou"],
  ["Hebei", "Shijiazhuang"],
  ["Heilongjiang", "Harbin"],
  ["Henan", "Zhengzhou"],
  ["Hubei", "Wuhan"],
  ["Hunan", "Changsha"],
  ["Inner Mongolia", "Hohhot"],
  ["Jiangsu", "Nanjing"],
  ["Jiangxi", "Nanchang"],
  ["Jilin", "Changchun"],
  ["Liaoning", "Shenyang"],
  ["Ningxia", "Yinchuan"],
  ["Qinghai", "Xining"],
  ["Shaanxi", "Xi'an"],
  ["Shandong", "Jinan"],
  ["Shanghai", null],
  ["Shanxi", "Taiyuan"],
  ["Sichuan", "Chengdu"],
  ["Tianjin", null],
  ["Tibet", "Lhasa", ["Xizang"]],
  ["Xinjiang", "Ürümqi"],
  ["Yunnan", "Kunming"],
  ["Zhejiang", "Hangzhou"]
];

// Pieces of the map that are drawn as part of another country (so clicking them counts as that country)
var MAP_PARTS = {
  "Somaliland": "Somalia",
  "N. Cyprus": "Cyprus"
};

// Turn the list into objects, looked up by the map name
var COUNTRIES = {};
for (var i = 0; i < COUNTRY_LIST.length; i++) {
  var row = COUNTRY_LIST[i];
  COUNTRIES[row[0]] = {
    id: row[0],
    name: row[1],
    capital: row[2],
    regions: row[3].split(" "),
    aliases: row[4] || [],
    capitalAliases: row[5] || []
  };
}

for (var v = 0; v < PROVINCE_LIST.length; v++) {
  var province = PROVINCE_LIST[v];
  COUNTRIES[province[0]] = {
    id: province[0],
    name: province[0],
    capital: province[1],
    regions: ["cn"],
    aliases: province[2] || [],
    capitalAliases: [],
    isProvince: true
  };
}

// ===== Regions =====
// bounds = [west longitude, south latitude, east longitude, north latitude] the map zooms to.
// projection = how the round Earth is flattened for that part of the world.
var REGIONS = {
  af: { name: "Africa", blurb: "All 54 countries plus Western Sahara", bounds: [-26, -36, 58, 38], projection: "mercator" },
  as: { name: "Asia", blurb: "East, South, Southeast, Central, and Southwest Asia", bounds: [26, -11, 150, 58], projection: "azimuthal", center: [90, 28] },
  eu: { name: "Europe", blurb: "Including Russia, Turkey, and the Caucasus", bounds: [-25, 34, 48, 71], projection: "conic", center: [15, 52] },
  me: { name: "Middle East", blurb: "Southwest Asia and Egypt", bounds: [24, 11, 64, 43], projection: "mercator" },
  na: { name: "North America", blurb: "Canada to Panama, plus the Caribbean", bounds: [-170, 6, -52, 72], projection: "azimuthal", center: [-95, 42] },
  ca: { name: "Central America & Caribbean", blurb: "Belize to Panama and the island countries", bounds: [-93, 7, -59, 27], projection: "mercator" },
  sa: { name: "South America", blurb: "All 12 countries", bounds: [-93, -56, -30, 13], projection: "mercator" },
  oc: { name: "Oceania", blurb: "Australia, New Zealand, and the Pacific islands", bounds: [110, -48, 195, 14], projection: "mercator" },
  world: { name: "Whole World", blurb: "Every country in Grove", bounds: [-180, -58, 180, 84], projection: "world" }
};

// Smaller maps, so you can learn a few at a time. "list" has the map names of the countries on it.
// To add one, add it here and put its key in REGION_GROUPS.
var SUBREGIONS = {
  "af-north": { name: "North Africa", bounds: [-18, 8, 39, 38],
    list: ["Algeria", "Egypt", "Libya", "Morocco", "Sudan", "Tunisia", "W. Sahara"] },
  "af-west": { name: "West Africa", bounds: [-26, 3, 17, 28],
    list: ["Benin", "Burkina Faso", "Cabo Verde", "Côte d'Ivoire", "Gambia", "Ghana", "Guinea", "Guinea-Bissau",
      "Liberia", "Mali", "Mauritania", "Niger", "Nigeria", "Senegal", "Sierra Leone", "Togo"] },
  "af-central": { name: "Central Africa", bounds: [4, -19, 32, 24],
    list: ["Angola", "Cameroon", "Central African Rep.", "Chad", "Congo", "Dem. Rep. Congo", "Eq. Guinea", "Gabon",
      "São Tomé and Principe"] },
  "af-east": { name: "East Africa", bounds: [21, -27, 59, 19],
    list: ["Burundi", "Comoros", "Djibouti", "Eritrea", "Ethiopia", "Kenya", "Madagascar", "Malawi", "Mauritius",
      "Mozambique", "Rwanda", "Seychelles", "Somalia", "S. Sudan", "Tanzania", "Uganda", "Zambia", "Zimbabwe"] },
  "af-south": { name: "Southern Africa", bounds: [11, -35.5, 34, -16],
    list: ["Botswana", "eSwatini", "Lesotho", "Namibia", "South Africa"] },

  "as-east": { name: "East Asia", bounds: [73, 18, 146, 54],
    list: ["China", "Japan", "Mongolia", "North Korea", "South Korea", "Taiwan"] },
  "as-southeast": { name: "Southeast Asia", bounds: [92, -11, 141, 29],
    list: ["Brunei", "Cambodia", "Indonesia", "Laos", "Malaysia", "Myanmar", "Philippines", "Singapore", "Thailand",
      "Timor-Leste", "Vietnam"] },
  "as-south": { name: "South Asia", bounds: [60, -1, 98, 39],
    list: ["Afghanistan", "Bangladesh", "Bhutan", "India", "Maldives", "Nepal", "Pakistan", "Sri Lanka"] },
  "as-central": { name: "Central Asia & Caucasus", bounds: [39, 35, 88, 56],
    list: ["Armenia", "Azerbaijan", "Georgia", "Kazakhstan", "Kyrgyzstan", "Tajikistan", "Turkmenistan", "Uzbekistan"] },

  "eu-north": { name: "Northern Europe", bounds: [-25, 53, 32, 71.5],
    list: ["Denmark", "Estonia", "Finland", "Iceland", "Latvia", "Lithuania", "Norway", "Sweden"] },
  "eu-west": { name: "Western Europe", bounds: [-11, 41, 18, 60],
    list: ["Austria", "Belgium", "France", "Germany", "Ireland", "Liechtenstein", "Luxembourg", "Monaco", "Netherlands",
      "Switzerland", "United Kingdom"] },
  "eu-south": { name: "Southern Europe", bounds: [-10, 34, 35, 48],
    list: ["Andorra", "Cyprus", "Greece", "Italy", "Malta", "Portugal", "San Marino", "Spain", "Vatican"] },
  "eu-east": { name: "Eastern Europe", bounds: [11, 43, 50, 61],
    list: ["Belarus", "Czechia", "Hungary", "Moldova", "Poland", "Romania", "Russia", "Slovakia", "Ukraine"] },
  "eu-balkans": { name: "The Balkans", bounds: [13, 34.5, 29, 47],
    list: ["Albania", "Bosnia and Herz.", "Bulgaria", "Croatia", "Greece", "Kosovo", "Macedonia", "Montenegro", "Serbia",
      "Slovenia"] },

  "ca-main": { name: "Mexico & Central America", bounds: [-118, 6, -76, 33],
    list: ["Belize", "Costa Rica", "El Salvador", "Guatemala", "Honduras", "Mexico", "Nicaragua", "Panama"] },
  "ca-islands": { name: "The Caribbean", bounds: [-85.5, 9.5, -55, 27.5],
    list: ["Antigua and Barb.", "Bahamas", "Barbados", "Cuba", "Dominica", "Dominican Rep.", "Grenada", "Haiti", "Jamaica",
      "St. Kitts and Nevis", "Saint Lucia", "St. Vin. and Gren.", "Trinidad and Tobago"] },

  "cn": { name: "All of China", bounds: [73, 17.5, 135.5, 54], provinces: true,
    list: PROVINCE_LIST.map(function (row) { return row[0]; }) },
  "cn-south": { name: "South China", bounds: [97, 17.8, 121, 30.5], provinces: true,
    list: ["Fujian", "Guangdong", "Guangxi", "Guizhou", "Hainan", "Hunan", "Jiangxi", "Yunnan"] },
  "cn-east": { name: "East China", bounds: [107.5, 26.8, 124, 35.5], provinces: true,
    list: ["Anhui", "Hubei", "Jiangsu", "Shanghai", "Zhejiang"] },
  "cn-north": { name: "North & Northeast China", bounds: [109.5, 31, 135.5, 54], provinces: true,
    list: ["Beijing", "Hebei", "Heilongjiang", "Henan", "Jilin", "Liaoning", "Shandong", "Shanxi", "Tianjin"] },
  "cn-west": { name: "West China", bounds: [73, 26, 127, 53.5], provinces: true,
    list: ["Chongqing", "Gansu", "Inner Mongolia", "Ningxia", "Qinghai", "Shaanxi", "Sichuan", "Tibet", "Xinjiang"] }
};
for (var key in SUBREGIONS) {
  SUBREGIONS[key].projection = "mercator";
  REGIONS[key] = SUBREGIONS[key];
}

// How the maps are grouped on the Grove home page
var REGION_GROUPS = [
  { name: "Africa", maps: ["af-north", "af-west", "af-central", "af-east", "af-south", "af"] },
  { name: "Asia", maps: ["as-east", "as-southeast", "as-south", "as-central", "me", "as"] },
  { name: "China's Provinces", maps: ["cn-south", "cn-east", "cn-north", "cn-west", "cn"] },
  { name: "Europe", maps: ["eu-north", "eu-west", "eu-south", "eu-east", "eu-balkans", "eu"] },
  { name: "The Americas", maps: ["ca-main", "ca-islands", "ca", "na", "sa"] },
  { name: "Oceania and the World", maps: ["oc", "world"] }
];

// The map after this one in its group, or null if it is the last
function nextRegion(regionKey) {
  for (var i = 0; i < REGION_GROUPS.length; i++) {
    var spot = REGION_GROUPS[i].maps.indexOf(regionKey);
    if (spot != -1) {
      return REGION_GROUPS[i].maps[spot + 1] || null;
    }
  }
  return null;
}

// What the things on a map are called: "country", "province", or "place" if it has both
function placeWord(regionKey) {
  var region = REGIONS[regionKey];
  return (region.mixed ? "place" : (region.provinces ? "province" : "country"));
}

function placeWords(regionKey) {
  return { country: "countries", province: "provinces", place: "places" }[placeWord(regionKey)];
}

// Turn the region from the web address into a key in REGIONS, or null if there is no such map.
// Several maps with commas between them, like "cn-west,cn-east", are put together into one new map.
function findRegion(text) {
  var wanted = (text || "").split(",");
  // In the order they are on the home page, so picking the same maps always gives the same best score
  var keys = [];
  REGION_GROUPS.forEach(function (group) {
    group.maps.forEach(function (key) {
      if (wanted.indexOf(key) != -1) {
        keys.push(key);
      }
    });
  });
  if (keys.length == 0) {
    return null;
  }
  var newKey = keys.join(",");
  if (REGIONS[newKey] != undefined) {
    return newKey;
  }

  var maps = keys.map(function (key) { return REGIONS[key]; });
  var ids = {};
  keys.forEach(function (key) {
    countriesIn(key).forEach(function (country) { ids[country.id] = true; });
  });
  var hasProvinces = maps.some(function (map) { return map.provinces; });
  if (hasProvinces) {
    delete ids["China"]; // its provinces are drawn instead
  }
  // A box around all of them
  var bounds = maps[0].bounds.slice();
  maps.forEach(function (map) {
    bounds[0] = Math.min(bounds[0], map.bounds[0]);
    bounds[1] = Math.min(bounds[1], map.bounds[1]);
    bounds[2] = Math.max(bounds[2], map.bounds[2]);
    bounds[3] = Math.max(bounds[3], map.bounds[3]);
  });
  var isHuge = (bounds[2] - bounds[0] > 150);
  REGIONS[newKey] = {
    name: (maps.length > 3 ? maps.length + " maps" : maps.map(function (map) { return map.name; }).join(" + ")),
    bounds: (isHuge ? REGIONS.world.bounds : bounds),
    projection: (isHuge ? "world" : "mercator"),
    provinces: hasProvinces,
    mixed: hasProvinces && maps.some(function (map) { return !map.provinces; }),
    list: Object.keys(ids)
  };
  return newKey;
}

// The countries (or provinces) quizzed in a region, A to Z
function countriesIn(regionKey) {
  var list = [];
  var region = REGIONS[regionKey];
  for (var id in COUNTRIES) {
    var country = COUNTRIES[id];
    var isHere;
    if (region.list != undefined) {
      isHere = (region.list.indexOf(id) != -1);
    } else if (regionKey == "world") {
      isHere = !country.isProvince;
    } else {
      isHere = (country.regions.indexOf(regionKey) != -1);
    }
    if (isHere) {
      list.push(country);
    }
  }
  list.sort(function (a, b) {
    return a.name.localeCompare(b.name);
  });
  return list;
}

// ===== Checking typed answers =====

// Lowercase, no accents, no punctuation, "st" for "saint", and no "the" in front,
// so "the bahamas", "Bahamas" and "BAHAMAS!" all match
function simplify(text) {
  return text
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\bsaint\b/g, "st")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^the /, "");
}

// How many letters you would have to change to get from one word to the other
function letterDistance(a, b) {
  var previous = [];
  for (var j = 0; j <= b.length; j++) {
    previous.push(j);
  }
  for (var i = 1; i <= a.length; i++) {
    var current = [i];
    for (var k = 1; k <= b.length; k++) {
      var change = (a.charAt(i - 1) == b.charAt(k - 1) ? 0 : 1);
      current.push(Math.min(previous[k] + 1, current[k - 1] + 1, previous[k - 1] + change));
    }
    previous = current;
  }
  return previous[b.length];
}

// True if what you typed matches one of the right answers (small typos are okay on long names)
function answerMatches(typed, rightAnswers) {
  var guess = simplify(typed);
  if (guess == "") {
    return false;
  }
  for (var i = 0; i < rightAnswers.length; i++) {
    var right = simplify(rightAnswers[i]);
    if (guess == right) {
      return true;
    }
    var allowed = (right.length >= 10 ? 2 : (right.length >= 5 ? 1 : 0));
    if (allowed > 0 && letterDistance(guess, right) <= allowed) {
      return true;
    }
  }
  return false;
}

// ===== Best scores (saved in this browser) =====

function bestKey(regionKey, mode, ask) {
  return "groveBest:" + regionKey + ":" + mode + ":" + ask;
}

// { score, seconds } or null
function loadBest(regionKey, mode, ask) {
  var saved = localStorage.getItem(bestKey(regionKey, mode, ask));
  if (saved == null) {
    return null;
  }
  try {
    return JSON.parse(saved);
  } catch (problem) {
    return null;
  }
}

// Saves the result if it is your best (higher score, or same score and faster). Gives back true if it was.
function saveBest(regionKey, mode, ask, score, seconds) {
  var best = loadBest(regionKey, mode, ask);
  if (best == null || score > best.score || (score == best.score && seconds < best.seconds)) {
    localStorage.setItem(bestKey(regionKey, mode, ask), JSON.stringify({ score: score, seconds: seconds }));
    return true;
  }
  return false;
}

// "1:05" from 65 seconds
function formatTime(seconds) {
  var minutes = Math.floor(seconds / 60);
  var rest = seconds % 60;
  return minutes + ":" + (rest < 10 ? "0" : "") + rest;
}
