import { categories } from "./mockData.js";
import {
  BoxesIcon,
  CogIcon,
  CompassIcon,
  DumpTruckIcon,
  EngineIcon,
  FactoryIcon,
  GroundEngagingIcon,
  HelmetIcon,
  HydraulicIcon,
  MountainIcon,
  PickaxeIcon,
  ShipIcon,
  TractorIcon,
  TruckIcon,
  UndercarriageIcon,
  WrenchIcon,
} from "../components/Icons.js";

export type NavChild = { label: string; to: string; description?: string };
export type NavItem = { label: string; to: string; children?: NavChild[] };

export type ProductCategory = {
  slug: string;
  name: string;
  short: string;
  description: string;
  image: string;
  icon: typeof HydraulicIcon;
  tags: string[];
  subcategories: string[];
};

const categoryMeta: Record<
  string,
  { short: string; icon: typeof HydraulicIcon; tags: string[] }
> = {
  hydraulics: {
    short: "Hydraulic Systems",
    icon: HydraulicIcon,
    tags: ["Pumps", "Motors", "Valves"],
  },
  undercarriage: {
    short: "Undercarriage",
    icon: UndercarriageIcon,
    tags: ["Track chains", "Rollers", "Idlers"],
  },
  "ground-engaging": {
    short: "Ground Engaging Tools",
    icon: GroundEngagingIcon,
    tags: ["Bucket teeth", "Adapters", "Cutting edges"],
  },
  engine: {
    short: "Engine Components",
    icon: EngineIcon,
    tags: ["Overhaul kits", "Fuel systems", "Turbochargers"],
  },
  drivetrain: {
    short: "Drivetrain & Final Drive",
    icon: DumpTruckIcon,
    tags: ["Final drives", "Travel motors", "Transmission"],
  },
  "service-tools": {
    short: "Service & Repair",
    icon: WrenchIcon,
    tags: ["Seal kits", "Line boring", "Diagnostic tools"],
  },
};

export const productCategories: ProductCategory[] = categories.map((category) => {
  const meta = categoryMeta[category.slug] ?? {
    short: category.name,
    icon: CogIcon,
    tags: category.subcategories ?? [],
  };
  return {
    slug: category.slug,
    name: category.name,
    short: meta.short,
    description: category.description,
    image: category.imageUrl,
    icon: meta.icon,
    tags: meta.tags,
    subcategories: category.subcategories ?? [],
  };
});

export const categoryBySlug = (slug?: string) =>
  productCategories.find((category) => category.slug === slug);

export type Industry = {
  slug: string;
  name: string;
  description: string;
  image: string;
  icon: typeof PickaxeIcon;
  highlights: string[];
};

export const industries: Industry[] = [
  {
    slug: "mining",
    name: "Mining",
    description:
      "Wear parts and components for high-tonnage mining fleets running continuous duty cycles.",
    image: "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1400&q=80",
    icon: PickaxeIcon,
    highlights: ["Haul trucks", "Excavators", "Undercarriage", "GET"],
  },
  {
    slug: "construction",
    name: "Construction",
    description:
      "Dependable parts for excavators, loaders and site equipment working in abrasive conditions.",
    image: "https://images.unsplash.com/photo-1504917595217-d4dc5ebe6122?auto=format&fit=crop&w=1400&q=80",
    icon: HelmetIcon,
    highlights: ["Excavators", "Wheel loaders", "Dozers", "Compaction"],
  },
  {
    slug: "agriculture",
    name: "Agriculture",
    description:
      "Engine and drivetrain support for harvest, field and material-handling machinery.",
    image: "https://images.unsplash.com/photo-1581092160607-ee22731b68b4?auto=format&fit=crop&w=1400&q=80",
    icon: TractorIcon,
    highlights: ["Tractors", "Harvesters", "Sprayers", "Implements"],
  },
  {
    slug: "earthmoving",
    name: "Earthmoving",
    description:
      "Undercarriage and GET solutions engineered for abrasive ground and high-impact work.",
    image: "https://images.unsplash.com/photo-1575936123452-b67c3203c357?auto=format&fit=crop&w=1400&q=80",
    icon: GroundEngagingIcon,
    highlights: ["Crawler tracks", "Cutting edges", "Rippers", "Buckets"],
  },
  {
    slug: "quarrying",
    name: "Quarrying",
    description:
      "Aggregate handling parts built for continuous production and heavy shock loads.",
    image: "https://images.unsplash.com/photo-1531058020387-3be344556be6?auto=format&fit=crop&w=1400&q=80",
    icon: MountainIcon,
    highlights: ["Crushers", "Screens", "Loaders", "Conveyors"],
  },
  {
    slug: "heavy-equipment",
    name: "Heavy Equipment",
    description:
      "Hydraulic and powertrain components for mixed fleets and general contractors.",
    image: "https://images.unsplash.com/photo-1565008576549-57569a49371d?auto=format&fit=crop&w=1400&q=80",
    icon: TruckIcon,
    highlights: ["Hydraulics", "Final drives", "Engines", "Service parts"],
  },
];

export type Machine = {
  slug: string;
  name: string;
  description: string;
  icon: typeof TruckIcon;
  parts: string[];
};

export const machinery: Machine[] = [
  {
    slug: "excavators",
    name: "Excavators",
    description:
      "Crawler and wheeled excavators from compact units to production-class machines.",
    icon: HydraulicIcon,
    parts: ["Hydraulic pumps", "Undercarriage", "Bucket teeth", "Final drives"],
  },
  {
    slug: "dozers",
    name: "Dozers",
    description:
      "Track-type tractors used in grading, clearing and mass earthwork applications.",
    icon: GroundEngagingIcon,
    parts: ["Cutting edges", "Sprockets", "Track chains", "Rippers"],
  },
  {
    slug: "wheel-loaders",
    name: "Wheel Loaders",
    description:
      "Production loaders for aggregate, quarry and construction material handling.",
    icon: TruckIcon,
    parts: ["Buckets", "Hydraulics", "Drivetrain", "Engine parts"],
  },
  {
    slug: "haul-trucks",
    name: "Haul Trucks",
    description:
      "Rigid and articulated haul fleets moving material across mine and site roads.",
    icon: DumpTruckIcon,
    parts: ["Drivetrain", "Suspension", "Engine kits", "Hydraulics"],
  },
  {
    slug: "graders",
    name: "Graders",
    description:
      "Motor graders for road building, maintenance and precision surface work.",
    icon: MountainIcon,
    parts: ["Cutting edges", "Hydraulics", "Wear parts", "Service kits"],
  },
  {
    slug: "compact-equipment",
    name: "Compact Equipment",
    description:
      "Mini excavators, skid steers and compact track loaders for tight-access work.",
    icon: GroundEngagingIcon,
    parts: ["Rubber tracks", "Bucket teeth", "Seal kits", "Filters"],
  },
  {
    slug: "material-handling",
    name: "Material Handling",
    description:
      "Forklifts, reach stackers and industrial handling equipment for yards and ports.",
    icon: BoxesIcon,
    parts: ["Hydraulics", "Mast parts", "Brakes", "Service parts"],
  },
  {
    slug: "crushers-screens",
    name: "Crushers & Screens",
    description:
      "Aggregate processing equipment that demands durable wear and drive components.",
    icon: FactoryIcon,
    parts: ["Wear plates", "Bearings", "Drive components", "Service kits"],
  },
];

export type Service = {
  slug: string;
  title: string;
  description: string;
  icon: typeof FactoryIcon;
  points: string[];
};

export const services: Service[] = [
  {
    slug: "replacement-parts",
    title: "Replacement parts",
    description:
      "Aftermarket and OEM-equivalent components with fitment confirmed before dispatch.",
    icon: CogIcon,
    points: ["OEM and aftermarket options", "Fitment verification", "Fast dispatch"],
  },
  {
    slug: "product-sourcing",
    title: "Product sourcing",
    description:
      "We locate hard-to-find parts through a global network of manufacturers and rebuilders.",
    icon: CompassIcon,
    points: ["Legacy equipment", "Global supplier network", "Lead-time planning"],
  },
  {
    slug: "custom-manufacturing",
    title: "Custom manufacturing",
    description:
      "Made-to-spec components and assemblies for unique applications and older machines.",
    icon: FactoryIcon,
    points: ["Drawings and samples", "Small-batch production", "Reverse engineering"],
  },
  {
    slug: "bulk-supply",
    title: "Bulk supply programs",
    description:
      "Volume programs, kits and planned replenishment for fleets and maintenance teams.",
    icon: BoxesIcon,
    points: ["Consolidated ordering", "Kitting", "Scheduled deliveries"],
  },
  {
    slug: "international-distribution",
    title: "International distribution",
    description:
      "Export-ready logistics and documentation to keep projects moving across borders.",
    icon: ShipIcon,
    points: ["Export documentation", "Freight coordination", "Cross-border support"],
  },
  {
    slug: "line-boring",
    title: "Line boring & field repair",
    description:
      "On-site bore repair and mobile line boring for worn pivots and structural joints.",
    icon: WrenchIcon,
    points: ["Portable line boring", "Pivot repair", "Field-ready tooling"],
  },
];

export type Brand = { name: string; kind: "Equipment" | "Component" };

export const brands: Brand[] = [
  { name: "CAT", kind: "Equipment" },
  { name: "Komatsu", kind: "Equipment" },
  { name: "Volvo CE", kind: "Equipment" },
  { name: "Liebherr", kind: "Equipment" },
  { name: "Hitachi", kind: "Equipment" },
  { name: "Doosan", kind: "Equipment" },
  { name: "John Deere", kind: "Equipment" },
  { name: "Case", kind: "Equipment" },
  { name: "JCB", kind: "Equipment" },
  { name: "Kawasaki", kind: "Component" },
  { name: "Rexroth", kind: "Component" },
  { name: "Bosch", kind: "Component" },
  { name: "Cummins", kind: "Component" },
  { name: "Perkins", kind: "Component" },
  { name: "Isuzu", kind: "Component" },
  { name: "Berco", kind: "Component" },
  { name: "ITR", kind: "Component" },
  { name: "Hallite", kind: "Component" },
];

export const companyStats = [
  { value: 23, suffix: "+", label: "Years of experience" },
  { value: 100, suffix: "+", label: "Product categories" },
  { value: 1000, suffix: "+", label: "Parts available" },
  { value: 50, suffix: "+", label: "Global markets" },
];

export const companyInfo = {
  name: "Northstar Industrial Parts & Supply",
  shortName: "Northstar",
  phone: "1 800 555 0148",
  phoneHref: "tel:18005550148",
  email: "parts@northstarcomponents.ca",
  emailHref: "mailto:parts@northstarcomponents.ca",
  address: "Edmonton, Alberta, Canada",
  hours: "Mon–Fri, 7:00 AM – 6:00 PM MST",
};

export const siteNav: NavItem[] = [
  { label: "Home", to: "/" },
  {
    label: "Products",
    to: "/products",
    children: [
      ...productCategories.map((category) => ({
        label: category.name,
        to: `/products/category/${category.slug}`,
        description: category.short,
      })),
      { label: "All products", to: "/products/all", description: "Search the full catalogue" },
    ],
  },
  {
    label: "Company",
    to: "/about",
    children: [
      { label: "About us", to: "/about", description: "Who we are and how we work" },
      { label: "Services", to: "/services", description: "Sourcing, supply and support" },
      { label: "Careers", to: "/careers", description: "Build your career with us" },
    ],
  },
  { label: "Machinery", to: "/machinery" },
  { label: "Industries", to: "/industries" },
  { label: "Brands", to: "/brands" },
  { label: "Contact", to: "/contact" },
];
