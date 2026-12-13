import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { defineConfig } from 'vite'

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))

const banner = `/*! uams-iframe-resizer ${version} | MIT License | https://github.com/UAMS-Web/uams-iframe-resizer */`

// The build runs once for each built file, so that each has its own entry and export shape.
const OUTPUTS = {
  iife: { entry: 'src/global.js', file: 'uams-iframe-resizer.js', format: 'iife' },
  es: { entry: 'src/index.js', file: 'uams-iframe-resizer.esm.js', format: 'es' },
  child: { entry: 'src/child-global.js', file: 'uams-iframe-resizer-child.js', format: 'iife' },
}
const output = OUTPUTS[process.env.FORMAT] ?? OUTPUTS.iife

/** Writes dist/manifest.json: the version and the hashes a host can pin each built file by. */
function manifest() {
  return {
    name: 'manifest',
    closeBundle() {
      const files = {}
      for (const { file: name } of Object.values(OUTPUTS)) {
        let bytes
        try {
          bytes = readFileSync(new URL(`./dist/${name}`, import.meta.url))
        } catch (error) {
          // An earlier build runs before the later files exist.
          if (error.code === 'ENOENT') continue
          throw error
        }
        files[name] = {
          integrity: `sha384-${createHash('sha384').update(bytes).digest('base64')}`,
          sha256: createHash('sha256').update(bytes).digest('hex'),
        }
      }
      writeFileSync(
        new URL('./dist/manifest.json', import.meta.url),
        `${JSON.stringify({ version, files }, null, 2)}\n`,
      )
    },
  }
}

export default defineConfig({
  define: { __VERSION__: JSON.stringify(version) },
  build: {
    emptyOutDir: output === OUTPUTS.iife,
    target: 'es2020',
    minify: 'oxc',
    lib: {
      entry: output.entry,
      // The child script exports nothing, so no variable of this name is declared for it.
      name: 'uamsIframeResize',
      formats: [output.format],
      fileName: () => output.file,
    },
    rollupOptions: {
      output: {
        // Added after minifying, which drops a comment added before it.
        postBanner: banner,
        exports: output === OUTPUTS.iife ? 'default' : output === OUTPUTS.es ? 'named' : 'none',
      },
    },
  },
  plugins: [manifest()],
})
