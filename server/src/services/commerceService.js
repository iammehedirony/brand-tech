import prisma from '../lib/prisma.js'
import AppError from '../utils/AppError.js'

const productInclude = {
  images: { orderBy: { sortOrder: 'asc' } },
  category: true,
  brand: true,
}

function serializeProduct(product) {
  return {
    ...product,
    price: Number(product.price),
    compareAtPrice:
      product.compareAtPrice === null ? null : Number(product.compareAtPrice),
  }
}

function cartLine(item) {
  const product = item.product
  const stock = Math.max(0, product.stock)
  const quantity = item.quantity
  return {
    product: serializeProduct(product),
    productId: product.id,
    quantity,
    stock,
    price: Number(product.price),
    lineTotal: Number(product.price) * quantity,
    isAvailable: product.active && stock > 0 && quantity <= stock,
    requestedQuantity: quantity,
  }
}

export async function getCart(userId) {
  const cart = await prisma.cart.findUnique({
    where: { userId },
    include: { items: { include: { product: { include: productInclude } }, orderBy: { createdAt: 'asc' } } },
  })
  const items = cart?.items.map(cartLine) || []
  return {
    cart: {
      items,
      itemCount: items.reduce((total, item) => total + item.quantity, 0),
      subtotal: items.reduce((total, item) => total + item.lineTotal, 0),
      hasUnavailableItems: items.some((item) => !item.isAvailable),
    },
  }
}

async function getAvailableProduct(productId) {
  const product = await prisma.product.findFirst({
    where: { id: productId, active: true },
    select: { id: true, stock: true },
  })
  if (!product) throw new AppError('Product is unavailable.', 404)
  if (product.stock < 1) throw new AppError('Product is out of stock.', 409)
  return product
}

async function getActiveProduct(productId) {
  const product = await prisma.product.findFirst({
    where: { id: productId, active: true },
    select: { id: true },
  })
  if (!product) throw new AppError('Product is unavailable.', 404)
  return product
}

async function ensureCart(userId) {
  return prisma.cart.upsert({
    where: { userId },
    create: { userId },
    update: {},
  })
}

export async function addCartItem(userId, productId, quantity) {
  const product = await getAvailableProduct(productId)
  const cart = await ensureCart(userId)
  const existing = await prisma.cartItem.findUnique({
    where: { cartId_productId: { cartId: cart.id, productId } },
  })
  const nextQuantity = (existing?.quantity || 0) + quantity
  if (nextQuantity > product.stock) {
    throw new AppError(`Only ${product.stock} item(s) are currently in stock.`, 409)
  }
  await prisma.cartItem.upsert({
    where: { cartId_productId: { cartId: cart.id, productId } },
    create: { cartId: cart.id, productId, quantity },
    update: { quantity: nextQuantity },
  })
  return getCart(userId)
}

export async function updateCartItem(userId, productId, quantity) {
  const cart = await prisma.cart.findUnique({ where: { userId } })
  if (!cart) throw new AppError('Cart item not found.', 404)
  if (quantity === 0) {
    await prisma.cartItem.deleteMany({ where: { cartId: cart.id, productId } })
    return getCart(userId)
  }
  const product = await getAvailableProduct(productId)
  if (quantity > product.stock) {
    throw new AppError(`Only ${product.stock} item(s) are currently in stock.`, 409)
  }
  const result = await prisma.cartItem.updateMany({
    where: { cartId: cart.id, productId },
    data: { quantity },
  })
  if (!result.count) throw new AppError('Cart item not found.', 404)
  return getCart(userId)
}

export async function removeCartItem(userId, productId) {
  const cart = await prisma.cart.findUnique({ where: { userId } })
  if (cart) {
    await prisma.cartItem.deleteMany({ where: { cartId: cart.id, productId } })
  }
  return getCart(userId)
}

export async function clearCart(userId) {
  const cart = await prisma.cart.findUnique({ where: { userId } })
  if (cart) await prisma.cartItem.deleteMany({ where: { cartId: cart.id } })
  return getCart(userId)
}

export async function mergeGuestCart(userId, entries) {
  const cart = await ensureCart(userId)
  const results = []
  for (const entry of entries) {
    const product = await prisma.product.findFirst({
      where: { id: entry.productId, active: true },
      select: { id: true, stock: true },
    })
    if (!product || product.stock < 1) {
      results.push({ productId: entry.productId, mergedQuantity: 0, reason: 'unavailable' })
      continue
    }
    const existing = await prisma.cartItem.findUnique({
      where: { cartId_productId: { cartId: cart.id, productId: entry.productId } },
    })
    const mergedQuantity = Math.min(product.stock, (existing?.quantity || 0) + entry.quantity)
    await prisma.cartItem.upsert({
      where: { cartId_productId: { cartId: cart.id, productId: entry.productId } },
      create: { cartId: cart.id, productId: entry.productId, quantity: mergedQuantity },
      update: { quantity: mergedQuantity },
    })
    results.push({
      productId: entry.productId,
      mergedQuantity,
      cappedByStock: mergedQuantity < (existing?.quantity || 0) + entry.quantity,
    })
  }
  return { ...(await getCart(userId)), mergeResults: results }
}

async function listCollection(model, userId) {
  const items = await prisma[model].findMany({
    where: { userId },
    include: { product: { include: productInclude } },
    orderBy: { createdAt: 'desc' },
  })
  return { products: items.filter(({ product }) => product.active).map(({ product }) => serializeProduct(product)) }
}

export async function listWishlist(userId) {
  return listCollection('wishlistItem', userId)
}

export async function addWishlist(userId, productId) {
  await getActiveProduct(productId)
  await prisma.wishlistItem.upsert({
    where: { userId_productId: { userId, productId } },
    create: { userId, productId },
    update: {},
  })
  return listWishlist(userId)
}

export async function removeWishlist(userId, productId) {
  await prisma.wishlistItem.deleteMany({ where: { userId, productId } })
  return listWishlist(userId)
}

export async function listCompare(userId) {
  return listCollection('compareItem', userId)
}

export async function addCompare(userId, productId) {
  await getActiveProduct(productId)
  const count = await prisma.compareItem.count({ where: { userId } })
  const exists = await prisma.compareItem.findUnique({ where: { userId_productId: { userId, productId } } })
  if (!exists && count >= 4) throw new AppError('You can compare up to 4 products.', 409)
  await prisma.compareItem.upsert({
    where: { userId_productId: { userId, productId } },
    create: { userId, productId },
    update: {},
  })
  return listCompare(userId)
}

export async function removeCompare(userId, productId) {
  await prisma.compareItem.deleteMany({ where: { userId, productId } })
  return listCompare(userId)
}
