import { defineConfig } from 'wxt';

export default defineConfig({
  modules: ['@wxt-dev/module-react'],

  manifest: {
    name: 'AutoFormFiller',
    short_name: 'AFF',
    description:
      'Privacy-first form filler for JEE, NEET, CET, CUET and more. Fills forms locally — no cloud, no LLM calls, no data leaves your device.',
    version: '1.0.0',

    // ── Permission justifications (required for Chrome Web Store review) ──
    permissions: [
      'storage',          // stores encrypted user profile & document blobs locally
      'unlimitedStorage', // allows document uploads without the 5MB local quota limit
      'activeTab',        // reads/fills fields on the active tab only; no background tab access
      'scripting',        // injects content-script on demand when user clicks the action button
      'offscreen',        // runs Tesseract.js OCR + Fuse.js in an offscreen document (no DOM in SW)
      'contextMenus',     // right-click "Fill with AutoFormFiller" shortcut
    ],
    // host_permissions intentionally omitted — activeTab is sufficient and
    // avoids the <all_urls> permission that triggers store review scrutiny.

    action: {
      default_title: 'AutoFormFiller — Fill Once. Apply Everywhere.',
    },

    options_ui: {
      page: 'options.html',
      open_in_tab: true,
    },

    icons: {
      '16':  'icon/16.png',
      '32':  'icon/32.png',
      '48':  'icon/48.png',
      '128': 'icon/128.png',
    },

    web_accessible_resources: [
      {
        resources: ['assets/*', 'icon/*', 'offscreen.html'],
        matches: ['<all_urls>'],
      },
    ],

    content_security_policy: {
      // 'wasm-unsafe-eval' is required for Tesseract.js WASM in the offscreen doc
      extension_pages:
        "script-src 'self' 'wasm-unsafe-eval'; object-src 'self'",
    },
  },

  vite: () => ({
    define: {
      'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV ?? 'production'),
    },
    optimizeDeps: {
      exclude: ['tesseract.js'],
    },
  }),
});
