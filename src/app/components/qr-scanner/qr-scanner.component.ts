import {
    Component,
    DestroyRef,
    ElementRef,
    PendingTasks,
    afterNextRender,
    inject,
    output,
    signal,
    viewChild,
} from '@angular/core';
import { QrDetector, QrDetectorService } from 'src/app/services/qr-detector.service';

/**
 * Shows the back camera and reports the text of each QR code it recognizes. The camera stays on
 * until the component is destroyed.
 */
@Component({
    selector: 'app-qr-scanner',
    templateUrl: './qr-scanner.component.html',
    styleUrls: ['./qr-scanner.component.scss'],
})
export class QrScannerComponent {
    private qrDetectorService = inject(QrDetectorService);
    private video = viewChild.required<ElementRef<HTMLVideoElement>>('video');

    /** Text of a recognized code, reported once until another code is recognized. */
    readonly scanned = output<string>();

    /** The camera or the decoder could not be started, scanning is not possible. */
    readonly unavailable = output<void>();

    /** The camera delivers frames, the video fades in. */
    readonly playing = signal(false);

    private stream: MediaStream | undefined;
    private animationFrame: number | undefined;
    private lastScannedText: string | undefined;
    private destroyed = false;

    constructor() {
        const pendingTasks = inject(PendingTasks);

        afterNextRender(() => {
            void pendingTasks.run(() => this.start());
        });

        inject(DestroyRef).onDestroy(() => {
            this.destroyed = true;
            if (this.animationFrame !== undefined) {
                cancelAnimationFrame(this.animationFrame);
            }
            this.stopCamera();
        });
    }

    private async start(): Promise<void> {
        const detector = await this.startCameraAndDetector();

        if (this.destroyed) {
            this.stopCamera();
            return;
        }

        if (detector === undefined) {
            this.stopCamera();
            this.unavailable.emit();
            return;
        }

        this.scanNextFrame(detector);
    }

    /**
     * Shows the camera in the video and creates the detector, or returns `undefined` without a
     * camera, without access to it, in an insecure context or with a decoder that failed to load.
     */
    private async startCameraAndDetector(): Promise<QrDetector | undefined> {
        try {
            // the decoder loads while the user answers the permission prompt; both are settled, so
            // a camera that was granted is stopped again when the decoder fails
            const [stream, detector] = await Promise.allSettled([
                navigator.mediaDevices.getUserMedia({
                    video: { facingMode: 'environment' },
                    audio: false,
                }),
                this.qrDetectorService.create(),
            ]);

            if (stream.status === 'rejected') {
                return undefined;
            }
            this.stream = stream.value;

            if (detector.status === 'rejected' || this.destroyed) {
                return undefined;
            }

            const video = this.video().nativeElement;
            // iOS plays a video inline only without sound
            video.muted = true;
            video.srcObject = stream.value;
            await video.play();

            return detector.value;
        } catch {
            return undefined;
        }
    }

    private scanNextFrame(detector: QrDetector): void {
        this.animationFrame = requestAnimationFrame(() => void this.scanFrame(detector));
    }

    private async scanFrame(detector: QrDetector): Promise<void> {
        const video = this.video().nativeElement;

        if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
            await this.detect(detector, video);
        }

        // one detection at a time, the next frame waits for the current one
        if (!this.destroyed) {
            this.scanNextFrame(detector);
        }
    }

    private async detect(detector: QrDetector, video: HTMLVideoElement): Promise<void> {
        let text: string | undefined;

        try {
            text = (await detector.detect(video))[0]?.rawValue;
        } catch {
            // a frame that cannot be read is skipped, the next one usually works
            return;
        }

        // a code stays in view for many frames, it is reported only once
        if (text === undefined || text === this.lastScannedText || this.destroyed) {
            return;
        }

        this.lastScannedText = text;
        this.scanned.emit(text);
    }

    private stopCamera(): void {
        this.stream?.getTracks().forEach((track: MediaStreamTrack) => track.stop());
        this.stream = undefined;
    }
}
