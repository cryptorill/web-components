import { Config } from '@stencil/core';
import { reactOutputTarget } from '@stencil/react-output-target';
import { angularOutputTarget } from '@stencil/angular-output-target';
import { vueOutputTarget } from '@stencil/vue-output-target';

// The public name of this Stencil package. The framework wrappers are published
// as separate packages from packages/*, but they all import the custom elements
// from this package name.
const CORE_PACKAGE = '@cryptorill/web-components';

export const config: Config = {
  namespace: 'cryptorill-web-components',
  globalStyle: 'src/global/normalize.css',
  outputTargets: [
    {
      type: 'dist',
      esmLoaderPath: '../loader',
    },
    {
      type: 'dist-custom-elements',
      customElementsExportBehavior: 'auto-define-custom-elements',
      externalRuntime: false,
    },
    {
      type: 'docs-readme',
    },
    {
      type: 'www',
      serviceWorker: null, // disable service workers
      copy: [
        { src: '**/test/*.html' },
        // Serve the LLM discovery files at the demo root so AI assistants can
        // read them at https://demo.cryptorill.com/llms.txt and /llms-full.txt.
        { src: 'llms.txt' },
        { src: 'llms-full.txt' },
        // Favicon assets mirrored from the landing site.
        { src: 'favicon.ico' },
        { src: 'icon.png' },
        { src: 'apple-icon.png' },
      ],
    },
    // React output target -> packages/react-components
    reactOutputTarget({
      outDir: '../react-components/src/components/stencil-generated',
      stencilPackageName: CORE_PACKAGE,
      // Import the pure, side-effect-free modules so unused wrappers can be
      // tree-shaken instead of auto-registering every component.
      customElementsDir: 'tree-shakeable',
      // One module per wrapper instead of a single barrel.
      esModules: true,
    }),
    // Angular output target -> packages/angular-components
    angularOutputTarget({
      componentCorePackage: CORE_PACKAGE,
      directivesProxyFile: '../angular-components/src/lib/proxies.ts',
      // Standalone wrappers are the modern Angular default and do not force
      // consumers to declare a shared NgModule.
      outputType: 'standalone',
      customElementsDir: 'components',
      // One module per wrapper so unused wrappers can be tree-shaken.
      esModules: true,
    }),
    // Vue output target -> packages/vue-components
    vueOutputTarget({
      componentCorePackage: CORE_PACKAGE,
      // Import types from the per-component barrel (it re-exports JSX/Components)
      // and register components from the auto-defining component modules.
      customElementsDir: 'components',
      proxiesFile: '../vue-components/src/lib/components.ts',
      includeImportCustomElements: true,
    }),
    // Tree-shakeable barrel output (single side-effect-free export module).
    // This is what the package root (".") resolves to. Consumers call the
    // exported defineCustomElement* functions to register what they use.
    {
      type: 'dist-custom-elements',
      dir: 'dist/tree-shakeable',
      customElementsExportBehavior: 'single-export-module',
      externalRuntime: false,
    },
  ],
  testing: {
    browserHeadless: 'shell',
    // Only run component tests (exclude unit tests that use bun)
    testPathIgnorePatterns: ['/node_modules/', 'src/core/', 'src/utils/'],
  },
};
