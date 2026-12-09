import { Component, output } from '@angular/core';

@Component({
    selector: 'app-qr-scanner',
    standalone: true,
    template: '',
})
export class QrScannerStubComponent {
    readonly scanned = output<string>();

    readonly unavailable = output<void>();
}
