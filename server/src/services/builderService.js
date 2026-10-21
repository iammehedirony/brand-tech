import prisma from '../lib/prisma.js'

const REQUIRED_PARTS = ['CPU', 'MOTHERBOARD', 'MEMORY', 'STORAGE', 'PSU', 'CASE']

const FIELD_ALIASES = {
  socket: ['socket'],
  memoryType: ['memoryType', 'ddr'],
  wattage: ['wattage', 'watt'],
  form: ['form'],
  maxCooler: ['maxCooler'],
  maxGpu: ['maxGpu', 'gpuLength'],
  length: ['length'],
  connector: ['connector', 'conn'],
  power: ['power'],
  iface: ['iface'],
  m2: ['m2'],
  sata: ['sata'],
  igpu: ['igpu'],
}

function values(product, builderPart) {
  const specifications =
    product.specifications && typeof product.specifications === 'object'
      ? product.specifications
      : {}
  const result = { ...specifications, ...(builderPart || {}) }

  Object.entries(FIELD_ALIASES).forEach(([key, aliases]) => {
    if (result[key] !== undefined) return
    const alias = aliases.find((candidate) => specifications[candidate] !== undefined)
    if (alias) result[key] = specifications[alias]
  })
  return result
}

function list(value) {
  return String(value || '')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean)
}

function number(value) {
  const result = Number(value)
  return Number.isFinite(result) ? result : 0
}

function compatibleSocket(first, second) {
  const left = list(first.socket)
  const right = list(second.socket)
  return !left.length || !right.length || left.some((item) => right.includes(item))
}

function productValue(product) {
  return values(product, product.builderParts?.[0])
}

function normalizePart(product) {
  const aliases = {
    CPU: 'CPU',
    COOLER: 'COOLER',
    MOTHERBOARD: 'MOTHERBOARD',
    MEMORY: 'MEMORY',
    RAM: 'MEMORY',
    STORAGE: 'STORAGE',
    GPU: 'GPU',
    'GRAPHICS CARD': 'GPU',
    PSU: 'PSU',
    'POWER SUPPLY': 'PSU',
    CASE: 'CASE',
    CASING: 'CASE',
  }
  return aliases[String(product.part || '').toUpperCase()] || product.part
}

export async function findBuilderProducts(ids) {
  return prisma.product.findMany({
    where: { id: { in: ids }, active: true },
    include: { builderParts: true, images: { orderBy: { sortOrder: 'asc' } } },
  })
}

export function validateBuild(products, selections, quantities = {}) {
  const byId = new Map(products.map((product) => [product.id, product]))
  const selectedProducts = Object.entries(selections)
    .map(([slot, productId]) => ({
      slot,
      product: byId.get(Number(productId)),
      quantity: Math.max(1, Number(quantities[slot]) || 1),
    }))
    .filter(({ product }) => product)

  const byPart = (part) =>
    selectedProducts.find(({ product }) => normalizePart(product) === part)
  const cpu = byPart('CPU')?.product
  const motherboard = byPart('MOTHERBOARD')?.product
  const memory = byPart('MEMORY')?.product
  const cooler = byPart('COOLER')?.product
  const gpu = byPart('GPU')?.product
  const psu = byPart('PSU')?.product
  const casing = byPart('CASE')?.product
  const errors = []
  const warnings = []

  REQUIRED_PARTS.forEach((part) => {
    if (!byPart(part)) errors.push(`Missing mandatory component: ${part}.`)
  })

  const cpuValues = productValue(cpu || {})
  const motherboardValues = productValue(motherboard || {})
  const memoryValues = productValue(memory || {})
  const coolerValues = productValue(cooler || {})
  const gpuValues = productValue(gpu || {})
  const psuValues = productValue(psu || {})
  const caseValues = productValue(casing || {})

  if (cpu && motherboard && !compatibleSocket(cpuValues, motherboardValues)) {
    errors.push(`CPU socket (${cpuValues.socket}) does not match motherboard socket (${motherboardValues.socket}).`)
  }
  if (motherboard && memory && motherboardValues.memoryType && memoryValues.memoryType &&
      String(motherboardValues.memoryType).toLowerCase() !== String(memoryValues.memoryType).toLowerCase()) {
    errors.push(`Motherboard requires ${motherboardValues.memoryType} memory.`)
  }
  if (motherboard && memory && number(motherboardValues.dimm) &&
      (byPart('MEMORY')?.quantity || 1) > number(motherboardValues.dimm)) {
    errors.push(`Motherboard supports ${motherboardValues.dimm} memory stick(s) maximum.`)
  }
  if (cpu && cooler && !compatibleSocket(cpuValues, coolerValues)) {
    errors.push(`CPU cooler does not support ${cpuValues.socket}.`)
  }
  if (motherboard && casing && caseValues.form && motherboardValues.form &&
      !list(caseValues.form).includes(String(motherboardValues.form).toLowerCase())) {
    errors.push(`Case does not support ${motherboardValues.form} motherboards.`)
  }
  if (cooler && casing && number(coolerValues.height) > number(caseValues.maxCooler) &&
      number(caseValues.maxCooler)) {
    errors.push(`Cooler height exceeds the case limit of ${caseValues.maxCooler}mm.`)
  }
  if (gpu && casing && number(gpuValues.length) > number(caseValues.maxGpu) &&
      number(caseValues.maxGpu)) {
    errors.push(`Graphics card length exceeds the case limit of ${caseValues.maxGpu}mm.`)
  }

  const estimatedWattage = Math.round(
    number(cpuValues.wattage) + number(gpuValues.wattage) + 100,
  )
  const recommendedPsu = Math.round(estimatedWattage * 1.5)
  if (psu && number(psuValues.wattage) < recommendedPsu) {
    errors.push(`PSU is too small. At least ${recommendedPsu}W is recommended.`)
  }
  if (!gpu && cpu && cpuValues.igpu !== true && cpuValues.igpu !== 'true') {
    warnings.push('This CPU has no integrated graphics; a GPU may be required.')
  }
  if (gpu && psu && gpuValues.power && psuValues.connector &&
      !list(psuValues.connector).includes(String(gpuValues.power).toLowerCase())) {
    errors.push(`PSU does not provide the ${gpuValues.power} GPU connector.`)
  }

  const total = selectedProducts.reduce(
    (sum, { product, quantity }) => sum + Number(product.price) * quantity,
    0,
  )
  return {
    isCompatible: errors.length === 0,
    errors,
    warnings,
    estimatedWattage,
    recommendedPsu,
    missingMandatoryComponents: REQUIRED_PARTS.filter((part) => !byPart(part)),
    totalEstimatedPrice: total,
    products: selectedProducts,
  }
}
