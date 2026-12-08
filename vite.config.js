import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';
import fs from 'fs';
import path from 'path';
import { loadEnv } from 'vite';
import svgr from 'vite-plugin-svgr';
import { defaultExclude, defineConfig } from 'vitest/config';

// Behold Host-header mot lokale backends (som preserveHostHdr i server/), slik at absolutte URL-er backend lager
// (feks. location i polling-respons) peikar til dev server og ikkje direkte til backend (CORS-feil).
const erLokal = target => /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/.test(target);

const createProxy = (target, pathRewrite) => ({
  target,
  changeOrigin: !erLokal(target),
  secure: false,
  ws: false,
  rewrite: p =>
    pathRewrite ? p.replace(new RegExp(Object.keys(pathRewrite)[0]), pathRewrite[Object.keys(pathRewrite)[0]]) : p,
  configure: proxy => {
    proxy.on('proxyRes', (proxyRes, req, res) => {
      if (proxyRes.statusCode === 401) {
        // eslint-disable-next-line no-param-reassign
        proxyRes.headers.location = `/k9/sak/resource/login?original=${req.originalUrl}`;
      }
      // Viss respons frå proxied server inneheld location header med server adresse, fjern server addressa slik at redirect
      // går til dev server istadenfor proxied server. Dette for å unngå CORS feil når request går direkte til proxied server.
      if (proxyRes.headers.location?.startsWith(target)) {
        // eslint-disable-next-line no-param-reassign
        proxyRes.headers.location = proxyRes.headers.location.replace(target, '');
      }
    });
  },
});

function nodeSourcemapsPlugin({ exclude } = {}) {
  return {
    name: 'node-sourcemaps',
    async transform(code, id) {
      const cleanId = id.replace(/^\0/, '').split('?')[0].split('#')[0];
      if (!/(^|[\\/])node_modules([\\/]|$)/.test(cleanId)) return null;
      if (exclude?.test(cleanId)) return null;
      if (!/\.[cm]?[jt]sx?$/.test(cleanId)) return null;
      const match = code.match(/\/\/[#@] sourceMappingURL=(\S+)/m);
      if (!match || match[1].startsWith('data:')) return null;
      try {
        const mapPath = path.resolve(path.dirname(cleanId), match[1]);
        const map = JSON.parse(await fs.promises.readFile(mapPath, 'utf-8'));
        return { code, map };
      } catch {
        return null;
      }
    },
  };
}

function excludeMsw() {
  return {
    name: 'exclude-msw',
    resolveId(source) {
      return source === 'virtual-module' ? source : null;
    },
    renderStart(outputOptions, _inputOptions) {
      const outDir = outputOptions.dir;
      if (!outDir.includes('storybook')) {
        const msWorker = path.resolve(outDir, 'mockServiceWorker.js');
        fs.rm(msWorker, () => console.log(`Deleted ${msWorker}`));
      }
    },
  };
}

export default ({ mode }) => {
  process.env = { ...process.env, ...loadEnv(mode, `${process.cwd()}/envDir/k9`) };
  return defineConfig({
    server: {
      port: 9000,
      proxy: {
        '/k9/formidling/dokumentdata': createProxy(process.env.APP_URL_K9FORMIDLING_DD || 'http://localhost:8294'),
        '/k9/formidling': createProxy(process.env.APP_URL_K9FORMIDLING || 'http://localhost:8290'),
        '/k9/sak': {
          target: process.env.APP_URL_SAK || 'http://localhost:8080',
          changeOrigin: !!process.env.APP_URL_SAK,
          ws: false,
          secure: false,
          configure: proxy => {
            proxy.on('proxyRes', (proxyRes, req, res) => {
              if (proxyRes.headers.location && proxyRes.headers.location.startsWith(process.env.APP_URL_SAK)) {
                // eslint-disable-next-line no-param-reassign, prefer-destructuring
                proxyRes.headers.location = proxyRes.headers.location.split(process.env.APP_URL_SAK)[1];
              }
              if (proxyRes.statusCode === 401) {
                // eslint-disable-next-line no-param-reassign
                proxyRes.headers.location = '/k9/sak/resource/login';
              }
            });
          },
        },
        '/k9/oppdrag': createProxy(process.env.APP_URL_K9OPPDRAG || 'http://localhost:8070'),
        '/k9/klage': createProxy(process.env.APP_URL_KLAGE || 'http://localhost:8701'),
        '/k9/tilbake': createProxy(process.env.APP_URL_K9TILBAKE || 'http://localhost:8030'),
        '/k9/endringslogg': createProxy(
          process.env.ENDRINGSLOGG_URL || 'https://endringslogg.intern.dev.nav.no',
          {
            '^/k9/endringslogg': '',
          },
        ),
      },
    },
    base: process.env.VITE_CDN_BASE_URL ?? '/k9/web',
    publicDir: './public',
    resolve: {
      dedupe: ['react', 'react-dom'],
    },
    plugins: [
      tailwindcss(),
      react({
        include: [/\.jsx$/, /\.tsx?$/],
      }),
      svgr(),
      excludeMsw(),
    ],
    esbuild: {
      charset: 'utf8',
    },
    build: {
      // Relative to the root
      outDir: './dist/k9/web',
      sourcemap: true,
      rolldownOptions: {
        external: [
          "mockServiceWorker.js"
        ],
        plugins: [nodeSourcemapsPlugin()],
        output: {
          sourcemapBaseUrl: process.env.VITE_CDN_BASE_URL,
          manualChunks(id) {
            if (id.includes('@navikt/diagnosekoder')) {
              return 'diagnosekoder';
            }
          }
        }
      },
    },
    test: {
      server: {
        deps: {
          inline: [
            '@navikt/k9-sak-typescript-client',
            '@navikt/ung-sak-typescript-client',
            '@navikt/k9-klage-typescript-client',
            '@navikt/k9-tilbake-typescript-client',
            '@navikt/ung-tilbake-typescript-client',
          ],
        },
      },
      environment: 'happy-dom',
      css: {
        modules: {
          classNameStrategy: 'non-scoped',
          localsConvention: 'camelCase'
        },
      },
      globals: true,
      watch: false,
      testTimeout: 15000,
      onConsoleLog(log) {
        // if (log.includes('Warning: ReactDOM.render is no longer supported in React 18.')) return false
        return !log.includes(
          'Download the React DevTools for a better development experience: https://reactjs.org/link/react-devtools',
        );
      },
      projects: [
        {
          extends: true,
          test: {
            name: 'v2',
            include: ['packages/v2/**/*.{spec,test}.{ts,tsx}'],
            setupFiles: ['./vitest-setup-base.ts'],
          },
        },
        {
          extends: true,
          test: {
            name: 'test',
            exclude: ['**/node_modules/**', '**/.git/**', 'packages/v2/**'],
            setupFiles: ['./vitest-setup.ts'],
          },
        },
        {
          extends: true,
          plugins: [
            storybookTest({
              configDir: path.resolve('.storybook'),
              storybookScript: 'yarn storybook',
              storybookUrl: 'http://127.0.0.1:9001',
            }),
          ],
          test: {
            name: 'storybook',
            exclude: defaultExclude,
            testTimeout: 30000,
            api: {
              host: '127.0.0.1',
              port: 23315,
              strictPort: true,
            },
            browser: {
              enabled: true,
              headless: true,
              provider: playwright({}),
              instances: [{ browser: 'chromium' }],
            },
            env: {
              VITE_LOCAL_STORYBOOK: 'true',
            },
          },
        },
      ],
    },
  });
};
