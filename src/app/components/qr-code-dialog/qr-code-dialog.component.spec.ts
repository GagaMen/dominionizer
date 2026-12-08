import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA } from '@angular/material/dialog';
import { By } from '@angular/platform-browser';

import { QrCodeDialogComponent, QrCodeDialogData } from './qr-code-dialog.component';

describe('QrCodeDialogComponent', () => {
    let fixture: ComponentFixture<QrCodeDialogComponent>;

    beforeEach(async () => {
        // a code of the length a typical share code has
        const data: QrCodeDialogData = {
            link: `https://dominionizer.app/share/${'A'.repeat(55)}`,
        };

        TestBed.configureTestingModule({
            imports: [QrCodeDialogComponent],
            providers: [{ provide: MAT_DIALOG_DATA, useValue: data }],
        });

        fixture = TestBed.createComponent(QrCodeDialogComponent);
        await fixture.whenStable();
    });

    function attributesOf<T extends string>(
        selector: string,
        names: T[],
    ): Record<T, string | null> {
        const element = fixture.debugElement.query(By.css(selector)).nativeElement as Element;

        return Object.fromEntries(
            names.map((name) => [name, element.getAttribute(name)]),
        ) as Record<T, string | null>;
    }

    describe('template', () => {
        it('with link of share code should render version 9 code with quiet zone', () => {
            // version 9 has 53 modules, the quiet zone adds 4 on each side
            const expected = '0 0 61 61';

            const actual = attributesOf('svg', ['viewBox']).viewBox;

            expect(actual).toBe(expected);
        });

        it('should render dark modules black behind quiet zone', () => {
            const actual = attributesOf('path', ['d', 'fill']);

            // the top row of the upper left finder pattern is a run of seven dark modules
            expect(actual.d).toMatch(/^M4 4h7v1h-7z/);
            expect(actual.fill).toBe('#000');
        });

        it('should render logo on white plate in middle of code', () => {
            const actualPlate = attributesOf('rect:last-of-type', ['x', 'y', 'width', 'fill']);
            const actualLogo = attributesOf('image', ['href', 'x', 'y', 'width']);

            expect(actualPlate).toEqual({ x: '23', y: '23', width: '15', fill: '#fff' });
            expect(actualLogo).toEqual({
                href: 'assets/logo/logo-short.min.svg',
                x: '24',
                y: '24',
                width: '13',
            });
        });

        it('should render hint how to scan code', () => {
            const actual = fixture.debugElement.query(By.css('.hint')).nativeElement as Element;

            expect(actual.textContent).toBe('Scan with a camera app to open this set.');
        });
    });
});
