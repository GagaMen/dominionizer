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
import { BreakpointObserver, BreakpointState } from '@angular/cdk/layout';
import { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { MatMenuHarness } from '@angular/material/menu/testing';
import { BehaviorSubject } from 'rxjs';

describe('AppBarComponent', () => {
    let fixture: ComponentFixture<AppBarComponent>;
    let harnessLoader: HarnessLoader;
    let breakpointState: BehaviorSubject<BreakpointState>;
    let appBarServiceSpy: SpyObj<AppBarService>;
    let dataFixture: DataFixture;

    beforeEach(() => {
        const spy = {
            updateConfiguration: vi.fn(),
            configuration: signal(AppBarService.defaultConfiguration),
        };
        breakpointState = new BehaviorSubject<BreakpointState>({ matches: false, breakpoints: {} });

        TestBed.configureTestingModule({
            imports: [AppBarComponent],
            providers: [
                provideRouter([]),
                {
                    provide: AppBarService,
                    useValue: spy,
                },
                {
                    provide: BreakpointObserver,
                    useValue: { observe: () => breakpointState },
                },
            ],
        });

        dataFixture = new DataFixture();
        appBarServiceSpy = injectSpy(AppBarService);

        fixture = TestBed.createComponent(AppBarComponent);
        harnessLoader = TestbedHarnessEnvironment.loader(fixture);
    });

    function showOnNarrowScreen(): void {
        breakpointState.next({ matches: true, breakpoints: {} });
    }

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

        it('with wide screen should display actions that may overflow as MatButtons', () => {
            appBarServiceSpy.configuration.set(
                dataFixture.createAppBarConfiguration({
                    actions: [
                        { icon: 'sort', label: 'Sort', onClick: () => null, overflow: true },
                        { icon: 'casino', label: 'Shuffle set', onClick: () => null },
                    ],
                }),
            );
            fixture.detectChanges();

            const actual = fixture.debugElement
                .queryAll(By.css('.actions > [mat-icon-button]'))
                .map((button) => button.attributes['aria-label']);

            expect(actual).toEqual(['Sort', 'Shuffle set']);
        });

        it('with narrow screen should display only actions that may not overflow and the overflow button', () => {
            showOnNarrowScreen();
            appBarServiceSpy.configuration.set(
                dataFixture.createAppBarConfiguration({
                    actions: [
                        { icon: 'sort', label: 'Sort', onClick: () => null, overflow: true },
                        { icon: 'casino', label: 'Shuffle set', onClick: () => null },
                    ],
                }),
            );
            fixture.detectChanges();

            const actual = fixture.debugElement
                .queryAll(By.css('.actions > [mat-icon-button]'))
                .map((button) => button.attributes['aria-label']);

            expect(actual).toEqual(['Shuffle set', 'More options']);
        });

        it('with narrow screen should display overflow button with "more_vert" icon', () => {
            showOnNarrowScreen();
            appBarServiceSpy.configuration.set(
                dataFixture.createAppBarConfiguration({
                    actions: [{ icon: 'sort', label: 'Sort', onClick: () => null, overflow: true }],
                }),
            );
            fixture.detectChanges();

            const actual = fixture.debugElement.query(
                By.css('.actions > [aria-label="More options"] mat-icon'),
            );

            expect(actual.nativeElement.textContent).toBe('more_vert');
        });

        it('with narrow screen and no action that may overflow should display no overflow button', () => {
            showOnNarrowScreen();
            appBarServiceSpy.configuration.set(
                dataFixture.createAppBarConfiguration({
                    actions: [{ icon: 'casino', label: 'Shuffle set', onClick: () => null }],
                }),
            );
            fixture.detectChanges();

            const actual = fixture.debugElement.query(By.css('[aria-label="More options"]'));

            expect(actual).toBeNull();
        });

        it('with narrow screen should list actions that may overflow with icon and label in overflow menu', async () => {
            showOnNarrowScreen();
            appBarServiceSpy.configuration.set(
                dataFixture.createAppBarConfiguration({
                    actions: [
                        {
                            icon: 'visibility',
                            label: 'Card view',
                            onClick: () => null,
                            overflow: true,
                        },
                        { icon: 'sort', label: 'Sort', onClick: () => null, overflow: true },
                        { icon: 'casino', label: 'Shuffle set', onClick: () => null },
                    ],
                }),
            );
            fixture.detectChanges();
            const overflowMenu = await harnessLoader.getHarness(
                MatMenuHarness.with({ selector: '[aria-label="More options"]' }),
            );
            await overflowMenu.open();

            const actual = Array.from(
                document.querySelectorAll('.mat-mdc-menu-panel [mat-menu-item]'),
                (item) => ({
                    icon: item.querySelector('mat-icon')?.textContent,
                    label: item.querySelector('span')?.textContent,
                }),
            );

            expect(actual).toEqual([
                { icon: 'visibility', label: 'Card view' },
                { icon: 'sort', label: 'Sort' },
            ]);
        });

        it('with narrow screen should call click handler of action clicked in overflow menu', async () => {
            let clickCounter = 0;
            showOnNarrowScreen();
            appBarServiceSpy.configuration.set(
                dataFixture.createAppBarConfiguration({
                    actions: [
                        {
                            icon: 'sort',
                            label: 'Sort',
                            onClick: () => clickCounter++,
                            overflow: true,
                        },
                    ],
                }),
            );
            fixture.detectChanges();
            const overflowMenu = await harnessLoader.getHarness(
                MatMenuHarness.with({ selector: '[aria-label="More options"]' }),
            );

            await overflowMenu.clickItem({ text: /Sort$/ });

            expect(clickCounter).toBe(1);
        });

        it('with narrow screen should open menu of action as sub menu of overflow menu', async () => {
            showOnNarrowScreen();
            const matMenu = TestBed.createComponent(MatMenu).componentInstance;
            appBarServiceSpy.configuration.set(
                dataFixture.createAppBarConfiguration({
                    actions: [{ icon: 'sort', label: 'Sort', matMenu, overflow: true }],
                }),
            );
            fixture.detectChanges();
            const overflowMenu = await harnessLoader.getHarness(
                MatMenuHarness.with({ selector: '[aria-label="More options"]' }),
            );
            await overflowMenu.open();
            const [item] = await overflowMenu.getItems();

            const actual = await item.hasSubmenu();

            expect(actual).toBe(true);
        });
    });
});
