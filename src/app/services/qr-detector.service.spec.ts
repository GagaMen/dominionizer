import { TestBed } from '@angular/core/testing';

import { QrDetectorService } from './qr-detector.service';

const ponyfillMock = vi.hoisted(() => ({
    BarcodeDetector: vi.fn(),
    prepareZXingModule: vi.fn(),
}));

vi.mock('barcode-detector/ponyfill', () => ponyfillMock);

describe('QrDetectorService', () => {
    let qrDetectorService: QrDetectorService;

    beforeEach(() => {
        TestBed.configureTestingModule({});

        qrDetectorService = TestBed.inject(QrDetectorService);
        ponyfillMock.BarcodeDetector.mockReset();
        ponyfillMock.prepareZXingModule.mockReset().mockResolvedValue({});
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    function stubNativeDetector(supportedFormats: string[]): ReturnType<typeof vi.fn> {
        const nativeDetector = Object.assign(vi.fn(), {
            getSupportedFormats: vi.fn().mockResolvedValue(supportedFormats),
        });
        vi.stubGlobal('BarcodeDetector', nativeDetector);

        return nativeDetector;
    }

    describe('create', () => {
        it('with native detector for QR codes should create it', async () => {
            const nativeDetector = stubNativeDetector(['ean_13', 'qr_code']);

            const actual = await qrDetectorService.create();

            expect(actual).toBeInstanceOf(nativeDetector);
            expect(nativeDetector).toHaveBeenCalledWith({ formats: ['qr_code'] });
            expect(ponyfillMock.prepareZXingModule).not.toHaveBeenCalled();
        });

        it('with native detector without QR codes should create ponyfill', async () => {
            stubNativeDetector(['ean_13']);

            const actual = await qrDetectorService.create();

            expect(actual).toBeInstanceOf(ponyfillMock.BarcodeDetector);
            expect(ponyfillMock.BarcodeDetector).toHaveBeenCalledWith({ formats: ['qr_code'] });
        });

        it('without native detector should create ponyfill after its decoder loaded', async () => {
            vi.stubGlobal('BarcodeDetector', undefined);

            const actual = await qrDetectorService.create();

            expect(actual).toBeInstanceOf(ponyfillMock.BarcodeDetector);
            expect(ponyfillMock.prepareZXingModule).toHaveBeenCalledWith(
                expect.objectContaining({ fireImmediately: true }),
            );
        });

        it('without native detector should load WebAssembly file from assets of app', async () => {
            vi.stubGlobal('BarcodeDetector', undefined);
            const expected = new URL('assets/zxing/zxing_reader.wasm', document.baseURI).href;
            await qrDetectorService.create();
            const { locateFile } = ponyfillMock.prepareZXingModule.mock.calls[0][0].overrides;

            const actual = locateFile('zxing_reader.wasm', 'https://cdn.example/');

            expect(actual).toBe(expected);
        });
    });
});
