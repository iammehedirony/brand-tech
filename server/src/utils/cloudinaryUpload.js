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
  return cloudinary.uploader.destroy(publicId, { resource_type: 'image' })
}
