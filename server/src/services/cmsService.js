import prisma from '../lib/prisma.js'
import AppError from '../utils/AppError.js'
import { destroyAsset, uploadBuffer } from '../utils/cloudinaryUpload.js'

const activeWindow = { active: true }

export function listBanners() {
  return prisma.banner.findMany({ where: activeWindow, orderBy: { sortOrder: 'asc' } })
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


