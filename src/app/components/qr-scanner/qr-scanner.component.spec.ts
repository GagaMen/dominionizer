import { ComponentFixture, TestBed } from '@angular/core/testing';

import { QrScannerComponent } from './qr-scanner.component';
import { QrDetector, QrDetectorService } from 'src/app/services/qr-detector.service';
import { injectSpy, SpyObj } from 'src/testing/spy-obj';

describe('QrScannerComponent', () => {
    let fixture: ComponentFixture<QrScannerComponent>;
    let qrDetectorServiceSpy: SpyObj<QrDetectorService>;
    let detectorSpy: SpyObj<QrDetector>;
    let trackSpy: SpyObj<MediaStreamTrack>;
    let getUserMediaSpy: ReturnType<typeof vi.fn>;
    let animationFrames: FrameRequestCallback[];
    let scanned: string[];
    let unavailableCount: number;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [QrScannerComponent],
            providers: [{ provide: QrDetectorService, useValue: { create: vi.fn() } }],
        });

        detectorSpy = { detect: vi.fn() };
        detectorSpy.detect.mockResolvedValue([]);
        qrDetectorServiceSpy = injectSpy(QrDetectorService);
        qrDetectorServiceSpy.create.mockResolvedValue(detectorSpy);

        trackSpy = { stop: vi.fn() } as unknown as SpyObj<MediaStreamTrack>;
        getUserMediaSpy = vi.fn().mockResolvedValue({ getTracks: () => [trackSpy] });
        vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: getUserMediaSpy } });

        // jsdom plays no video, the scanner sees a video that has a frame
        vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
        vi.spyOn(HTMLMediaElement.prototype, 'readyState', 'get').mockReturnValue(
            HTMLMediaElement.HAVE_ENOUGH_DATA,
        );

        animationFrames = [];
        vi.stubGlobal(
            'requestAnimationFrame',
            vi.fn((callback: FrameRequestCallback) => animationFrames.push(callback)),
        );
        vi.stubGlobal('cancelAnimationFrame', vi.fn());

        fixture = TestBed.createComponent(QrScannerComponent);
        scanned = [];
        unavailableCount = 0;
        fixture.componentInstance.scanned.subscribe((text: string) => scanned.push(text));
        fixture.componentInstance.unavailable.subscribe(() => unavailableCount++);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    async function start(): Promise<void> {
        fixture.detectChanges();
        await fixture.whenStable();
    }

    // Angular requests animation frames as well, so every pending frame runs; the detection of a
    // frame finishes before the next macrotask
    async function runNextFrame(): Promise<void> {
        animationFrames.splice(0).forEach((frame: FrameRequestCallback) => frame(0));

        await new Promise((resolve) => setTimeout(resolve));
    }

    function detectInNextFrame(rawValues: string[]): void {
        detectorSpy.detect.mockResolvedValueOnce(
            rawValues.map((rawValue: string) => ({ rawValue })),
        );
    }

    describe('template', () => {
        it('should ask for back camera without sound', async () => {
            await start();

            expect(getUserMediaSpy).toHaveBeenCalledWith({
                video: { facingMode: 'environment' },
                audio: false,
            });
        });

        it('should show camera in muted video', async () => {
            await start();
            const video = fixture.nativeElement.querySelector('video') as HTMLVideoElement;

            const actual = video.muted;

            expect(actual).toBe(true);
            expect(video.play).toHaveBeenCalled();
        });

        it('with code in frame should report its text', async () => {
            await start();
            detectInNextFrame(['https://dominionizer.app/share/ARTlAbUB']);

            await runNextFrame();

            expect(scanned).toEqual(['https://dominionizer.app/share/ARTlAbUB']);
        });

        it('with frame without code should report nothing', async () => {
            await start();
            detectInNextFrame([]);

            await runNextFrame();

            expect(scanned).toEqual([]);
        });

        it('with same code in several frames should report it once', async () => {
            await start();
            detectInNextFrame(['ARTlAbUB']);
            detectInNextFrame(['ARTlAbUB']);

            await runNextFrame();
            await runNextFrame();

            expect(scanned).toEqual(['ARTlAbUB']);
        });

        it('with other code after first should report both', async () => {
            await start();
            detectInNextFrame(['first']);
            detectInNextFrame(['second']);

            await runNextFrame();
            await runNextFrame();

            expect(scanned).toEqual(['first', 'second']);
        });

        it('with frame that fails to decode should go on with next frame', async () => {
            await start();
            detectorSpy.detect.mockRejectedValueOnce(new Error('frame not readable'));
            detectInNextFrame(['ARTlAbUB']);

            await runNextFrame();
            await runNextFrame();

            expect(scanned).toEqual(['ARTlAbUB']);
        });

        it('with video without frame yet should wait for it', async () => {
            vi.spyOn(HTMLMediaElement.prototype, 'readyState', 'get').mockReturnValue(
                HTMLMediaElement.HAVE_METADATA,
            );
            await start();

            await runNextFrame();
            await runNextFrame();

            expect(detectorSpy.detect).not.toHaveBeenCalled();
        });

        it('with camera access denied should report unavailable', async () => {
            getUserMediaSpy.mockRejectedValue(new DOMException('denied', 'NotAllowedError'));

            await start();
            await runNextFrame();

            expect(unavailableCount).toBe(1);
            expect(detectorSpy.detect).not.toHaveBeenCalled();
        });

        it('without camera API should report unavailable', async () => {
            vi.stubGlobal('navigator', {});

            await start();

            expect(unavailableCount).toBe(1);
        });

        it('with decoder failing to load should stop camera and report unavailable', async () => {
            qrDetectorServiceSpy.create.mockRejectedValue(new Error('no WebAssembly'));

            await start();

            expect(trackSpy.stop).toHaveBeenCalled();
            expect(unavailableCount).toBe(1);
        });

        it('with component destroyed should stop camera and scanning', async () => {
            await start();

            fixture.destroy();

            expect(trackSpy.stop).toHaveBeenCalled();
            expect(cancelAnimationFrame).toHaveBeenCalled();
        });
    });
});
