/**
 * Helpers for product pictures.
 * Uploaded pictures are stored as paths like /uploads/MLK-001.jpg and live on the API server,
 * while outside pictures (such as placehold.co) are stored as full links.
 */
const API_ORIGIN = 'http://localhost:3001'

// The same limits the API's upload middleware enforces
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024

/** The address to put in an <img src>, or '' when there is no picture. */
export function imageSrc(imageUrl) {
  if (!imageUrl) return ''
  return imageUrl.startsWith('/uploads/') ? API_ORIGIN + imageUrl : imageUrl
}

/** True for a full http/https link or a picture already uploaded to the API. */
export function isValidImageLocation(value) {
  if (value.startsWith('/uploads/')) return true
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol)
  } catch {
    return false
  }
}

/** Checks a chosen file before uploading. Returns an error message, or '' when it is fine. */
export function checkImageFile(file) {
  if (!IMAGE_TYPES.includes(file.type)) {
    return 'Image must be a JPG, PNG, WEBP or GIF file.'
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return 'Image must be 2 MB or smaller.'
  }
  return ''
}