import { readdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

function precacheSw(): Plugin {
  return {
    name: 'precache-sw',
    apply: 'build',
    async closeBundle() {
      const dist = path.resolve('dist')
      const files: string[] = []

      async function walk(dir: string) {
        const entries = await readdir(dir, { withFileTypes: true })
        for (const entry of entries) {
          if (entry.name.startsWith('.')) continue
          const full = path.join(dir, entry.name)
          if (entry.isDirectory()) await walk(full)
          else if (entry.name !== 'sw.js') files.push(full)
        }
      }

      await walk(dist)
      const urls = files.map((file) => './' + path.relative(dist, file).split(path.sep).join('/')).sort()
      const swPath = path.join(dist, 'sw.js')
      const sw = await readFile(swPath, 'utf8')
      const next = sw.replace('const PRECACHE = []', `const PRECACHE = ${JSON.stringify(urls)}`)
      if (next === sw) throw new Error('服务线程里没有 PRECACHE 标记')
      await writeFile(swPath, next)
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [react(), precacheSw()],
})
