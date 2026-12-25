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

export const productCategories: ProductCategory[] = [
  {
    slug: "hydraulic-components",
    name: "Hydraulic Components",
    short: "Hydraulics",
    description: "Hydraulic parts identified in the supplied industrial parts catalogue.",
    image: "/images/categories/hydraulic-components-488.webp",
    icon: HydraulicIcon,
    tags: ["Pumps", "Valves", "Cylinder components"],
    subcategories: ["Pumps", "Valves", "Cylinder components", "Accumulators", "Hydraulic parts"],
  },
  {
    slug: "engine-components",
    name: "Engine Components",
    short: "Engine",
    description: "Engine-related parts identified in the supplied industrial parts catalogue.",
    image: "/images/categories/engine-components-1000.webp",
    icon: EngineIcon,
    tags: ["Engine components"],
    subcategories: ["Engine components"],
  },
  {
    slug: "electrical-components",
    name: "Electrical Components",
    short: "Electrical",
    description: "Electrical parts identified in the supplied industrial parts catalogue.",
    image: "/images/categories/electrical-components-800.webp",
    icon: CogIcon,
    tags: ["Starting", "Alternators", "Electrical"],
    subcategories: ["Alternators", "Starting and electrical"],
  },
  {
    slug: "air-intake-turbocharging",
    name: "Air Intake & Turbocharging",
    short: "Air Intake",
    description: "Turbochargers, intake components and charge-air connections.",
    image: "/images/categories/engine-components-1000.webp",
    icon: EngineIcon,
    tags: ["Turbochargers", "Intake", "Charge air"],
    subcategories: ["Turbochargers and actuators", "Intake manifolds", "Charge-air hoses and piping"],
  },
  {
    slug: "exhaust-aftertreatment",
    name: "Exhaust & Aftertreatment",
    short: "Exhaust",
    description: "Exhaust, emissions and aftertreatment components for heavy equipment and fleets.",
    image: "/images/categories/engine-components-1000.webp",
    icon: EngineIcon,
    tags: ["EGR", "DPF and SCR", "DEF dosing"],
    subcategories: ["EGR coolers and valves", "DPF and SCR modules", "DEF dosing", "Mufflers and exhaust pipes"],
  },
  {
    slug: "filters-maintenance",
    name: "Filters & Maintenance",
    short: "Filters",
    description: "Filtration and service components for engine, fuel, coolant and hydraulic systems.",
    image: "/images/categories/engine-components-1000.webp",
    icon: WrenchIcon,
    tags: ["Engine filters", "Fuel filters", "Service kits"],
    subcategories: ["Engine and oil filters", "Fuel filters and separators", "Coolant and hydraulic filters", "Service kits"],
  },
  {
    slug: "bearings-bushings",
    name: "Bearings & Bushings",
    short: "Bearings",
    description: "Bearings and bushings identified in the supplied industrial parts catalogue.",
    image: "/images/categories/bearings-bushings-975.webp",
    icon: CogIcon,
    tags: ["Bearings", "Bushings", "Races"],
    subcategories: ["Bushings", "Bearings and races"],
  },
  {
    slug: "seals-o-rings-gaskets",
    name: "Seals, O-Rings & Gaskets",
    short: "Seals",
    description: "Seals, O-rings and gaskets identified in the supplied industrial parts catalogue.",
    image: "/images/categories/seals-o-rings-gaskets-1200.webp",
    icon: WrenchIcon,
    tags: ["Seals", "O-rings", "Gaskets"],
    subcategories: ["O-rings and backup rings", "Gaskets", "Seals and seal kits"],
  },
  {
    slug: "fasteners-hardware",
    name: "Fasteners & Hardware",
    short: "Fasteners",
    description: "Fasteners and hardware identified in the supplied industrial parts catalogue.",
    image: "/images/categories/fasteners-hardware-800.webp",
    icon: WrenchIcon,
    tags: ["Bolts", "Nuts", "Washers"],
    subcategories: ["Bolts and hardware", "Nuts", "Washers"],
  },
  {
    slug: "suspension-steering",
    name: "Suspension & Steering",
    short: "Suspension",
    description: "Suspension and steering parts identified in the supplied industrial parts catalogue.",
    image: "/images/categories/suspension-steering-600.webp",
    icon: TruckIcon,
    tags: ["Suspension", "Steering", "Linkage"],
    subcategories: ["Steering and linkage", "Suspension components"],
  },
  {
    slug: "transmission-drivetrain",
    name: "Transmission & Drivetrain",
    short: "Drivetrain",
    description: "Transmission and drivetrain parts identified in the supplied industrial parts catalogue.",
    image: "/images/categories/transmission-drivetrain-1200.webp",
    icon: DumpTruckIcon,
    tags: ["Transmission", "Drive components"],
    subcategories: ["Transmission and drive components"],
  },
  {
    slug: "brake-components",
    name: "Brake Components",
    short: "Brakes",
    description: "Brake parts identified in the supplied industrial parts catalogue.",
    image: "/images/categories/brake-components-400.webp",
    icon: CogIcon,
    tags: ["Brake components"],
    subcategories: ["Brake components"],
  },
  {
    slug: "air-systems-brake-components",
    name: "Air Systems & Brake Components",
    short: "Air Systems",
    description: "Air-brake, compressor, starter and pneumatic system components.",
    image: "/images/categories/brake-components-400.webp",
    icon: CogIcon,
    tags: ["Air compressors", "Brake valves", "Air systems"],
    subcategories: ["Air compressors and repair kits", "Air dryers and reservoirs", "Brake valves and chambers"],
  },
  {
    slug: "cooling-system-components",
    name: "Cooling System Components",
    short: "Cooling",
    description: "Cooling-system parts identified in the supplied industrial parts catalogue.",
    image: "/images/categories/cooling-system-components-1200.webp",
    icon: EngineIcon,
    tags: ["Cooling components"],
    subcategories: ["Cooling components"],
  },
  {
    slug: "hvac-climate-control",
    name: "HVAC & Climate Control",
    short: "HVAC",
    description: "Heating, ventilation and air-conditioning parts for equipment and commercial vehicles.",
    image: "/images/categories/cooling-system-components-1200.webp",
    icon: EngineIcon,
    tags: ["A/C", "Heaters", "Blowers"],
    subcategories: ["A/C compressors", "HVAC cores and blowers", "Heater valves and controls"],
  },
  {
    slug: "fuel-system-components",
    name: "Fuel System Components",
    short: "Fuel",
    description: "Fuel-system parts identified in the supplied industrial parts catalogue.",
    image: "/images/categories/fuel-system-components-600.webp",
    icon: EngineIcon,
    tags: ["Fuel components"],
    subcategories: ["Fuel components"],
  },
  {
    slug: "cab-body-components",
    name: "Cab & Body Components",
    short: "Cab & Body",
    description: "Cab, body, door, glass, mirror and wiper components for working fleets.",
    image: "/images/categories/suspension-steering-600.webp",
    icon: TruckIcon,
    tags: ["Cab and body", "Doors and glass", "Wipers and mirrors"],
    subcategories: ["Cab doors and glass", "Panels and guards", "Wipers and mirrors", "Door actuators"],
  },
  {
    slug: "wheels-hubs-axles",
    name: "Wheels, Hubs & Axles",
    short: "Wheels & Axles",
    description: "Wheel, hub and axle parts identified in the supplied industrial parts catalogue.",
    image: "/images/categories/wheels-hubs-axles-1200.webp",
    icon: TruckIcon,
    tags: ["Wheels", "Hubs", "Axles"],
    subcategories: ["Wheels, hubs and axles"],
  },
  {
    slug: "undercarriage-track-components",
    name: "Undercarriage & Track Components",
    short: "Undercarriage",
    description: "Undercarriage and track parts identified in the supplied industrial parts catalogue.",
    image: "/images/categories/undercarriage-track-components-600.webp",
    icon: UndercarriageIcon,
    tags: ["Track", "Undercarriage"],
    subcategories: ["Track and undercarriage"],
  },
  {
    slug: "drilling-feed-system-components",
    name: "Drilling & Feed System Components",
    short: "Drilling & Feed",
    description: "Drilling and feed-system parts identified in the supplied industrial parts catalogue.",
    image: "/images/categories/drilling-feed-system-components-659.webp",
    icon: GroundEngagingIcon,
    tags: ["Drilling", "Feed components"],
    subcategories: ["Drilling and feed components"],
  },
];

export const categoryBySlug = (slug?: string) =>
  productCategories.find((category) => category.slug === slug);

export type Industry = {
  slug: string;
  name: string;
  description: string;
  image: string;
  imageAlt: string;
  icon: typeof PickaxeIcon;
  highlights: string[];
};

export const industries: Industry[] = [
  {
    slug: "mining",
    name: "Mining",
    description:
      "Fitment-checked wear and drivetrain parts for high-cycle fleets in abrasive, remote conditions.",
    image: "/images/industries/mining.webp",
    imageAlt: "Excavators working in an open-pit mining site",
    icon: PickaxeIcon,
    highlights: ["Haul trucks", "Excavators", "Undercarriage"],
  },
  {
    slug: "steel",
    name: "Steel",
    description:
      "Wear and powertrain components for mills, material handling, and demanding production lines.",
    image: "/images/industries/steel.webp",
    imageAlt: "Steel production inside a heavy industrial mill",
    icon: FactoryIcon,
    highlights: ["Mills", "Material handling", "Conveyors"],
  },
  {
    slug: "pulp-paper",
    name: "Pulp & Paper",
    description:
      "Reliable parts for mill machinery, roll handling, and continuous processing operations.",
    image: "/images/industries/pulp-paper.webp",
    imageAlt: "Historic pulp and paper mill machinery",
    icon: FactoryIcon,
    highlights: ["Paper machines", "Roll handling", "Pumps"],
  },
  {
    slug: "aggregate-cement",
    name: "Aggregate & Cement",
    description:
      "Components for quarry fleets and high-impact, dust-heavy material processing.",
    image: "/images/industries/aggregate-cement.webp",
    imageAlt: "Excavator at work in a large open-pit quarry",
    icon: MountainIcon,
    highlights: ["Crushers", "Screens", "Conveyors"],
  },
  {
    slug: "automotive",
    name: "Automotive",
    description:
      "Replacement parts for assembly lines, plant equipment, and automotive material handling.",
    image: "/images/industries/automotive.webp",
    imageAlt: "Automated machinery on an automotive production line",
    icon: CogIcon,
    highlights: ["Assembly lines", "Plant equipment", "Conveyors"],
  },
  {
    slug: "construction",
    name: "Construction",
    description:
      "Parts support for earthmoving fleets, site machines, and demanding project schedules.",
    image: "/images/industries/construction.webp",
    imageAlt: "Excavator loading a dump truck at a construction site",
    icon: HelmetIcon,
    highlights: ["Excavators", "Dozers", "Wheel loaders"],
  },
  {
    slug: "food-beverage",
    name: "Food & Beverage",
    description:
      "Equipment parts for processing, packaging, and high-throughput production environments.",
    image: "/images/industries/food-beverage.webp",
    imageAlt: "Food processing operations inside a production facility",
    icon: BoxesIcon,
    highlights: ["Processing", "Pumps", "Conveyors"],
  },
  {
    slug: "industrial-packaging",
    name: "Industrial Packaging",
    description:
      "Support for packaging lines, conveyor systems, and material handling equipment.",
    image: "/images/industries/industrial-packaging.webp",
    imageAlt: "Boxes moving through a factory conveyor system",
    icon: BoxesIcon,
    highlights: ["Packaging lines", "Conveyors", "Palletizing"],
  },
  {
    slug: "marine",
    name: "Marine",
    description:
      "Parts for port equipment, cargo handling, and marine support operations.",
    image: "/images/industries/marine.webp",
    imageAlt: "Cargo ship moving through open water",
    icon: ShipIcon,
    highlights: ["Ports", "Cargo handling", "Vessel service"],
  },
  {
    slug: "mobile-equipment",
    name: "Mobile Equipment",
    description:
      "Fitment-checked components for mobile fleets operating on and off the road.",
    image: "/images/industries/mobile-equipment.webp",
    imageAlt: "Heavy mobile equipment operating in a worksite",
    icon: TruckIcon,
    highlights: ["Loaders", "Graders", "Service vehicles"],
  },
  {
    slug: "oil-gas",
    name: "Oil & Gas",
    description:
      "Heavy-duty components for field equipment, processing plants, and critical service assets.",
    image: "/images/industries/oil-gas.webp",
    imageAlt: "Offshore oil platform at sea",
    icon: WrenchIcon,
    highlights: ["Field equipment", "Pumps", "Processing"],
  },
  {
    slug: "power-generation",
    name: "Power Generation",
    description:
      "Parts for generation equipment, auxiliary systems, and plant maintenance programs.",
    image: "/images/industries/power-generation.webp",
    imageAlt: "Industrial power generation facility",
    icon: EngineIcon,
    highlights: ["Turbines", "Pumps", "Plant maintenance"],
  },
  {
    slug: "recycling",
    name: "Recycling",
    description:
      "Wear and powertrain components for sorting, shredding, and materials recovery equipment.",
    image: "/images/industries/recycling.webp",
    imageAlt: "Recyclable material moving along an industrial sorting conveyor",
    icon: UndercarriageIcon,
    highlights: ["Shredders", "Sorting lines", "Conveyors"],
  },
  {
    slug: "transportation",
    name: "Transportation",
    description:
      "Replacement parts for fleet vehicles, trailers, and freight support equipment.",
    image: "/images/industries/transportation.webp",
    imageAlt: "Freight truck traveling along a highway",
    icon: DumpTruckIcon,
    highlights: ["Trucks", "Trailers", "Fleet service"],
  },
  {
    slug: "wastewater",
    name: "Wastewater",
    description:
      "Durable pump, valve, and process-equipment parts for treatment facilities.",
    image: "/images/industries/wastewater.webp",
    imageAlt: "Aerial view of water treatment and filtration ponds",
    icon: HydraulicIcon,
    highlights: ["Pumps", "Valves", "Filtration"],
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
  { value: productCategories.length, suffix: "", label: "Product categories" },
  { value: 3297, suffix: "", label: "Parts listed" },
  { value: 50, suffix: "+", label: "Global markets" },
];

export const companyInfo = {
  name: "Hammer Industrial",
  shortName: "Hammer Industrial",
  phone: "1 800 555 0148",
  phoneHref: "tel:18005550148",
  email: "parts@hammerindustrial.com",
  emailHref: "mailto:parts@hammerindustrial.com",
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
        description: category.tags.join(" · "),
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
