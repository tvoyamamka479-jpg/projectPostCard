import PostcardApp from './PostcardApp.js';

const startApp = () => {
  const app = new PostcardApp();
  app.bootstrap();
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', startApp);
} else {
  startApp();
}