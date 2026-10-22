import prisma, { pool } from '../src/lib/prisma.js'

const dryRun = process.argv.includes('--dry-run')
const unknownArguments = process.argv
  .slice(2)
  .filter((argument) => argument !== '--dry-run')

if (unknownArguments.length > 0) {
  throw new Error('Usage: node scripts/seedTaxonomy.js [--dry-run]')
}

const TAXONOMY = [
  {
    parentSlug: 'components',
    parentName: 'Components',
    children: [
      { name: 'CPU', slug: 'cpu' },
      { name: 'CPU Cooler', slug: 'cpu-cooler' },
      { name: 'Motherboard', slug: 'motherboard' },
      { name: 'RAM', slug: 'ram' },
      { name: 'Storage / SSD', slug: 'storage-ssd' },
      { name: 'Power Supply', slug: 'power-supply' },
      { name: 'Casing', slug: 'casing' },
    ],
  },
  {
    parentSlug: 'peripheral',
    parentName: 'Peripheral',
    children: [
      { name: 'Keyboard', slug: 'keyboard' },
      { name: 'Mouse', slug: 'mouse' },
      { name: 'Headset', slug: 'headset' },
      { name: 'Other Peripheral', slug: 'other-peripheral' },
    ],
  },
  {
    parentSlug: 'gaming',
    parentName: 'Gaming',
    children: [
      { name: 'Graphics Card', slug: 'graphics-card' },
      { name: 'Gaming Keyboard', slug: 'gaming-keyboard' },
      { name: 'Gaming Mouse', slug: 'gaming-mouse' },
      { name: 'Gaming Headset', slug: 'gaming-headset' },
      { name: 'Gaming Monitor', slug: 'gaming-monitor' },
    ],
  },
]

function findConflict(categories, desired) {
  return categories.find(
    (category) =>
      category.name === desired.name && category.slug !== desired.slug,
  )
}

async function preflight() {
  const categories = await prisma.category.findMany({
    select: { id: true, name: true, slug: true, parentId: true },
  })

  for (const group of TAXONOMY) {
    const parent = categories.find((category) => category.slug === group.parentSlug)
    if (!parent) {
      const parentNameConflict = categories.find(
        (category) => category.name === group.parentName,
      )
      if (parentNameConflict) {
        throw new Error(
          `Cannot create parent "${group.parentName}": name is already used by slug "${parentNameConflict.slug}".`,
        )
      }
    }

    for (const child of group.children) {
      const conflict = findConflict(categories, child)
      if (conflict) {
        throw new Error(
          `Cannot create "${child.name}": name is already used by slug "${conflict.slug}".`,
        )
      }
    }
  }

  return categories
}

async function seed() {
  const categories = await preflight()

  if (dryRun) {
    for (const group of TAXONOMY) {
      console.log(`[dry-run] parent ${group.parentSlug} (${group.parentName})`)
      for (const [index, child] of group.children.entries()) {
        const existing = categories.find((category) => category.slug === child.slug)
        console.log(
          `[dry-run] ${existing ? 'update' : 'create'} ${child.slug} (${child.name}), sortOrder=${index}`,
        )
      }
    }
    return
  }

  await prisma.$transaction(
    async (transaction) => {
      for (const group of TAXONOMY) {
        const parent = await transaction.category.upsert({
          where: { slug: group.parentSlug },
          update: {},
          create: {
            name: group.parentName,
            slug: group.parentSlug,
            sortOrder: 0,
          },
        })

        for (const [index, child] of group.children.entries()) {
          await transaction.category.upsert({
            where: { slug: child.slug },
            update: {
              parentId: parent.id,
              sortOrder: index,
            },
            create: {
              name: child.name,
              slug: child.slug,
              parentId: parent.id,
              sortOrder: index,
            },
          })
        }
      }
    },
    { timeout: 60000 },
  )

  console.log('Taxonomy seeded successfully.')
}

try {
  await seed()
} catch (error) {
  console.error(`Taxonomy seed failed: ${error.message}`)
  process.exitCode = 1
} finally {
  await prisma.$disconnect()
  await pool.end()
}
