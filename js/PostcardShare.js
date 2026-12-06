class PostcardShare {
  hashPrefix = '#card=';
  maxSafeUrlLength = 8000;

  constructor(editor) {
    this.editor = editor;
  }

  encodePayload(payload) {
    const json = JSON.stringify(payload);
    if (window.LZString && typeof window.LZString.compressToEncodedURIComponent === 'function') {
      return window.LZString.compressToEncodedURIComponent(json);
    }
    return btoa(unescape(encodeURIComponent(json)));
  }

  decodePayload(encoded) {
    try {
      let json = null;
      if (window.LZString && typeof window.LZString.decompressFromEncodedURIComponent === 'function') {
        json = window.LZString.decompressFromEncodedURIComponent(encoded);
      }
      if (!json) {
        json = decodeURIComponent(escape(atob(encoded)));
      }
      return JSON.parse(json);
    } catch (e) {
      console.error('Ошибка декодирования ссылки открытки:', e);
      return null;
    }
  }

  async createAndCopyShareLink(title) {
    const state = this.editor.serializeState();
    const payload = {
      t: (title || 'Открытка').slice(0, 60),
      s: state,
    };

    const compressed = this.encodePayload(payload);
    const baseUrl = window.location.href.split('#')[0];
    const shareUrl = `${baseUrl}${this.hashPrefix}${compressed}`;

    if (shareUrl.length > this.maxSafeUrlLength) {
      return {
        ok: false,
        reason: 'too_large',
        message:
          'Открытка содержит слишком тяжёлые загруженные фото для передачи в URL-ссылке. Удалите крупные фото или скачайте открытку файлом.',
      };
    }

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const tempInput = document.createElement('textarea');
        tempInput.value = shareUrl;
        tempInput.style.position = 'fixed';
        tempInput.style.opacity = '0';
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand('copy');
        document.body.removeChild(tempInput);
      }
      return {
        ok: true,
        url: shareUrl,
      };
    } catch (err) {
      return {
        ok: false,
        reason: 'clipboard_error',
        message: 'Не удалось автоматически скопировать ссылку. Проверьте разрешения браузера.',
      };
    }
  }

  parseSharedCardFromUrl() {
    const hash = window.location.hash || '';
    if (!hash.startsWith(this.hashPrefix)) return null;
    const encoded = hash.slice(this.hashPrefix.length);
    if (!encoded) return null;
    const data = this.decodePayload(encoded);
    if (!data || !data.s) return null;
    return {
      title: data.t || 'Открытка по ссылке',
      state: data.s,
    };
  }

  clearShareHash() {
    if (window.location.hash.startsWith(this.hashPrefix)) {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }
}

export default PostcardShare;