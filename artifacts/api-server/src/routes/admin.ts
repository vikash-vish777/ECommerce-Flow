import { Router, type IRouter } from "express";
import { eq, desc, sql } from "drizzle-orm";
import { db, ordersTable, productsTable, usersTable, categoriesTable } from "@workspace/db";
import {
  AdminCreateProductBody,
  AdminUpdateProductBody,
  AdminUpdateProductParams,
  AdminDeleteProductParams,
  AdminUpdateOrderStatusBody,
  AdminUpdateOrderStatusParams,
} from "@workspace/api-zod";
import { formatOrder } from "./orders";

const router: IRouter = Router();

function requireAdmin(req: Parameters<Parameters<typeof router.use>[0]>[0], res: Parameters<Parameters<typeof router.use>[0]>[1]): number | null {
  const session = req.session as Record<string, unknown>;
  const userId = session.userId as number | undefined;
  const userRole = session.userRole as string | undefined;

  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return null;
  }

  if (userRole !== "admin") {
    res.status(403).json({ error: "Admin access required" });
    return null;
  }

  return userId;
}

function formatProduct(p: typeof productsTable.$inferSelect & { categoryName?: string | null }) {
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
    createdAt: p.createdAt.toISOString(),
  };
}

router.post("/admin/products", async (req, res): Promise<void> => {
  const session = req.session as Record<string, unknown>;
  if (!session.userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const parsed = AdminCreateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [product] = await db.insert(productsTable).values({
    name: parsed.data.name,
    description: parsed.data.description ?? null,
    price: parsed.data.price,
    originalPrice: parsed.data.originalPrice ?? null,
    imageUrl: parsed.data.imageUrl ?? null,
    categoryId: parsed.data.categoryId,
    stock: parsed.data.stock,
    featured: parsed.data.featured ?? false,
  }).returning();

  res.status(201).json(formatProduct(product));
});

router.patch("/admin/products/:id", async (req, res): Promise<void> => {
  const session = req.session as Record<string, unknown>;
  if (!session.userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = AdminUpdateProductParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid product ID" });
    return;
  }

  const parsed = AdminUpdateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = {};
  if (parsed.data.name != null) updateData.name = parsed.data.name;
  if (parsed.data.description !== undefined) updateData.description = parsed.data.description;
  if (parsed.data.price != null) updateData.price = parsed.data.price;
  if (parsed.data.originalPrice !== undefined) updateData.originalPrice = parsed.data.originalPrice;
  if (parsed.data.imageUrl !== undefined) updateData.imageUrl = parsed.data.imageUrl;
  if (parsed.data.categoryId != null) updateData.categoryId = parsed.data.categoryId;
  if (parsed.data.stock != null) updateData.stock = parsed.data.stock;
  if (parsed.data.featured != null) updateData.featured = parsed.data.featured;

  const [product] = await db
    .update(productsTable)
    .set(updateData)
    .where(eq(productsTable.id, params.data.id))
    .returning();

  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  res.json(formatProduct(product));
});

router.delete("/admin/products/:id", async (req, res): Promise<void> => {
  const session = req.session as Record<string, unknown>;
  if (!session.userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = AdminDeleteProductParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid product ID" });
    return;
  }

  await db.delete(productsTable).where(eq(productsTable.id, params.data.id));
  res.sendStatus(204);
});

router.get("/admin/orders", async (req, res): Promise<void> => {
  const session = req.session as Record<string, unknown>;
  if (!session.userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const orders = await db
    .select({
      order: ordersTable,
      userName: usersTable.name,
    })
    .from(ordersTable)
    .leftJoin(usersTable, eq(ordersTable.userId, usersTable.id))
    .orderBy(desc(ordersTable.createdAt));

  res.json(orders.map(({ order, userName }) => formatOrder(order, userName)));
});

router.patch("/admin/orders/:id/status", async (req, res): Promise<void> => {
  const session = req.session as Record<string, unknown>;
  if (!session.userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = AdminUpdateOrderStatusParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid order ID" });
    return;
  }

  const parsed = AdminUpdateOrderStatusBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [order] = await db
    .update(ordersTable)
    .set({ status: parsed.data.status })
    .where(eq(ordersTable.id, params.data.id))
    .returning();

  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  res.json(formatOrder(order));
});

router.get("/admin/stats", async (req, res): Promise<void> => {
  const session = req.session as Record<string, unknown>;
  if (!session.userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const [orderStats] = await db
    .select({
      totalOrders: sql<number>`count(*)::int`,
      totalRevenue: sql<number>`coalesce(sum(${ordersTable.total}), 0)`,
      pendingOrders: sql<number>`count(*) filter (where ${ordersTable.status} = 'pending')::int`,
    })
    .from(ordersTable);

  const [userStats] = await db
    .select({ totalUsers: sql<number>`count(*)::int` })
    .from(usersTable);

  const [productStats] = await db
    .select({ totalProducts: sql<number>`count(*)::int` })
    .from(productsTable);

  const recentOrdersRaw = await db
    .select({
      order: ordersTable,
      userName: usersTable.name,
    })
    .from(ordersTable)
    .leftJoin(usersTable, eq(ordersTable.userId, usersTable.id))
    .orderBy(desc(ordersTable.createdAt))
    .limit(5);

  const recentOrders = recentOrdersRaw.map(({ order, userName }) => formatOrder(order, userName));

  const topProducts = await db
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
    .orderBy(desc(productsTable.reviewCount))
    .limit(5);

  res.json({
    totalOrders: orderStats.totalOrders,
    totalRevenue: orderStats.totalRevenue,
    totalUsers: userStats.totalUsers,
    totalProducts: productStats.totalProducts,
    pendingOrders: orderStats.pendingOrders,
    recentOrders,
    topProducts: topProducts.map((p) => ({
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
      createdAt: p.createdAt.toISOString(),
    })),
  });
});

export default router;
