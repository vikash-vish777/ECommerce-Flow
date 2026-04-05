import { Router, type IRouter } from "express";
import { eq, sql, ilike, and, gte, lte, desc, asc } from "drizzle-orm";
import { db, productsTable, categoriesTable } from "@workspace/db";
import { ListProductsQueryParams, GetProductParams } from "@workspace/api-zod";

const router: IRouter = Router();

function formatProduct(p: Record<string, unknown>) {
  return {
    id: p.id,
    name: p.name,
    description: p.description ?? null,
    price: p.price,
    originalPrice: p.originalPrice ?? null,
    imageUrl: p.imageUrl ?? null,
    categoryId: p.categoryId,
    categoryName: p.categoryName ?? null,
    stock: p.stock,
    rating: p.rating ?? null,
    reviewCount: p.reviewCount,
    featured: p.featured,
    createdAt: (p.createdAt as Date).toISOString(),
  };
}

router.get("/products/featured", async (_req, res): Promise<void> => {
  const products = await db
    .select({
      id: productsTable.id,
      name: productsTable.name,
      description: productsTable.description,
      price: productsTable.price,
      originalPrice: productsTable.originalPrice,
      imageUrl: productsTable.imageUrl,
      categoryId: productsTable.categoryId,
      categoryName: categoriesTable.name,
      stock: productsTable.stock,
      rating: productsTable.rating,
      reviewCount: productsTable.reviewCount,
      featured: productsTable.featured,
      createdAt: productsTable.createdAt,
    })
    .from(productsTable)
    .leftJoin(categoriesTable, eq(productsTable.categoryId, categoriesTable.id))
    .where(eq(productsTable.featured, true))
    .limit(8);

  res.json(products.map(formatProduct));
});

router.get("/products", async (req, res): Promise<void> => {
  const parsed = ListProductsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { category, search, minPrice, maxPrice, sort, page = 1, limit = 12 } = parsed.data;
  const offset = ((page ?? 1) - 1) * (limit ?? 12);

  const conditions = [];

  if (category) {
    const [cat] = await db.select().from(categoriesTable).where(eq(categoriesTable.slug, category));
    if (cat) {
      conditions.push(eq(productsTable.categoryId, cat.id));
    }
  }

  if (search) {
    conditions.push(ilike(productsTable.name, `%${search}%`));
  }

  if (minPrice != null) {
    conditions.push(gte(productsTable.price, minPrice));
  }

  if (maxPrice != null) {
    conditions.push(lte(productsTable.price, maxPrice));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  let orderByClause;
  switch (sort) {
    case "price_asc":
      orderByClause = asc(productsTable.price);
      break;
    case "price_desc":
      orderByClause = desc(productsTable.price);
      break;
    case "name_asc":
      orderByClause = asc(productsTable.name);
      break;
    case "newest":
    default:
      orderByClause = desc(productsTable.createdAt);
      break;
  }

  const [countResult] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(productsTable)
    .where(whereClause);

  const total = countResult.count;

  const products = await db
    .select({
      id: productsTable.id,
      name: productsTable.name,
      description: productsTable.description,
      price: productsTable.price,
      originalPrice: productsTable.originalPrice,
      imageUrl: productsTable.imageUrl,
      categoryId: productsTable.categoryId,
      categoryName: categoriesTable.name,
      stock: productsTable.stock,
      rating: productsTable.rating,
      reviewCount: productsTable.reviewCount,
      featured: productsTable.featured,
      createdAt: productsTable.createdAt,
    })
    .from(productsTable)
    .leftJoin(categoriesTable, eq(productsTable.categoryId, categoriesTable.id))
    .where(whereClause)
    .orderBy(orderByClause)
    .limit(limit ?? 12)
    .offset(offset);

  res.json({
    products: products.map(formatProduct),
    total,
    page: page ?? 1,
    limit: limit ?? 12,
    totalPages: Math.ceil(total / (limit ?? 12)),
  });
});

router.get("/products/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetProductParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid product ID" });
    return;
  }

  const [product] = await db
    .select({
      id: productsTable.id,
      name: productsTable.name,
      description: productsTable.description,
      price: productsTable.price,
      originalPrice: productsTable.originalPrice,
      imageUrl: productsTable.imageUrl,
      categoryId: productsTable.categoryId,
      categoryName: categoriesTable.name,
      stock: productsTable.stock,
      rating: productsTable.rating,
      reviewCount: productsTable.reviewCount,
      featured: productsTable.featured,
      createdAt: productsTable.createdAt,
    })
    .from(productsTable)
    .leftJoin(categoriesTable, eq(productsTable.categoryId, categoriesTable.id))
    .where(eq(productsTable.id, params.data.id));

  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  res.json(formatProduct(product as Record<string, unknown>));
});

export default router;
