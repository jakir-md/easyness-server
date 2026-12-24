import bcrypt from "bcryptjs";
import { prisma } from "../../lib/prisma";
import { EnvVars } from "../config/env";

export const WEARABLE_PRODUCT_CATEGORIES = [
  {
    name: "T-Shirts & Polos",
    slug: "t-shirts-polos",
    description: "Heavyweight cotton tees, polos, and everyday knit tops.",
    imageUrl:
      "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Shirts & Tops",
    slug: "shirts-tops",
    description: "Linen button-downs, Oxford shirts, blouses, and camp-collar tops.",
    imageUrl:
      "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Jackets & Outerwear",
    slug: "jackets-outerwear",
    description: "Tailored coats, suede bombers, overshirts, and denim jackets.",
    imageUrl:
      "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Hoodies & Sweatshirts",
    slug: "hoodies-sweatshirts",
    description: "Brushed French terry hoodies, zip-ups, and studio crewnecks.",
    imageUrl:
      "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Knitwear & Sweaters",
    slug: "knitwear-sweaters",
    description: "Fine merino pullovers, ribbed cardigans, and textured knits.",
    imageUrl:
      "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Denim & Trousers",
    slug: "denim-trousers",
    description: "Selvedge jeans, pleated linen trousers, chinos, and tailored pants.",
    imageUrl:
      "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Dresses & Ethnic Wear",
    slug: "dresses-ethnic-wear",
    description: "Minimalist dresses, kurtas, panjabis, and festive artisanal attire.",
    imageUrl:
      "https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Activewear & Athleisure",
    slug: "activewear-athleisure",
    description: "Breathable performance tops, joggers, track sets, and training gear.",
    imageUrl:
      "https://images.unsplash.com/photo-1518459031867-a89b944bffe4?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Sneakers & Casual Shoes",
    slug: "sneakers-casual-shoes",
    description: "Everyday low-top sneakers, runners, and canvas lifestyle footwear.",
    imageUrl:
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Boots & Formal Footwear",
    slug: "boots-formal-footwear",
    description: "Handcrafted leather loafers, Chelsea boots, derbies, and heels.",
    imageUrl:
      "https://images.unsplash.com/photo-1614252235316-8c857d38b5f4?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Belts & Leather Accessories",
    slug: "belts-leather-accessories",
    description: "Full-grain leather belts, brass buckles, wallets, and cardholders.",
    imageUrl:
      "https://images.unsplash.com/photo-1624222247344-550fb60583dc?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Bags & Backpacks",
    slug: "bags-backpacks",
    description: "Weekender totes, crossbody leather bags, and daily carry backpacks.",
    imageUrl:
      "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Watches & Eyewear",
    slug: "watches-eyewear",
    description: "Minimalist dress watches, acetate sunglasses, and optical frames.",
    imageUrl:
      "https://images.unsplash.com/photo-1524592094714-0f0654e20314?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Caps, Hats & Scarves",
    slug: "caps-hats-scarves",
    description: "Structured cotton caps, wool beanies, bucket hats, and silk scarves.",
    imageUrl:
      "https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=900&q=80",
  },
];

export const seedPrimaryData = async () => {
  try {
    // 1. Seed all-wearables platform product categories (idempotent upsert by slug)
    for (const category of WEARABLE_PRODUCT_CATEGORIES) {
      await prisma.category.upsert({
        where: { slug: category.slug },
        update: {},
        create: {
          sellerId: null,
          name: category.name,
          slug: category.slug,
          description: category.description,
          imageUrl: category.imageUrl,
          isActive: true,
        },
      });
    }
    console.log(
      `Primary wearables categories ensured (${WEARABLE_PRODUCT_CATEGORIES.length} categories).`,
    );

    // 2. Ensure primary Admin account exists
    const adminEmail = (EnvVars.ADMIN_EMAIL || "admin@easyness.store").toLowerCase();
    const existingAdmin = await prisma.user.findUnique({
      where: { email: adminEmail },
    });

    if (!existingAdmin) {
      const passwordHash = await bcrypt.hash(
        EnvVars.ADMIN_PASSWORD || "Password123!",
        EnvVars.BCRYPT_SALT_ROUND || 10,
      );
      await prisma.user.create({
        data: {
          name: "Aarav Rahman",
          email: adminEmail,
          passwordHash,
          role: "ADMIN",
          phone: "+8801711000001",
        },
      });
      console.log(`Primary Admin ensured (${adminEmail}).`);
    }

    // 3. Ensure default landing banners exist if table is empty
    const bannerCount = await prisma.banner.count();
    if (bannerCount === 0) {
      await prisma.banner.createMany({
        data: [
          {
            title: "Wearables That Define Your Everyday Look",
            subtitle:
              "Discover curated clothing, sneakers, leather belts, and accessories from independent fashion studios.",
            imageUrl:
              "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=1800&q=85",
            linkUrl: "/products",
            ctaLabel: "Shop Now",
            position: "HERO",
            sortOrder: 0,
            isActive: true,
          },
          {
            title: "Sun-Washed Linen & Effortless Tailoring",
            subtitle:
              "Breathable garments, footwear, and leather essentials curated for modern wardrobes.",
            imageUrl:
              "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1800&q=85",
            linkUrl: "/shop",
            ctaLabel: "Explore Shops",
            position: "HERO",
            sortOrder: 1,
            isActive: true,
          },
        ],
      });
      console.log("Default homepage hero banners seeded.");
    }
  } catch (error) {
    console.error("Error running seedPrimaryData:", error);
  }
};
