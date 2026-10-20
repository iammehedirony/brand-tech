import { getSellingPrice } from './catalog'

export const DEFAULT_BUILDER_SLOTS = [
  { id: 1, name: 'CPU', icon: 'cpu', max: 1 },
  { id: 2, name: 'CPU Cooler', icon: 'cool', max: 1 },
  { id: 3, name: 'Motherboard', icon: 'mb', max: 1 },
  { id: 4, name: 'RAM', icon: 'ram', max: 4 },
  { id: 5, name: 'Storage', icon: 'ssd', max: 4 },
  { id: 6, name: 'Graphics Card', icon: 'gpu', max: 1 },
  { id: 7, name: 'Power Supply', icon: 'psu', max: 1 },
  { id: 8, name: 'Casing', icon: 'case', max: 1 },
  { id: 9, name: 'Monitor', icon: 'mon', max: 1 },
  { id: 10, name: 'Keyboard', icon: 'kb', max: 1 },
  { id: 11, name: 'Mouse', icon: 'ms', max: 1 },
  { id: 12, name: 'Accessories', icon: 'acc', max: 1 },
]

export const READY_BUILDS = [
  {
    id: 1,
    name: 'Office PC (about ৳45,000)',
    note: 'Ryzen 5 5600G with built-in graphics. Quiet and compact.',
    parts: {
      CPU: 33,
      'CPU Cooler': 4,
      Motherboard: 31,
      RAM: 8,
      Storage: 11,
      'Power Supply': 35,
      Casing: 36,
    },
  },
  {
    id: 2,
    name: 'Entry Gaming PC (about ৳65,000)',
    note: 'Ryzen 5 5600 with a GTX 1650 for 1080p esports games.',
    parts: {
      CPU: 32,
      'CPU Cooler': 4,
      Motherboard: 31,
      RAM: 8,
      Storage: 11,
      'Graphics Card': 34,
      'Power Supply': 35,
      Casing: 36,
    },
  },
]

const PURPOSE_RULES = {
  Gaming: {
    weights: { c: 2, g: 3, r: 1, s: 0.7, m: 0.5 },
    shares: {
      CPU: 0.17,
      'Graphics Card': 0.34,
      Motherboard: 0.1,
      RAM: 0.08,
      Storage: 0.08,
    },
    limit: 1,
  },
  Editing: {
    weights: { c: 3, g: 1.5, r: 2, s: 1.5, m: 0.7 },
    shares: {
      CPU: 0.26,
      'Graphics Card': 0.2,
      Motherboard: 0.12,
      RAM: 0.14,
      Storage: 0.14,
    },
    limit: 1,
  },
  Office: {
    weights: { c: 2, g: 0.3, r: 1, s: 1, m: 0.7 },
    shares: {
      CPU: 0.22,
      'Graphics Card': 0.06,
      Motherboard: 0.12,
      RAM: 0.1,
      Storage: 0.12,
    },
    limit: 0.8,
  },
}

function splitList(value) {
  return String(value || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

function toCount(value) {
  const number = Number(value)
  return Number.isFinite(number) ? number : 0
}

export function formatTaka(value, currency = '৳') {
  const number = Number(value) || 0
  return `${currency}${number.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`
}

export function getBuilderSlots(db) {
  const saved = Array.isArray(db?.builder) ? db.builder : []
  const slots = saved.length ? saved : DEFAULT_BUILDER_SLOTS

  return slots
    .filter((slot) => slot.active !== false)
    .map((slot, index) => ({
      ...slot,
      id: slot.id ?? index + 1,
      max: Math.max(1, toCount(slot.max) || 1),
    }))
}

export function getSlotProduct(selected, slots, index, productMap) {
  const id = Number(selected[index])
  return id ? productMap.get(id) || null : null
}

export function getSlotQuantity(quantities, slots, index) {
  const max = Math.max(1, toCount(slots[index]?.max) || 1)
  return Math.min(max, Math.max(1, toCount(quantities[index]) || 1))
}

export function selectedSlotCount(selected, slots, productMap) {
  return slots.reduce(
    (count, slot, index) =>
      count + (getSlotProduct(selected, slots, index, productMap) ? 1 : 0),
    0,
  )
}

export function buildTotal(selected, quantities, slots, productMap, settings) {
  return slots.reduce((total, slot, index) => {
    const product = getSlotProduct(selected, slots, index, productMap)
    if (!product) return total

    return (
      total +
      getSellingPrice(product, settings) *
        getSlotQuantity(quantities, slots, index)
    )
  }, 0)
}

export function buildItems(selected, quantities, slots, productMap, settings) {
  return slots.flatMap((slot, index) => {
    const product = getSlotProduct(selected, slots, index, productMap)
    if (!product) return []

    const quantity = getSlotQuantity(quantities, slots, index)
    const price = getSellingPrice(product, settings)

    return [
      {
        slot: slot.name,
        product,
        quantity,
        price,
        total: price * quantity,
      },
    ]
  })
}

export function getProductPerf(product, products) {
  if (!product) return 0
  if (Number(product.perf) > 0) return Number(product.perf)

  const prices = products
    .filter(
      (item) =>
        item.part === product.part &&
        item.active !== false &&
        Number(item.price) > 0,
    )
    .map((item) => Number(item.price))

  if (!prices.length) return 50

  const min = Math.min(...prices)
  const max = Math.max(...prices)
  if (max === min) return 50

  return Math.round(20 + ((Number(product.price) - min) / (max - min)) * 65)
}

export function socketMatches(first, second) {
  const firstSockets = splitList(first?.socket)
  const secondSockets = splitList(second?.socket)
  if (!firstSockets.length || !secondSockets.length) return true

  return firstSockets.some((socket) => secondSockets.includes(socket))
}

export function memoryMatches(motherboard, memory) {
  return !motherboard?.ddr || !memory?.ddr || motherboard.ddr === memory.ddr
}

export function caseSupports(casing, motherboard) {
  const forms = splitList(casing?.form)
  return !motherboard?.form || !forms.length || forms.includes(motherboard.form)
}

export function coolerFits(cooler, casing) {
  return !(
    toCount(cooler?.height) &&
    toCount(casing?.maxCooler) &&
    toCount(cooler.height) > toCount(casing.maxCooler)
  )
}

export function gpuFits(gpu, casing) {
  return !(
    toCount(gpu?.length) &&
    toCount(casing?.maxGpu) &&
    toCount(gpu.length) > toCount(casing.maxGpu)
  )
}

export function connectorMatches(psu, gpu) {
  const connector = String(gpu?.power || '').trim().toLowerCase()
  if (!connector || connector === 'none' || !String(psu?.conn || '').trim()) {
    return true
  }

  return splitList(psu.conn)
    .map((item) => item.toLowerCase())
    .includes(connector)
}

export function checkBuild(selected, quantities, slots, products) {
  const productMap = new Map(
    products.map((product) => [Number(product.id), product]),
  )
  const byName = (name) => {
    const index = slots.findIndex((slot) => slot.name === name)
    return index >= 0
      ? getSlotProduct(selected, slots, index, productMap)
      : null
  }
  const quantityOf = (name) => {
    const index = slots.findIndex((slot) => slot.name === name)
    return index >= 0 ? getSlotQuantity(quantities, slots, index) : 1
  }

  const cpu = byName('CPU')
  const motherboard = byName('Motherboard')
  const ram = byName('RAM')
  const cooler = byName('CPU Cooler')
  const gpu = byName('Graphics Card')
  const psu = byName('Power Supply')
  const casing = byName('Casing')
  const issues = []

  if (cpu && motherboard && !socketMatches(cpu, motherboard)) {
    issues.push(
      `The CPU socket (${cpu.socket}) does not match the motherboard socket (${motherboard.socket}).`,
    )
  }

  if (motherboard && ram && !memoryMatches(motherboard, ram)) {
    issues.push(
      `This motherboard takes ${motherboard.ddr} memory, but you chose ${ram.ddr}.`,
    )
  }

  if (
    motherboard &&
    ram &&
    toCount(motherboard.dimm) > 0 &&
    quantityOf('RAM') > toCount(motherboard.dimm)
  ) {
    issues.push(
      `The motherboard has ${motherboard.dimm} RAM slots, but you chose ${quantityOf('RAM')} sticks.`,
    )
  }

  if (cpu && cooler && !socketMatches(cpu, cooler)) {
    issues.push(`This cooler does not support the ${cpu.socket} socket.`)
  }

  if (
    cpu &&
    !gpu &&
    !cpu.igpu &&
    slots.some((slot) => slot.name === 'Graphics Card') &&
    (motherboard || ram || psu)
  ) {
    issues.push(
      'This CPU has no integrated graphics, so you need a graphics card.',
    )
  }

  if (psu && (cpu || gpu)) {
    const need = Math.round(
      ((cpu ? toCount(cpu.watt) : 0) + (gpu ? toCount(gpu.watt) : 0) + 100) *
        1.5,
    )
    if (toCount(psu.watt) < need) {
      issues.push(
        `The power supply is too small. About ${need}W is recommended, you chose ${psu.watt}W.`,
      )
    }
  }

  if (motherboard && casing && !caseSupports(casing, motherboard)) {
    issues.push(
      `The case does not support ${motherboard.form} motherboards.`,
    )
  }

  if (cooler && casing && !coolerFits(cooler, casing)) {
    issues.push(
      `The cooler is ${cooler.height}mm tall, but the case allows only ${casing.maxCooler}mm.`,
    )
  }

  if (gpu && casing && !gpuFits(gpu, casing)) {
    issues.push(
      `The graphics card is ${gpu.length}mm long, but the case allows only ${casing.maxGpu}mm.`,
    )
  }

  if (gpu && psu && !connectorMatches(psu, gpu)) {
    issues.push(
      `The power supply has no ${gpu.power} connector for this graphics card.`,
    )
  }

  const storage = slots.flatMap((slot, index) => {
    if (!slot.name.startsWith('Storage')) return []
    const product = getSlotProduct(selected, slots, index, productMap)
    if (!product) return []
    return Array(getSlotQuantity(quantities, slots, index)).fill(product)
  })

  if (motherboard && storage.length) {
    const m2 = storage.filter((item) => /m\.?2/i.test(item.iface || '')).length
    const sata = storage.filter((item) => /sata/i.test(item.iface || '')).length

    if (toCount(motherboard.m2) > 0 && m2 > toCount(motherboard.m2)) {
      issues.push(
        `The motherboard has ${motherboard.m2} M.2 slot(s), but you chose ${m2} M.2 drives.`,
      )
    }

    if (toCount(motherboard.sata) > 0 && sata > toCount(motherboard.sata)) {
      issues.push(
        `The motherboard has ${motherboard.sata} SATA port(s), but you chose ${sata} SATA drives.`,
      )
    }
  }

  return issues
}

export function checkCandidate(
  selected,
  quantities,
  slots,
  products,
  slotIndex,
  productId,
) {
  const baseSelection = { ...selected }
  delete baseSelection[slotIndex]
  const baseIssues = checkBuild(baseSelection, quantities, slots, products)
  const candidateIssues = checkBuild(
    { ...baseSelection, [slotIndex]: productId },
    quantities,
    slots,
    products,
  )

  return (
    candidateIssues.find(
      (issue) =>
        !issue.startsWith('This CPU has no') && !baseIssues.includes(issue),
    ) || ''
  )
}

export function buildPowerMeter(
  selected,
  quantities,
  slots,
  products,
  productMap,
) {
  const byName = (name) => {
    const index = slots.findIndex((slot) => slot.name === name)
    return index >= 0
      ? getSlotProduct(selected, slots, index, productMap)
      : null
  }

  const cpu = byName('CPU')
  const gpu = byName('Graphics Card')
  const psu = byName('Power Supply')
  const ram = byName('RAM')
  const ramIndex = slots.findIndex((slot) => slot.name === 'RAM')
  const ramQuantity =
    ramIndex >= 0 ? getSlotQuantity(quantities, slots, ramIndex) : 1

  if (!cpu && !gpu) return null

  const estimate =
    (cpu ? toCount(cpu.watt) : 0) + (gpu ? toCount(gpu.watt) : 0) + 100
  const capacity = psu ? toCount(psu.watt) : 0
  const percent = capacity ? Math.round((estimate / capacity) * 100) : 0
  const color = !capacity
    ? '#a5a8b0'
    : percent > 80
      ? '#ef4444'
      : percent > 65
        ? '#ffa133'
        : '#22c55e'
  const hints = []

  if (cpu && (gpu || cpu.igpu)) {
    const cpuPerf = getProductPerf(cpu, products)
    const gpuPerf = gpu ? getProductPerf(gpu, products) : 14
    const gap = Math.round(
      (Math.abs(cpuPerf - gpuPerf) / Math.max(cpuPerf, gpuPerf, 1)) * 100,
    )

    hints.push(
      gap < 10
        ? `Well balanced. The CPU and graphics are within ${gap}% of each other.`
        : cpuPerf < gpuPerf
          ? `The CPU may bottleneck the graphics card by about ${gap}%.`
          : `The graphics card is the limit by about ${gap}%. The CPU has room to spare.`,
    )
  }

  const ramGb = ram
    ? Number((String(ram.name).match(/(\d+)\s*GB/i) || [])[1]) * ramQuantity
    : 0

  if (ramGb && ramGb < 16) {
    hints.push('Less than 16GB of memory can slow down gaming and editing.')
  }

  let fps = null
  if (cpu && (gpu || cpu.igpu)) {
    const cpuPerf = getProductPerf(cpu, products)
    const gpuPerf = gpu ? getProductPerf(gpu, products) : 14
    const effective = Math.min(gpuPerf, cpuPerf * 1.15)
    const esports = Math.min(360, Math.round(55 + effective * 2.5))
    const aaa = Math.round(14 + effective * 1.1)
    fps = { esports, aaa, quadHd: Math.round(aaa * 0.7) }
  }

  return {
    estimate,
    capacity,
    percent,
    color,
    width: capacity ? Math.min(100, percent) : Math.min(100, estimate / 10),
    hints,
    fps,
  }
}

function productPrice(product, settings) {
  return getSellingPrice(product, settings)
}

export function autoBuild(products, budget, purpose, peripherals, settings) {
  const rules = PURPOSE_RULES[purpose] || PURPOSE_RULES.Gaming
  const available = products.filter(
    (product) => product.active !== false && toCount(product.stock) > 0,
  )
  const byPart = (part) =>
    available
      .filter((product) => product.part === part)
      .sort(
        (first, second) =>
          productPrice(first, settings) - productPrice(second, settings),
      )
  const cheapest = (list) => list.slice().sort(
    (first, second) =>
      productPrice(first, settings) - productPrice(second, settings),
  )[0]
  const pick = (part) => {
    const list = byPart(part)
    const target = budget * (rules.shares[part] || 0)
    const filtered = list.filter(
      (product) => productPrice(product, settings) <= target * 2,
    )

    return (filtered.length ? filtered : list.slice(0, 1))
      .sort(
        (first, second) =>
          Math.abs(productPrice(first, settings) - target) -
          Math.abs(productPrice(second, settings) - target),
      )
      .slice(0, 8)
  }

  const cpus = pick('CPU')
  const motherboards = pick('Motherboard')
  const memories = pick('RAM')
  const storages = pick('Storage')
  const graphics = [...pick('Graphics Card'), null]
  const coolers = byPart('CPU Cooler')
  const powerSupplies = byPart('Power Supply')
  const casings = byPart('Casing').sort(
    (first, second) =>
      productPrice(first, settings) - productPrice(second, settings),
  )

  let best = null
  let minimum = Infinity

  cpus.forEach((cpu) => {
    motherboards.forEach((motherboard) => {
      if (!socketMatches(cpu, motherboard)) return

      memories.forEach((memory) => {
        if (!memoryMatches(motherboard, memory)) return

        graphics.forEach((gpu) => {
          if (!gpu && !cpu.igpu) return

          storages.forEach((storage) => {
            const need = Math.round(
              ((toCount(cpu.watt) + (gpu ? toCount(gpu.watt) : 0) + 100) * 1.5),
            )
            const psu = cheapest(
              powerSupplies.filter(
                (item) =>
                  toCount(item.watt) >= need &&
                  (!gpu || connectorMatches(item, gpu)),
              ),
            )
            if (!psu) return

            let casing = null
            let cooler = null

            for (const option of casings) {
              if (!caseSupports(option, motherboard)) continue
              if (gpu && !gpuFits(gpu, option)) continue

              const candidateCooler = cheapest(
                coolers.filter(
                  (item) =>
                    socketMatches(cpu, item) && coolerFits(item, option),
                ),
              )

              if (candidateCooler) {
                casing = option
                cooler = candidateCooler
                break
              }
            }

            if (!casing || !cooler) return

            const parts = [cpu, cooler, motherboard, memory, storage, psu, casing]
            if (gpu) parts.push(gpu)

            const total = parts.reduce(
              (sum, product) => sum + productPrice(product, settings),
              0,
            )
            minimum = Math.min(minimum, total)
            if (total > budget * rules.limit) return

            const weights = rules.weights
            const score =
              productPrice(cpu, settings) * weights.c +
              (gpu ? productPrice(gpu, settings) : 0) * weights.g +
              productPrice(memory, settings) * weights.r +
              productPrice(storage, settings) * weights.s +
              productPrice(motherboard, settings) * weights.m

            if (
              !best ||
              score > best.score ||
              (score === best.score && total < best.total)
            ) {
              best = { parts, total, score }
            }
          })
        })
      })
    })
  })

  if (!best) {
    return { fail: true, minimum: Number.isFinite(minimum) ? minimum : 0 }
  }

  let remaining = budget - best.total
  const parts = best.parts.slice()

  if (peripherals) {
    ;[
      ['Monitor', 0.9],
      ['Keyboard', 0.5],
      ['Mouse', 1],
    ].forEach(([part, ratio]) => {
      const product = byPart(part)
        .filter(
          (item) => productPrice(item, settings) <= remaining * ratio,
        )
        .sort(
          (first, second) =>
            productPrice(second, settings) - productPrice(first, settings),
        )[0]

      if (product) {
        parts.push(product)
        remaining -= productPrice(product, settings)
      }
    })
  }

  const order = (product) => slotsIndexForPart(product.part)

  parts.sort((first, second) => order(first) - order(second))

  return {
    parts,
    total: budget - remaining,
    left: remaining,
  }
}

function slotsIndexForPart(part) {
  const names = [
    'CPU',
    'CPU Cooler',
    'Motherboard',
    'RAM',
    'Storage',
    'Graphics Card',
    'Power Supply',
    'Casing',
    'Monitor',
    'Keyboard',
    'Mouse',
    'Accessories',
  ]

  return names.indexOf(part)
}

export function makeSharePayload(selected, quantities, slots) {
  return Object.keys(selected)
    .filter((index) => selected[index])
    .map((index) => {
      const id = selected[index]
      const quantity = getSlotQuantity(quantities, slots, Number(index))
      return `${index}.${id}${quantity > 1 ? `.${quantity}` : ''}`
    })
    .join('-')
}

export function parseSharePayload(payload, slots, products) {
  const productMap = new Map(
    products.map((product) => [Number(product.id), product]),
  )
  const selected = {}
  const quantities = {}

  String(payload || '')
    .split('-')
    .forEach((chunk) => {
      const [indexValue, idValue, quantityValue] = chunk
        .split('.')
        .map(Number)
      const product = productMap.get(idValue)

      if (!product || !slots[indexValue]) return

      selected[indexValue] = idValue
      quantities[indexValue] = Math.min(
        Math.max(1, quantityValue || 1),
        slots[indexValue].max || 1,
      )
    })

  return { selected, quantities }
}

export function readyBuildParts(build, products) {
  const productMap = new Map(
    products.map((product) => [Number(product.id), product]),
  )

  return Object.entries(build.parts)
    .map(([slot, id]) => ({ slot, product: productMap.get(Number(id)) }))
    .filter((item) => item.product)
}

export function nextBuildId(builds) {
  return Math.max(0, ...builds.map((build) => Number(build.id) || 0)) + 1
}
