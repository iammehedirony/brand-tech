import multer from 'multer'
import AppError from '../utils/AppError.js'

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
])

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 10,
  },
  fileFilter: (_request, file, callback) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      return callback(
        new AppError('Only JPEG, PNG, WebP, and AVIF images are allowed.', 400),
      )
    }
    callback(null, true)
  },
})

export const uploadSingleImage = upload.single('image')
export const uploadProductImages = upload.array('images', 10)
export const parseMultipart = upload.none()
