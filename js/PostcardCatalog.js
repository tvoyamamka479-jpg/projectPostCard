class PostcardCatalog {
  static FORMATS = {
    square: {
      id: 'square',
      label: 'Квадратный',
      width: 720,
      height: 720,
    },
    horizontal: {
      id: 'horizontal',
      label: 'Горизонтальный',
      width: 920,
      height: 640,
    },
  };

  static SOLID_COLORS = [
    '#ffffff', '#fffbeb', '#fef2f2', '#fdf2f8', '#f5f3ff', '#eff6ff',
    '#ecfdf5', '#f8fafc', '#fde68a', '#fecdd3', '#ddd6fe', '#1e293b',
  ];

  static GRADIENTS = [
    { id: 'sunset', name: 'Нежный закат', colors: ['#ffecd2', '#fcb69f'], angle: 135 },
    { id: 'lavender', name: 'Лавандовый сон', colors: ['#e0c3fc', '#8ec5fc'], angle: 135 },
    { id: 'rose', name: 'Розовый кварц', colors: ['#ff9a9e', '#fecfef'], angle: 120 },
    { id: 'mint', name: 'Утренняя свежесть', colors: ['#d4fc79', '#96e6a1'], angle: 135 },
    { id: 'champagne', name: 'Золотое шампанское', colors: ['#fdfcfb', '#e2d1c3'], angle: 180 },
    { id: 'sky', name: 'Небесная лазурь', colors: ['#a1c4fd', '#c2e9fb'], angle: 135 },
  ];

  static DECOR_ELEMENTS = [
    {
      id: 'flower',
      name: 'Цветок',
      defaultColor: '#f43f5e',
      svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <g fill="currentColor">
          <circle cx="50" cy="24" r="16"/>
          <circle cx="75" cy="42" r="16"/>
          <circle cx="65" cy="72" r="16"/>
          <circle cx="35" cy="72" r="16"/>
          <circle cx="25" cy="42" r="16"/>
        </g>
        <circle cx="50" cy="50" r="13" fill="#fbbf24"/>
      </svg>`,
    },
    {
      id: 'heart',
      name: 'Сердечко',
      defaultColor: '#e11d48',
      svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <path fill="currentColor" d="M50 88C50 88 10 62 10 33C10 19 21 10 33 10C41 10 47 14 50 20C53 14 59 10 67 10C79 10 90 19 90 33C90 62 50 88 50 88Z"/>
      </svg>`,
    },
    {
      id: 'star',
      name: 'Звезда',
      defaultColor: '#f59e0b',
      svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <polygon fill="currentColor" points="50,6 63,35 95,39 71,61 77,93 50,77 23,93 29,61 5,39 37,35"/>
      </svg>`,
    },
    {
      id: 'butterfly',
      name: 'Бабочка',
      defaultColor: '#8b5cf6',
      svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <path fill="currentColor" d="M47 45C36 20 10 15 12 38C14 52 34 54 46 52C32 56 18 68 24 80C30 90 45 78 48 60Z"/>
        <path fill="currentColor" d="M53 45C64 20 90 15 88 38C86 52 66 54 54 52C68 56 82 68 76 80C70 90 55 78 52 60Z"/>
        <rect x="47" y="28" width="6" height="46" rx="3" fill="#334155"/>
        <path d="M48 28 Q40 16 34 18 M52 28 Q60 16 66 18" stroke="#334155" stroke-width="2.5" fill="none" stroke-linecap="round"/>
      </svg>`,
    },
    {
      id: 'bow',
      name: 'Бант',
      defaultColor: '#ec4899',
      svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <path fill="currentColor" d="M45 46L14 24C8 20 6 35 10 48C14 60 28 60 45 52Z"/>
        <path fill="currentColor" d="M55 46L86 24C92 20 94 35 90 48C86 60 72 60 55 52Z"/>
        <path fill="currentColor" d="M44 54L26 84L38 82L48 60Z"/>
        <path fill="currentColor" d="M56 54L74 84L62 82L52 60Z"/>
        <rect x="42" y="40" width="16" height="18" rx="6" fill="#be185d"/>
      </svg>`,
    },
    {
      id: 'gift',
      name: 'Подарок',
      defaultColor: '#6366f1',
      svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <rect x="18" y="42" width="64" height="48" rx="6" fill="currentColor"/>
        <rect x="14" y="30" width="72" height="14" rx="4" fill="currentColor" opacity="0.9"/>
        <rect x="44" y="30" width="12" height="60" fill="#fbbf24"/>
        <path d="M50 30C38 14 24 18 28 28C31 33 44 31 50 30Z" fill="#fbbf24"/>
        <path d="M50 30C62 14 76 18 72 28C69 33 56 31 50 30Z" fill="#fbbf24"/>
      </svg>`,
    },
    {
      id: 'balloon',
      name: 'Воздушный шар',
      defaultColor: '#06b6d4',
      svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="50" cy="38" rx="28" ry="33" fill="currentColor"/>
        <polygon points="45,70 55,70 50,77" fill="currentColor"/>
        <path d="M50 77 Q44 86 52 94" stroke="#64748b" stroke-width="2.5" fill="none" stroke-linecap="round"/>
        <ellipse cx="40" cy="26" rx="5" ry="9" transform="rotate(-20 40 26)" fill="#ffffff" opacity="0.45"/>
      </svg>`,
    },
    {
      id: 'crown',
      name: 'Корона',
      defaultColor: '#eab308',
      svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <path fill="currentColor" d="M14 74L10 32L34 50L50 22L66 50L90 32L86 74Z"/>
        <rect x="14" y="76" width="72" height="10" rx="4" fill="currentColor"/>
        <circle cx="10" cy="28" r="5" fill="#f59e0b"/>
        <circle cx="50" cy="18" r="6" fill="#f59e0b"/>
        <circle cx="90" cy="28" r="5" fill="#f59e0b"/>
      </svg>`,
    },
    {
      id: 'leaf',
      name: 'Веточка',
      defaultColor: '#10b981',
      svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <path d="M22 82 Q50 50 82 18" stroke="currentColor" stroke-width="4" fill="none" stroke-linecap="round"/>
        <ellipse cx="42" cy="44" rx="14" ry="7" transform="rotate(-45 42 44)" fill="currentColor"/>
        <ellipse cx="62" cy="28" rx="12" ry="6" transform="rotate(-45 62 28)" fill="currentColor"/>
        <ellipse cx="56" cy="60" rx="14" ry="7" transform="rotate(15 56 60)" fill="currentColor"/>
        <ellipse cx="38" cy="72" rx="12" ry="6" transform="rotate(15 38 72)" fill="currentColor"/>
      </svg>`,
    },
    {
      id: 'sparkle',
      name: 'Искры праздника',
      defaultColor: '#f97316',
      svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <path fill="currentColor" d="M50 8 Q54 44 92 50 Q54 56 50 92 Q46 56 8 50 Q46 44 50 8 Z"/>
        <circle cx="24" cy="24" r="5" fill="currentColor"/>
        <circle cx="78" cy="76" r="6" fill="currentColor"/>
      </svg>`,
    },
  ];

  static TEMPLATES = [
    {
      id: 'birthday',
      name: 'День рождения',
      category: 'Праздник',
      previewBg: 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)',
      previewTitleColor: '#be185d',
      previewSubColor: '#7c2d12',
      build(width, height) {
        const cx = width / 2;
        const cy = height / 2;
        return {
          background: { type: 'gradient', colors: ['#ffecd2', '#fcb69f'], angle: 135 },
          items: [
            {
              kind: 'decor',
              elementId: 'balloon',
              name: 'Воздушный шар (слева)',
              color: '#ec4899',
              left: width * 0.18,
              top: height * 0.25,
              scale: 1.35,
              angle: -14,
            },
            {
              kind: 'decor',
              elementId: 'balloon',
              name: 'Воздушный шар (справа)',
              color: '#6366f1',
              left: width * 0.82,
              top: height * 0.24,
              scale: 1.3,
              angle: 15,
            },
            {
              kind: 'decor',
              elementId: 'gift',
              name: 'Подарок',
              color: '#f43f5e',
              left: cx,
              top: height * 0.77,
              scale: 1.25,
              angle: 0,
            },
            {
              kind: 'decor',
              elementId: 'star',
              name: 'Звезда 1',
              color: '#f59e0b',
              left: width * 0.24,
              top: height * 0.72,
              scale: 0.75,
              angle: -18,
            },
            {
              kind: 'decor',
              elementId: 'star',
              name: 'Звезда 2',
              color: '#f59e0b',
              left: width * 0.76,
              top: height * 0.72,
              scale: 0.75,
              angle: 20,
            },
            {
              kind: 'text',
              name: 'Заголовок: С Днём Рождения',
              text: 'С Днём Рождения!',
              fontFamily: 'Lobster',
              fontSize: 64,
              fill: '#be185d',
              textAlign: 'center',
              left: cx,
              top: cy - 55,
              angle: -2,
            },
            {
              kind: 'text',
              name: 'Пожелание',
              text: 'Пусть каждый день приносит радость,\nяркие открытия и исполнение желаний!',
              fontFamily: 'Montserrat',
              fontSize: 22,
              fill: '#4c0519',
              textAlign: 'center',
              left: cx,
              top: cy + 35,
              angle: 0,
            },
          ],
        };
      },
    },
    {
      id: 'wedding',
      name: 'Свадебное торжество',
      category: 'Свадьба',
      previewBg: 'linear-gradient(180deg, #fdfcfb 0%, #e2d1c3 100%)',
      previewTitleColor: '#78350f',
      previewSubColor: '#57534e',
      build(width, height) {
        const cx = width / 2;
        const cy = height / 2;
        return {
          background: { type: 'gradient', colors: ['#fdfcfb', '#e2d1c3'], angle: 180 },
          items: [
            {
              kind: 'decor',
              elementId: 'leaf',
              name: 'Веточка слева',
              color: '#059669',
              left: width * 0.2,
              top: height * 0.22,
              scale: 1.4,
              angle: -15,
            },
            {
              kind: 'decor',
              elementId: 'leaf',
              name: 'Веточка справа',
              color: '#059669',
              left: width * 0.8,
              top: height * 0.78,
              scale: 1.4,
              angle: 165,
            },
            {
              kind: 'decor',
              elementId: 'heart',
              name: 'Золотое сердце',
              color: '#d97706',
              left: cx,
              top: height * 0.22,
              scale: 0.85,
              angle: 0,
            },
            {
              kind: 'text',
              name: 'Приглашение',
              text: 'ПРИГЛАШЕНИЕ НА СВАДЬБУ',
              fontFamily: 'Montserrat',
              fontSize: 18,
              fill: '#92400e',
              textAlign: 'center',
              left: cx,
              top: cy - 85,
              angle: 0,
            },
            {
              kind: 'text',
              name: 'Имена молодожёнов',
              text: 'Анна & Максим',
              fontFamily: 'Cormorant Garamond',
              fontSize: 68,
              fill: '#451a03',
              textAlign: 'center',
              left: cx,
              top: cy - 15,
              angle: 0,
            },
            {
              kind: 'text',
              name: 'Дата и текст',
              text: 'Будем счастливы разделить с вами\nсамый важный день нашей семьи',
              fontFamily: 'Playfair Display',
              fontSize: 22,
              fill: '#57534e',
              textAlign: 'center',
              left: cx,
              top: cy + 75,
              angle: 0,
            },
          ],
        };
      },
    },
    {
      id: 'romantic',
      name: 'Романтическое признание',
      category: 'Любовь',
      previewBg: 'linear-gradient(120deg, #ff9a9e 0%, #fecfef 100%)',
      previewTitleColor: '#9f1239',
      previewSubColor: '#881337',
      build(width, height) {
        const cx = width / 2;
        const cy = height / 2;
        return {
          background: { type: 'gradient', colors: ['#ff9a9e', '#fecfef'], angle: 120 },
          items: [
            {
              kind: 'decor',
              elementId: 'heart',
              name: 'Большое сердце',
              color: '#e11d48',
              left: cx,
              top: height * 0.26,
              scale: 1.5,
              angle: 0,
            },
            {
              kind: 'decor',
              elementId: 'butterfly',
              name: 'Бабочка слева',
              color: '#be185d',
              left: width * 0.2,
              top: height * 0.34,
              scale: 0.95,
              angle: -20,
            },
            {
              kind: 'decor',
              elementId: 'flower',
              name: 'Цветок внизу',
              color: '#f43f5e',
              left: width * 0.8,
              top: height * 0.74,
              scale: 1.15,
              angle: 12,
            },
            {
              kind: 'text',
              name: 'Признание',
              text: 'Ты — моё вдохновение',
              fontFamily: 'Bad Script',
              fontSize: 54,
              fill: '#881337',
              textAlign: 'center',
              left: cx,
              top: cy + 15,
              angle: -2,
            },
            {
              kind: 'text',
              name: 'Подпись',
              text: 'С любовью и нежностью в каждом мгновении',
              fontFamily: 'Montserrat',
              fontSize: 20,
              fill: '#9f1239',
              textAlign: 'center',
              left: cx,
              top: cy + 95,
              angle: 0,
            },
          ],
        };
      },
    },
    {
      id: 'universal',
      name: 'Универсальное поздравление',
      category: 'Универсальный',
      previewBg: 'linear-gradient(135deg, #e0c3fc 0%, #8ec5fc 100%)',
      previewTitleColor: '#312e81',
      previewSubColor: '#1e3a8a',
      build(width, height) {
        const cx = width / 2;
        const cy = height / 2;
        return {
          background: { type: 'gradient', colors: ['#e0c3fc', '#8ec5fc'], angle: 135 },
          items: [
            {
              kind: 'decor',
              elementId: 'sparkle',
              name: 'Искры слева',
              color: '#f59e0b',
              left: width * 0.2,
              top: height * 0.24,
              scale: 1.1,
              angle: 0,
            },
            {
              kind: 'decor',
              elementId: 'sparkle',
              name: 'Искры справа',
              color: '#f59e0b',
              left: width * 0.8,
              top: height * 0.26,
              scale: 0.9,
              angle: 25,
            },
            {
              kind: 'decor',
              elementId: 'bow',
              name: 'Праздничный бант',
              color: '#6366f1',
              left: cx,
              top: height * 0.76,
              scale: 1.3,
              angle: 0,
            },
            {
              kind: 'text',
              name: 'Заголовок',
              text: 'От всей души!',
              fontFamily: 'Pacifico',
              fontSize: 60,
              fill: '#312e81',
              textAlign: 'center',
              left: cx,
              top: cy - 50,
              angle: 0,
            },
            {
              kind: 'text',
              name: 'Поздравительный текст',
              text: 'Пусть в жизни будет больше поводов для улыбок,\nтепла близких и ярких побед!',
              fontFamily: 'Montserrat',
              fontSize: 21,
              fill: '#1e1b4b',
              textAlign: 'center',
              left: cx,
              top: cy + 35,
              angle: 0,
            },
          ],
        };
      },
    },
  ];
}

export default PostcardCatalog;