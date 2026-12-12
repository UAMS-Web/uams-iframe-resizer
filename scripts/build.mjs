// Builds both formats of the parent script. One Node script, so the command is the same on Windows and Linux.
import { build } from 'vite'

for (const format of ['iife', 'es']) {
  process.env.FORMAT = format
  await build()
}
