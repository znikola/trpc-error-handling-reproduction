import { build } from 'esbuild';
import {
  SourceTextModule,
  SyntheticModule,
  createContext,
  type ModuleLinker,
} from 'node:vm';

// 1. Bundle the server code into a single ESM string
const result = await build({
  entryPoints: ['src/server.ts'],
  // only procedures are executed in the VM
  external: ['@trpc/server', '@trpc/server/*', 'fastify'],
  bundle: true,
  format: 'esm',
  platform: 'node',
  target: 'es2022',
  write: false,
});
const code = result.outputFiles[0].text;

// 2. Create a VM context with frozen global/globalThis
const vmContext = createContext({
  console,
  global: Object.freeze({}),
  globalThis: Object.freeze({}),
});

// 3. Linker: resolve bare specifiers to real Node modules
const linker: ModuleLinker = async (specifier) => {
  const mod = await import(specifier);
  const exportNames = Object.keys(mod);

  return new SyntheticModule(
    exportNames,
    function () {
      exportNames.forEach((key) => this.setExport(key, mod[key]));
    },
    { context: vmContext },
  );
};

// 4. Run the bundled code (procedures) in the VM
const m = new SourceTextModule(code, {
  identifier: '<my-vm>',
  context: vmContext,
});

await m.link(linker);
await m.evaluate();
