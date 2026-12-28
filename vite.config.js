import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Provides `virtual:small-images`: the PNGs in public/images that have an up-to-date small copy
// in public/images-small (made by scripts/make-small-images.py). A PNG that changed since its copy
// was made is left out, so the phone layout shows the new PNG instead of an old copy.
function smallImages() {
  const id = 'virtual:small-images'
  const resolvedId = '\0' + id
  let publicDir

  function upToDate() {
    const manifestFile = join(publicDir, 'images-small', 'manifest.json')
    if (!existsSync(manifestFile)) return []
    return Object.entries(JSON.parse(readFileSync(manifestFile, 'utf8')))
      .filter(([name, sha]) => {
        const png = join(publicDir, 'images', name)
        const small = join(publicDir, 'images-small', name.replace(/\.png$/, '.webp'))
        return existsSync(png) && existsSync(small) && createHash('sha1').update(readFileSync(png)).digest('hex') === sha
      })
      .map(([name]) => name)
  }

  return {
    name: 'small-images',
    configResolved(config) {
      publicDir = config.publicDir
    },
    resolveId(source) {
      if (source === id) return resolvedId
    },
    load(loaded) {
      if (loaded === resolvedId) return `export default ${JSON.stringify(upToDate())}`
    },
    configureServer(server) {
      // Check again on the next page load after an image changes.
      server.watcher.on('all', (_event, file) => {
        const module = server.moduleGraph.getModuleById(resolvedId)
        if (module && file.replaceAll('\\', '/').includes('/public/images')) server.moduleGraph.invalidateModule(module)
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), smallImages()],
})
