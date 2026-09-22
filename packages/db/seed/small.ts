import type { PrismaClient } from '../src';

const categories = [
  { slug: 'kitchen', name: 'Kitchen', items: ['Ash bread board', 'Stoneware mug', 'Copper ladle'] },
  { slug: 'garden', name: 'Garden', items: ['Hand trowel', 'Seed tin', 'Willow basket'] },
  {
    slug: 'paper',
    name: 'Paper goods',
    items: ['Dotted notebook', 'Linocut card', 'Wall planner'],
  },
];
const shops = ['North Shed', 'Marsh & Co', 'Tallow Lane'];
const slugify = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-');

/** A handful of rows, enough to click around. Safe to read top to bottom. */
export async function seedSmall(prisma: PrismaClient) {
  const sellers = await Promise.all(
    shops.map((displayName) =>
      prisma.seller.create({
        data: {
          slug: slugify(displayName),
          displayName,
          status: 'approved',
          approvedAt: new Date(),
        },
      }),
    ),
  );
  let made = 0;
  for (const [position, { slug, name, items }] of categories.entries()) {
    const category = await prisma.category.create({ data: { slug, name, position } });
    for (const seller of sellers) {
      for (const title of items) {
        made += 1;
        await prisma.product.create({
          data: {
            slug: `${slugify(title)}-${seller.slug}`,
            title,
            description: `${title}, made by ${seller.displayName}.`,
            status: 'active',
            publishedAt: new Date(),
            sellerId: seller.id,
            categoryId: category.id,
            variants: {
              create: { sku: `SF-${1000 + made}`, priceMinor: 850 + ((made * 370) % 5200) },
            },
          },
        });
      }
    }
  }
  console.log(
    `Seeded ${sellers.length} sellers, ${categories.length} categories, ${made} products.`,
  );
}
