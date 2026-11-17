const { existsSync, readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const root = path.join(__dirname, '..');
const extensions = ['.ts', '.tsx', '/index.ts', '/index.tsx'];

/** Resolves "@/..." and relative imports to a project TypeScript file. */
function resolveProjectFile(name, fromFile) {
  let base;
  if (name.startsWith('@/')) base = path.join(root, name.slice(2));
  else if (name.startsWith('./') || name.startsWith('../')) base = path.join(path.dirname(fromFile), name);
  else return null;
  for (const extension of ['', ...extensions]) {
    const candidate = base + extension;
    if (/\.tsx?$/.test(candidate) && existsSync(candidate)) return candidate;
  }
  return null;
}

/**
 * Loads a project TypeScript module in isolation. `mocks` replace imports by
 * their exact specifier; other project imports ("@/..." or relative) are
 * loaded for real with the same mocks, and packages come from node_modules.
 */
function loadModule(file, mocks = {}, cache = new Map()) {
  const filename = path.isAbsolute(file) ? file : path.join(root, file);
  if (cache.has(filename)) return cache.get(filename).exports;

  const code = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const module = { exports: {} };
  cache.set(filename, module);
  vm.runInNewContext(code, {
    module, exports: module.exports, console, URL, URLSearchParams, process, Buffer, TextEncoder, TextDecoder,
    require(name) {
      if (Object.hasOwn(mocks, name)) return mocks[name];
      if (name === 'server-only') return {};
      if (name === 'next/cache') return { unstable_cache: (fn) => fn };
      const projectFile = resolveProjectFile(name, filename);
      if (projectFile) return loadModule(projectFile, mocks, cache);
      return require(name);
    },
  }, { filename });
  return module.exports;
}

module.exports = { loadModule };
