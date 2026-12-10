import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButton, MatIconButton } from '@angular/material/button';
import {
    MatDialogActions,
    MatDialogClose,
    MatDialogContent,
    MatDialogRef,
    MatDialogTitle,
} from '@angular/material/dialog';
import { MatError, MatFormField, MatHint, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { SetSnapshot } from 'src/app/models/set-snapshot';
import { ShareService } from 'src/app/services/share.service';
import { QrScannerComponent } from '../qr-scanner/qr-scanner.component';

/**
 * Asks for a shared link or code, pasted or scanned as QR code, and closes with its snapshot, or
 * without a result on cancel.
 */
@Component({
    selector: 'app-load-from-code-dialog',
    imports: [
        ReactiveFormsModule,
        MatButton,
        MatIconButton,
        MatDialogActions,
        MatDialogClose,
        MatDialogContent,
        MatDialogTitle,
        MatError,
        MatFormField,
        MatHint,
        MatIcon,
        MatInput,
        MatLabel,
        MatSuffix,
        QrScannerComponent,
    ],
    templateUrl: './load-from-code-dialog.component.html',
    styleUrls: ['./load-from-code-dialog.component.scss'],
})
export class LoadFromCodeDialogComponent {
    private dialogRef =
        inject<MatDialogRef<LoadFromCodeDialogComponent, SetSnapshot>>(MatDialogRef);
    private shareService = inject(ShareService);

    readonly form = new FormGroup({
        code: new FormControl('', { nonNullable: true }),
    });

    readonly scanning = signal(false);

    readonly scanLabel = $localize`Scan QR code`;

    readonly stopScanningLabel = $localize`Stop scanning`;

    readonly cameraUnavailable = signal(false);

    /**
     * Starts or stops the scanner and keeps the keyboard of a phone closed, as it would cover the
     * camera preview. The toggle takes the focus from the field, since Safari does not focus a
     * tapped button, and the click does not reach the form field, which would focus the field.
     */
    toggleScanning(scanToggle: MatIconButton, event: MouseEvent): void {
        event.stopPropagation();
        scanToggle.focus();
        this.scanning.update((scanning: boolean) => !scanning);
    }

    load(): void {
        this.loadCode(this.form.controls.code.value);
    }

    /** Loads a scanned code like a pasted one, an invalid one leaves the scanner running. */
    loadScanned(text: string): void {
        this.loadCode(text);
    }

    onCameraUnavailable(): void {
        this.scanning.set(false);
        this.cameraUnavailable.set(true);
    }

    private loadCode(input: string): void {
        const snapshot = this.shareService.parse(input);

        if (snapshot === undefined) {
            // the error goes away with the next input, which validates the control again; a scan
            // does not touch the field, so it is marked touched to show the error
            this.form.controls.code.markAsTouched();
            this.form.controls.code.setErrors({ invalidCode: true });
            return;
        }

        this.dialogRef.close(snapshot);
    }
}
