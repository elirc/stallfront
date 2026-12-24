import type { PrismaClient, Prisma } from '@stallfront/db';

let counter = 0;
const next = () => (counter += 1);

/** Factories insert the smallest valid row. Override what the test is about. */
export function factories(prisma: PrismaClient) {
  const user = (data: Partial<Prisma.UserCreateInput> = {}) => {
    const n = next();
    return prisma.user.create({
      data: {
        email: `user${n}@test.example`,
        passwordHash: 'not-a-real-hash',
        displayName: `User ${n}`,
        ...data,
      },
    });
  };

  const seller = (data: Partial<Prisma.SellerCreateInput> = {}) => {
    const n = next();
    return prisma.seller.create({
      data: { slug: `seller-${n}`, displayName: `Seller ${n}`, status: 'approved', ...data },
    });
  };

  const category = (data: Partial<Prisma.CategoryCreateInput> = {}) => {
    const n = next();
    return prisma.category.create({
      data: { slug: `category-${n}`, name: `Category ${n}`, ...data },
    });
  };

  const product = async (
    data: Partial<Prisma.ProductUncheckedCreateInput> & { priceMinor?: number } = {},
  ) => {
    const n = next();
    const { priceMinor = 1999, ...rest } = data;
    return prisma.product.create({
      data: {
        slug: `product-${n}`,
        title: `Product ${n}`,
        status: 'active',
        ...rest,
        sellerId: rest.sellerId ?? (await seller()).id,
        categoryId: rest.categoryId ?? (await category()).id,
        variants: { create: { sku: `SKU-${n}`, priceMinor } },
      },
      include: { variants: true },
    });
  };

  return { user, seller, category, product };
}
