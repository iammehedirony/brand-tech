import { Readable } from 'node:stream'
import cloudinary from '../config/cloudinary.js'

export function uploadBuffer(buffer, options = {}) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { resource_type: 'image', ...options },
      (error, result) => {
        if (error) return reject(error)
        resolve(result)
      },
    )

    Readable.from(buffer).pipe(stream)
  })
}

export function destroyAsset(publicId) {
  if (!publicId) return Promise.resolve({ result: 'skipped' })
  return cloudinary.uploader.destroy(publicId, { resource_type: 'image' })
}

export async function destroyAssets(publicIds) {
  const ids = [...new Set(publicIds.filter(Boolean))]
  const results = await Promise.all(ids.map((publicId) => destroyAsset(publicId)))
  const failures = results.filter(({ result }) => !['ok', 'not found', 'skipped'].includes(result))
  if (failures.length) {
    throw new Error(`Cloudinary failed to delete ${failures.length} asset(s).`)
  }
  return results
}
