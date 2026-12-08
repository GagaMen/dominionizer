import { Component, PendingTasks, inject, signal } from '@angular/core';
import { MatButton } from '@angular/material/button';
import {
    MAT_DIALOG_DATA,
    MatDialogActions,
    MatDialogClose,
    MatDialogContent,
    MatDialogTitle,
} from '@angular/material/dialog';

export interface QrCodeDialogData {
    link: string;
}

/**
 * A QR code in units of one module: the dark modules as one path, the plate of the logo in its
 * middle and the size including the quiet zone.
 */
export interface QrCode {
    size: number;
    path: string;
    plate: { offset: number; size: number };
}

/** Light margin around the code in modules, the size the QR code standard asks for. */
const quietZone = 4;

/**
 * Share of the code width the logo plate covers. Error correction level H restores 30 % of the
 * code, the plate takes about 9 % of its area and leaves room for a scan from an angle.
 */
const plateShare = 0.3;

/** Shows a shared link as QR code that the other players scan with their camera app. */
@Component({
    selector: 'app-qr-code-dialog',
    imports: [MatButton, MatDialogActions, MatDialogClose, MatDialogContent, MatDialogTitle],
    templateUrl: './qr-code-dialog.component.html',
    styleUrls: ['./qr-code-dialog.component.scss'],
})
export class QrCodeDialogComponent {
    private readonly link = inject<QrCodeDialogData>(MAT_DIALOG_DATA).link;

    readonly qrCode = signal<QrCode | undefined>(undefined);

    constructor() {
        // the library is loaded with the first dialog, so it does not grow the main bundle
        inject(PendingTasks).run(async () => {
            const { default: qrcode } = await import('qrcode-generator');
            const code = qrcode(0, 'H');
            code.addData(this.link);
            code.make();

            this.qrCode.set(
                toQrCode(code.getModuleCount(), (row, column) => code.isDark(row, column)),
            );
        });
    }
}

function toQrCode(moduleCount: number, isDark: (row: number, column: number) => boolean): QrCode {
    // the module count is odd, an odd plate size centers the plate on whole modules
    const plateSize = Math.floor((moduleCount * plateShare - 1) / 2) * 2 + 1;
    let path = '';

    // one rectangle per run of dark modules keeps the path short
    for (let row = 0; row < moduleCount; row++) {
        let column = 0;

        while (column < moduleCount) {
            if (!isDark(row, column)) {
                column++;
                continue;
            }

            const start = column;
            while (column < moduleCount && isDark(row, column)) {
                column++;
            }
            path += `M${start + quietZone} ${row + quietZone}h${column - start}v1h${start - column}z`;
        }
    }

    return {
        size: moduleCount + 2 * quietZone,
        path,
        plate: { offset: quietZone + (moduleCount - plateSize) / 2, size: plateSize },
    };
}
