import { and, eq, gte, inArray, sql } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import type { Database } from "@atelier/db";
import { orders, productVariants, products } from "@atelier/db";
import type { OrderInput, OrderLine, OrderStatus } from "@atelier/shared";

function orderCode(): string {
  const date = new Date();
  const stamp = `${String(date.getFullYear()).slice(2)}${String(date.getMonth() + 1).padStart(2, "0")}${String(
    date.getDate(),
  ).padStart(2, "0")}`;
  const random = Array.from({ length: 5 }, () =>
    "ABCDEFGHJKLMNPQRSTUVWXYZ23456789".charAt(Math.floor(Math.random() * 32)),
  ).join("");
  return `FRG-${stamp}-${random}`;
}

type PreparedLine = OrderLine & { productStock: number };

export async function createOrder(db: Database, input: OrderInput) {
  const productIds = [...new Set(input.items.map((item) => item.productId))];
  const rows = await db
    .select({
      id: products.id,
      name: products.name,
      priceCents: products.priceCents,
      stock: products.stock,
      images: products.images,
      status: products.status,
    })
    .from(products)
    .where(inArray(products.id, productIds));

  const byId = new Map(rows.map((row) => [row.id, row]));
  const variantIds = input.items
    .map((item) => item.variantId)
    .filter((value): value is string => Boolean(value));
  const variantRows =
    variantIds.length > 0
      ? await db
          .select({
            id: productVariants.id,
            productId: productVariants.productId,
            name: productVariants.name,
            priceCents: productVariants.priceCents,
            stock: productVariants.stock,
          })
          .from(productVariants)
          .where(inArray(productVariants.id, variantIds))
      : [];
  const variantsById = new Map(variantRows.map((row) => [row.id, row]));

  const lines: PreparedLine[] = [];
  for (const item of input.items) {
    const product = byId.get(item.productId);
    if (!product || product.status !== "published") {
      throw new HTTPException(422, { message: "Uno de los productos ya no esta disponible" });
    }

    const variant = item.variantId ? variantsById.get(item.variantId) : null;
    if (item.variantId && (!variant || variant.productId !== product.id)) {
      throw new HTTPException(422, { message: "La presentacion seleccionada no es valida" });
    }

    const unitPrice = variant ? variant.priceCents : product.priceCents;
    if (unitPrice === null || unitPrice <= 0) {
      throw new HTTPException(422, {
        message: `${product.name} requiere confirmacion de precio. Escribenos para cotizarlo.`,
      });
    }
    const available = variant ? variant.stock : product.stock;
    if (available < item.quantity) {
      throw new HTTPException(409, {
        message: `Stock insuficiente para ${product.name}${variant ? ` (${variant.name})` : ""}`,
      });
    }

    lines.push({
      productId: product.id,
      variantId: variant?.id ?? null,
      name: product.name,
      variantName: variant?.name ?? null,
      priceCents: unitPrice,
      quantity: item.quantity,
      image: product.images?.[0] ?? "",
      productStock: product.stock,
    });
  }

  const subtotalCents = lines.reduce((total, line) => total + line.priceCents * line.quantity, 0);

  const created = await db.transaction(async (tx) => {
    for (const line of lines) {
      if (line.variantId) {
        const updated = await tx
          .update(productVariants)
          .set({ stock: sql`${productVariants.stock} - ${line.quantity}` })
          .where(
            and(
              eq(productVariants.id, line.variantId),
              gte(productVariants.stock, line.quantity),
            ),
          )
          .returning({ id: productVariants.id });
        if (updated.length === 0) {
          throw new HTTPException(409, { message: `Stock insuficiente para ${line.name}` });
        }
      } else {
        const updated = await tx
          .update(products)
          .set({ stock: sql`${products.stock} - ${line.quantity}` })
          .where(and(eq(products.id, line.productId), gte(products.stock, line.quantity)))
          .returning({ id: products.id });
        if (updated.length === 0) {
          throw new HTTPException(409, { message: `Stock insuficiente para ${line.name}` });
        }
      }
    }

    const [order] = await tx
      .insert(orders)
      .values({
        code: orderCode(),
        customerName: input.customerName,
        phone: input.phone,
        email: input.email,
        note: input.note,
        paymentProvider: input.paymentProvider,
        paymentProviderName:
          input.paymentProviderName ||
          (input.paymentProvider === "culqi"
            ? "Culqi"
            : input.paymentProvider === "easypay"
              ? "EasyPay"
              : "Pago coordinado"),
        items: lines.map(({ productStock: _stock, ...line }) => line),
        subtotalCents,
        totalCents: subtotalCents,
        status: "pending",
      })
      .returning({
        id: orders.id,
        code: orders.code,
        totalCents: orders.totalCents,
        status: orders.status,
      });

    if (!order) throw new HTTPException(500, { message: "No se pudo crear el pedido" });
    return order;
  });

  return {
    id: created.id,
    code: created.code,
    totalCents: created.totalCents,
    status: created.status,
  };
}

async function restoreStock(db: Database, lines: OrderLine[]) {
  for (const line of lines) {
    if (line.variantId) {
      await db
        .update(productVariants)
        .set({ stock: sql`${productVariants.stock} + ${line.quantity}` })
        .where(eq(productVariants.id, line.variantId));
    } else {
      await db
        .update(products)
        .set({ stock: sql`${products.stock} + ${line.quantity}` })
        .where(eq(products.id, line.productId));
    }
  }
}

async function reserveStock(db: Database, lines: OrderLine[]) {
  for (const line of lines) {
    const updated = line.variantId
      ? await db
          .update(productVariants)
          .set({ stock: sql`${productVariants.stock} - ${line.quantity}` })
          .where(
            and(
              eq(productVariants.id, line.variantId),
              gte(productVariants.stock, line.quantity),
            ),
          )
          .returning({ id: productVariants.id })
      : await db
          .update(products)
          .set({ stock: sql`${products.stock} - ${line.quantity}` })
          .where(and(eq(products.id, line.productId), gte(products.stock, line.quantity)))
          .returning({ id: products.id });
    if (updated.length === 0) {
      throw new HTTPException(409, {
        message: `No hay stock suficiente para reactivar el pedido (${line.name})`,
      });
    }
  }
}

export async function updateOrderStatus(
  db: Database,
  orderId: string,
  status: OrderStatus,
): Promise<{ code: string; status: OrderStatus }> {
  const [order] = await db
    .select({ id: orders.id, code: orders.code, status: orders.status, items: orders.items })
    .from(orders)
    .where(eq(orders.id, orderId))
    .limit(1);
  if (!order) throw new HTTPException(404, { message: "Pedido no encontrado" });
  if (order.status === status) return { code: order.code, status: order.status };

  await db.transaction(async (tx) => {
    if (status === "cancelled" && order.status !== "cancelled") {
      await restoreStock(tx as unknown as Database, order.items);
    } else if (order.status === "cancelled" && status !== "cancelled") {
      await reserveStock(tx as unknown as Database, order.items);
    }
    await tx.update(orders).set({ status }).where(eq(orders.id, orderId));
  });

  return { code: order.code, status };
}
