import type { Category, Product, SupplierProfile, User } from "./types.js";

const photo = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1600&q=85`;
const now = new Date().toISOString();

const categorySeeds: Array<[string, string, string, string, string[]]> = [
  ["hydraulics", "Hydraulic Systems", "Pumps, motors, valves and complete hydraulic solutions for demanding equipment.", "photo-1565008576549-57569a49371d", ["Hydraulic Pumps", "Hydraulic Motors", "Control Valves", "Cylinders"]],
  ["undercarriage", "Undercarriage", "Tracks, rollers, idlers and drive components built to carry the load.", "photo-1504307651254-35680f356dfd", ["Track Chains", "Rollers", "Idlers", "Sprockets"]],
  ["ground-engaging", "Ground Engaging Tools", "Buckets, teeth, adapters and wear components that stay productive in the ground.", "photo-1504917595217-d4dc5ebe6122", ["Bucket Teeth", "Adapters", "Cutting Edges", "Buckets"]],
  ["engine", "Engine Components", "Service-ready engine parts and overhaul kits for off-highway fleets.", "photo-1581092160607-ee22731b68b4", ["Overhaul Kits", "Fuel Systems", "Turbochargers", "Filters"]],
  ["drivetrain", "Drivetrain & Final Drive", "Final drives, transmissions and powertrain components for heavy duty equipment.", "photo-1519003722824-194d4455a60c", ["Final Drives", "Travel Motors", "Transmission", "Axles"]],
  ["service-tools", "Service & Repair", "Specialty tools and field-service equipment for keeping fleets operational.", "photo-1586864387967-d02ef85d93e8", ["Seal Kits", "Line Boring", "Diagnostic Tools", "Repair Kits"]],
];
export const categories: Category[] = categorySeeds.map(([slug, name, description, imageId, subcategories], position) => ({ id: `cat-${slug}`, slug, name, description, imageUrl: photo(imageId), position: position + 1, subcategories }));

type SupplierSeed = Omit<SupplierProfile, "id" | "userId" | "createdAt" | "updatedAt" | "user"> & { name: string; email: string };
const supplierSeeds: SupplierSeed[] = [
  { name: "Northstar Components", email: "parts@northstarcomponents.ca", companyName: "Northstar Components", slug: "northstar-components", tagline: "Reliable replacement parts for hard-working fleets.", description: "An independent Canadian supplier of premium replacement components for construction, mining and forestry equipment.", location: "Edmonton, Alberta", country: "Canada", website: null, foundedYear: 2007, specialties: "Hydraulics, Final Drives, Undercarriage", logoUrl: "NC", heroImageUrl: photo("photo-1504307651254-35680f356dfd"), verified: true },
  { name: "Apex Hydraulics", email: "sales@apexhydraulics.ca", companyName: "Apex Hydraulics", slug: "apex-hydraulics", tagline: "Fluid power, specified for uptime.", description: "Hydraulic component specialists supporting mobile equipment and industrial applications across North America.", location: "Calgary, Alberta", country: "Canada", website: null, foundedYear: 1998, specialties: "Pumps, Motors, Valves", logoUrl: "AH", heroImageUrl: photo("photo-1565008576549-57569a49371d"), verified: true },
  { name: "Iron Ridge Supply", email: "quotes@ironridge.ca", companyName: "Iron Ridge Supply", slug: "iron-ridge-supply", tagline: "Field-proven wear parts and assemblies.", description: "A heavy equipment parts partner focused on dependable fitment, responsive sourcing and practical fleet support.", location: "Kamloops, British Columbia", country: "Canada", website: null, foundedYear: 2012, specialties: "GET, Engine, Service Parts", logoUrl: "IR", heroImageUrl: photo("photo-1504917595217-d4dc5ebe6122"), verified: true },
];

export const suppliers: (SupplierProfile & SupplierSeed & { user: { products: Product[] } })[] = supplierSeeds.map((seed, index) => ({ ...seed, id: `supplier-${index + 1}`, userId: `supplier-user-${index + 1}`, createdAt: now, updatedAt: now, user: { products: [] } }));

const productSeeds = [
  ["k3v112dtp-hydraulic-pump", "K3V112DTP Hydraulic Pump", "High-efficiency replacement main pump assembly for excavator applications.", "K3V112DTP-9N24", "Kawasaki", "CAT", "320D / 320DL", "Hydraulic Pump", "hydraulics", 1, "IN_STOCK", "photo-1565008576549-57569a49371d"],
  ["a10vso71-variable-piston-pump", "A10VSO71 Variable Piston Pump", "Variable displacement axial piston pump engineered for heavy-duty hydraulic circuits.", "A10VSO71DFR/31R", "Rexroth", "Volvo", "EC210 / EC220", "Hydraulic Pump", "hydraulics", 1, "LIMITED", "photo-1581092795360-fd1ca04f0952"],
  ["travel-motor-ec210", "Travel Motor Assembly — EC210", "Complete travel motor with final drive gearing for crawler excavators.", "TM-EC210-04", "Aftermarket", "Volvo", "EC210B / EC210C", "Travel Motor", "drivetrain", 0, "IN_STOCK", "photo-1519003722824-194d4455a60c"],
  ["excavator-track-chain-45l", "Excavator Track Chain 45L", "Sealed and lubricated track chain assembly supplied ready for installation.", "TC-45L-320", "ITR", "CAT", "320 / 320C", "Track Chain", "undercarriage", 2, "IN_STOCK", "photo-1504307651254-35680f356dfd"],
  ["bottom-roller-pc300", "Bottom Roller — PC300", "Heavy-duty single flange lower roller designed for high-cycle crawler use.", "BR-PC300-SF", "ITR", "Komatsu", "PC300-7 / PC300-8", "Track Roller", "undercarriage", 2, "IN_STOCK", "photo-1575936123452-b67c3203c357"],
  ["idler-group-336f", "Front Idler Group — 336F", "Complete front idler group with yoke and recoil spring compatibility.", "IG-336F-FR", "Aftermarket", "CAT", "336D / 336E / 336F", "Idler Group", "undercarriage", 0, "ON_REQUEST", "photo-1504307651254-35680f356dfd"],
  ["bucket-tooth-j460", "J460 Bucket Tooth", "High-penetration replacement tooth with durable locking system.", "J460-1U0461", "ESCO", "CAT", "330 / 336", "Bucket Tooth", "ground-engaging", 2, "IN_STOCK", "photo-1504917595217-d4dc5ebe6122"],
  ["bolt-on-cutting-edge-d6", "Bolt-On Cutting Edge — D6", "Heat-treated bolt-on cutting edge for dozer blades and grading applications.", "BOCE-D6-150", "Aftermarket", "CAT", "D6N / D6T", "Cutting Edge", "ground-engaging", 0, "LIMITED", "photo-1531058020387-3be344556be6"],
  ["c9-engine-overhaul-kit", "C9 Engine Overhaul Kit", "Comprehensive rebuild kit with pistons, liners, bearings and full gasket set.", "C9-OH-3126", "FP Diesel", "CAT", "C9 / 336D", "Engine Overhaul Kit", "engine", 2, "IN_STOCK", "photo-1581092160607-ee22731b68b4"],
  ["fuel-injector-qsl9", "Fuel Injector — QSL9", "Tested replacement fuel injector for Cummins QSL9 industrial engines.", "FI-QSL9-044512", "Bosch", "Komatsu", "WA380 / PC300", "Fuel System", "engine", 2, "LIMITED", "photo-1496247749665-49cf5b1022e9"],
  ["hydraulic-control-valve-320d", "Main Control Valve — 320D", "Precision-machined main control valve for smooth multi-function operation.", "MCV-320D-01", "Aftermarket", "CAT", "320D / 320DL", "Control Valve", "hydraulics", 1, "ON_REQUEST", "photo-1581092795360-fd1ca04f0952"],
  ["swing-reduction-gear-pc400", "Swing Reduction Gear — PC400", "Complete swing reduction gearbox assembly for excavator upper structure rotation.", "SRG-PC400-8", "Komatsu", "Komatsu", "PC400-7 / PC400-8", "Swing Drive", "drivetrain", 0, "ON_REQUEST", "photo-1519003722824-194d4455a60c"],
  ["hydraulic-cylinder-seal-kit", "Boom Cylinder Seal Kit", "Premium seal kit for boom cylinder reseal and planned maintenance.", "SK-320D-BOOM", "Hallite", "CAT", "320D", "Seal Kit", "service-tools", 1, "IN_STOCK", "photo-1586864387967-d02ef85d93e8"],
  ["line-boring-welding-kit", "Portable Line Boring & Welding Kit", "Mobile line boring system for field repair of worn pivot bores.", "LBW-50-PRO", "Northstar", "Universal", "20–80 mm bores", "Line Boring", "service-tools", 0, "ON_REQUEST", "photo-1586864387967-d02ef85d93e8"],
  ["hydraulic-motor-m2x146", "M2X146 Hydraulic Motor", "Replacement swing motor core for high-torque excavator applications.", "M2X146-001", "Kawasaki", "CAT", "325D / 330D", "Hydraulic Motor", "hydraulics", 1, "LIMITED", "photo-1565008576549-57569a49371d"],
  ["sprocket-segment-d8", "Sprocket Segment — D8", "Forged sprocket segment set for sustained dozer undercarriage performance.", "SS-D8-9W9358", "Berco", "CAT", "D8R / D8T", "Sprocket Segment", "undercarriage", 2, "IN_STOCK", "photo-1531058020387-3be344556be6"],
  ["rock-bucket-980m", "Heavy Rock Bucket — 980M", "Reinforced wheel loader bucket configured for quarry and aggregate handling.", "RB-980M-5.5", "Iron Ridge", "CAT", "980M", "Loader Bucket", "ground-engaging", 0, "ON_REQUEST", "photo-1504917595217-d4dc5ebe6122"],
  ["turbocharger-c13", "Turbocharger — C13", "Balanced replacement turbocharger assembly with installation gasket kit.", "TC-C13-10R2969", "Garrett", "CAT", "C13 / 345C", "Turbocharger", "engine", 2, "IN_STOCK", "photo-1581092160607-ee22731b68b4"],
] as const;

export const products: Product[] = productSeeds.map((seed, index) => {
  const [slug, name, summary, partNumber, manufacturer, equipmentBrand, equipmentModel, partType, categorySlug, supplierIndex, availability, imageId] = seed;
  const supplierProfile = suppliers[supplierIndex];
  const category = categories.find((item) => item.slug === categorySlug)!;
  const { user: _supplierProducts, name: _name, email: _email, ...supplierSummary } = supplierProfile;
  const product: Product = { id: `part-${index + 1}`, slug, name, summary, description: `${summary} Built for dependable fitment in severe-duty environments. Contact our parts specialists with your serial number for a confirmed application and current lead time.`, price: 0, currency: "CAD", moq: 1, leadTime: availability === "IN_STOCK" ? "Ships in 1–2 business days" : availability === "LIMITED" ? "3–7 business days" : "Request availability", origin: "Canada", status: "APPROVED", images: JSON.stringify([photo(imageId), category.imageUrl]), specifications: JSON.stringify([{ label: "Part number", value: partNumber }, { label: "Manufacturer", value: manufacturer }, { label: "Equipment brand", value: equipmentBrand }, { label: "Model compatibility", value: equipmentModel }, { label: "Condition", value: "New replacement part" }, { label: "Availability", value: availability.replace("_", " ") }]), rejectionReason: null, views: 42 + index * 23, featured: index < 6, submittedAt: now, reviewedAt: now, createdAt: now, updatedAt: now, supplierId: supplierProfile.userId, categoryId: category.id, category, supplier: { id: supplierProfile.userId, name: supplierProfile.name, email: supplierProfile.email, company: supplierProfile.companyName, country: supplierProfile.country, createdAt: now, active: true, supplierProfile: supplierSummary }, partNumber, manufacturer, equipmentBrand, equipmentModel, partType, availability };
  supplierProfile.user.products.push(product); return product;
});

export const adminUser: User = { id: "admin-1", email: "admin@northstarparts.ca", name: "Operations Admin", role: "ADMIN", company: "Northstar Components", phone: null, country: "Canada", city: "Edmonton", bio: null, avatarUrl: null, active: true, createdAt: now, updatedAt: now };
export const buyerUser: User = { id: "buyer-1", email: "fleet@demo.ca", name: "Fleet Manager", role: "BUYER", company: "Demo Heavy Equipment", phone: null, country: "Canada", city: "Edmonton", bio: null, avatarUrl: null, active: true, createdAt: now, updatedAt: now };
export const productBySlug = (slug: string) => products.find((product) => product.slug === slug);
export const supplierBySlug = (slug: string) => suppliers.find((supplier) => supplier.slug === slug);
