import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, loadEnv, type Plugin} from 'vite';

function lucideDirectImports(): Plugin {
  const exportMap = new Map<string, string>();
  const lucideEntryPath = path.resolve(
    __dirname,
    'node_modules/lucide-react/dist/esm/lucide-react.js'
  );
  if (fs.existsSync(lucideEntryPath)) {
    const content = fs.readFileSync(lucideEntryPath, 'utf8');
    for (const match of content.matchAll(
      /export\s*\{([^}]+)\}\s*from\s*'(\.\/icons\/[^']+)';/g
    )) {
      const iconPath = match[2].replace(/^\.\//, '');
      for (const part of match[1].split(',')) {
        const asMatch = part.trim().match(/default\s+as\s+(\w+)/);
        if (asMatch) {
          exportMap.set(asMatch[1], `lucide-react/dist/esm/${iconPath}`);
        }
      }
    }
  }

  return {
    name: 'lucide-direct-imports',
    apply: 'build',
    enforce: 'pre',
    transform(code, id) {
      if (exportMap.size === 0) return null;
      if (!code.includes('lucide-react') || id.includes('node_modules')) return null;
      if (!/\.(?:ts|tsx|js|jsx)$/.test(id)) return null;

      let changed = false;
      const transformed = code.replace(
        /import\s+(type\s+)?\{([^}]+)\}\s*from\s*['"]lucide-react['"];?/g,
        (fullMatch, typeKeyword: string | undefined, specifiers: string) => {
          if (typeKeyword) return fullMatch;
          const directLines: string[] = [];
          const remaining: string[] = [];

          for (const raw of specifiers.split(',')) {
            const cleaned = raw.trim();
            if (!cleaned) continue;
            if (cleaned.startsWith('type ')) {
              remaining.push(cleaned);
              continue;
            }
            const [origRaw, localRaw] = cleaned.split(/\s+as\s+/);
            const orig = origRaw.trim();
            const local = (localRaw || orig).trim();
            const target = exportMap.get(orig);
            if (target) {
              directLines.push(`import ${local} from '${target}';`);
            } else {
              remaining.push(cleaned);
            }
          }

          if (directLines.length === 0) return fullMatch;
          changed = true;
          if (remaining.length > 0) {
            directLines.push(`import { ${remaining.join(', ')} } from 'lucide-react';`);
          }
          return directLines.join('\n');
        }
      );

      return changed ? { code: transformed, map: null } : null;
    },
  };
}

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, '.', '');
  return {
    plugins: [
      lucideDirectImports(),
      react(),
      tailwindcss(),
    ],
    define: {
      'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY),
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      target: 'es2020',
      reportCompressedSize: false,
      chunkSizeWarningLimit: 900,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return undefined;
            if (id.includes('firebase')) return 'vendor-firebase';
            if (id.includes('react-router') || id.includes('/react/') || id.includes('/react-dom/')) {
              return 'vendor-react';
            }
            if (id.includes('lucide-react')) return 'vendor-icons';
            if (id.includes('motion') || id.includes('framer-motion')) return 'vendor-motion';
            return undefined;
          },
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
    },
  };
});
