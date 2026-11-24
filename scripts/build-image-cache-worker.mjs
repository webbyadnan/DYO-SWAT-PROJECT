import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import ts from 'typescript'

const sourcePath = resolve('src/serviceWorker/imageCacheWorker.ts')
const outputPath = resolve('dist/image-cache-sw.js')
const source = await readFile(sourcePath, 'utf8')
const result = ts.transpileModule(source, {
  compilerOptions: {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    removeComments: true,
  },
  fileName: sourcePath,
  reportDiagnostics: true,
})

const errors = (result.diagnostics ?? []).filter(diagnostic => diagnostic.category === ts.DiagnosticCategory.Error)
if (errors.length) {
  throw new Error(`Image cache worker compilation failed with ${errors.length} error(s).`)
}

await writeFile(outputPath, result.outputText, 'utf8')
console.log('Production image cache worker generated in dist/image-cache-sw.js.')
