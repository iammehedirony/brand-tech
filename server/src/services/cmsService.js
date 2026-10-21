import prisma from '../lib/prisma.js'
import AppError from '../utils/AppError.js'
import { destroyAsset, uploadBuffer } from '../utils/cloudinaryUpload.js'

const activeWindow = { active: true }

export async function getHome() {
  const [banners, sections, settings, showrooms, testimonials, navigation] =
    await Promise.all([
      prisma.banner.findMany({ where: activeWindow, orderBy: { sortOrder: 'asc' } }),
      prisma.homeSection.findMany({ where: activeWindow, orderBy: { sortOrder: 'asc' } }),
      prisma.storeSetting.findMany({ orderBy: { key: 'asc' } }),
      prisma.showroom.findMany({ where: activeWindow, orderBy: { sortOrder: 'asc' } }),
      prisma.testimonial.findMany({ where: activeWindow, orderBy: { sortOrder: 'asc' } }),
      prisma.navigationItem.findMany({
        where: activeWindow,
        orderBy: { sortOrder: 'asc' },
        include: { children: { where: activeWindow, orderBy: { sortOrder: 'asc' } } },
      }),
    ])
  return {
    banners,
    sections,
    settings: Object.fromEntries(settings.map(({ key, value }) => [key, value])),
    showrooms,
    testimonials,
    navigation,
  }
}

export function listBanners() {
  return prisma.banner.findMany({ where: activeWindow, orderBy: { sortOrder: 'asc' } })
}

export function listFaqs() {
  return prisma.fAQ.findMany({ where: activeWindow, orderBy: { sortOrder: 'asc' } })
}

export function listShowrooms() {
  return prisma.showroom.findMany({ where: activeWindow, orderBy: { sortOrder: 'asc' } })
}

export async function getPage(slug) {
  const page = await prisma.staticPage.findFirst({ where: { slug, published: true } })
  if (!page) throw new AppError('Page not found.', 404)
  return page
}

export async function getSettings() {
  const settings = await prisma.storeSetting.findMany({ orderBy: { key: 'asc' } })
  return Object.fromEntries(settings.map(({ key, value }) => [key, value]))
}

function requireBannerImage(file) {
  if (!file) throw new AppError('A banner image file is required.', 400)
  return file
}

export async function createBanner(data, file) {
  const image = requireBannerImage(file)
  const result = await uploadBuffer(image.buffer, {
    folder: 'brandtech/banners',
  })

  try {
    return await prisma.banner.create({
      data: {
        ...data,
        imageUrl: result.secure_url,
        imagePublicId: result.public_id,
      },
    })
  } catch (error) {
    await destroyAsset(result.public_id)
    throw error
  }
}

export async function updateBanner(id, data, file) {
  const current = await prisma.banner.findUnique({ where: { id } })
  if (!current) throw new AppError('Banner not found.', 404)

  let uploaded
  if (file) {
    const result = await uploadBuffer(file.buffer, {
      folder: `brandtech/banners/${id}`,
    })
    uploaded = {
      imageUrl: result.secure_url,
      imagePublicId: result.public_id,
    }
  }

  try {
    const banner = await prisma.banner.update({
      where: { id },
      data: { ...data, ...uploaded },
    })
    if (uploaded) await destroyAsset(current.imagePublicId)
    return banner
  } catch (error) {
    if (uploaded) await destroyAsset(uploaded.imagePublicId)
    throw error
  }
}

export async function deleteBanner(id) {
  const result = await prisma.banner.deleteMany({ where: { id } })
  if (!result.count) throw new AppError('Banner not found.', 404)
}

export async function createFaq(data) {
  return prisma.fAQ.create({ data })
}

export async function updateFaq(id, data) {
  try {
    return await prisma.fAQ.update({ where: { id }, data })
  } catch (error) {
    if (error?.code === 'P2025') throw new AppError('FAQ not found.', 404)
    throw error
  }
}

export async function deleteFaq(id) {
  const result = await prisma.fAQ.deleteMany({ where: { id } })
  if (!result.count) throw new AppError('FAQ not found.', 404)
}

export async function updateSettings(values) {
  await prisma.$transaction(
    Object.entries(values).map(([key, value]) =>
      prisma.storeSetting.upsert({
        where: { key },
        create: { key, value },
        update: { value },
      }),
    ),
  )
  return getSettings()
}
