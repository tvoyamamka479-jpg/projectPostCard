class PostcardStorage {
  static instance = null;

  keys = {
    projectsIndex: 'postcard_pro_projects_v1',
    activeId: 'postcard_pro_active_id_v1',
    projectDataPrefix: 'postcard_pro_data_',
  };

  constructor() {
    if (PostcardStorage.instance) return PostcardStorage.instance;
    PostcardStorage.instance = this;
  }

  getProjectsList() {
    try {
      const raw = localStorage.getItem(this.keys.projectsIndex);
      const list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list.sort((a, b) => b.updatedAt - a.updatedAt) : [];
    } catch (e) {
      return [];
    }
  }

  saveProjectsList(list) {
    localStorage.setItem(this.keys.projectsIndex, JSON.stringify(list));
  }

  getActiveProjectId() {
    return localStorage.getItem(this.keys.activeId) || null;
  }

  setActiveProjectId(id) {
    if (id) {
      localStorage.setItem(this.keys.activeId, id);
    } else {
      localStorage.removeItem(this.keys.activeId);
    }
  }

  async saveProject({ id, title, format, thumbnail, canvasState }) {
    const projectId = id || `proj_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const now = Date.now();
    const list = this.getProjectsList();
    const existingIdx = list.findIndex((p) => p.id === projectId);

    const meta = {
      id: projectId,
      title: (title || 'Без названия').trim(),
      format: format || 'square',
      thumbnail: thumbnail || '',
      updatedAt: now,
      createdAt: existingIdx >= 0 ? list[existingIdx].createdAt : now,
    };

    const fullData = {
      id: projectId,
      title: meta.title,
      format: meta.format,
      canvasState,
      updatedAt: now,
    };

    // Сначала записываем данные открытки, чтобы при переполнении localStorage не портить индекс
    localStorage.setItem(this.keys.projectDataPrefix + projectId, JSON.stringify(fullData));

    if (existingIdx >= 0) {
      list[existingIdx] = meta;
    } else {
      list.unshift(meta);
    }

    this.saveProjectsList(list);
    this.setActiveProjectId(projectId);

    return meta;
  }

  async loadProject(id) {
    try {
      const raw = localStorage.getItem(this.keys.projectDataPrefix + id);
      if (!raw) return null;
      const data = JSON.parse(raw);
      this.setActiveProjectId(id);
      return data;
    } catch (e) {
      console.error('Ошибка чтения проекта из localStorage:', e);
      return null;
    }
  }

  async renameProject(id, newTitle) {
    const cleanTitle = (newTitle || '').trim();
    if (!cleanTitle) return false;

    const now = Date.now();
    const list = this.getProjectsList();
    const item = list.find((p) => p.id === id);
    if (item) {
      item.title = cleanTitle;
      item.updatedAt = now;
      this.saveProjectsList(list);
    }

    const raw = localStorage.getItem(this.keys.projectDataPrefix + id);
    if (raw) {
      try {
        const data = JSON.parse(raw);
        data.title = cleanTitle;
        data.updatedAt = now;
        localStorage.setItem(this.keys.projectDataPrefix + id, JSON.stringify(data));
      } catch (e) {
        console.error('Ошибка обновления названия проекта в localStorage:', e);
      }
    }

    return true;
  }

  async deleteProject(id) {
    const list = this.getProjectsList().filter((p) => p.id !== id);
    this.saveProjectsList(list);
    localStorage.removeItem(this.keys.projectDataPrefix + id);

    if (this.getActiveProjectId() === id) {
      this.setActiveProjectId(list[0] ? list[0].id : null);
    }
  }
}

export default PostcardStorage;