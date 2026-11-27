const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const MAX_SOURCE_BYTES = 12 * 1024 * 1024
const MAX_DIMENSION = 1400
const MAX_OUTPUT_BYTES = 1.5 * 1024 * 1024

/** Resize and compress a food photo before sending it through the API. */
export function prepareFoodImage(file) {
  return new Promise((resolve, reject) => {
    if (!file) return reject(new Error('Please choose a photo.'))
    if (!ALLOWED_TYPES.includes(file.type)) {
      return reject(new Error('Use a JPG, PNG, WEBP, or GIF photo.'))
    }
    if (file.size > MAX_SOURCE_BYTES) {
      return reject(new Error('Photo is larger than 12 MB. Please choose a smaller image.'))
    }

    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read that photo.'))
    reader.onload = () => {
      const image = new Image()
      image.onerror = () => reject(new Error('That file is not a valid image.'))
      image.onload = () => {
        const widthSource = image.naturalWidth || image.width
        const heightSource = image.naturalHeight || image.height
        if (!widthSource || !heightSource) return reject(new Error('That image is empty.'))

        const scale = Math.min(1, MAX_DIMENSION / Math.max(widthSource, heightSource))
        const width = Math.max(1, Math.round(widthSource * scale))
        const height = Math.max(1, Math.round(heightSource * scale))

        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const context = canvas.getContext('2d')
        if (!context) return reject(new Error('Your browser could not prepare this photo.'))

        context.fillStyle = '#ffffff'
        context.fillRect(0, 0, width, height)
        context.drawImage(image, 0, 0, width, height)

        let quality = 0.86
        let dataUrl = canvas.toDataURL('image/jpeg', quality)
        while (dataUrl.length > MAX_OUTPUT_BYTES * 1.36 && quality > 0.55) {
          quality = Math.round((quality - 0.1) * 100) / 100
          dataUrl = canvas.toDataURL('image/jpeg', quality)
        }

        const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1)
        if (!base64) return reject(new Error('Could not prepare that photo.'))

        resolve({ base64, mime: 'image/jpeg' })
      }
      image.src = reader.result
    }
    reader.readAsDataURL(file)
  })
}
