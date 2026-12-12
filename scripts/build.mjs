// Builds both formats of the parent script, and the child script. One Node script, so the command is the same on Windows and Linux.
import { build } from 'vite'

for (const format of ['iife', 'es', 'child']) {
  process.env.FORMAT = format
  await build()
}
