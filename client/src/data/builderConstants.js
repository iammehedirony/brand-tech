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

export const BUILDER_PURPOSE_RULES = {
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
