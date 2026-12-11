import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const sourceDir = dirname(fileURLToPath(import.meta.url));
const outfile = process.argv[2] ?? join(sourceDir, "voice.bundle.js");
let compatibilityApplied = false;

await build({
  entryPoints: [join(sourceDir, "voice.mjs")],
  outfile,
  bundle: true,
  platform: "browser",
  format: "esm",
  target: ["chrome109", "safari16.4"],
  minify: true,
  legalComments: "external",
  plugins: [{
    name: "elevenlabs-webview-microphone-permission",
    setup(bundler) {
      bundler.onLoad({ filter: /[\\/]@elevenlabs[\\/]client[\\/]dist[\\/]platform[\\/]web[\\/]input\.js$/ }, async ({ path }) => {
        const packageRoot = dirname(dirname(dirname(dirname(path))));
        const pkg = JSON.parse(await readFile(join(packageRoot, "package.json"), "utf8"));
        const code = await readFile(path, "utf8");
        const declaration = /const permissions = await navigator\.permissions\.query\(\{\s*name: "microphone",\s*\}\);/g;
        if (pkg.version !== "1.40.1" || [...code.matchAll(declaration)].length !== 1) {
          throw new Error("Review the microphone adapter against the installed ElevenLabs client before building.");
        }
        compatibilityApplied = true;
        const adapter = JSON.stringify(join(sourceDir, "microphone-permission.mjs"));
        return {
          contents: `import { observeMicrophonePermission } from ${adapter};\n` +
            code.replace(declaration, "const permissions = await observeMicrophonePermission(inputStream);"),
          loader: "js",
          resolveDir: dirname(path),
        };
      });
    },
  }],
});

if (!compatibilityApplied) throw new Error("The expected ElevenLabs input module was not bundled.");
