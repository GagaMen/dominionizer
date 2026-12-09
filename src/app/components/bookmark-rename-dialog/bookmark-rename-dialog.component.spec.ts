import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { MatInputHarness } from '@angular/material/input/testing';
import { MatButtonHarness } from '@angular/material/button/testing';

import { BookmarkRenameDialogComponent } from './bookmark-rename-dialog.component';
import { injectSpy, SpyObj } from 'src/testing/spy-obj';

describe('BookmarkRenameDialogComponent', () => {
    let fixture: ComponentFixture<BookmarkRenameDialogComponent>;
    let harnessLoader: HarnessLoader;
    let dialogRefSpy: SpyObj<MatDialogRef<BookmarkRenameDialogComponent, string>>;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [BookmarkRenameDialogComponent],
            providers: [
                { provide: MAT_DIALOG_DATA, useValue: { name: 'Game night' } },
                { provide: MatDialogRef, useValue: { close: vi.fn() } },
            ],
        });

        dialogRefSpy = injectSpy(MatDialogRef);
        fixture = TestBed.createComponent(BookmarkRenameDialogComponent);
        harnessLoader = TestbedHarnessEnvironment.loader(fixture);
        fixture.detectChanges();
    });

    describe('template', () => {
        it('should prefill text field with current name', async () => {
            const input = await harnessLoader.getHarness(MatInputHarness);

            const actual = await input.getValue();

            expect(actual).toBe('Game night');
        });

        it('with "Save" clicked should close with entered name', async () => {
            const input = await harnessLoader.getHarness(MatInputHarness);
            await input.setValue('Seaside only');
            const saveButton = await harnessLoader.getHarness(
                MatButtonHarness.with({ text: 'Save' }),
            );

            await saveButton.click();

            expect(dialogRefSpy.close).toHaveBeenCalledWith('Seaside only');
        });

        it('with "Cancel" clicked should close without result', async () => {
            const cancelButton = await harnessLoader.getHarness(
                MatButtonHarness.with({ text: 'Cancel' }),
            );

            await cancelButton.click();

            expect(dialogRefSpy.close).toHaveBeenCalledWith(undefined);
        });
    });
});
