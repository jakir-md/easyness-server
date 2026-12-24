import "dotenv/config";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma";
import { seedPrimaryData } from "../src/shared/seedPrimaryData";

interface SeedShopSpec {
  ownerName: string;
  email: string;
  phone: string;
  shopName: string;
  shopSlug: string;
  shopBio: string;
  shopBannerUrl: string;
  shopBannerTitle: string;
  shopBannerSubtitle: string;
  categorySlugs: [string, string, string, string];
  skuPrefix: string;
}

const SHOPS_TO_SEED: SeedShopSpec[] = [
  {
    ownerName: "Nadia Karim",
    email: "seller@easyness.store",
    phone: "+8801711000002",
    shopName: "Kova Streetwear",
    shopSlug: "kova-streetwear",
    shopBio:
      "Modern everyday streetwear, heavyweight organic cotton tees, French terry hoodies, relaxed denim, and crisp court sneakers.",
    shopBannerUrl:
      "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=1600&q=80",
    shopBannerTitle: "Everyday Streetwear Built for Comfort",
    shopBannerSubtitle:
      "Boxy cotton tees, relaxed denim, cozy hoodies, and low-top leather sneakers.",
    categorySlugs: [
      "t-shirts-polos",
      "hoodies-sweatshirts",
      "denim-trousers",
      "sneakers-casual-shoes",
    ],
    skuPrefix: "KV",
  },
  {
    ownerName: "Farhana Islam",
    email: "maren@easyness.store",
    phone: "+8801711000004",
    shopName: "Maren Linen & Style",
    shopSlug: "maren-style",
    shopBio:
      "Light breathable linen shirts, airy summer dresses, tailored trousers, and effortless resort accessories.",
    shopBannerUrl:
      "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1600&q=80",
    shopBannerTitle: "Breezy Linen & Sunlit Essentials",
    shopBannerSubtitle:
      "Crafted from European flax linen and soft breathable cotton for warm days.",
    categorySlugs: [
      "shirts-tops",
      "dresses-ethnic-wear",
      "denim-trousers",
      "caps-hats-scarves",
    ],
    skuPrefix: "MR",
  },
  {
    ownerName: "Rafiqul Hasan",
    email: "stride@easyness.store",
    phone: "+8801711000005",
    shopName: "Stride Footwear Co.",
    shopSlug: "stride-footwear",
    shopBio:
      "Performance runners, handcrafted formal leather shoes, athleisure wear, and daily commuter backpacks.",
    shopBannerUrl:
      "https://images.unsplash.com/photo-1556906781-9a412961c28c?auto=format&fit=crop&w=1600&q=80",
    shopBannerTitle: "Step Forward in Signature Footwear",
    shopBannerSubtitle:
      "Sneakers, handcrafted leather boots, activewear, and ergonomic carry bags.",
    categorySlugs: [
      "sneakers-casual-shoes",
      "boots-formal-footwear",
      "activewear-athleisure",
      "bags-backpacks",
    ],
    skuPrefix: "ST",
  },
  {
    ownerName: "Zayed Chowdhury",
    email: "aura@easyness.store",
    phone: "+8801711000006",
    shopName: "Aura Leather & Belts",
    shopSlug: "aura-leather",
    shopBio:
      "Full-grain vegetable-tanned leather belts, structured totes, minimalist timepieces, and classic leather footwear.",
    shopBannerUrl:
      "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1600&q=80",
    shopBannerTitle: "Timeless Leather Belts, Bags & Watches",
    shopBannerSubtitle:
      "Precision-crafted wearable accessories designed to elevate every outfit.",
    categorySlugs: [
      "belts-leather-accessories",
      "bags-backpacks",
      "watches-eyewear",
      "boots-formal-footwear",
    ],
    skuPrefix: "AU",
  },
  {
    ownerName: "Tasnim Akter",
    email: "velvet@easyness.store",
    phone: "+8801711000007",
    shopName: "Velvet Loom Boutique",
    shopSlug: "velvet-loom",
    shopBio:
      "Statement outerwear, soft merino knitwear, crisp tailored shirts, and curated occasion dresses.",
    shopBannerUrl:
      "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1600&q=80",
    shopBannerTitle: "Tailored Outerwear & Fine Knitwear",
    shopBannerSubtitle:
      "Fresh seasonal layers, structured coats, and refined everyday pieces.",
    categorySlugs: [
      "jackets-outerwear",
      "knitwear-sweaters",
      "shirts-tops",
      "dresses-ethnic-wear",
    ],
    skuPrefix: "VL",
  },
];

// 5 distinct wearable product templates per category slug (covers all 14 categories!)
const CATEGORY_PRODUCT_CATALOG: Record<
  string,
  Array<{
    name: string;
    shortDesc: string;
    price: number;
    compareAt: number | null;
    image: string;
  }>
> = {
  "t-shirts-polos": [
    {
      name: "Heavyweight Boxy Cotton Tee",
      shortDesc: "280gsm organic combed cotton jersey with relaxed dropped shoulders.",
      price: 1290,
      compareAt: 1550,
      image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Pique Knit Collar Polo Shirt",
      shortDesc: "Breathable honeycomb cotton pique polo with neat ribbed cuffs.",
      price: 1650,
      compareAt: 1950,
      image: "https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Vintage Washed Graphic Crew Tee",
      shortDesc: "Soft garment-dyed cotton tee with subtle studio print.",
      price: 1350,
      compareAt: null,
      image: "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Essential Supima Slim Fit T-Shirt",
      shortDesc: "Silky long-staple cotton staple built to hold its shape wash after wash.",
      price: 1150,
      compareAt: 1390,
      image: "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Striped Resort Knit Polo",
      shortDesc: "Open-collar knitted polo in airy cotton blend for weekend wear.",
      price: 1890,
      compareAt: 2200,
      image: "https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=900&q=80",
    },
  ],
  "shirts-tops": [
    {
      name: "Belgian Flax Camp-Collar Linen Shirt",
      shortDesc: "100% stonewashed linen shirt with mother-of-pearl buttons.",
      price: 2450,
      compareAt: 2850,
      image: "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Crisp Cotton Poplin Button-Down",
      shortDesc: "Tailored everyday poplin shirt with clean French seams.",
      price: 2150,
      compareAt: 2490,
      image: "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Relaxed Brushed Oxford Overshirt",
      shortDesc: "Midweight woven Oxford cotton shirt ideal layered over tees.",
      price: 2650,
      compareAt: null,
      image: "https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Mandarin Collar Summer Cotton Shirt",
      shortDesc: "Minimalist band-collar shirt in breathable slub cotton.",
      price: 1990,
      compareAt: 2350,
      image: "https://images.unsplash.com/photo-1620012253295-c15cc3e65df4?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Draped Satin Resort Blouse",
      shortDesc: "Fluid matte-satin top with subtle pleated cuffs and relaxed fit.",
      price: 2350,
      compareAt: 2700,
      image: "https://images.unsplash.com/photo-1551163943-3f6a855d1153?auto=format&fit=crop&w=900&q=80",
    },
  ],
  "jackets-outerwear": [
    {
      name: "Cropped Suede Utility Jacket",
      shortDesc: "Supple brushed suede-finish jacket with matte snaps and welt pockets.",
      price: 5450,
      compareAt: 6200,
      image: "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Unstructured Linen Tailored Blazer",
      shortDesc: "Soft-shoulder single-breasted blazer built for warm-weather polish.",
      price: 6250,
      compareAt: 7100,
      image: "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Double-Breasted Wool Trench Coat",
      shortDesc: "Architectural longline overcoat with notched lapels and waist belt.",
      price: 7850,
      compareAt: 8900,
      image: "https://images.unsplash.com/photo-1539533018447-63fcce2678e3?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Vintage Wash Selvedge Denim Jacket",
      shortDesc: "Classic trucker silhouette in 13oz rinsed cotton denim.",
      price: 4150,
      compareAt: 4700,
      image: "https://images.unsplash.com/photo-1576995853123-5a10305d93c0?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Lightweight Water-Repellent Bomber",
      shortDesc: "Clean zip-front bomber jacket with soft ribbed collar and cuffs.",
      price: 4450,
      compareAt: null,
      image: "https://images.unsplash.com/photo-1544022613-e87ca75a784a?auto=format&fit=crop&w=900&q=80",
    },
  ],
  "hoodies-sweatshirts": [
    {
      name: "French Terry Relaxed Pullover Hoodie",
      shortDesc: "420gsm loopback cotton fleece with structured double-lined hood.",
      price: 2950,
      compareAt: 3450,
      image: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Quarter-Zip Ribbed Studio Sweatshirt",
      shortDesc: "Brushed cotton half-zip pullover with crisp mock collar.",
      price: 2650,
      compareAt: 3100,
      image: "https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Essential Fleece Crewneck Sweatshirt",
      shortDesc: "Soft brushed interior fleece in clean everyday athletic cut.",
      price: 2250,
      compareAt: null,
      image: "https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Heavy Zip-Up Streetwear Hoodie",
      shortDesc: "Two-way metal zipper hoodie in heavyweight pre-shrunk cotton.",
      price: 3150,
      compareAt: 3600,
      image: "https://images.unsplash.com/photo-1509942774463-acf339cf87d5?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Washed Raglan Lounge Pullover",
      shortDesc: "Relaxed raglan-sleeve sweatshirt enzyme-washed for instant softness.",
      price: 2490,
      compareAt: 2800,
      image: "https://images.unsplash.com/photo-1614975059251-992f11792b9f?auto=format&fit=crop&w=900&q=80",
    },
  ],
  "knitwear-sweaters": [
    {
      name: "Merino Ribbed Crewneck Sweater",
      shortDesc: "Extra-soft fine-gauge merino wool blend with subtle vertical ribbing.",
      price: 3650,
      compareAt: 4200,
      image: "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Textured Waffle-Knit Cardigan",
      shortDesc: "Relaxed button-front cardigan with horn buttons and patch pockets.",
      price: 3850,
      compareAt: 4400,
      image: "https://images.unsplash.com/photo-1576871337632-b9aef4c17ab9?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Lightweight Cotton Mock-Neck Knit",
      shortDesc: "Breathable year-round layering sweater in soft combed cotton.",
      price: 2850,
      compareAt: null,
      image: "https://images.unsplash.com/photo-1614251056798-0a63eda2bb25?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Cable-Knit Heritage Pullover",
      shortDesc: "Classic fisherman cable stitch crafted for cozy warmth.",
      price: 4150,
      compareAt: 4750,
      image: "https://images.unsplash.com/photo-1584030373081-f37b7bb4fa8e?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Sleeveless V-Neck Knit Vest",
      shortDesc: "Modern preppy knit vest perfect layered over crisp poplin shirts.",
      price: 2250,
      compareAt: 2600,
      image: "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=900&q=80",
    },
  ],
  "denim-trousers": [
    {
      name: "Wide-Leg Raw Selvedge Denim",
      shortDesc: "13.5oz woven selvedge denim with clean straight leg and brass rivets.",
      price: 3850,
      compareAt: 4400,
      image: "https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Pleated Linen Resort Trousers",
      shortDesc: "Double-pleated tailored drape with hidden comfort drawstring waist.",
      price: 2950,
      compareAt: 3400,
      image: "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Stretch Twill Tapered Chinos",
      shortDesc: "Crisp everyday cotton twill trousers with 2% elastane flexibility.",
      price: 2450,
      compareAt: null,
      image: "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Relaxed Utility Cargo Trousers",
      shortDesc: "Structured ripstop cotton trousers with sleek flush side pockets.",
      price: 2790,
      compareAt: 3200,
      image: "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Classic Mid-Wash Straight Jeans",
      shortDesc: "Soft stonewashed denim with comfortable mid-rise daily fit.",
      price: 3150,
      compareAt: 3650,
      image: "https://images.unsplash.com/photo-1582552938357-32b906df40cb?auto=format&fit=crop&w=900&q=80",
    },
  ],
  "dresses-ethnic-wear": [
    {
      name: "Belted Cotton Midi Shirt Dress",
      shortDesc: "Airy breathable cotton midi dress with detachable waist tie.",
      price: 3450,
      compareAt: 3950,
      image: "https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Handloom Embroidered Festive Kurta",
      shortDesc: "Fine woven cotton-silk kurta with subtle tonal neckline embroidery.",
      price: 2950,
      compareAt: 3500,
      image: "https://images.unsplash.com/photo-1583391733956-6c78276477e2?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Pleated Flowy Summer Maxi Dress",
      shortDesc: "Lightweight sunlit chiffon-blend maxi with graceful movement.",
      price: 3850,
      compareAt: 4400,
      image: "https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Artisan Woven Cotton Panjabi",
      shortDesc: "Tailored heritage panjabi crafted from breathable combed jamdani cotton.",
      price: 2650,
      compareAt: null,
      image: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Minimalist Wrap Linen Dress",
      shortDesc: "Effortless flattering wrap silhouette in natural breathable flax.",
      price: 3250,
      compareAt: 3750,
      image: "https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?auto=format&fit=crop&w=900&q=80",
    },
  ],
  "activewear-athleisure": [
    {
      name: "AeroDry Performance Training Tee",
      shortDesc: "Moisture-wicking four-way stretch mesh tee for runs and workouts.",
      price: 1450,
      compareAt: 1750,
      image: "https://images.unsplash.com/photo-1518459031867-a89b944bffe4?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Tech-Fleece Tapered Track Joggers",
      shortDesc: "Lightweight articulated joggers with secure zippered side pockets.",
      price: 2350,
      compareAt: 2750,
      image: "https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Seamless High-Rise Studio Leggings",
      shortDesc: "Ultra-soft squat-proof compression fabric with breathable waistband.",
      price: 2150,
      compareAt: null,
      image: "https://images.unsplash.com/photo-1506629082955-511b1aa562c8?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Featherweight Running Windbreaker",
      shortDesc: "Packable breathable zip shell built for morning outdoor runs.",
      price: 3250,
      compareAt: 3800,
      image: "https://images.unsplash.com/photo-1539185441755-769473a23570?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "2-in-1 Lined Training Shorts",
      shortDesc: "Quick-dry outer short with supportive inner liner and phone pocket.",
      price: 1690,
      compareAt: 1990,
      image: "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=900&q=80",
    },
  ],
  "sneakers-casual-shoes": [
    {
      name: "Low-Top Leather Court Sneakers",
      shortDesc: "Crisp full-grain leather upper paired with cushioned gum cupsole.",
      price: 4650,
      compareAt: 5400,
      image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "CloudStep Breathable Knit Runners",
      shortDesc: "Featherlight engineered mesh sneakers with responsive foam sole.",
      price: 3850,
      compareAt: 4500,
      image: "https://images.unsplash.com/photo-1551107696-a4b0c5a0d9a2?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Retro Suede Panel Lifestyle Trainers",
      shortDesc: "Heritage runner silhouette featuring brushed suede accents.",
      price: 4250,
      compareAt: null,
      image: "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Everyday Canvas Slip-On Sneakers",
      shortDesc: "Effortless organic canvas slip-ons with padded insole comfort.",
      price: 2250,
      compareAt: 2650,
      image: "https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Chunky Street Edition Sneakers",
      shortDesc: "Sculpted platform midsole sneakers built for bold everyday styling.",
      price: 4950,
      compareAt: 5700,
      image: "https://images.unsplash.com/photo-1600185365926-3a2ce3cdb9eb?auto=format&fit=crop&w=900&q=80",
    },
  ],
  "boots-formal-footwear": [
    {
      name: "Handcrafted Penny Leather Loafers",
      shortDesc: "Polished calfskin loafers with breathable leather lining and stacked heel.",
      price: 5250,
      compareAt: 6100,
      image: "https://images.unsplash.com/photo-1614252235316-8c857d38b5f4?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Suede Classic Chelsea Boots",
      shortDesc: "Elasticated ankle Chelsea boots crafted from water-resistant suede.",
      price: 6450,
      compareAt: 7300,
      image: "https://images.unsplash.com/photo-1638247025967-b4e38f787b76?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Cap-Toe Oxford Dress Shoes",
      shortDesc: "Timeless Goodyear-welted formal Oxfords for tailored occasions.",
      price: 5850,
      compareAt: null,
      image: "https://images.unsplash.com/photo-1533867617858-e7b97e060509?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Pebbled Leather Derby Shoes",
      shortDesc: "Smart-casual textured leather derbies with cushioned rubber outsole.",
      price: 4950,
      compareAt: 5600,
      image: "https://images.unsplash.com/photo-1449505278894-297fdb3edbc1?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Lace-Up Heritage Leather Boots",
      shortDesc: "Durable full-grain service boots built for all-season traction.",
      price: 6850,
      compareAt: 7800,
      image: "https://images.unsplash.com/photo-1608256246200-53e635b5b65f?auto=format&fit=crop&w=900&q=80",
    },
  ],
  "belts-leather-accessories": [
    {
      name: "Bridle Leather Brass Buckle Belt",
      shortDesc: "32mm vegetable-tanned full-grain dress belt with solid brass buckle.",
      price: 1650,
      compareAt: 1950,
      image: "https://images.unsplash.com/photo-1624222247344-550fb60583dc?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Reversible Black & Espresso Leather Belt",
      shortDesc: "Two versatile finishes in one sleek rotating-buckle leather strap.",
      price: 1950,
      compareAt: 2300,
      image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Braided Casual Leather Belt",
      shortDesc: "Hand-woven stretch leather belt allowing custom fit at any point.",
      price: 1550,
      compareAt: null,
      image: "https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Slim Full-Grain Leather Cardholder",
      shortDesc: "6-slot front-pocket wallet stitched with waxed linen thread.",
      price: 1250,
      compareAt: 1490,
      image: "https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Classic Bifold Saddle Leather Wallet",
      shortDesc: "RFID-shielded full-grain bifold wallet with dual note sleeves.",
      price: 1790,
      compareAt: 2150,
      image: "https://images.unsplash.com/photo-1606503825008-909a67e63c3d?auto=format&fit=crop&w=900&q=80",
    },
  ],
  "bags-backpacks": [
    {
      name: "Full-Grain Leather Weekender Tote",
      shortDesc: "Spacious saddle-stitched leather tote with padded 16-inch laptop sleeve.",
      price: 5850,
      compareAt: 6700,
      image: "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Minimalist Commuter Laptop Backpack",
      shortDesc: "Water-resistant matte canvas backpack with ergonomic padded straps.",
      price: 3650,
      compareAt: 4200,
      image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Structured Leather Crossbody Bag",
      shortDesc: "Compact everyday shoulder bag with magnetic flap and brass hardware.",
      price: 3250,
      compareAt: null,
      image: "https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Quilted Everyday Shoulder Hobo Bag",
      shortDesc: "Soft lightweight nylon-blend carryall with interior zip organizer.",
      price: 2650,
      compareAt: 3100,
      image: "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Canvas & Leather Overnight Duffel",
      shortDesc: "Cabin-sized travel duffel with detachable leather shoulder strap.",
      price: 4950,
      compareAt: 5600,
      image: "https://images.unsplash.com/photo-1547949003-9792a18a2601?auto=format&fit=crop&w=900&q=80",
    },
  ],
  "watches-eyewear": [
    {
      name: "Heritage 38mm Sapphire Dress Watch",
      shortDesc: "Sunburst dial with scratch-resistant sapphire glass and leather strap.",
      price: 6850,
      compareAt: 7900,
      image: "https://images.unsplash.com/photo-1524592094714-0f0654e20314?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Chronograph Steel Mesh Timepiece",
      shortDesc: "Precision quartz chronograph with brushed stainless steel Milanese strap.",
      price: 7450,
      compareAt: 8500,
      image: "https://images.unsplash.com/photo-1522312346375-d1a52e2b99b3?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Polarized Tortoiseshell Acetate Sunglasses",
      shortDesc: "UV400 polarized lenses housed in hand-finished Italian acetate frames.",
      price: 2450,
      compareAt: 2850,
      image: "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Classic Aviator Metal Frame Sunglasses",
      shortDesc: "Ultra-light titanium-alloy aviators with anti-glare gradient lenses.",
      price: 2150,
      compareAt: null,
      image: "https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Minimalist Matte Dial Field Watch",
      shortDesc: "Everyday 5ATM water-resistant watch with woven nylon NATO strap.",
      price: 4950,
      compareAt: 5600,
      image: "https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?auto=format&fit=crop&w=900&q=80",
    },
  ],
  "caps-hats-scarves": [
    {
      name: "Washed Cotton Twill Baseball Cap",
      shortDesc: "Unstructured 6-panel dad cap with brushed brass back buckle.",
      price: 890,
      compareAt: 1100,
      image: "https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Reversible Cotton Canvas Bucket Hat",
      shortDesc: "Breathable stitched-brim bucket hat for sunny days and travel.",
      price: 1050,
      compareAt: 1290,
      image: "https://images.unsplash.com/photo-1576871337622-98d48d1cf531?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Ribbed Merino Fisherman Beanie",
      shortDesc: "Soft itch-free merino cuff beanie knitted for snug winter warmth.",
      price: 1190,
      compareAt: null,
      image: "https://images.unsplash.com/photo-1576871337632-b9aef4c17ab9?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Printed Mulberry Silk Neck Scarf",
      shortDesc: "Luminous lightweight square silk scarf with hand-rolled edges.",
      price: 1750,
      compareAt: 2100,
      image: "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Brushed Cashmere-Blend Fringe Scarf",
      shortDesc: "Generously sized soft woven scarf for effortless winter layering.",
      price: 2250,
      compareAt: 2650,
      image: "https://images.unsplash.com/photo-1520903920243-00d872a2d1c9?auto=format&fit=crop&w=900&q=80",
    },
  ],
};

async function main() {
  console.log("Seeding Easyness (5 wearables shops x 4 categories x 5 products = 100 items)...");

  // 1. Ensure 14 wearable categories + Admin + default Banners
  await seedPrimaryData();

  const passwordHash = await bcrypt.hash("Password123!", 10);

  // Build category slug -> id lookup
  const allCategories = await prisma.category.findMany();
  const categoryMap = new Map(allCategories.map((c) => [c.slug, c.id]));

  // 2. Seed Demo Customer
  const customer = await prisma.user.upsert({
    where: { email: "customer@easyness.store" },
    update: {},
    create: {
      name: "Tanvir Hasan",
      email: "customer@easyness.store",
      passwordHash,
      role: "CUSTOMER",
      phone: "+8801711000003",
    },
  });

  // 3. Seed 5 Registered Wearables Shops & 20 products per shop (4 categories x 5 products)
  const seededProductIds: Array<{
    id: string;
    sellerId: string;
    title: string;
    price: number;
    image: string;
  }> = [];

  for (const shopSpec of SHOPS_TO_SEED) {
    const seller = await prisma.user.upsert({
      where: { email: shopSpec.email },
      update: {
        name: shopSpec.ownerName,
        shopName: shopSpec.shopName,
        shopSlug: shopSpec.shopSlug,
        shopBio: shopSpec.shopBio,
        shopBannerUrl: shopSpec.shopBannerUrl,
        shopBannerTitle: shopSpec.shopBannerTitle,
        shopBannerSubtitle: shopSpec.shopBannerSubtitle,
      },
      create: {
        name: shopSpec.ownerName,
        email: shopSpec.email,
        passwordHash,
        role: "SELLER",
        phone: shopSpec.phone,
        shopName: shopSpec.shopName,
        shopSlug: shopSpec.shopSlug,
        shopBio: shopSpec.shopBio,
        shopBannerUrl: shopSpec.shopBannerUrl,
        shopBannerTitle: shopSpec.shopBannerTitle,
        shopBannerSubtitle: shopSpec.shopBannerSubtitle,
      },
    });

    let productSeq = 1;

    for (const catSlug of shopSpec.categorySlugs) {
      const categoryId = categoryMap.get(catSlug);
      if (!categoryId) continue;

      const templates = CATEGORY_PRODUCT_CATALOG[catSlug] || [];

      for (let i = 0; i < templates.length; i++) {
        const tpl = templates[i];
        const title = `${shopSpec.shopName.split(" ")[0]} ${tpl.name}`;
        const slug = `${shopSpec.shopSlug}-${catSlug}-${i + 1}`;
        const sku = `${shopSpec.skuPrefix}-${String(productSeq).padStart(3, "0")}`;
        productSeq++;

        const product = await prisma.product.upsert({
          where: { slug },
          update: {
            sellerId: seller.id,
            categoryId,
            title,
            price: tpl.price,
            compareAtPrice: tpl.compareAt,
            images: [tpl.image],
          },
          create: {
            sellerId: seller.id,
            categoryId,
            title,
            slug,
            shortDescription: tpl.shortDesc,
            description: `${tpl.shortDesc} Thoughtfully crafted by ${shopSpec.shopName} using quality materials for lasting comfort, reliable fit, and timeless everyday style.`,
            price: tpl.price,
            compareAtPrice: tpl.compareAt,
            stock: 12 + ((i * 7 + productSeq) % 28),
            sku,
            images: [tpl.image],
            featured: i === 0,
            isActive: true,
            soldCount: 8 + ((i * 11 + productSeq * 3) % 55),
            avgRating: Number((4.5 + ((i + productSeq) % 5) * 0.1).toFixed(1)),
            reviewCount: 1 + (i % 4),
          },
        });

        if (seededProductIds.length < 4) {
          seededProductIds.push({
            id: product.id,
            sellerId: seller.id,
            title: product.title,
            price: Number(product.price),
            image: tpl.image,
          });
        }
      }
    }
  }

  // 4. Default Customer Address
  const existingAddr = await prisma.address.findFirst({
    where: { userId: customer.id },
  });
  if (!existingAddr) {
    await prisma.address.create({
      data: {
        userId: customer.id,
        label: "Home",
        recipientName: customer.name,
        phone: "+8801711000003",
        street: "House 14, Road 7, Banani",
        city: "Dhaka",
        postalCode: "1213",
        country: "Bangladesh",
        isDefault: true,
      },
    });
  }

  // 5. Sample Completed Order for Dashboard Analytics & Charts
  const existingOrder = await prisma.order.findFirst({
    where: { orderNumber: "EZ-SEED-1001" },
  });

  if (!existingOrder && seededProductIds.length >= 2) {
    const p1 = seededProductIds[0];
    const p2 = seededProductIds[1];
    const subtotal = p1.price + p2.price;
    const twoDaysAgo = new Date();
    twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);

    await prisma.order.create({
      data: {
        orderNumber: "EZ-SEED-1001",
        customerId: customer.id,
        subtotal,
        shippingFee: 0,
        totalAmount: subtotal,
        status: "DELIVERED",
        paymentStatus: "PAID",
        paymentMethod: "SSLCOMMERZ",
        transactionId: "EZTXN-SEED-1001",
        shippingName: customer.name,
        shippingPhone: "+8801711000003",
        shippingStreet: "House 14, Road 7, Banani",
        shippingCity: "Dhaka",
        shippingPostalCode: "1213",
        trackingNote: "Delivered via Express Courier",
        paidAt: twoDaysAgo,
        createdAt: twoDaysAgo,
        items: {
          create: [
            {
              productId: p1.id,
              sellerId: p1.sellerId,
              productTitle: p1.title,
              productImage: p1.image,
              unitPrice: p1.price,
              quantity: 1,
              lineTotal: p1.price,
            },
            {
              productId: p2.id,
              sellerId: p2.sellerId,
              productTitle: p2.title,
              productImage: p2.image,
              unitPrice: p2.price,
              quantity: 1,
              lineTotal: p2.price,
            },
          ],
        },
        payment: {
          create: {
            transactionId: "EZTXN-SEED-1001",
            amount: subtotal,
            currency: "BDT",
            status: "PAID",
            gatewayValId: "SEED-VAL-1001",
            gatewayCardType: "VISA",
            verifiedAt: twoDaysAgo,
            createdAt: twoDaysAgo,
          },
        },
        statusHistory: {
          create: [
            { status: "PENDING", note: "Order placed", changedByRole: "CUSTOMER", createdAt: twoDaysAgo },
            { status: "PAID", note: "Payment confirmed", changedByRole: "SYSTEM", createdAt: twoDaysAgo },
            { status: "CONFIRMED", note: "Packed by shop", changedByRole: "SELLER", createdAt: twoDaysAgo },
            { status: "SHIPPED", note: "Dispatched via courier", changedByRole: "SELLER", createdAt: twoDaysAgo },
            { status: "DELIVERED", note: "Delivered to customer", changedByRole: "SELLER" },
          ],
        },
      },
    });
  }

  console.log("Seed complete! 5 Shops x 4 Categories x 5 Products = 100 Wearables seeded.");
  console.log("Demo Logins (Password123!):");
  console.log("  Admin:    admin@easyness.store");
  console.log("  Customer: customer@easyness.store");
  for (const s of SHOPS_TO_SEED) {
    console.log(`  Seller:   ${s.email} -> /shop/${s.shopSlug}`);
  }
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
