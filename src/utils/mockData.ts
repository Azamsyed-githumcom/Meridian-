import type { Category, Product, SupplierProfile, User } from "./types.js";

// Product imagery is deliberately served from the same origin. The prior remote
// Pexels URLs added a DNS/TLS hop for every catalogue card and made browsing
// unreliable on constrained connections. These compressed WebP assets are
// reused by category to keep the demo catalogue fast and cache-friendly.
const pexels = (id: string | number) => {
  const assets = ["/images/ground-engaging.webp", "/images/hydraulics.webp", "/images/undercarriage.webp", "/images/engine.webp", "/images/drivetrain.webp", "/images/service-tools.webp"];
  return assets[Number(id) % assets.length];
};
const now = new Date().toISOString();

// Category imagery lives in /public/images so the same asset is reused by the
// homepage, the products index and every category page across the site.
// This list is the single source of truth for category names, descriptions,
// imagery, ordering and subcategories.
const categorySeeds: Array<[string, string, string, string, string[]]> = [
  ["ground-engaging", "Ground Engaging Tools", "Bucket teeth, adapters, cutting edges and wear parts that stay productive in the ground.", "/images/ground-engaging.webp", ["Bucket teeth", "Adapters", "Cutting edges", "Buckets"]],
  ["hydraulics", "Hydraulic Components", "Pumps, motors, valves and cylinders built for demanding duty cycles.", "/images/hydraulics.webp", ["Pumps", "Motors", "Valves", "Cylinders"]],
  ["undercarriage", "Undercarriage Parts", "Track chains, rollers, idlers and sprockets engineered to carry the load.", "/images/undercarriage.webp", ["Track chains", "Rollers", "Idlers", "Sprockets"]],
  ["engine", "Engine Parts", "Overhaul kits, fuel systems and turbochargers for off-highway fleets.", "/images/engine.webp", ["Overhaul kits", "Fuel systems", "Turbochargers", "Filters"]],
  ["drivetrain", "Drivetrain & Final Drive", "Final drives, travel motors, transmissions and axles for heavy haul fleets.", "/images/drivetrain.webp", ["Final drives", "Travel motors", "Transmission", "Axles"]],
  ["service-tools", "Service & Repair", "Specialty tools, seal kits and field-service equipment to keep fleets operational.", "/images/service-tools.webp", ["Seal kits", "Line boring", "Diagnostic tools", "Repair kits"]],
];
export const categories: Category[] = categorySeeds.map(([slug, name, description, imageUrl, subcategories], position) => ({ id: `cat-${slug}`, slug, name, description, imageUrl, position: position + 1, subcategories }));

type SupplierSeed = Omit<SupplierProfile, "id" | "userId" | "createdAt" | "updatedAt" | "user"> & { name: string; email: string };
const supplierSeeds: SupplierSeed[] = [
  { name: "Hammer Components", email: "parts@hammerindustrial.com", companyName: "Hammer Components", slug: "hammer-components", tagline: "Reliable replacement parts for hard-working fleets.", description: "An independent Canadian supplier of premium replacement components for construction, mining and forestry equipment.", location: "Edmonton, Alberta", country: "Canada", website: null, foundedYear: 2007, specialties: "Hydraulics, Final Drives, Undercarriage", logoUrl: "HI", heroImageUrl: pexels(34100276), verified: true },
  { name: "Apex Hydraulics", email: "sales@apexhydraulics.ca", companyName: "Apex Hydraulics", slug: "apex-hydraulics", tagline: "Fluid power, specified for uptime.", description: "Hydraulic component specialists supporting mobile equipment and industrial applications across North America.", location: "Calgary, Alberta", country: "Canada", website: null, foundedYear: 1998, specialties: "Pumps, Motors, Valves", logoUrl: "AH", heroImageUrl: pexels(36532643), verified: true },
  { name: "Iron Ridge Supply", email: "quotes@ironridge.ca", companyName: "Iron Ridge Supply", slug: "iron-ridge-supply", tagline: "Field-proven wear parts and assemblies.", description: "A heavy equipment parts partner focused on dependable fitment, responsive sourcing and practical fleet support.", location: "Kamloops, British Columbia", country: "Canada", website: null, foundedYear: 2012, specialties: "GET, Engine, Service Parts", logoUrl: "IR", heroImageUrl: pexels(31543919), verified: true },
];

export const suppliers: (SupplierProfile & SupplierSeed & { user: { products: Product[] } })[] = supplierSeeds.map((seed, index) => ({ ...seed, id: `supplier-${index + 1}`, userId: `supplier-user-${index + 1}`, createdAt: now, updatedAt: now, user: { products: [] } }));

// Ten products per category. Rows are grouped in the same order as the
// category list so the catalogue, filters and featured selection stay aligned.
const productSeeds = [
  // Ground Engaging Tools
  ["bucket-tooth-j460", "J460 Bucket Tooth", "High-penetration replacement tooth with a durable locking system.", "J460-1U0461", "ESCO", "CAT", "330 / 336", "Bucket Tooth", "ground-engaging", 2, "IN_STOCK", 29300854],
  ["j550-bucket-tooth", "J550 Bucket Tooth", "Heavy-duty penetration tooth for production excavators in abrasive ground.", "J550-1U0550", "ESCO", "CAT", "320 / 323", "Bucket Tooth", "ground-engaging", 2, "IN_STOCK", 35332792],
  ["twin-tiger-tooth-336", "Twin Tiger Bucket Tooth — 336", "Aggressive twin-point tooth for compacted and rocky digging conditions.", "TTT-336-1U3352", "ESCO", "CAT", "336D / 336E", "Bucket Tooth", "ground-engaging", 2, "LIMITED", 36650737],
  ["weld-on-adapter-j460", "Weld-On Adapter — J460", "Precision-cast adapter for J460 teeth with a reinforced nose profile.", "WA-J460-01", "ESCO", "CAT", "330 / 336", "Adapter", "ground-engaging", 2, "IN_STOCK", 27831390],
  ["bolt-on-cutting-edge-d6", "Bolt-On Cutting Edge — D6", "Heat-treated bolt-on cutting edge for dozer blades and grading applications.", "BOCE-D6-150", "Aftermarket", "CAT", "D6N / D6T", "Cutting Edge", "ground-engaging", 0, "LIMITED", 31543919],
  ["half-arrow-cutting-edge-d8", "Half Arrow Cutting Edge — D8", "Wear-resistant half arrow edge for aggressive dozer blade protection.", "HACE-D8-01", "Aftermarket", "CAT", "D8R / D8T", "Cutting Edge", "ground-engaging", 2, "ON_REQUEST", 34891691],
  ["dozer-end-bit-d6", "Dozer End Bit — D6", "Replaceable end bit that protects the blade corner in side-loading work.", "DEB-D6-01", "Aftermarket", "CAT", "D6N / D6T", "End Bit", "ground-engaging", 2, "IN_STOCK", 14484423],
  ["heavy-rock-bucket-980m", "Heavy Rock Bucket — 980M", "Reinforced wheel loader bucket configured for quarry and aggregate handling.", "RB-980M-5.5", "Iron Ridge", "CAT", "980M", "Loader Bucket", "ground-engaging", 0, "ON_REQUEST", 34100276],
  ["ripper-tooth-d8", "Ripper Tooth — D8", "Heavy-duty ripper tooth with pinned retainer for dozer ripping applications.", "RT-D8-6Y0359", "ESCO", "CAT", "D8R / D8T", "Ripper Tooth", "ground-engaging", 2, "IN_STOCK", 11973740],
  ["excavator-ripper-tooth-320", "Excavator Ripper Tooth — 320", "Pin-on ripper tooth for compact excavators working hard rock and frost.", "ERT-320-01", "Iron Ridge", "CAT", "320D / 320DL", "Ripper Tooth", "ground-engaging", 2, "LIMITED", 35735118],

  // Hydraulic Components
  ["k3v112dtp-hydraulic-pump", "K3V112DTP Hydraulic Pump", "High-efficiency replacement main pump assembly for excavator applications.", "K3V112DTP-9N24", "Kawasaki", "CAT", "320D / 320DL", "Hydraulic Pump", "hydraulics", 1, "IN_STOCK", 36532643],
  ["a10vso71-variable-piston-pump", "A10VSO71 Variable Piston Pump", "Variable displacement axial piston pump engineered for heavy-duty hydraulic circuits.", "A10VSO71DFR/31R", "Rexroth", "Volvo", "EC210 / EC220", "Hydraulic Pump", "hydraulics", 1, "LIMITED", 36237165],
  ["hydraulic-control-valve-320d", "Main Control Valve — 320D", "Precision-machined main control valve for smooth multi-function operation.", "MCV-320D-01", "Aftermarket", "CAT", "320D / 320DL", "Control Valve", "hydraulics", 1, "ON_REQUEST", 6876845],
  ["hydraulic-motor-m2x146", "M2X146 Hydraulic Motor", "Replacement swing motor core for high-torque excavator applications.", "M2X146-001", "Kawasaki", "CAT", "325D / 330D", "Hydraulic Motor", "hydraulics", 1, "LIMITED", 26861428],
  ["hpv118-hydraulic-pump", "HPV118 Hydraulic Pump", "High-pressure main pump assembly for Hitachi excavator hydraulic circuits.", "HPV118-001", "Kawasaki", "Hitachi", "ZX200 / ZX210", "Hydraulic Pump", "hydraulics", 1, "IN_STOCK", 36695775],
  ["a11vo130-piston-pump", "A11VO130 Piston Pump", "Variable displacement pump for high-flow mobile hydraulic systems.", "A11VO130DRS", "Rexroth", "Liebherr", "R924 / R926", "Hydraulic Pump", "hydraulics", 1, "LIMITED", 10733800],
  ["pilot-gear-pump-pc200", "Pilot Gear Pump — PC200", "Compact pilot pump supplying control pressure for Komatsu excavators.", "PG-PC200-705", "Komatsu", "Komatsu", "PC200-7 / PC200-8", "Pilot Pump", "hydraulics", 1, "IN_STOCK", 36463697],
  ["boom-cylinder-320d", "Boom Cylinder — 320D", "Complete boom cylinder assembly with seals and rod-end bushings.", "BC-320D-242", "Aftermarket", "CAT", "320D / 320DL", "Hydraulic Cylinder", "hydraulics", 1, "ON_REQUEST", 35735118],
  ["arm-cylinder-ec210", "Arm Cylinder — EC210", "Robust arm cylinder for Volvo crawler excavators in production applications.", "AC-EC210-146", "Aftermarket", "Volvo", "EC210B / EC210C", "Hydraulic Cylinder", "hydraulics", 1, "LIMITED", 34891691],
  ["swing-motor-sk200", "Swing Motor — SK200", "Swing motor assembly with integrated relief valve for Kobelco excavators.", "SM-SK200-08", "Kawasaki", "Kobelco", "SK200-8 / SK210-8", "Swing Motor", "hydraulics", 1, "IN_STOCK", 39300771],

  // Undercarriage Parts
  ["excavator-track-chain-45l", "Excavator Track Chain 45L", "Sealed and lubricated track chain assembly supplied ready for installation.", "TC-45L-320", "ITR", "CAT", "320 / 320C", "Track Chain", "undercarriage", 2, "IN_STOCK", 31543919],
  ["bottom-roller-pc300", "Bottom Roller — PC300", "Heavy-duty single flange lower roller designed for high-cycle crawler use.", "BR-PC300-SF", "ITR", "Komatsu", "PC300-7 / PC300-8", "Track Roller", "undercarriage", 2, "IN_STOCK", 11973740],
  ["idler-group-336f", "Front Idler Group — 336F", "Complete front idler group with yoke and recoil spring compatibility.", "IG-336F-FR", "Aftermarket", "CAT", "336D / 336E / 336F", "Idler Group", "undercarriage", 0, "ON_REQUEST", 34100276],
  ["sprocket-segment-d8", "Sprocket Segment — D8", "Forged sprocket segment set for sustained dozer undercarriage performance.", "SS-D8-9W9358", "Berco", "CAT", "D8R / D8T", "Sprocket Segment", "undercarriage", 2, "IN_STOCK", 39300771],
  ["track-chain-49l-d6", "Track Chain 49L — D6", "Sealed and lubricated track chain for dozer undercarriage rebuilds.", "TC-49L-D6", "Berco", "CAT", "D6N / D6T", "Track Chain", "undercarriage", 2, "IN_STOCK", 27831390],
  ["carrier-roller-336f", "Carrier Roller — 336F", "Upper carrier roller that supports the track chain on excavator undercarriage.", "CR-336F-01", "ITR", "CAT", "336D / 336E / 336F", "Carrier Roller", "undercarriage", 2, "IN_STOCK", 34891691],
  ["track-shoe-600mm", "Track Shoe 600 mm — PC300", "Triple-grouser track shoe for stable traction in soft and mixed ground.", "TS-600-49", "Aftermarket", "Komatsu", "PC300 / PC350", "Track Shoe", "undercarriage", 2, "LIMITED", 14484423],
  ["recoil-spring-pc300", "Recoil Spring — PC300", "Recoil spring assembly that maintains correct track tension under load.", "RS-PC300-02", "Aftermarket", "Komatsu", "PC300-7 / PC300-8", "Recoil Spring", "undercarriage", 2, "ON_REQUEST", 35332792],
  ["track-adjuster-320d", "Track Adjuster — 320D", "Complete track adjuster with cylinder, valve and greasing point.", "TA-320D-01", "ITR", "CAT", "320D / 320DL", "Track Adjuster", "undercarriage", 2, "IN_STOCK", 29300854],
  ["sprocket-hub-d8", "Sprocket Hub — D8", "Heavy-duty sprocket hub for dozer final drive and undercarriage service.", "SH-D8-01", "Berco", "CAT", "D8R / D8T", "Sprocket Hub", "undercarriage", 2, "LIMITED", 36650737],

  // Engine Parts
  ["c9-engine-overhaul-kit", "C9 Engine Overhaul Kit", "Comprehensive rebuild kit with pistons, liners, bearings and full gasket set.", "C9-OH-3126", "FP Diesel", "CAT", "C9 / 336D", "Engine Overhaul Kit", "engine", 2, "IN_STOCK", 36463697],
  ["fuel-injector-qsl9", "Fuel Injector — QSL9", "Tested replacement fuel injector for Cummins QSL9 industrial engines.", "FI-QSL9-044512", "Bosch", "Komatsu", "WA380 / PC300", "Fuel System", "engine", 2, "LIMITED", 10733800],
  ["turbocharger-c13", "Turbocharger — C13", "Balanced replacement turbocharger assembly with installation gasket kit.", "TC-C13-10R2969", "Garrett", "CAT", "C13 / 345C", "Turbocharger", "engine", 2, "IN_STOCK", 36695775],
  ["cylinder-head-c9", "Cylinder Head — C9", "Reconditioned cylinder head assembly for CAT C9 industrial and marine engines.", "CH-C9-245-4871", "Aftermarket", "CAT", "C9 / 336D", "Cylinder Head", "engine", 2, "LIMITED", 35735118],
  ["c7-engine-overhaul-kit", "C7 Engine Overhaul Kit", "Complete rebuild kit with pistons, liners, gaskets and bearings for C7 engines.", "C7-OH-01", "FP Diesel", "CAT", "C7 / 325D", "Engine Overhaul Kit", "engine", 2, "IN_STOCK", 36237165],
  ["qsb67-fuel-injector", "Fuel Injector — QSB6.7", "Remanufactured injector for Cummins QSB6.7 industrial engine applications.", "FI-QSB67-01", "Bosch", "Cummins", "QSB6.7", "Fuel System", "engine", 2, "LIMITED", 36532643],
  ["c13-turbo-cartridge", "C13 Turbocharger Cartridge", "Balanced cartridge assembly for C13 turbocharger rebuilds.", "TCC-C13-01", "Garrett", "CAT", "C13 / 345C", "Turbocharger", "engine", 2, "IN_STOCK", 26861428],
  ["oil-cooler-c9", "Oil Cooler — C9", "Plate-and-fin oil cooler for C9 engine thermal management.", "OC-C9-01", "Aftermarket", "CAT", "C9 / 336D", "Oil Cooler", "engine", 2, "ON_REQUEST", 6876845],
  ["water-pump-qsl9", "Water Pump — QSL9", "Cast-iron water pump assembly with gasket for QSL9 engines.", "WP-QSL9-01", "Cummins", "Komatsu", "WA380 / PC300", "Water Pump", "engine", 2, "IN_STOCK", 39300771],
  ["egr-valve-c7", "EGR Valve — C7", "Electronic EGR valve for C7 emissions systems with mounting gasket.", "EGR-C7-01", "Aftermarket", "CAT", "C7 / 325D", "EGR Valve", "engine", 2, "LIMITED", 34100276],

  // Drivetrain & Final Drive
  ["travel-motor-ec210", "Travel Motor Assembly — EC210", "Complete travel motor with final drive gearing for crawler excavators.", "TM-EC210-04", "Aftermarket", "Volvo", "EC210B / EC210C", "Travel Motor", "drivetrain", 0, "IN_STOCK", 39300771],
  ["swing-reduction-gear-pc400", "Swing Reduction Gear — PC400", "Complete swing reduction gearbox assembly for excavator upper structure rotation.", "SRG-PC400-8", "Komatsu", "Komatsu", "PC400-7 / PC400-8", "Swing Drive", "drivetrain", 0, "ON_REQUEST", 34100276],
  ["final-drive-ec210", "Final Drive Assembly — EC210", "Complete final drive with planetary gearing for Volvo EC210 crawler excavators.", "FD-EC210-01", "Aftermarket", "Volvo", "EC210B / EC210C", "Final Drive", "drivetrain", 0, "IN_STOCK", 34891691],
  ["transmission-pump-980m", "Transmission Pump — 980M", "Charge pump assembly for wheel loader transmission and torque converter circuits.", "TP-980M-AT", "Aftermarket", "CAT", "980M", "Transmission Pump", "drivetrain", 0, "LIMITED", 11973740],
  ["travel-motor-pc300", "Travel Motor — PC300", "Complete travel motor with brake valve for Komatsu crawler excavators.", "TM-PC300-01", "Aftermarket", "Komatsu", "PC300-7 / PC300-8", "Travel Motor", "drivetrain", 0, "IN_STOCK", 31543919],
  ["final-drive-pc400", "Final Drive — PC400", "Planetary final drive assembly for PC400 production-class excavators.", "FD-PC400-01", "Aftermarket", "Komatsu", "PC400-7 / PC400-8", "Final Drive", "drivetrain", 0, "LIMITED", 14484423],
  ["swing-reduction-ec210", "Swing Reduction — EC210", "Swing gearbox and reduction assembly for Volvo EC210 upper structure.", "SR-EC210-01", "Aftermarket", "Volvo", "EC210B / EC210C", "Swing Drive", "drivetrain", 0, "ON_REQUEST", 27831390],
  ["transmission-control-valve-980m", "Transmission Control Valve — 980M", "Hydraulic control valve body for 980M wheel loader transmissions.", "TCV-980M-01", "Aftermarket", "CAT", "980M", "Transmission Valve", "drivetrain", 0, "IN_STOCK", 36463697],
  ["drive-axle-980m", "Drive Axle — 980M", "Heavy-duty front drive axle assembly for 980M wheel loaders.", "DA-980M-01", "Aftermarket", "CAT", "980M", "Axle", "drivetrain", 0, "LIMITED", 36237165],
  ["torque-converter-980m", "Torque Converter — 980M", "Remanufactured torque converter matched to 980M transmission ratios.", "TC-980M-01", "Aftermarket", "CAT", "980M", "Torque Converter", "drivetrain", 0, "ON_REQUEST", 6876845],

  // Service & Repair
  ["hydraulic-cylinder-seal-kit", "Boom Cylinder Seal Kit", "Premium seal kit for boom cylinder reseal and planned maintenance.", "SK-320D-BOOM", "Hallite", "CAT", "320D", "Seal Kit", "service-tools", 0, "IN_STOCK", 26861428],
  ["line-boring-welding-kit", "Portable Line Boring & Welding Kit", "Mobile line boring system for field repair of worn pivot bores.", "LBW-50-PRO", "Hammer Industrial", "Universal", "20–80 mm bores", "Line Boring", "service-tools", 0, "ON_REQUEST", 36695775],
  ["hydraulic-filter-kit-320d", "Hydraulic Filter Kit — 320D", "Complete return and pilot filter service kit for scheduled hydraulic maintenance.", "HFK-320D-SVC", "Donaldson", "CAT", "320D / 320DL", "Filter Kit", "service-tools", 2, "IN_STOCK", 35735118],
  ["track-press-tool-kit", "Track Press Tool Kit", "Portable pin and bushing press kit for field undercarriage service.", "TPK-100-FIELD", "Hammer Industrial", "Universal", "Track chains up to 190 mm", "Service Tool", "service-tools", 2, "ON_REQUEST", 10733800],
  ["swing-motor-seal-kit-320d", "Swing Motor Seal Kit — 320D", "Complete seal and gasket kit for 320D swing motor reseal.", "SK-320D-SWING", "Hallite", "CAT", "320D / 320DL", "Seal Kit", "service-tools", 0, "IN_STOCK", 6876845],
  ["travel-motor-seal-kit-ec210", "Travel Motor Seal Kit — EC210", "Premium seal kit for EC210 travel motor maintenance.", "SK-EC210-TM", "Hallite", "Volvo", "EC210B / EC210C", "Seal Kit", "service-tools", 0, "IN_STOCK", 36532643],
  ["cylinder-bench-test-kit", "Cylinder Bench Test Kit", "Bench-mounted test kit for hydraulic cylinder pressure and leak checks.", "CBT-100", "Hammer Industrial", "Universal", "Cylinders up to 200 mm", "Diagnostic Tool", "service-tools", 0, "ON_REQUEST", 36237165],
  ["bearing-heater-220v", "Bearing Heater — 220V", "Induction bearing heater for controlled installation of bearings up to 120 kg.", "BH-220", "Hammer Industrial", "Universal", "Bearings up to 120 kg", "Service Tool", "service-tools", 0, "LIMITED", 35332792],
  ["hydraulic-pressure-test-kit", "Hydraulic Pressure Test Kit", "Portable 0–600 bar test kit with gauges, hoses and adapters.", "HPT-600", "Hammer Industrial", "Universal", "0–600 bar", "Diagnostic Tool", "service-tools", 0, "IN_STOCK", 29300854],
  ["pin-bushing-press-set", "Pin & Bushing Press Set", "Field-ready press set for pins and bushings from 40 to 120 mm.", "PBPS-50", "Hammer Industrial", "Universal", "40–120 mm pins", "Service Tool", "service-tools", 2, "ON_REQUEST", 36650737],
] as const;

export const products: Product[] = productSeeds.map((seed, index) => {
  const [slug, name, summary, partNumber, manufacturer, equipmentBrand, equipmentModel, partType, categorySlug, supplierIndex, availability, imageId] = seed;
  const supplierProfile = suppliers[supplierIndex];
  const category = categories.find((item) => item.slug === categorySlug)!;
  const { user: _supplierProducts, name: _name, email: _email, ...supplierSummary } = supplierProfile;
  const product: Product = {
    id: `part-${index + 1}`,
    slug,
    name,
    summary,
    description: `${summary} Built for dependable fitment in severe-duty environments. Contact our parts specialists with your serial number for a confirmed application and current lead time.`,
    price: 0,
    currency: "CAD",
    moq: 1,
    leadTime: availability === "IN_STOCK" ? "Ships in 1–2 business days" : availability === "LIMITED" ? "3–7 business days" : "Request availability",
    origin: "Canada",
    status: "APPROVED",
    images: JSON.stringify([pexels(imageId), category.imageUrl]),
    specifications: JSON.stringify([
      { label: "Part number", value: partNumber },
      { label: "Part type", value: partType },
      { label: "Manufacturer", value: manufacturer },
      { label: "Equipment brand", value: equipmentBrand },
      { label: "Model compatibility", value: equipmentModel },
      { label: "Condition", value: "New replacement part" },
      { label: "Availability", value: availability.replace("_", " ") },
    ]),
    rejectionReason: null,
    views: 42 + index * 23,
    featured: index % 10 === 0,
    submittedAt: now,
    reviewedAt: now,
    createdAt: now,
    updatedAt: now,
    supplierId: supplierProfile.userId,
    categoryId: category.id,
    category,
    supplier: { id: supplierProfile.userId, name: supplierProfile.name, email: supplierProfile.email, company: supplierProfile.companyName, country: supplierProfile.country, createdAt: now, active: true, supplierProfile: supplierSummary },
    partNumber,
    manufacturer,
    equipmentBrand,
    equipmentModel,
    partType,
    availability,
  };
  supplierProfile.user.products.push(product);
  return product;
});

export const adminUser: User = { id: "admin-1", email: "admin@hammerindustrial.com", name: "Operations Admin", role: "ADMIN", company: "Hammer Components", phone: null, country: "Canada", city: "Edmonton", bio: null, avatarUrl: null, active: true, createdAt: now, updatedAt: now };
export const buyerUser: User = { id: "buyer-1", email: "fleet@demo.ca", name: "Fleet Manager", role: "BUYER", company: "Demo Heavy Equipment", phone: null, country: "Canada", city: "Edmonton", bio: null, avatarUrl: null, active: true, createdAt: now, updatedAt: now };
export const productBySlug = (slug: string) => products.find((product) => product.slug === slug);
export const supplierBySlug = (slug: string) => suppliers.find((supplier) => supplier.slug === slug);

