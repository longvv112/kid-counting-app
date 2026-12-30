import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // Bản mới được lấy ngầm và áp dụng ở lần mở app kế tiếp, không hỏi trẻ.
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      manifest: {
        name: 'Bé tập đếm',
        short_name: 'Bé tập đếm',
        description: 'Ứng dụng giúp bé học đếm và nhận biết số từ 1 đến 10.',
        lang: 'vi',
        start_url: '/learn',
        scope: '/',
        // Toàn màn hình (không thanh địa chỉ); nếu máy không hỗ trợ thì lùi về standalone.
        display: 'fullscreen',
        display_override: ['fullscreen', 'standalone'],
        // Khóa màn hình dọc (Android; iOS bỏ qua thuộc tính này).
        orientation: 'portrait',
        theme_color: '#E9559B',
        background_color: '#FFE0EC',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // Lưu sẵn mọi file của app (mã, hoạt hình, ảnh, giọng đọc, phông) để chạy offline.
        globPatterns: ['**/*.{js,css,html,svg,png,mp3,woff,woff2,webmanifest}'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        cleanupOutdatedCaches: true,
        // Mở thẳng /learn, /quiz hay /parent khi offline đều trả về index.html của app.
        navigateFallback: 'index.html',
      },
    }),
  ],
});
