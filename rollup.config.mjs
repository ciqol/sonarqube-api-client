import typescript from '@rollup/plugin-typescript';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { defineConfig } from 'rollup';

export default defineConfig({
  input: 'src/index.ts',
  output: [
    { file: 'dist/index.cjs.js', format: 'cjs', strict: true },
    { file: 'dist/index.esm.js', format: 'esm', strict: true },
  ],
  plugins: [
    typescript({
      tsconfig: 'tsconfig.build.json',
    }),
    {
      name: 'modify-package-json',
      async generateBundle(opts) {
        const srcPackageJsonPath = resolve(import.meta.dirname, 'package.json');
        const dstPackageJsonPath = join(import.meta.dirname, 'dist', 'package.json');
        const isPackageJsonExists = existsSync(dstPackageJsonPath);
        let packageJson = {};
        if (!isPackageJsonExists) {
          const content = readFileSync(srcPackageJsonPath, { encoding: 'utf-8' });
          Object.assign(packageJson, JSON.parse(content));
          delete packageJson.devDependencies;
          delete packageJson.scripts;
          delete packageJson.private;
          delete packageJson.type; // to support both CJS & ESM
          packageJson.types = 'index.d.ts';
          const dist = dirname(dstPackageJsonPath);
          mkdirSync(dist, { recursive: true });
          for (const file of ['README.md', 'LICENSE']) {
            copyFileSync(join(import.meta.dirname, file), join(dist, file));
          }
        } else {
          const content = readFileSync(dstPackageJsonPath, { encoding: 'utf-8' });
          Object.assign(packageJson, JSON.parse(content));
        }

        const filename = opts.file.replace(/\/?dist\//, '');
        if (opts.format === 'es') {
          packageJson.module = filename;
        } else if (opts.format === 'cjs') {
          packageJson.main = filename;
        }

        writeFileSync(dstPackageJsonPath, JSON.stringify(packageJson, null, 2));
      },
    },
  ],
});
