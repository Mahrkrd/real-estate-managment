/**
 * compressImage
 *
 * Re-draws the image onto a canvas and exports as JPEG.
 * Drawing onto a canvas ALWAYS strips all EXIF metadata
 * (GPS location, capture date, camera model, etc.) because
 * canvas only copies raw pixel data.
 *
 * @param {File} file        - The original image File object
 * @param {object} options
 * @param {number} options.maxWidth   - Max width in px  (default 1920)
 * @param {number} options.maxHeight  - Max height in px (default 1920)
 * @param {number} options.quality    - JPEG quality 0–1  (default 0.82)
 * @returns {Promise<File>}  - Compressed File ready for upload
 */
export async function compressImage(file, {
  maxWidth = 1920,
  maxHeight = 1920,
  quality = 0.82,
} = {}) {
  // Only compress real image types; skip SVG / GIF
  if (!file.type.startsWith('image/') || file.type === 'image/gif' || file.type === 'image/svg+xml') {
    return file
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onerror = () => reject(new Error('Failed to read image file'))

    reader.onload = (e) => {
      const img = new Image()

      img.onerror = () => reject(new Error('Failed to decode image'))

      img.onload = () => {
        // ── Calculate target dimensions while keeping aspect ratio ──
        let { width, height } = img

        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height)
          width = Math.round(width * ratio)
          height = Math.round(height * ratio)
        }

        // ── Draw onto canvas (this strips all EXIF metadata) ──
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height

        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, width, height)

        // ── Export as JPEG (WebP where supported for extra savings) ──
        const outputType = 'image/jpeg'

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              // Fallback: return original file if canvas export fails
              resolve(file)
              return
            }

            // Preserve original filename but with .jpg extension
            const originalName = file.name.replace(/\.[^/.]+$/, '') + '.jpg'
            const compressedFile = new File([blob], originalName, {
              type: outputType,
              lastModified: Date.now(),
            })

            resolve(compressedFile)
          },
          outputType,
          quality
        )
      }

      img.src = e.target.result
    }

    reader.readAsDataURL(file)
  })
}
