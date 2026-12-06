import PostcardCatalog from './PostcardCatalog.js';
import PostcardStorage from './PostcardStorage.js';
import PostcardEditor from './PostcardEditor.js';
import PostcardExport from './PostcardExport.js';
import PostcardShare from './PostcardShare.js';

class PostcardApp {
  static instance = null;

  tabTitles = {
    templates: 'Готовые шаблоны',
    text: 'Текст и надписи',
    elements: 'Декоративные элементы',
    background: 'Фон и изображения',
    projects: 'Мои открытки',
  };

  constructor() {
    if (PostcardApp.instance) return PostcardApp.instance;
    PostcardApp.instance = this;

    this.storage = new PostcardStorage();
    this.editor = new PostcardEditor();
    this.exporter = new PostcardExport(this.editor);
    this.sharer = new PostcardShare(this.editor);

    this.currentProjectId = null;
    this.hasUnsavedChanges = false;
    this.autosaveTimer = null;
    this.isSyncingProps = false;
  }

  showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = message;
    container.appendChild(el);

    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(-6px)';
      el.style.transition = '0.2s ease';
      setTimeout(() => el.remove(), 220);
    }, 3200);
  }

  askConfirmation(title, message) {
    return new Promise((resolve) => {
      const modal = document.getElementById('confirmModal');
      document.getElementById('confirmModalTitle').textContent = title;
      document.getElementById('confirmModalMessage').textContent = message;
      modal.classList.remove('hidden');

      const acceptBtn = document.getElementById('confirmAcceptBtn');
      const cancelBtn = document.getElementById('confirmCancelBtn');
      const cancelX = document.getElementById('confirmCancelX');

      const cleanup = (result) => {
        modal.classList.add('hidden');
        acceptBtn.removeEventListener('click', onAccept);
        cancelBtn.removeEventListener('click', onCancel);
        cancelX.removeEventListener('click', onCancel);
        resolve(result);
      };

      const onAccept = () => cleanup(true);
      const onCancel = () => cleanup(false);

      acceptBtn.addEventListener('click', onAccept);
      cancelBtn.addEventListener('click', onCancel);
      cancelX.addEventListener('click', onCancel);
    });
  }

  updateSaveStatus(saved) {
    this.hasUnsavedChanges = !saved;
    const badge = document.getElementById('saveStatusBadge');
    if (!badge) return;

    if (saved) {
      badge.textContent = 'Сохранено';
      badge.className = 'save-badge saved';
    } else {
      badge.textContent = 'Не сохранено';
      badge.className = 'save-badge unsaved';
    }
  }

  scheduleAutosave = () => {
    this.syncFormatButtons(this.editor.getFormat());
    this.updateSaveStatus(false);
    clearTimeout(this.autosaveTimer);
    this.autosaveTimer = setTimeout(() => {
      this.saveCurrentProject(true);
    }, 1500);
  };

  async saveCurrentProject(isAuto = false) {
    try {
      const titleInput = document.getElementById('projectTitleInput');
      const title = titleInput.value.trim() || 'Новая открытка';
      const format = this.editor.getFormat();
      const canvasState = this.editor.serializeState();
      const thumbnail = this.exporter.generateThumbnail();

      const savedMeta = await this.storage.saveProject({
        id: this.currentProjectId,
        title,
        format,
        thumbnail,
        canvasState,
      });

      this.currentProjectId = savedMeta.id;
      this.updateSaveStatus(true);
      this.renderProjectsList();

      if (!isAuto) {
        this.showToast('Открытка сохранена в «Мои открытки»', 'success');
      }
    } catch (e) {
      console.error('Ошибка сохранения проекта:', e);
      if (!isAuto) {
        this.showToast('Не удалось сохранить проект (возможно, превышен лимит localStorage)', 'error');
      }
    }
  }

  populateCatalogs() {
    const templatesGrid = document.getElementById('templatesGrid');
    templatesGrid.innerHTML = '';
    PostcardCatalog.TEMPLATES.forEach((tpl) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'template-card';
      card.innerHTML = `
        <div class="template-preview" style="background: ${tpl.previewBg};">
          <div class="template-preview-title" style="color: ${tpl.previewTitleColor};">${tpl.name}</div>
          <div class="template-preview-sub" style="color: ${tpl.previewSubColor};">Нажмите, чтобы применить</div>
        </div>
        <div class="template-info">
          <span class="template-name">${tpl.name}</span>
          <span class="template-tag">${tpl.category}</span>
        </div>
      `;
      card.addEventListener('click', async () => {
        if (this.editor.hasObjects() && this.hasUnsavedChanges) {
          const ok = await this.askConfirmation(
            'Применить шаблон?',
            'Текущие элементы на холсте будут заменены выбранным шаблоном.'
          );
          if (!ok) return;
        }
        await this.editor.applyTemplate(tpl.id);
        document.getElementById('projectTitleInput').value = tpl.name;
        this.closeMobileDrawers();
        this.showToast(`Шаблон «${tpl.name}» применён`, 'success');
      });
      templatesGrid.appendChild(card);
    });

    const elementsGrid = document.getElementById('elementsGrid');
    elementsGrid.innerHTML = '';
    PostcardCatalog.DECOR_ELEMENTS.forEach((el) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'element-card';
      const coloredSvg = el.svg.replace(/currentColor/g, el.defaultColor);
      btn.innerHTML = `${coloredSvg}<span>${el.name}</span>`;
      btn.addEventListener('click', async () => {
        await this.editor.addDecorElement(el.id);
        this.closeMobileDrawers();
      });
      elementsGrid.appendChild(btn);
    });

    const swatchesBox = document.getElementById('bgColorSwatches');
    swatchesBox.innerHTML = '';
    PostcardCatalog.SOLID_COLORS.forEach((hex) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'swatch-btn';
      btn.style.backgroundColor = hex;
      btn.title = hex;
      btn.addEventListener('click', () => {
        this.editor.setSolidBackground(hex);
        document.getElementById('bgColorPicker').value = hex;
        document.getElementById('bgColorHex').textContent = hex.toUpperCase();
      });
      swatchesBox.appendChild(btn);
    });

    const gradBox = document.getElementById('bgGradientSwatches');
    gradBox.innerHTML = '';
    PostcardCatalog.GRADIENTS.forEach((g) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'gradient-btn';
      btn.style.background = `linear-gradient(${g.angle}deg, ${g.colors[0]}, ${g.colors[1]})`;
      btn.title = g.name;
      btn.addEventListener('click', () => {
        this.editor.setGradientBackground(g.colors, g.angle);
      });
      gradBox.appendChild(btn);
    });
  }

  renderProjectsList() {
    const container = document.getElementById('projectsList');
    const projects = this.storage.getProjectsList();
    container.innerHTML = '';

    if (projects.length === 0) {
      container.innerHTML =
        '<div class="empty-props">У вас пока нет сохранённых открыток. Нажмите «Сохранить», чтобы добавить текущий проект.</div>';
      return;
    }

    projects.forEach((proj) => {
      const card = document.createElement('div');
      card.className = `project-card${proj.id === this.currentProjectId ? ' current' : ''}`;

      const dateStr = new Date(proj.updatedAt).toLocaleString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });

      const thumbSrc =
        proj.thumbnail ||
        'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="200" height="120"><rect width="100%" height="100%" fill="%23f1f5f9"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="%2394a3b8" font-family="sans-serif" font-size="13">Нет превью</text></svg>';

      card.innerHTML = `
        <img src="${thumbSrc}" alt="${proj.title}" class="project-thumb" />
        <div class="project-card-body">
          <div class="project-card-title">${proj.title}</div>
          <div class="project-card-date">Обновлено: ${dateStr}</div>
          <div class="project-card-actions">
            <button type="button" class="btn btn-primary btn-sm open-proj-btn">Открыть</button>
            <button type="button" class="btn btn-secondary btn-sm rename-proj-btn">Имя</button>
            <button type="button" class="btn btn-ghost-danger btn-sm delete-proj-btn">Удалить</button>
          </div>
        </div>
      `;

      const openProject = async () => {
        const loaded = await this.storage.loadProject(proj.id);
        if (!loaded) {
          this.showToast('Не удалось загрузить данные проекта', 'error');
          return;
        }
        this.currentProjectId = loaded.id;
        document.getElementById('projectTitleInput').value = loaded.title;
        await this.editor.restoreState(loaded.canvasState, true);
        this.syncFormatButtons(this.editor.getFormat());
        this.updateSaveStatus(true);
        this.renderProjectsList();
        this.closeMobileDrawers();
        this.showToast(`Открыт проект «${loaded.title}»`);
      };

      card.querySelector('.project-thumb').addEventListener('click', openProject);
      card.querySelector('.project-card-title').addEventListener('click', openProject);
      card.querySelector('.open-proj-btn').addEventListener('click', openProject);

      card.querySelector('.rename-proj-btn').addEventListener('click', async () => {
        const nextName = window.prompt('Введите новое название открытки:', proj.title);
        if (nextName && nextName.trim()) {
          await this.storage.renameProject(proj.id, nextName.trim());
          if (proj.id === this.currentProjectId) {
            document.getElementById('projectTitleInput').value = nextName.trim();
          }
          this.renderProjectsList();
          this.showToast('Проект переименован', 'success');
        }
      });

      card.querySelector('.delete-proj-btn').addEventListener('click', async () => {
        const ok = await this.askConfirmation(
          'Удалить проект?',
          `Вы действительно хотите удалить открытку «${proj.title}»?`
        );
        if (!ok) return;
        await this.storage.deleteProject(proj.id);
        if (proj.id === this.currentProjectId) {
          this.currentProjectId = null;
        }
        this.renderProjectsList();
        this.showToast('Проект удалён');
      });

      container.appendChild(card);
    });
  }

  syncObjectPropertiesUI = (obj) => {
    const placeholder = document.getElementById('noSelectionPlaceholder');
    const controls = document.getElementById('activeObjectControls');
    const textControls = document.getElementById('textOnlyControls');
    const colorGroup = document.getElementById('objectColorGroup');
    const delBtn = document.getElementById('deleteSelectedBtn');

    if (!obj) {
      placeholder.classList.remove('hidden');
      controls.classList.add('hidden');
      delBtn.disabled = true;
      return;
    }

    this.isSyncingProps = true;
    placeholder.classList.add('hidden');
    controls.classList.remove('hidden');
    delBtn.disabled = false;

    const isText = obj.customKind === 'text' || obj.type === 'i-text';
    const isDecor = obj.customKind === 'decor';

    if (isText) {
      textControls.classList.remove('hidden');
      document.getElementById('textContentInput').value = obj.text || '';
      document.getElementById('fontFamilySelect').value = obj.fontFamily || 'Montserrat';
      document.getElementById('fontSizeInput').value = Math.round(obj.fontSize || 36);

      document.querySelectorAll('#textAlignGroup .btn-toggle').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.align === (obj.textAlign || 'center'));
      });
    } else {
      textControls.classList.add('hidden');
    }

    if (isText || isDecor) {
      colorGroup.classList.remove('hidden');
      const hex = isText ? obj.fill || '#1e293b' : obj.customColor || '#6366f1';
      if (typeof hex === 'string' && hex.startsWith('#')) {
        document.getElementById('objectColorPicker').value = hex;
        document.getElementById('objectColorHex').textContent = hex.toUpperCase();
      }
    } else {
      colorGroup.classList.add('hidden');
    }

    const relScale = isDecor
      ? Math.round((obj.scaleX / (obj.customBaseScale || 1)) * 100)
      : Math.round((obj.scaleX || 1) * 100);
    const clampedScale = Math.min(300, Math.max(10, relScale));
    document.getElementById('objectScaleRange').value = clampedScale;
    document.getElementById('objectScaleVal').textContent = `${clampedScale}%`;

    let normAngle = Math.round(obj.angle || 0) % 360;
    if (normAngle > 180) normAngle -= 360;
    if (normAngle < -180) normAngle += 360;
    document.getElementById('objectAngleRange').value = normAngle;
    document.getElementById('objectAngleVal').textContent = `${normAngle}°`;

    const op = Math.round((obj.opacity ?? 1) * 100);
    document.getElementById('objectOpacityRange').value = op;
    document.getElementById('objectOpacityVal').textContent = `${op}%`;

    this.isSyncingProps = false;
  };

  renderLayersList = (layers) => {
    const listEl = document.getElementById('layersList');
    const badge = document.getElementById('layersCountBadge');
    badge.textContent = layers.length;
    listEl.innerHTML = '';

    if (layers.length === 0) {
      listEl.innerHTML = '<div class="empty-layers">На открытке пока нет слоёв</div>';
      return;
    }

    layers.forEach((layer) => {
      const row = document.createElement('div');
      row.className = `layer-item${layer.selected ? ' active' : ''}`;

      const iconChar = layer.kind === 'text' ? 'T' : layer.kind === 'image' ? '🖼' : '✦';
      row.innerHTML = `
        <span class="layer-item-name" title="${layer.name}">${iconChar} ${layer.name}</span>
        <div class="layer-item-actions">
          <button type="button" class="layer-mini-btn up-btn" title="Поднять выше">↑</button>
          <button type="button" class="layer-mini-btn down-btn" title="Опустить ниже">↓</button>
          <button type="button" class="layer-mini-btn del del-btn" title="Удалить слой">✕</button>
        </div>
      `;

      row.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        this.editor.selectLayerByIndex(layer.index);
      });

      row.querySelector('.up-btn').addEventListener('click', () => {
        this.editor.moveLayerUp(layer.index);
      });

      row.querySelector('.down-btn').addEventListener('click', () => {
        this.editor.moveLayerDown(layer.index);
      });

      row.querySelector('.del-btn').addEventListener('click', () => {
        this.editor.deleteLayerByIndex(layer.index);
      });

      listEl.appendChild(row);
    });
  };

  syncFormatButtons(formatKey) {
    document.querySelectorAll('.format-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.format === formatKey);
    });
  }

  closeMobileDrawers() {
    document.getElementById('sidebarRail').classList.remove('open');
    document.getElementById('toolDrawer').classList.remove('open');
    document.getElementById('rightPanel').classList.remove('open');
  }

  bindUIEvents() {
    document.querySelectorAll('.rail-tab').forEach((tabBtn) => {
      tabBtn.addEventListener('click', () => {
        const tab = tabBtn.dataset.tab;
        document.querySelectorAll('.rail-tab').forEach((b) => b.classList.remove('active'));
        tabBtn.classList.add('active');

        document.querySelectorAll('.drawer-pane').forEach((p) => p.classList.remove('active'));
        document.getElementById(`pane-${tab}`).classList.add('active');
        document.getElementById('drawerTitle').textContent = this.tabTitles[tab] || '';
        document.getElementById('toolDrawer').classList.add('open');

        if (tab === 'projects') {
          this.renderProjectsList();
        }
      });
    });

    document.getElementById('mobileMenuBtn').addEventListener('click', () => {
      document.getElementById('sidebarRail').classList.toggle('open');
      document.getElementById('toolDrawer').classList.toggle('open');
      document.getElementById('rightPanel').classList.remove('open');
    });

    document.getElementById('closeDrawerBtn').addEventListener('click', () => this.closeMobileDrawers());

    document.getElementById('mobileLayersBtn').addEventListener('click', () => {
      document.getElementById('rightPanel').classList.toggle('open');
      document.getElementById('sidebarRail').classList.remove('open');
      document.getElementById('toolDrawer').classList.remove('open');
    });

    document.getElementById('closeRightPanelBtn').addEventListener('click', () => this.closeMobileDrawers());

    document.querySelectorAll('.format-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const fmt = btn.dataset.format;
        this.editor.setFormat(fmt);
        this.syncFormatButtons(fmt);
      });
    });

    document.getElementById('undoBtn').addEventListener('click', () => this.editor.undo());
    document.getElementById('redoBtn').addEventListener('click', () => this.editor.redo());

    document.getElementById('addHeadingBtn').addEventListener('click', () => {
      this.editor.addText({
        text: 'Праздничный заголовок',
        fontFamily: 'Playfair Display',
        fontSize: 52,
        fill: '#1e293b',
      });
      this.closeMobileDrawers();
    });

    document.getElementById('addSubheadingBtn').addEventListener('click', () => {
      this.editor.addText({
        text: 'Подзаголовок открытки',
        fontFamily: 'Montserrat',
        fontSize: 32,
        fill: '#334155',
      });
      this.closeMobileDrawers();
    });

    document.getElementById('addBodyTextBtn').addEventListener('click', () => {
      this.editor.addText({
        text: 'Напишите здесь ваши тёплые пожелания...',
        fontFamily: 'Inter',
        fontSize: 22,
        fill: '#475569',
      });
      this.closeMobileDrawers();
    });

    document.querySelectorAll('.preset-text-card').forEach((card) => {
      card.addEventListener('click', () => {
        this.editor.addText({
          text: card.dataset.text,
          fontFamily: card.dataset.font,
          fontSize: Number(card.dataset.size),
          fill: card.dataset.color,
        });
        this.closeMobileDrawers();
      });
    });

    document.getElementById('textContentInput').addEventListener('input', (e) => {
      if (this.isSyncingProps) return;
      const canvas = this.editor.getCanvasInstance();
      const active = canvas.getActiveObject();
      if (active && (active.customKind === 'text' || active.type === 'i-text')) {
        active.set('text', e.target.value);
        active.customName = (e.target.value || 'Текст').slice(0, 26);
        canvas.renderAll();
        this.editor.notifyMutation();
      }
    });

    document.getElementById('fontFamilySelect').addEventListener('change', (e) => {
      if (this.isSyncingProps) return;
      const canvas = this.editor.getCanvasInstance();
      const active = canvas.getActiveObject();
      if (active && (active.customKind === 'text' || active.type === 'i-text')) {
        active.set('fontFamily', e.target.value);
        canvas.renderAll();
        this.editor.notifyMutation();
      }
    });

    document.getElementById('fontSizeInput').addEventListener('input', (e) => {
      if (this.isSyncingProps) return;
      const canvas = this.editor.getCanvasInstance();
      const active = canvas.getActiveObject();
      const size = Math.max(10, Math.min(220, Number(e.target.value) || 24));
      if (active && (active.customKind === 'text' || active.type === 'i-text')) {
        active.set('fontSize', size);
        canvas.renderAll();
        this.editor.notifyMutation();
      }
    });

    document.querySelectorAll('#textAlignGroup .btn-toggle').forEach((btn) => {
      btn.addEventListener('click', () => {
        const canvas = this.editor.getCanvasInstance();
        const active = canvas.getActiveObject();
        if (active && (active.customKind === 'text' || active.type === 'i-text')) {
          active.set('textAlign', btn.dataset.align);
          canvas.renderAll();
          this.syncObjectPropertiesUI(active);
          this.editor.notifyMutation();
        }
      });
    });

    document.getElementById('objectColorPicker').addEventListener('input', (e) => {
      if (this.isSyncingProps) return;
      const hex = e.target.value;
      document.getElementById('objectColorHex').textContent = hex.toUpperCase();
      const canvas = this.editor.getCanvasInstance();
      const active = canvas.getActiveObject();
      if (!active) return;

      if (active.customKind === 'text' || active.type === 'i-text') {
        active.set('fill', hex);
        canvas.renderAll();
        this.editor.notifyMutation();
      } else if (active.customKind === 'decor') {
        this.editor.updateDecorColor(active, hex);
      }
    });

    document.getElementById('objectScaleRange').addEventListener('input', (e) => {
      if (this.isSyncingProps) return;
      const pct = Number(e.target.value);
      document.getElementById('objectScaleVal').textContent = `${pct}%`;
      const canvas = this.editor.getCanvasInstance();
      const active = canvas.getActiveObject();
      if (!active) return;

      const factor = pct / 100;
      const base = active.customKind === 'decor' ? active.customBaseScale || 1 : 1;
      active.set({ scaleX: base * factor, scaleY: base * factor });
      active.setCoords();
      canvas.renderAll();
      this.editor.notifyMutation();
    });

    document.getElementById('objectAngleRange').addEventListener('input', (e) => {
      if (this.isSyncingProps) return;
      const deg = Number(e.target.value);
      document.getElementById('objectAngleVal').textContent = `${deg}°`;
      const canvas = this.editor.getCanvasInstance();
      const active = canvas.getActiveObject();
      if (!active) return;

      active.set('angle', deg);
      active.setCoords();
      canvas.renderAll();
      this.editor.notifyMutation();
    });

    document.getElementById('objectOpacityRange').addEventListener('input', (e) => {
      if (this.isSyncingProps) return;
      const pct = Number(e.target.value);
      document.getElementById('objectOpacityVal').textContent = `${pct}%`;
      const canvas = this.editor.getCanvasInstance();
      const active = canvas.getActiveObject();
      if (!active) return;

      active.set('opacity', pct / 100);
      canvas.renderAll();
      this.editor.notifyMutation();
    });

    document.getElementById('bringForwardBtn').addEventListener('click', () => {
      const canvas = this.editor.getCanvasInstance();
      const active = canvas.getActiveObject();
      if (!active) return;
      const idx = canvas.getObjects().indexOf(active);
      this.editor.moveLayerUp(idx);
    });

    document.getElementById('sendBackwardBtn').addEventListener('click', () => {
      const canvas = this.editor.getCanvasInstance();
      const active = canvas.getActiveObject();
      if (!active) return;
      const idx = canvas.getObjects().indexOf(active);
      this.editor.moveLayerDown(idx);
    });

    document.getElementById('duplicateObjBtn').addEventListener('click', () => {
      this.editor.duplicateSelected();
    });

    document.getElementById('deleteSelectedBtn').addEventListener('click', () => {
      this.editor.deleteSelected();
    });

    document.getElementById('bgColorPicker').addEventListener('input', (e) => {
      const hex = e.target.value;
      document.getElementById('bgColorHex').textContent = hex.toUpperCase();
      this.editor.setSolidBackground(hex);
    });

    document.getElementById('customImageInput').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async (ev) => {
        await this.editor.addImageFromDataURL(ev.target.result, {
          name: file.name.slice(0, 24),
        });
        this.closeMobileDrawers();
        this.showToast('Изображение добавлено на открытку', 'success');
      };
      reader.readAsDataURL(file);
      e.target.value = '';
    });

    document.getElementById('zoomInBtn').addEventListener('click', () => {
      this.editor.setZoom(this.editor.getZoom() + 0.1);
    });
    document.getElementById('zoomOutBtn').addEventListener('click', () => {
      this.editor.setZoom(this.editor.getZoom() - 0.1);
    });
    document.getElementById('zoomFitBtn').addEventListener('click', () => {
      this.editor.fitCanvasToViewport();
    });

    document.getElementById('clearCanvasBtn').addEventListener('click', async () => {
      if (this.hasUnsavedChanges || this.editor.hasObjects()) {
        const ok = await this.askConfirmation(
          'Очистить открытку?',
          this.hasUnsavedChanges
            ? 'У вас есть несохранённые изменения. Вы уверены, что хотите полностью очистить холст?'
            : 'Все элементы и фон открытки будут сброшены.'
        );
        if (!ok) return;
      }
      this.editor.clearAll(true);
      this.showToast('Рабочая область очищена');
    });

    document.getElementById('createNewProjectBtn').addEventListener('click', async () => {
      if (this.hasUnsavedChanges) {
        const ok = await this.askConfirmation(
          'Создать новую открытку?',
          'Несохранённые изменения в текущем проекте могут быть потеряны.'
        );
        if (!ok) return;
      }
      this.currentProjectId = null;
      this.storage.setActiveProjectId(null);
      document.getElementById('projectTitleInput').value = 'Новая открытка';
      this.editor.clearAll(true);
      this.updateSaveStatus(false);
      this.renderProjectsList();
      this.closeMobileDrawers();
      this.showToast('Создан новый чистый проект');
    });

    document.getElementById('saveProjectBtn').addEventListener('click', () => this.saveCurrentProject(false));
    document.getElementById('projectTitleInput').addEventListener('input', this.scheduleAutosave);

    document.getElementById('shareBtn').addEventListener('click', async () => {
      const title = document.getElementById('projectTitleInput').value;
      const res = await this.sharer.createAndCopyShareLink(title);
      if (res.ok) {
        this.showToast('Ссылка на открытку скопирована в буфер обмена!', 'success');
      } else {
        this.showToast(res.message, 'error');
      }
    });

    const exportModal = document.getElementById('exportModal');
    document.getElementById('openExportModalBtn').addEventListener('click', () => {
      exportModal.classList.remove('hidden');
    });

    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.getElementById(btn.dataset.closeModal).classList.add('hidden');
      });
    });

    document.querySelectorAll('.export-format-card').forEach((card) => {
      card.addEventListener('click', () => {
        document.querySelectorAll('.export-format-card').forEach((c) => c.classList.remove('selected'));
        card.classList.add('selected');
        card.querySelector('input').checked = true;
      });
    });

    document.getElementById('confirmDownloadBtn').addEventListener('click', async () => {
      const selectedRadio = document.querySelector('input[name="exportFormat"]:checked');
      const format = selectedRadio ? selectedRadio.value : 'png';
      const multiplier = Number(document.getElementById('exportMultiplierSelect').value) || 2;
      const fileName = document.getElementById('projectTitleInput').value;

      try {
        await this.exporter.downloadPostcard({ format, multiplier, fileName });
        exportModal.classList.add('hidden');
        this.showToast(`Открытка скачана в формате ${format.toUpperCase()}`, 'success');
      } catch (err) {
        console.error(err);
        this.showToast('Ошибка при экспорте изображения', 'error');
      }
    });

    document.getElementById('sharedDownloadBtn').addEventListener('click', () => {
      exportModal.classList.remove('hidden');
    });

    document.getElementById('sharedEditBtn').addEventListener('click', async () => {
      this.sharer.clearShareHash();
      document.getElementById('sharedViewBanner').classList.add('hidden');
      this.currentProjectId = null;
      await this.saveCurrentProject(false);
      this.showToast('Копия открытки сохранена в ваши проекты', 'success');
    });

    document.addEventListener('keydown', (e) => {
      const tag = (e.target.tagName || '').toLowerCase();
      const isFormInput = tag === 'input' || tag === 'textarea' || tag === 'select';
      const canvas = this.editor.getCanvasInstance();
      const activeObj = canvas ? canvas.getActiveObject() : null;
      const isEditingIText = activeObj && activeObj.isEditing;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        this.saveCurrentProject(false);
        return;
      }

      if (isFormInput || isEditingIText) return;

      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        this.editor.deleteSelected();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        this.editor.undo();
      } else if (
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'z')
      ) {
        e.preventDefault();
        this.editor.redo();
      }
    });
  }

  async bootstrap() {
    this.editor.init('postcardCanvas', {
      onSelectionChange: this.syncObjectPropertiesUI,
      onObjectModified: this.syncObjectPropertiesUI,
      onLayersChange: this.renderLayersList,
      onCanvasMutated: this.scheduleAutosave,
      onHistoryChange: ({ canUndo, canRedo }) => {
        document.getElementById('undoBtn').disabled = !canUndo;
        document.getElementById('redoBtn').disabled = !canRedo;
      },
    });

    this.populateCatalogs();
    this.bindUIEvents();

    const shared = this.sharer.parseSharedCardFromUrl();
    if (shared) {
      document.getElementById('projectTitleInput').value = shared.title;
      await this.editor.restoreState(shared.state, true);
      this.syncFormatButtons(this.editor.getFormat());
      this.updateSaveStatus(false);
      document.getElementById('sharedViewBanner').classList.remove('hidden');
      this.renderProjectsList();
      return;
    }

    const lastId = this.storage.getActiveProjectId();
    if (lastId) {
      const saved = await this.storage.loadProject(lastId);
      if (saved) {
        this.currentProjectId = saved.id;
        document.getElementById('projectTitleInput').value = saved.title;
        await this.editor.restoreState(saved.canvasState, true);
        this.syncFormatButtons(this.editor.getFormat());
        this.updateSaveStatus(true);
        this.renderProjectsList();
        return;
      }
    }

    await this.editor.applyTemplate('birthday');
    document.getElementById('projectTitleInput').value = 'С Днём Рождения';
    await this.saveCurrentProject(true);
  }
}

export default PostcardApp;