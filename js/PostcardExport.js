import PostcardCatalog from './PostcardCatalog.js';

class PostcardExport {
  constructor(editor) {
    this.editor = editor;
  }

  static sanitizeFileName(name) {
    const clean = (name || 'otkrytka')
      .trim()
      .replace(/[<>:"/\\|?*]+/g, '')
      .replace(/\s+/g, '_');
    return clean || 'otkrytka';
  }

  generateThumbnail() {
    const canvas = this.editor.getCanvasInstance();
    if (!canvas) return '';

    const fmt = PostcardCatalog.FORMATS[this.editor.getFormat()];
    const currentZoom = canvas.getZoom();
    const activeObj = canvas.getActiveObject();

    if (activeObj) canvas.discardActiveObject();
    canvas.setZoom(1);
    canvas.setDimensions({ width: fmt.width, height: fmt.height });
    canvas.renderAll();

    const thumbUrl = canvas.toDataURL({
      format: 'jpeg',
      quality: 0.72,
      multiplier: 320 / Math.max(fmt.width, fmt.height),
    });

    canvas.setZoom(currentZoom);
    canvas.setDimensions({
      width: Math.round(fmt.width * currentZoom),
      height: Math.round(fmt.height * currentZoom),
    });
    if (activeObj) canvas.setActiveObject(activeObj);
    canvas.renderAll();

    return thumbUrl;
  }

  async downloadPostcard({ format = 'png', multiplier = 2, fileName = 'Моя_открытка' }) {
    const canvas = this.editor.getCanvasInstance();
    if (!canvas) throw new Error('Холст не инициализирован');

    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }

    const fmt = PostcardCatalog.FORMATS[this.editor.getFormat()];
    const currentZoom = canvas.getZoom();
    const activeObj = canvas.getActiveObject();

    if (activeObj) {
      canvas.discardActiveObject();
    }

    canvas.setZoom(1);
    canvas.setDimensions({ width: fmt.width, height: fmt.height });
    canvas.renderAll();

    const normalizedExt = format.toLowerCase();
    const isJpegFamily = normalizedExt === 'jpeg' || normalizedExt === 'jpg';
    const fabricFormat = isJpegFamily ? 'jpeg' : normalizedExt === 'webp' ? 'webp' : 'png';

    const rawDataUrl = canvas.toDataURL({
      format: 'png',
      multiplier: Number(multiplier) || 2,
    });

    const finalDataUrl = await this.composeFinalImage(rawDataUrl, fabricFormat, isJpegFamily);

    canvas.setZoom(currentZoom);
    canvas.setDimensions({
      width: Math.round(fmt.width * currentZoom),
      height: Math.round(fmt.height * currentZoom),
    });
    if (activeObj) {
      canvas.setActiveObject(activeObj);
    }
    canvas.renderAll();

    const safeName = PostcardExport.sanitizeFileName(fileName);
    const link = document.createElement('a');
    link.href = finalDataUrl;
    link.download = `${safeName}.${normalizedExt}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  composeFinalImage(pngDataUrl, targetFormat, fillOpaqueWhite) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const offCanvas = document.createElement('canvas');
        offCanvas.width = img.width;
        offCanvas.height = img.height;
        const ctx = offCanvas.getContext('2d');

        if (fillOpaqueWhite) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, offCanvas.width, offCanvas.height);
        }

        ctx.drawImage(img, 0, 0);

        const mime =
          targetFormat === 'jpeg'
            ? 'image/jpeg'
            : targetFormat === 'webp'
            ? 'image/webp'
            : 'image/png';
        const quality = targetFormat === 'png' ? undefined : 0.94;
        resolve(offCanvas.toDataURL(mime, quality));
      };
      img.onerror = () => reject(new Error('Ошибка формирования изображения для экспорта'));
      img.src = pngDataUrl;
    });
  }
}

export default PostcardExport;