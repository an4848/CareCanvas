import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
export default {plugins:[react(), tailwind(), {
  name:'carecanvas-page',
  transformIndexHtml(html) {
    return html.replace('<!-- figma:title -->','CareCanvas').replace('<!-- figma:lang -->','en');
  }
}]};
