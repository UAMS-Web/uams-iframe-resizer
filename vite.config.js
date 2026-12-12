import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { defineConfig } from 'vite'

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))

const banner = `/*! uams-iframe-resizer ${version} | MIT License | https://github.com/UAMS-Web/uams-iframe-resizer */`

// The build runs twice, one format each, so that each format has its own entry and export shape.
const format = process.env.FORMAT === 'es' ? 'es' : 'iife'
const file = format === 'es' ? 'uams-iframe-resizer.esm.js' : 'uams-iframe-resizer.js'

/** Writes dist/manifest.json: the version and the hashes a host can pin each built file by. */
function manifest() {
  return {
    name: 'manifest',
    closeBundle() {
      const files = {}
      for (const name of ['uams-iframe-resizer.js', 'uams-iframe-resizer.esm.js']) {
        let bytes
        try {
          bytes = readFileSync(new URL(`./dist/${name}`, import.meta.url))
        } catch (error) {
          // The first of the two builds runs before the second file exists.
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
    emptyOutDir: format === 'iife',
    target: 'es2020',
    minify: 'oxc',
    lib: {
      entry: format === 'es' ? 'src/index.js' : 'src/global.js',
      name: 'uamsIframeResize',
      formats: [format],
      fileName: () => file,
    },
    rollupOptions: {
      output: {
        banner,
        exports: format === 'es' ? 'named' : 'default',
      },
    },
  },
  plugins: [manifest()],
})
