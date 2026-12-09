import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialogRef } from '@angular/material/dialog';
import { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { MatInputHarness } from '@angular/material/input/testing';
import { MatButtonHarness } from '@angular/material/button/testing';
import { MatFormFieldHarness } from '@angular/material/form-field/testing';
import { when } from 'vitest-when';

import { LoadFromCodeDialogComponent } from './load-from-code-dialog.component';
import { ShareService } from 'src/app/services/share.service';
import { SetSnapshot } from 'src/app/models/set-snapshot';
import { injectSpy, SpyObj } from 'src/testing/spy-obj';
import { DataFixture } from 'src/testing/data-fixture';

describe('LoadFromCodeDialogComponent', () => {
    let fixture: ComponentFixture<LoadFromCodeDialogComponent>;
    let harnessLoader: HarnessLoader;
    let dialogRefSpy: SpyObj<MatDialogRef<LoadFromCodeDialogComponent, SetSnapshot>>;
    let shareServiceSpy: SpyObj<ShareService>;
    let dataFixture: DataFixture;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [LoadFromCodeDialogComponent],
            providers: [
                { provide: MatDialogRef, useValue: { close: vi.fn() } },
                { provide: ShareService, useValue: { parse: vi.fn() } },
            ],
        });

        dataFixture = new DataFixture();
        dialogRefSpy = injectSpy(MatDialogRef);
        shareServiceSpy = injectSpy(ShareService);
        shareServiceSpy.parse.mockReturnValue(undefined);
        fixture = TestBed.createComponent(LoadFromCodeDialogComponent);
        harnessLoader = TestbedHarnessEnvironment.loader(fixture);
        fixture.detectChanges();
    });

    async function submit(input: string): Promise<void> {
        await (await harnessLoader.getHarness(MatInputHarness)).setValue(input);
        await (await harnessLoader.getHarness(MatButtonHarness.with({ text: 'Load' }))).click();
    }

    describe('template', () => {
        it('with valid code submitted should close with its snapshot', async () => {
            const snapshot = dataFixture.createSetSnapshot();
            when(shareServiceSpy.parse).calledWith('ARTlAbUB').thenReturn(snapshot);

            await submit('ARTlAbUB');

            expect(dialogRefSpy.close).toHaveBeenCalledWith(snapshot);
        });

        it('with invalid code submitted should show error and stay open', async () => {
            await submit('invalid');
            const formField = await harnessLoader.getHarness(MatFormFieldHarness);

            const actual = await formField.getTextErrors();

            expect(actual).toEqual(['This code is invalid.']);
            expect(dialogRefSpy.close).not.toHaveBeenCalled();
        });

        it('with input changed after error should hide error', async () => {
            await submit('invalid');
            const formField = await harnessLoader.getHarness(MatFormFieldHarness);

            await (await harnessLoader.getHarness(MatInputHarness)).setValue('other');
            const actual = await formField.getTextErrors();

            expect(actual).toEqual([]);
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
