import { Component, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import {
    MatDialogActions,
    MatDialogClose,
    MatDialogContent,
    MatDialogRef,
    MatDialogTitle,
} from '@angular/material/dialog';
import { MatError, MatFormField, MatHint, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { SetSnapshot } from 'src/app/models/set-snapshot';
import { ShareService } from 'src/app/services/share.service';

/** Asks for a shared link or code and closes with its snapshot, or without a result on cancel. */
@Component({
    selector: 'app-load-from-code-dialog',
    imports: [
        ReactiveFormsModule,
        MatButton,
        MatDialogActions,
        MatDialogClose,
        MatDialogContent,
        MatDialogTitle,
        MatError,
        MatFormField,
        MatHint,
        MatInput,
        MatLabel,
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

    load(): void {
        const snapshot = this.shareService.parse(this.form.controls.code.value);

        if (snapshot === undefined) {
            // the error goes away with the next input, which validates the control again
            this.form.controls.code.setErrors({ invalidCode: true });
            return;
        }

        this.dialogRef.close(snapshot);
    }
}
