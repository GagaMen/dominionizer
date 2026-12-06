import { Component, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import {
    MAT_DIALOG_DATA,
    MatDialogActions,
    MatDialogClose,
    MatDialogContent,
    MatDialogRef,
    MatDialogTitle,
} from '@angular/material/dialog';
import { MatFormField, MatHint, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';

export interface BookmarkRenameDialogData {
    name: string;
}

/** Asks for the new name of a bookmark and closes with it, or without a result on cancel. */
@Component({
    selector: 'app-bookmark-rename-dialog',
    imports: [
        ReactiveFormsModule,
        MatButton,
        MatDialogActions,
        MatDialogClose,
        MatDialogContent,
        MatDialogTitle,
        MatFormField,
        MatHint,
        MatInput,
        MatLabel,
    ],
    templateUrl: './bookmark-rename-dialog.component.html',
    styleUrls: ['./bookmark-rename-dialog.component.scss'],
})
export class BookmarkRenameDialogComponent {
    private dialogRef = inject<MatDialogRef<BookmarkRenameDialogComponent, string>>(MatDialogRef);

    readonly form = new FormGroup({
        name: new FormControl(inject<BookmarkRenameDialogData>(MAT_DIALOG_DATA).name, {
            nonNullable: true,
        }),
    });

    save(): void {
        this.dialogRef.close(this.form.controls.name.value);
    }
}
