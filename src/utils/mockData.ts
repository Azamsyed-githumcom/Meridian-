import type { Category, Product, SupplierProfile, User } from "./types.js";

const image = (id: string) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&crop=entropy&w=1800&q=88`;

const now = new Date().toISOString();

export const categories: Category[] = [
  ["furniture", "Furniture", "Seating, storage and tables made for contract and residential settings.", "photo-1567538096630-e0c55bd6374c"],
  ["lighting", "Lighting", "Pendants, task lights and ambient fixtures from independent workshops.", "photo-1507473885765-e6ed057f782c"],
  ["tableware", "Tableware", "Ceramics and service objects built for the daily rhythm of hospitality.", "photo-1519947486511-46149fa0a254"],
  ["textiles", "Textiles", "Woven cloth, felt and soft furnishings with traceable origins.", "photo-1524758631624-e2822e304c36"],
  ["tools", "Tools & Hardware", "Precision instruments and workshop equipment for working professionals.", "photo-1452860606245-08befc0ff44b"],
  ["electronics", "Electronics", "Audio, computing and field equipment considered down to the component.", "photo-1583394838336-acd977736f90"],
  ["packaging", "Packaging", "Protective systems and paper-based packaging for modern supply chains.", "photo-1602143407151-7111542de6e8"],
].map(([slug, name, description, photo], position) => ({
  id: `cat-${slug}`, slug, name, description, imageUrl: image(photo), position: position + 1,
}));

type SupplierSeed = Omit<SupplierProfile, "id" | "userId" | "createdAt" | "updatedAt" | "user"> & { name: string; email: string };
const supplierSeeds: SupplierSeed[] = [
  { name: "Freja Lind", email: "freja@ateliernorre.com", companyName: "Atelier Nørre", slug: "atelier-norre", tagline: "Furniture with a northern accent.", description: "A Copenhagen workshop producing considered furniture in small runs, using FSC-certified oak, recycled steel and traditional joinery.", location: "Copenhagen, Denmark", country: "Denmark", website: "https://ateliernorre.com", foundedYear: 2014, specialties: "Furniture, Lighting, Contract", logoUrl: "AN", heroImageUrl: image("photo-1567538096630-e0c55bd6374c"), verified: true },
  { name: "Kenji Mori", email: "kenji@kantoindustrial.jp", companyName: "Kanto Industrial Works", slug: "kanto-industrial-works", tagline: "Precision tools for people who make things.", description: "A third-generation Osaka manufacturer of hand tools and workshop systems, calibrated and certified in house.", location: "Osaka, Japan", country: "Japan", website: "https://kantoindustrial.jp", foundedYear: 1968, specialties: "Tools, Hardware, Workshop", logoUrl: "KI", heroImageUrl: image("photo-1452860606245-08befc0ff44b"), verified: true },
  { name: "Camille Rousseau", email: "camille@maisonsable.fr", companyName: "Maison Sable", slug: "maison-sable", tagline: "The everyday table, made remarkable.", description: "A Lyon ceramic studio creating durable tableware for restaurants and retailers in carefully developed small batches.", location: "Lyon, France", country: "France", website: "https://maisonsable.fr", foundedYear: 2009, specialties: "Ceramics, Tableware, Hospitality", logoUrl: "MS", heroImageUrl: image("photo-1519947486511-46149fa0a254"), verified: true },
  { name: "Lukas Brandt", email: "lukas@velaaudio.de", companyName: "Vela Audio Studio", slug: "vela-audio-studio", tagline: "Sound tools with nothing to hide.", description: "Berlin audio engineers building monitors and recorders for broadcasters, studios and field teams.", location: "Berlin, Germany", country: "Germany", website: "https://velaaudio.de", foundedYear: 2016, specialties: "Audio, Broadcast, Electronics", logoUrl: "VA", heroImageUrl: image("photo-1583394838336-acd977736f90"), verified: true },
  { name: "Sophie Hart", email: "sophie@formandfield.com", companyName: "Form & Field", slug: "form-field", tagline: "Workspaces that feel inhabited.", description: "A Melbourne studio making practical objects for contemporary workplaces in long-lasting small quantities.", location: "Melbourne, Australia", country: "Australia", website: "https://formandfield.com", foundedYear: 2017, specialties: "Workspace, Accessories, Furniture", logoUrl: "FF", heroImageUrl: image("photo-1497366754035-f200968a6e72"), verified: true },
];

export const suppliers: (SupplierProfile & SupplierSeed & { user: { products: Product[] } })[] = supplierSeeds.map((seed, index) => ({
  ...seed, id: `supplier-${index + 1}`, userId: `supplier-user-${index + 1}`, createdAt: now, updatedAt: now, user: { products: [] },
}));

const productSeeds = [
  ["s-ren-lounge-chair", "Søren Lounge Chair", "Solid oak lounge chair with a hand-woven paper cord seat.", 640, 12, "6–8 weeks", "furniture", 0, "photo-1503602642458-232111445657", true],
  ["arched-oak-sideboard", "Arched Oak Sideboard", "A low sideboard with arched fronts and adjustable interior shelving.", 1180, 6, "8–10 weeks", "furniture", 0, "photo-1598300056393-4aac492f4344", false],
  ["arc-floor-lamp", "Arc Floor Lamp", "A weighted brass floor lamp with a wide, quiet pool of light.", 340, 15, "5–7 weeks", "lighting", 0, "photo-1507473885765-e6ed057f782c", true],
  ["precision-torque-driver-kd-12", "Precision Torque Driver KD-12", "Calibrated torque driver with twelve interchangeable bits.", 96, 40, "3–4 weeks", "tools", 1, "photo-1452860606245-08befc0ff44b", true],
  ["rill-service-set", "Rill Service Set", "Stackable porcelain place settings designed for daily service.", 128, 24, "5 weeks", "tableware", 2, "photo-1519947486511-46149fa0a254", true],
  ["rill-carafe", "Rill Carafe", "Hand-thrown stoneware carafe with a satin glaze.", 58, 48, "4–5 weeks", "tableware", 2, "photo-1544816155-12df9643f363", false],
  ["vela-monitor-sm-2", "Vela Monitor SM-2", "Nearfield reference monitor for studio and broadcast work.", 840, 8, "6 weeks", "electronics", 3, "photo-1583394838336-acd977736f90", true],
  ["aluminium-envelope-14", "Aluminium Envelope 14", "A milled aluminium laptop sleeve with a felt-lined interior.", 189, 30, "4 weeks", "electronics", 4, "photo-1560343090-f0409e92791a", true],
  ["mono-task-stool", "Mono Task Stool", "A low-maintenance stool for studios and workshop floors.", 210, 20, "4–5 weeks", "furniture", 4, "photo-1494438639946-1ebd1d20bf85", false],
  ["recycled-kraft-mailer", "Recycled Kraft Mailer", "A padded mailer made entirely from recycled paper.", 0.38, 10000, "2–3 weeks", "packaging", 1, "photo-1594633312681-425c7b97ccd1", true],
] as const;

export const products: Product[] = productSeeds.map((seed, index) => {
  const [slug, name, summary, price, moq, leadTime, categorySlug, supplierIndex, photo, featured] = seed;
  const supplierProfile = suppliers[supplierIndex];
  const { user: _supplierProducts, name: _supplierName, email: _supplierEmail, ...supplierSummary } = supplierProfile;
  const category = categories.find((item) => item.slug === categorySlug)!;
  const images = [image(photo), supplierProfile.heroImageUrl, category.imageUrl].filter(Boolean);
  const product = {
    id: `product-${index + 1}`, slug, name, summary,
    description: `${summary} Made in small production runs with clear lead times and practical trade specifications for buyers and project teams.`,
    price, currency: "USD", moq, leadTime, origin: supplierProfile.country, status: "APPROVED", images: JSON.stringify(images),
    specifications: JSON.stringify([{ label: "Material", value: "Selected, traceable materials" }, { label: "Production", value: "Small-batch production" }, { label: "Origin", value: supplierProfile.country }]),
    rejectionReason: null, views: 120 + index * 57, featured, submittedAt: now, reviewedAt: now, createdAt: now, updatedAt: now,
    supplierId: supplierProfile.userId, categoryId: category.id, category,
    supplier: { id: supplierProfile.userId, name: supplierProfile.name, email: supplierProfile.email, company: supplierProfile.companyName, country: supplierProfile.country, createdAt: now, active: true, supplierProfile: supplierSummary },
  } as Product;
  supplierProfile.user.products.push(product);
  return product;
});

export const adminUser: User = { id: "admin-1", email: "admin@meridian.trade", name: "Ada Whitfield", role: "ADMIN", company: "Meridian Trade", phone: null, country: "United Kingdom", city: "London", bio: null, avatarUrl: null, active: true, createdAt: now, updatedAt: now };
export const buyerUser: User = { id: "buyer-1", email: "avery@northstar.co", name: "Avery Chen", role: "BUYER", company: "Northstar Hospitality", phone: null, country: "United States", city: "New York", bio: null, avatarUrl: null, active: true, createdAt: now, updatedAt: now };

export const productBySlug = (slug: string) => products.find((product) => product.slug === slug);
export const supplierBySlug = (slug: string) => suppliers.find((supplier) => supplier.slug === slug);
