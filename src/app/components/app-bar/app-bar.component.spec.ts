import { signal } from '@angular/core';
import { MatIcon } from '@angular/material/icon';
import { MatIconAnchor, MatIconButton } from '@angular/material/button';
import { MatMenu } from '@angular/material/menu';
import { DataFixture } from './../../../testing/data-fixture';
import { injectSpy, SpyObj } from './../../../testing/spy-obj';
import { AppBarService } from './../../services/app-bar.service';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AppBarComponent } from './app-bar.component';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';

describe('AppBarComponent', () => {
    let fixture: ComponentFixture<AppBarComponent>;
    let appBarServiceSpy: SpyObj<AppBarService>;
    let dataFixture: DataFixture;

    beforeEach(() => {
        const spy = {
            updateConfiguration: vi.fn(),
            configuration: signal(AppBarService.defaultConfiguration),
        };

        TestBed.configureTestingModule({
            imports: [AppBarComponent],
            providers: [
                provideRouter([]),
                {
                    provide: AppBarService,
                    useValue: spy,
                },
            ],
        });

        dataFixture = new DataFixture();
        appBarServiceSpy = injectSpy(AppBarService);

        fixture = TestBed.createComponent(AppBarComponent);
    });

    describe('template', () => {
        it('with configuration.navigationAction is "none" should display no action container', () => {
            appBarServiceSpy.configuration.set(
                dataFixture.createAppBarConfiguration({ navigationAction: 'none' }),
            );
            fixture.detectChanges();

            const actualElement = fixture.debugElement.query(By.css('.actions'));

            expect(actualElement).toBeNull();
        });

        it('with configuration.navigationAction is "sidenav" should display MatButton with "menu" icon', () => {
            appBarServiceSpy.configuration.set(
                dataFixture.createAppBarConfiguration({ navigationAction: 'sidenav' }),
            );
            fixture.detectChanges();

            const actualElement = fixture.debugElement
                .query(By.directive(MatIconButton))
                .queryAll(By.directive(MatIcon));
            const actualText = actualElement[0].nativeElement.textContent;

            expect(actualElement.length).toBe(1);
            expect(actualText).toBe('menu');
        });

        it('with configuration.navigationAction is "sidenav" should label MatButton', () => {
            appBarServiceSpy.configuration.set(
                dataFixture.createAppBarConfiguration({ navigationAction: 'sidenav' }),
            );
            fixture.detectChanges();

            const actual = fixture.debugElement.query(By.directive(MatIconButton));

            expect(actual.attributes['aria-label']).toBe('Menu');
        });

        it('with configuration.navigationAction is "back" should display MatAnchor with "arrow_back" icon', () => {
            appBarServiceSpy.configuration.set(
                dataFixture.createAppBarConfiguration({ navigationAction: 'back' }),
            );
            fixture.detectChanges();

            const actualElement = fixture.debugElement
                .query(By.directive(MatIconAnchor))
                .queryAll(By.directive(MatIcon));
            const actualText = actualElement[0].nativeElement.textContent;

            expect(actualElement.length).toBe(1);
            expect(actualText).toBe('arrow_back');
        });

        it('with configuration.navigationAction is "back" should label MatAnchor', () => {
            appBarServiceSpy.configuration.set(
                dataFixture.createAppBarConfiguration({ navigationAction: 'back' }),
            );
            fixture.detectChanges();

            const actual = fixture.debugElement.query(By.directive(MatIconAnchor));

            expect(actual.attributes['aria-label']).toBe('Back to configuration');
        });

        it('with configuration.actions contains action with click handler should label its MatButton', () => {
            appBarServiceSpy.configuration.set(
                dataFixture.createAppBarConfiguration({
                    actions: [{ icon: 'casino', label: 'Shuffle set', onClick: () => null }],
                }),
            );
            fixture.detectChanges();

            const actual = fixture.debugElement.query(By.css('.actions > [mat-icon-button]'));

            expect(actual.attributes['aria-label']).toBe('Shuffle set');
        });

        it('with configuration.actions contains action with menu should label its MatButton', () => {
            const matMenu = TestBed.createComponent(MatMenu).componentInstance;
            appBarServiceSpy.configuration.set(
                dataFixture.createAppBarConfiguration({
                    actions: [{ icon: 'sort', label: 'Sort', matMenu }],
                }),
            );
            fixture.detectChanges();

            const actual = fixture.debugElement.query(By.css('.actions > [mat-icon-button]'));

            expect(actual.attributes['aria-label']).toBe('Sort');
        });

        it('with configuration.actions contains actions should display corresponding MatButtons with MatIcon', () => {
            appBarServiceSpy.configuration.set(
                dataFixture.createAppBarConfiguration({
                    actions: [
                        { icon: 'icon', label: 'Label', onClick: () => null },
                        { icon: 'icon2', label: 'Label 2', onClick: () => null },
                    ],
                }),
            );
            fixture.detectChanges();

            const actualElement = fixture.debugElement.queryAll(
                By.css('.actions > [mat-icon-button] mat-icon'),
            );

            expect(actualElement.length).toBe(2);
        });

        it('with configuration.actions contains actions should register a click event for each MatButton', () => {
            let clickCounter = 0;
            appBarServiceSpy.configuration.set(
                dataFixture.createAppBarConfiguration({
                    actions: [{ icon: 'icon', label: 'Label', onClick: () => clickCounter++ }],
                }),
            );
            fixture.detectChanges();

            const actualElement = fixture.debugElement.query(
                By.css('.actions > [mat-icon-button]'),
            );

            actualElement.nativeElement.click();

            expect(clickCounter).toBe(1);
        });
    });
});
