export function download(name: string, content: Blob | string) {
  const a = document.createElement('a')
  a.download = name.replace(/[<>:"/\\|?*]/g, '_')
  const url = typeof content === 'string' ? content : URL.createObjectURL(content)
  a.href = url
  a.click()
  if (typeof content !== 'string') setTimeout(() => URL.revokeObjectURL(url), 30000)
}
export function fit(w: number, h: number, maxW: number, maxH: number) {
  const scale = Math.min(maxW / w, maxH / h)
  return {
    x: (maxW - w * scale) / 2,
    y: (maxH - h * scale) / 2,
    width: w * scale,
    height: h * scale,
  }
}
export async function renderImage(node: HTMLElement, size: string) {
  const { toPng } = await import('html-to-image')
  await document.fonts.ready
  const png = await toPng(node, {
    pixelRatio: size === '3840x2160' ? 3 : 2,
    cacheBust: true,
    skipFonts: true,
  })
  if (!png.startsWith('data:image/png;base64,')) throw Error('画布尺寸超限')
  if (!size) return png
  const [width, height] = size.split('x').map(Number)
  const img = new Image()
  img.src = png
  await img.decode()
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = getComputedStyle(node).backgroundColor
  ctx.fillRect(0, 0, width, height)
  const gap = width < height ? height * 0.23 : 0
  const rect = fit(img.width, img.height, width, height - gap)
  ctx.drawImage(img, rect.x, rect.y + gap, rect.width, rect.height)
  return canvas.toDataURL('image/png')
}
export async function exportImage(png: string, name: string, kind: 'png' | 'pdf') {
  if (kind === 'png') return download(name + '.png', png)
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ orientation: 'landscape', format: 'a4' })
  const page = doc.internal.pageSize
  const image = doc.getImageProperties(png)
  const rect = fit(image.width, image.height, page.getWidth(), page.getHeight())
  doc.addImage(png, 'PNG', rect.x, rect.y, rect.width, rect.height, undefined, 'FAST')
  download(name + '.pdf', doc.output('blob'))
}
