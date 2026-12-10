import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialogRef } from '@angular/material/dialog';
import { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { MatInputHarness } from '@angular/material/input/testing';
import { MatButtonHarness } from '@angular/material/button/testing';
import { MatFormFieldHarness } from '@angular/material/form-field/testing';
import { By } from '@angular/platform-browser';
import { when } from 'vitest-when';

import { LoadFromCodeDialogComponent } from './load-from-code-dialog.component';
import { ShareService } from 'src/app/services/share.service';
import { SetSnapshot } from 'src/app/models/set-snapshot';
import { injectSpy, SpyObj } from 'src/testing/spy-obj';
import { DataFixture } from 'src/testing/data-fixture';
import { QrScannerComponent } from '../qr-scanner/qr-scanner.component';
import { QrScannerStubComponent } from 'src/testing/components/qr-scanner.stub.component';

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
        }).overrideComponent(LoadFromCodeDialogComponent, {
            remove: { imports: [QrScannerComponent] },
            add: { imports: [QrScannerStubComponent] },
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

    function scanButton(): Promise<MatButtonHarness> {
        return harnessLoader.getHarness(
            MatButtonHarness.with({
                selector: '[aria-label="Scan QR code"], [aria-label="Stop scanning"]',
            }),
        );
    }

    async function startScanning(): Promise<QrScannerStubComponent> {
        await (await scanButton()).click();

        return queryScanner()!;
    }

    function queryScanner(): QrScannerStubComponent | undefined {
        return fixture.debugElement.query(By.directive(QrScannerStubComponent))
            ?.componentInstance as QrScannerStubComponent | undefined;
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

        it('with scanning not started should not show scanner', () => {
            const actual = queryScanner();

            expect(actual).toBeUndefined();
        });

        it('with scan button clicked should show scanner and offer to stop', async () => {
            await (await scanButton()).click();
            const button = await scanButton();

            const actual = await (await button.host()).getAttribute('aria-label');

            expect(queryScanner()).toBeDefined();
            expect(actual).toBe('Stop scanning');
        });

        it('with field focused and scan button clicked should move focus to scan button', async () => {
            const input = await harnessLoader.getHarness(MatInputHarness);
            await input.focus();
            const button = await scanButton();

            await button.click();

            expect(await input.isFocused()).toBe(false);
            expect(await (await button.host()).isFocused()).toBe(true);
        });

        it('with scan button clicked should not focus field', async () => {
            const input = await harnessLoader.getHarness(MatInputHarness);
            await input.blur();

            await (await scanButton()).click();
            const actual = await input.isFocused();

            expect(actual).toBe(false);
        });

        it('with stop button clicked should hide scanner', async () => {
            await startScanning();

            await (await scanButton()).click();
            const actual = queryScanner();

            expect(actual).toBeUndefined();
        });

        it('with valid code scanned should close with its snapshot', async () => {
            const snapshot = dataFixture.createSetSnapshot();
            when(shareServiceSpy.parse)
                .calledWith('https://dominionizer.app/share/ARTlAbUB')
                .thenReturn(snapshot);
            const scanner = await startScanning();

            scanner.scanned.emit('https://dominionizer.app/share/ARTlAbUB');

            expect(dialogRefSpy.close).toHaveBeenCalledWith(snapshot);
        });

        it('with invalid code scanned should show error and keep scanning', async () => {
            const scanner = await startScanning();
            const formField = await harnessLoader.getHarness(MatFormFieldHarness);

            scanner.scanned.emit('https://example.com');
            const actual = await formField.getTextErrors();

            expect(actual).toEqual(['This code is invalid.']);
            expect(queryScanner()).toBeDefined();
            expect(dialogRefSpy.close).not.toHaveBeenCalled();
        });

        it('with invalid code scanned should leave field empty', async () => {
            const scanner = await startScanning();

            scanner.scanned.emit('https://example.com');
            const actual = await (await harnessLoader.getHarness(MatInputHarness)).getValue();

            expect(actual).toBe('');
        });

        it('with camera unavailable should hide scanner, replace hint and disable scan button', async () => {
            const scanner = await startScanning();
            const formField = await harnessLoader.getHarness(MatFormFieldHarness);

            scanner.unavailable.emit();
            const actual = await formField.getTextHints();

            expect(actual).toEqual(['No camera available. Paste the link instead.']);
            expect(queryScanner()).toBeUndefined();
            expect(await (await scanButton()).isDisabled()).toBe(true);
        });
    });
});
