import prisma from '../lib/prisma.js'
import AppError from '../utils/AppError.js'
import catchAsync from '../utils/catchAsync.js'
import { sendSuccess } from '../utils/response.js'

const tagInclude = {
  _count: { select: { products: true } },
}

function slugifyTag(name) {
  const slug = String(name || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return slug || 'tag'
}

async function uniqueSlug(name, ignoreId) {
  const base = slugifyTag(name)
  let slug = base
  let suffix = 1

  while (true) {
    const existing = await prisma.tag.findUnique({
      where: { slug },
      select: { id: true },
    })
    if (!existing || existing.id === ignoreId) return slug
    suffix += 1
    slug = `${base}-${suffix}`
  }
}

async function assertNameAvailable(name, ignoreId) {
  const existing = await prisma.tag.findFirst({
    where: {
      name: { equals: name, mode: 'insensitive' },
      ...(ignoreId ? { NOT: { id: ignoreId } } : {}),
    },
    select: { id: true },
  })
  if (existing) throw new AppError('A tag with this name already exists.', 409)
}

export const listTags = catchAsync(async (_request, response) => {
  const tags = await prisma.tag.findMany({
    include: tagInclude,
    orderBy: { name: 'asc' },
  })
  return sendSuccess(response, { tags })
})

export const createTag = catchAsync(async (request, response) => {
  const { name, active } = request.body
  await assertNameAvailable(name)
  const tag = await prisma.tag.create({
    data: {
      name,
      slug: await uniqueSlug(name),
      active,
    },
    include: tagInclude,
  })
  return sendSuccess(response, { tag }, 201)
})

export const updateTag = catchAsync(async (request, response) => {
  const current = await prisma.tag.findUnique({
    where: { id: request.params.id },
    include: tagInclude,
  })
  if (!current) throw new AppError('Tag not found.', 404)

  const { name, active } = request.body
  const data = {}

  if (name !== undefined) {
    if (name.toLowerCase() !== current.name.toLowerCase()) {
      await assertNameAvailable(name, current.id)
      data.slug = await uniqueSlug(name, current.id)
    }
    if (name !== current.name) data.name = name
  }
  if (active !== undefined) data.active = active

  const tag = Object.keys(data).length
    ? await prisma.tag.update({
        where: { id: request.params.id },
        data,
        include: tagInclude,
      })
    : current

  return sendSuccess(response, { tag })
})

export const deleteTag = catchAsync(async (request, response) => {
  const tag = await prisma.tag.findUnique({
    where: { id: request.params.id },
    include: tagInclude,
  })
  if (!tag) throw new AppError('Tag not found.', 404)
  if (tag._count.products > 0) {
    throw new AppError(
      'This tag is used by products. Deactivate it instead.',
      409,
    )
  }

  await prisma.tag.delete({ where: { id: request.params.id } })
  return sendSuccess(response, { message: 'Tag deleted successfully.' })
})

export const updateTagStatus = catchAsync(async (request, response) => {
  const tag = await prisma.tag.update({
    where: { id: request.params.id },
    data: { active: request.body.active },
    include: tagInclude,
  })
  return sendSuccess(response, { tag })
})
