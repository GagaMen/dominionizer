import { execSync } from 'child_process';
import type { ExecSyncOptions } from 'child_process';
import { createHash } from 'crypto';
import { readFileSync } from 'fs';
import { join } from 'path';
import { ZXING_WASM_SHA256 } from 'barcode-detector/ponyfill';

const execSyncOptions: ExecSyncOptions = { stdio: 'inherit' };
const languages = [
    'chinese',
    'czech',
    'dutch',
    'finnish',
    'french',
    'german',
    'greek',
    'hebrew',
    'hungarian',
    'italian',
    'japanese',
    'korean',
    'norwegian',
    'polish',
    'romanian',
    'russian',
    'spanish',
    'swedish',
];

console.info(`Generate bundle for language 'english'.`);
execSync('ng build', execSyncOptions);
// every language copies the same file, so the first bundle tells before the others are built
verifyZxingWasm('dist/browser/en');

for (const language of languages) {
    console.info(`\nGenerate bundle for language '${language}'.`);
    execSync(
        `ng build --configuration production,${language} --no-delete-output-path`,
        execSyncOptions,
    );
}

/**
 * Fails the build when a bundle lacks the WebAssembly file of the QR decoder or holds another
 * version than `barcode-detector` expects. `angular.json` copies it from `zxing-wasm`, a dependency
 * of `barcode-detector`, and a missing or mismatched file would only break scanning at runtime.
 */
function verifyZxingWasm(bundlePath: string): void {
    const wasmPath = join(bundlePath, 'assets/zxing/zxing_reader.wasm');
    let hash: string;

    try {
        hash = createHash('sha256').update(readFileSync(wasmPath)).digest('hex');
    } catch {
        throw new Error(`${wasmPath} is missing, check the asset of zxing-wasm in angular.json.`);
    }

    if (hash !== ZXING_WASM_SHA256) {
        throw new Error(
            `${wasmPath} does not match the zxing-wasm version barcode-detector expects.`,
        );
    }

    console.info('Verified the WebAssembly file of the QR decoder.');
}
