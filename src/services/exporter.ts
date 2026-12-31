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
export async function exportImage(node: HTMLElement, name: string, kind: 'png' | 'pdf') {
  const { toPng } = await import('html-to-image')
  await document.fonts.ready
  const png = await toPng(node, { pixelRatio: 2, cacheBust: true, skipFonts: true })
  if (!png.startsWith('data:image/png;base64,')) throw Error('画布尺寸超限')
  if (kind === 'png') return download(name + '.png', png)
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ orientation: 'landscape', format: 'a4' })
  const page = doc.internal.pageSize
  const rect = fit(node.offsetWidth, node.offsetHeight, page.getWidth(), page.getHeight())
  doc.addImage(png, 'PNG', rect.x, rect.y, rect.width, rect.height, undefined, 'FAST')
  download(name + '.pdf', doc.output('blob'))
}
