import { Injectable } from '@angular/core';

/** The part of the `BarcodeDetector` API the scanner uses. */
export interface QrDetector {
    detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]>;
}

interface NativeBarcodeDetector {
    new (options: { formats: string[] }): QrDetector;
    getSupportedFormats(): Promise<string[]>;
}

/** Folder the build copies the WebAssembly file of the zxing decoder to, see `angular.json`. */
const zxingAssetPath = 'assets/zxing/';

/** Creates a detector for QR codes, the native one where the browser has it. */
@Injectable({
    providedIn: 'root',
})
export class QrDetectorService {
    async create(): Promise<QrDetector> {
        const nativeDetector = (globalThis as { BarcodeDetector?: NativeBarcodeDetector })
            .BarcodeDetector;

        if (
            nativeDetector !== undefined &&
            (await nativeDetector.getSupportedFormats()).includes('qr_code')
        ) {
            return new nativeDetector({ formats: ['qr_code'] });
        }

        // the decoder is loaded with the first scan, so it does not grow the main bundle
        const { BarcodeDetector, prepareZXingModule } = await import('barcode-detector/ponyfill');
        // the WebAssembly file comes from the app instead of a CDN, so the service worker caches it
        // for offline use; the base URI holds the language prefix of the bundle
        await prepareZXingModule({
            overrides: {
                locateFile: (path: string, prefix: string) =>
                    path.endsWith('.wasm')
                        ? new URL(zxingAssetPath + path, document.baseURI).href
                        : prefix + path,
            },
            fireImmediately: true,
        });

        return new BarcodeDetector({ formats: ['qr_code'] });
    }
}
