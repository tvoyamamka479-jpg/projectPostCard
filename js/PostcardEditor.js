import PostcardCatalog from './PostcardCatalog.js';

class PostcardEditor {
  constructor() {
    this.canvas = null;
    this.currentFormat = 'square';
    this.currentBackground = { type: 'solid', color: '#ffffff' };
    this.zoomLevel = 1;

    this.history = {
      undoStack: [],
      redoStack: [],
      isRestoring: false,
      maxSteps: 40,
    };

    this.callbacks = {
      onSelectionChange: () => {},
      onObjectModified: () => {},
      onLayersChange: () => {},
      onCanvasMutated: () => {},
      onHistoryChange: () => {},
    };

    this.handleResize = this.fitCanvasToViewport.bind(this);
  }

  getLogicalSize() {
    const fmt = PostcardCatalog.FORMATS[this.currentFormat] || PostcardCatalog.FORMATS.square;
    return { width: fmt.width, height: fmt.height };
  }

  init(canvasId, userCallbacks = {}) {
    this.callbacks = { ...this.callbacks, ...userCallbacks };

    const fmt = PostcardCatalog.FORMATS[this.currentFormat];
    this.canvas = new fabric.Canvas(canvasId, {
      width: fmt.width,
      height: fmt.height,
      backgroundColor: '#ffffff',
      preserveObjectStacking: true,
      selection: true,
      selectionKey: 'ctrlKey',
    });

    this.configureControlsStyle();
    this.bindCanvasEvents();
    this.setSolidBackground('#ffffff', false);
    this.pushHistoryState();
    this.fitCanvasToViewport();

    window.removeEventListener('resize', this.handleResize);
    window.addEventListener('resize', this.handleResize);
    return this.canvas;
  }

  configureControlsStyle() {
    fabric.Object.prototype.set({
      transparentCorners: false,
      cornerColor: '#ffffff',
      cornerStrokeColor: '#6366f1',
      borderColor: '#6366f1',
      cornerSize: 10,
      cornerStyle: 'circle',
      borderScaleFactor: 1.5,
      rotatingPointOffset: 28,
      padding: 4,
    });
  }

  bindCanvasEvents() {
    this.canvas.on('selection:created', () => this.handleSelection());
    this.canvas.on('selection:updated', () => this.handleSelection());
    this.canvas.on('selection:cleared', () => this.callbacks.onSelectionChange(null));

    this.canvas.on('object:moving', (e) => this.callbacks.onObjectModified(e.target));
    this.canvas.on('object:scaling', (e) => this.callbacks.onObjectModified(e.target));
    this.canvas.on('object:rotating', (e) => this.callbacks.onObjectModified(e.target));

    this.canvas.on('object:modified', (e) => {
      this.callbacks.onObjectModified(e.target);
      this.notifyMutation();
    });

    this.canvas.on('text:changed', (e) => {
      if (e.target) {
        e.target.customName = this.makeLayerName(e.target.text, 'Текст');
        this.callbacks.onObjectModified(e.target);
        this.callbacks.onLayersChange(this.getLayers());
      }
      this.notifyMutation();
    });
  }

  handleSelection() {
    const active = this.canvas.getActiveObject();
    this.callbacks.onSelectionChange(active || null);
    this.callbacks.onLayersChange(this.getLayers());
  }

  makeLayerName(raw, fallback) {
    const clean = (raw || '').replace(/\s+/g, ' ').trim();
    if (!clean) return fallback;
    return clean.length > 26 ? `${clean.slice(0, 26)}…` : clean;
  }

  notifyMutation() {
    if (this.history.isRestoring) return;
    this.pushHistoryState();
    this.callbacks.onLayersChange(this.getLayers());
    this.callbacks.onCanvasMutated();
  }

  pushHistoryState() {
    if (this.history.isRestoring || !this.canvas) return;
    const snapshot = this.serializeState();
    const jsonStr = JSON.stringify(snapshot);
    const last = this.history.undoStack[this.history.undoStack.length - 1];
    if (last === jsonStr) return;

    this.history.undoStack.push(jsonStr);
    if (this.history.undoStack.length > this.history.maxSteps) {
      this.history.undoStack.shift();
    }
    this.history.redoStack = [];
    this.callbacks.onHistoryChange({
      canUndo: this.history.undoStack.length > 1,
      canRedo: false,
    });
  }

  async undo() {
    if (this.history.undoStack.length <= 1) return;
    const current = this.history.undoStack.pop();
    this.history.redoStack.push(current);
    const prev = JSON.parse(this.history.undoStack[this.history.undoStack.length - 1]);
    this.history.isRestoring = true;
    await this.restoreState(prev, false);
    this.history.isRestoring = false;
    this.callbacks.onHistoryChange({
      canUndo: this.history.undoStack.length > 1,
      canRedo: this.history.redoStack.length > 0,
    });
    this.callbacks.onCanvasMutated();
  }

  async redo() {
    if (this.history.redoStack.length === 0) return;
    const nextStr = this.history.redoStack.pop();
    this.history.undoStack.push(nextStr);
    const next = JSON.parse(nextStr);
    this.history.isRestoring = true;
    await this.restoreState(next, false);
    this.history.isRestoring = false;
    this.callbacks.onHistoryChange({
      canUndo: this.history.undoStack.length > 1,
      canRedo: this.history.redoStack.length > 0,
    });
    this.callbacks.onCanvasMutated();
  }

  setFormat(formatKey, recordHistory = true) {
    if (!PostcardCatalog.FORMATS[formatKey]) return;
    const oldFmt = PostcardCatalog.FORMATS[this.currentFormat];
    const newFmt = PostcardCatalog.FORMATS[formatKey];
    if (this.currentFormat === formatKey && Math.round(oldFmt.width * this.zoomLevel) === this.canvas.getWidth()) return;

    const dx = (newFmt.width - oldFmt.width) / 2;
    const dy = (newFmt.height - oldFmt.height) / 2;

    this.currentFormat = formatKey;

    this.canvas.getObjects().forEach((obj) => {
      obj.set({
        left: obj.left + dx,
        top: obj.top + dy,
      });
      obj.setCoords();
    });

    this.applyBackgroundObject(this.currentBackground);
    this.fitCanvasToViewport();
    this.canvas.renderAll();

    if (recordHistory) {
      this.notifyMutation();
    }
  }

  getFormat() {
    return this.currentFormat;
  }

  setSolidBackground(color, recordHistory = true) {
    this.currentBackground = { type: 'solid', color };
    this.applyBackgroundObject(this.currentBackground);
    if (recordHistory) this.notifyMutation();
  }

  setGradientBackground(colors, angle = 135, recordHistory = true) {
    this.currentBackground = { type: 'gradient', colors, angle };
    this.applyBackgroundObject(this.currentBackground);
    if (recordHistory) this.notifyMutation();
  }

  applyBackgroundObject(bg) {
    if (!this.canvas) return;
    const { width: w, height: h } = this.getLogicalSize();

    if (!bg || bg.type === 'solid') {
      this.canvas.setBackgroundColor(bg?.color || '#ffffff', () => this.canvas.renderAll());
      return;
    }

    if (bg.type === 'gradient' && Array.isArray(bg.colors)) {
      const rad = ((bg.angle || 135) * Math.PI) / 180;
      const x1 = w / 2 - (Math.cos(rad) * w) / 2;
      const y1 = h / 2 - (Math.sin(rad) * h) / 2;
      const x2 = w / 2 + (Math.cos(rad) * w) / 2;
      const y2 = h / 2 + (Math.sin(rad) * h) / 2;

      const grad = new fabric.Gradient({
        type: 'linear',
        gradientUnits: 'pixels',
        coords: { x1, y1, x2, y2 },
        colorStops: [
          { offset: 0, color: bg.colors[0] },
          { offset: 1, color: bg.colors[1] },
        ],
      });
      this.canvas.setBackgroundColor(grad, () => this.canvas.renderAll());
    }
  }

  addText(options = {}, recordHistory = true) {
    const { width: w, height: h } = this.getLogicalSize();

    const textStr = options.text || 'Ваш текст';
    const textObj = new fabric.IText(textStr, {
      left: options.left ?? w / 2,
      top: options.top ?? h / 2,
      originX: 'center',
      originY: 'center',
      fontFamily: options.fontFamily || 'Montserrat',
      fontSize: options.fontSize || 38,
      fill: options.fill || '#1e293b',
      textAlign: options.textAlign || 'center',
      angle: options.angle || 0,
      opacity: options.opacity ?? 1,
    });

    textObj.customKind = 'text';
    textObj.customName = options.name || this.makeLayerName(textStr, 'Текст');

    this.canvas.add(textObj);
    if (recordHistory) {
      this.canvas.setActiveObject(textObj);
      this.notifyMutation();
    }
    this.canvas.renderAll();
    return textObj;
  }

  addDecorElement(elementId, options = {}, recordHistory = true) {
    return new Promise((resolve) => {
      const def = PostcardCatalog.DECOR_ELEMENTS.find((el) => el.id === elementId);
      if (!def) {
        resolve(null);
        return;
      }

      const color = options.color || def.defaultColor;
      const coloredSvg = def.svg.replace(/currentColor/g, color);

      fabric.loadSVGFromString(coloredSvg, (objects, svgOptions) => {
        const group = fabric.util.groupSVGElements(objects, svgOptions);
        const { width: w, height: h } = this.getLogicalSize();
        const targetBaseSize = 110;
        const baseScale = targetBaseSize / Math.max(group.width || 100, group.height || 100);
        const finalScale = baseScale * (options.scale || 1);

        group.set({
          left: options.left ?? w / 2,
          top: options.top ?? h / 2,
          originX: 'center',
          originY: 'center',
          scaleX: finalScale,
          scaleY: finalScale,
          angle: options.angle || 0,
          opacity: options.opacity ?? 1,
        });

        group.customKind = 'decor';
        group.customElementId = elementId;
        group.customColor = color;
        group.customBaseScale = baseScale;
        group.customName = options.name || def.name;

        this.canvas.add(group);
        if (recordHistory) {
          this.canvas.setActiveObject(group);
          this.notifyMutation();
        }
        this.canvas.renderAll();
        resolve(group);
      });
    });
  }

  updateDecorColor(obj, newColor) {
    if (!obj || obj.customKind !== 'decor') return;
    const def = PostcardCatalog.DECOR_ELEMENTS.find((el) => el.id === obj.customElementId);
    if (!def) return;

    const coloredSvg = def.svg.replace(/currentColor/g, newColor);
    const index = this.canvas.getObjects().indexOf(obj);
    const props = {
      left: obj.left,
      top: obj.top,
      scaleX: obj.scaleX,
      scaleY: obj.scaleY,
      angle: obj.angle,
      opacity: obj.opacity,
      originX: obj.originX,
      originY: obj.originY,
    };

    fabric.loadSVGFromString(coloredSvg, (objects, svgOptions) => {
      const newGroup = fabric.util.groupSVGElements(objects, svgOptions);
      newGroup.set(props);
      newGroup.customKind = 'decor';
      newGroup.customElementId = obj.customElementId;
      newGroup.customColor = newColor;
      newGroup.customBaseScale = obj.customBaseScale;
      newGroup.customName = obj.customName;

      this.canvas.remove(obj);
      this.canvas.insertAt(newGroup, index, false);
      this.canvas.setActiveObject(newGroup);
      this.canvas.renderAll();
      this.notifyMutation();
    });
  }

  addImageFromDataURL(dataUrl, options = {}, recordHistory = true) {
    return new Promise((resolve) => {
      fabric.Image.fromURL(
        dataUrl,
        (img) => {
          if (!img) {
            resolve(null);
            return;
          }
          const { width: w, height: h } = this.getLogicalSize();
          const maxDim = Math.min(w, h) * 0.55;
          const autoScale =
            options.scaleX ||
            (Math.max(img.width, img.height) > maxDim
              ? maxDim / Math.max(img.width, img.height)
              : 1);

          img.set({
            left: options.left ?? w / 2,
            top: options.top ?? h / 2,
            originX: 'center',
            originY: 'center',
            scaleX: options.scaleX ?? autoScale,
            scaleY: options.scaleY ?? autoScale,
            angle: options.angle || 0,
            opacity: options.opacity ?? 1,
          });

          img.customKind = 'image';
          img.customName = options.name || 'Изображение';
          img.customSrc = dataUrl;

          this.canvas.add(img);
          if (recordHistory) {
            this.canvas.setActiveObject(img);
            this.notifyMutation();
          }
          this.canvas.renderAll();
          resolve(img);
        },
        { crossOrigin: 'anonymous' }
      );
    });
  }

  async applyTemplate(templateId) {
    const tpl = PostcardCatalog.TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;

    this.history.isRestoring = true;
    this.canvas.clear();

    const { width: w, height: h } = this.getLogicalSize();
    const scene = tpl.build(w, h);

    this.currentBackground = scene.background;
    this.applyBackgroundObject(this.currentBackground);

    for (const item of scene.items) {
      if (item.kind === 'decor') {
        await this.addDecorElement(item.elementId, item, false);
      } else if (item.kind === 'text') {
        this.addText(item, false);
      }
    }

    this.canvas.discardActiveObject();
    this.canvas.renderAll();
    this.history.isRestoring = false;

    this.callbacks.onSelectionChange(null);
    this.notifyMutation();
  }

  clearAll(recordHistory = true) {
    this.canvas.clear();
    this.setSolidBackground('#ffffff', false);
    this.canvas.discardActiveObject();
    this.canvas.renderAll();
    this.callbacks.onSelectionChange(null);
    if (recordHistory) {
      this.notifyMutation();
    } else {
      this.callbacks.onLayersChange([]);
    }
  }

  getLayers() {
    if (!this.canvas) return [];
    const active = this.canvas.getActiveObject();
    const activeObjects =
      active && active.type === 'activeSelection' ? active.getObjects() : active ? [active] : [];

    return this.canvas
      .getObjects()
      .map((obj, index) => ({
        index,
        id: index,
        kind: obj.customKind || obj.type,
        name:
          obj.customName ||
          (obj.type === 'i-text' ? this.makeLayerName(obj.text, 'Текст') : `Элемент ${index + 1}`),
        selected: activeObjects.includes(obj),
        ref: obj,
      }))
      .reverse();
  }

  selectLayerByIndex(index) {
    const objs = this.canvas.getObjects();
    const target = objs[index];
    if (!target) return;
    this.canvas.setActiveObject(target);
    this.canvas.renderAll();
    this.callbacks.onSelectionChange(target);
    this.callbacks.onLayersChange(this.getLayers());
  }

  moveLayerUp(index) {
    const objs = this.canvas.getObjects();
    const target = objs[index];
    if (!target || index >= objs.length - 1) return;
    this.canvas.bringForward(target);
    this.canvas.renderAll();
    this.notifyMutation();
  }

  moveLayerDown(index) {
    const objs = this.canvas.getObjects();
    const target = objs[index];
    if (!target || index <= 0) return;
    this.canvas.sendBackwards(target);
    this.canvas.renderAll();
    this.notifyMutation();
  }

  deleteLayerByIndex(index) {
    const objs = this.canvas.getObjects();
    const target = objs[index];
    if (!target) return;
    this.canvas.remove(target);
    this.canvas.discardActiveObject();
    this.canvas.renderAll();
    this.callbacks.onSelectionChange(null);
    this.notifyMutation();
  }

  deleteSelected() {
    const active = this.canvas.getActiveObject();
    if (!active) return;
    if (active.type === 'activeSelection') {
      active.forEachObject((obj) => this.canvas.remove(obj));
    } else {
      this.canvas.remove(active);
    }
    this.canvas.discardActiveObject();
    this.canvas.renderAll();
    this.callbacks.onSelectionChange(null);
    this.notifyMutation();
  }

  duplicateSelected() {
    const active = this.canvas.getActiveObject();
    if (!active || active.type === 'activeSelection') return;

    if (active.customKind === 'decor') {
      const userScale = active.scaleX / (active.customBaseScale || 1);
      this.addDecorElement(active.customElementId, {
        color: active.customColor,
        left: active.left + 24,
        top: active.top + 24,
        scale: userScale,
        angle: active.angle,
        opacity: active.opacity,
        name: `${active.customName} (копия)`,
      });
      return;
    }

    active.clone((cloned) => {
      cloned.set({
        left: active.left + 24,
        top: active.top + 24,
      });
      cloned.customKind = active.customKind;
      cloned.customName = `${active.customName || 'Слой'} (копия)`;
      cloned.customSrc = active.customSrc;
      this.canvas.add(cloned);
      this.canvas.setActiveObject(cloned);
      this.canvas.renderAll();
      this.notifyMutation();
    });
  }

  setZoom(newZoom) {
    this.zoomLevel = Math.min(1.5, Math.max(0.3, Number(newZoom.toFixed(2))));
    const fmt = PostcardCatalog.FORMATS[this.currentFormat];
    this.canvas.setZoom(this.zoomLevel);
    this.canvas.setDimensions({
      width: Math.round(fmt.width * this.zoomLevel),
      height: Math.round(fmt.height * this.zoomLevel),
    });
    const label = document.getElementById('zoomLevelLabel');
    if (label) label.textContent = `${Math.round(this.zoomLevel * 100)}%`;
  }

  fitCanvasToViewport() {
    const stage = document.getElementById('canvasStage');
    if (!stage || !this.canvas) return;
    const fmt = PostcardCatalog.FORMATS[this.currentFormat];
    const availW = Math.max(260, stage.clientWidth - 64);
    const availH = Math.max(260, stage.clientHeight - 96);
    const scale = Math.min(1, availW / fmt.width, availH / fmt.height);
    this.setZoom(scale);
  }

  getZoom() {
    return this.zoomLevel;
  }

  serializeState() {
    const items = this.canvas
      .getObjects()
      .map((obj) => {
        if (obj.customKind === 'text' || obj.type === 'i-text') {
          return {
            k: 't',
            txt: obj.text,
            ff: obj.fontFamily,
            fs: obj.fontSize,
            c: obj.fill,
            al: obj.textAlign,
            x: Math.round(obj.left * 10) / 10,
            y: Math.round(obj.top * 10) / 10,
            sx: Math.round(obj.scaleX * 100) / 100,
            sy: Math.round(obj.scaleY * 100) / 100,
            a: Math.round(obj.angle * 10) / 10,
            o: Math.round(obj.opacity * 100) / 100,
            n: obj.customName || '',
          };
        }
        if (obj.customKind === 'decor') {
          const userScale = obj.scaleX / (obj.customBaseScale || 1);
          return {
            k: 'd',
            id: obj.customElementId,
            c: obj.customColor,
            x: Math.round(obj.left * 10) / 10,
            y: Math.round(obj.top * 10) / 10,
            s: Math.round(userScale * 100) / 100,
            a: Math.round(obj.angle * 10) / 10,
            o: Math.round(obj.opacity * 100) / 100,
            n: obj.customName || '',
          };
        }
        if (obj.customKind === 'image' && obj.customSrc) {
          return {
            k: 'i',
            src: obj.customSrc,
            x: Math.round(obj.left * 10) / 10,
            y: Math.round(obj.top * 10) / 10,
            sx: Math.round(obj.scaleX * 100) / 100,
            sy: Math.round(obj.scaleY * 100) / 100,
            a: Math.round(obj.angle * 10) / 10,
            o: Math.round(obj.opacity * 100) / 100,
            n: obj.customName || 'Изображение',
          };
        }
        return null;
      })
      .filter(Boolean);

    return {
      v: 1,
      f: this.currentFormat,
      bg: this.currentBackground,
      items,
    };
  }

  async restoreState(state, resetHistory = true) {
    if (!state || !this.canvas) return;
    this.history.isRestoring = true;
    this.canvas.clear();

    const fmtKey = PostcardCatalog.FORMATS[state.f] ? state.f : 'square';
    this.currentFormat = fmtKey;
    const fmt = PostcardCatalog.FORMATS[fmtKey];
    this.canvas.setZoom(1);
    this.canvas.setDimensions({ width: fmt.width, height: fmt.height });

    this.currentBackground = state.bg || { type: 'solid', color: '#ffffff' };
    this.applyBackgroundObject(this.currentBackground);

    const items = Array.isArray(state.items) ? state.items : [];
    for (const item of items) {
      if (item.k === 't') {
        const t = this.addText(
          {
            text: item.txt,
            fontFamily: item.ff,
            fontSize: item.fs,
            fill: item.c,
            textAlign: item.al,
            left: item.x,
            top: item.y,
            angle: item.a,
            opacity: item.o,
            name: item.n,
          },
          false
        );
        if (item.sx && item.sy) {
          t.set({ scaleX: item.sx, scaleY: item.sy });
          t.setCoords();
        }
      } else if (item.k === 'd') {
        await this.addDecorElement(
          item.id,
          {
            color: item.c,
            left: item.x,
            top: item.y,
            scale: item.s,
            angle: item.a,
            opacity: item.o,
            name: item.n,
          },
          false
        );
      } else if (item.k === 'i' && item.src) {
        await this.addImageFromDataURL(
          item.src,
          {
            left: item.x,
            top: item.y,
            scaleX: item.sx,
            scaleY: item.sy,
            angle: item.a,
            opacity: item.o,
            name: item.n,
          },
          false
        );
      }
    }

    this.canvas.discardActiveObject();
    this.fitCanvasToViewport();
    this.canvas.renderAll();

    this.history.isRestoring = false;
    this.callbacks.onSelectionChange(null);
    this.callbacks.onLayersChange(this.getLayers());

    if (resetHistory) {
      this.history.undoStack = [];
      this.history.redoStack = [];
      this.pushHistoryState();
    }
  }

  getCanvasInstance() {
    return this.canvas;
  }

  hasObjects() {
    return this.canvas ? this.canvas.getObjects().length > 0 : false;
  }
}

export default PostcardEditor;