#!/usr/bin/env node
/**
 * Empaqueta el proyecto completo de Curileta, sus assets (apps/web/public),
 * el esquema SQL consolidado y el instalador web en dist/curileta-installer/
 * listo para desplegar en cualquier otro hosting o servidor Node.js.
 */
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const rootDir = path.resolve(process.cwd());
const outDir = path.join(rootDir, 'dist', 'curileta-installer');
const migrationsDir = path.join(rootDir, 'supabase', 'migrations');

if (existsSync(outDir)) {
  rmSync(outDir, { recursive: true, force: true });
}
mkdirSync(outDir, { recursive: true });

// 1. Copy full project source & assets excluding build/cache/node_modules
const includeDirs = ['apps', 'packages', 'supabase', 'scripts'];
for (const dir of includeDirs) {
  const src = path.join(rootDir, dir);
  if (!existsSync(src)) continue;
  cpSync(src, path.join(outDir, dir), {
    recursive: true,
    filter: (source) => {
      const base = path.basename(source);
      if (base === 'node_modules' || base === '.next' || base === '.turbo' || base === 'dist' || base.startsWith('._')) {
        return false;
      }
      return true;
    },
  });
}

for (const file of ['package.json', 'package-lock.json', 'tsconfig.json']) {
  const src = path.join(rootDir, file);
  if (existsSync(src)) cpSync(src, path.join(outDir, file));
}

// 2. Generate consolidated schema-bundle.sql
if (existsSync(migrationsDir)) {
  const files = readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort((a, b) => a.localeCompare(b));
  const sqlBundle = files
    .map((f) => `-- Migration: ${f}\n${readFileSync(path.join(migrationsDir, f), 'utf8').trim()}\n`)
    .join('\n');
  writeFileSync(path.join(outDir, 'schema-bundle.sql'), sqlBundle, 'utf8');
}

// 3. Write quickstart guide
const guide = `Las Aventuras de Curileta - Paquete Instalador Portatil
=======================================================

1. Crea tu proyecto en Supabase y ejecuta schema-bundle.sql en el SQL Editor.
2. Ejecuta: npm ci && npm run build --workspace=web && npm run start --workspace=web
3. Abre http://localhost:3000/install en tu navegador para configurar las variables de entorno,
   verificar las tablas e importar tu archivo curileta-backup-*.json.
4. Copia el .env.production generado al directorio raiz de apps/web y reinicia el servidor.
`;
writeFileSync(path.join(outDir, 'README-INSTALL.txt'), guide, 'utf8');

console.log(`Paquete instalador generado en: ${outDir}`);
