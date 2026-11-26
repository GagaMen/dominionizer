import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatMenuHarness, MatMenuItemHarness } from '@angular/material/menu/testing';
import { MatIconHarness } from '@angular/material/icon/testing';
import { CardViewMode, CardViewService } from 'src/app/services/card-view.service';
import { injectSpy, SpyObj } from 'src/testing/spy-obj';
import { CardViewMenuHostComponent } from 'src/testing/components/card-view-menu.host.component';

import { CardViewMenuComponent } from './card-view-menu.component';

describe('CardViewMenuComponent', () => {
    let component: CardViewMenuComponent;
    let fixture: ComponentFixture<CardViewMenuComponent>;
    let cardViewServiceSpy: SpyObj<CardViewService>;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [CardViewMenuComponent, CardViewMenuHostComponent],
            providers: [
                {
                    provide: CardViewService,
                    useValue: {
                        select: vi.fn(),
                    },
                },
            ],
        });

        cardViewServiceSpy = injectSpy(CardViewService);
        cardViewServiceSpy.mode = signal(CardViewService.defaultMode);

        fixture = TestBed.createComponent(CardViewMenuComponent);
        component = fixture.componentInstance;
    });

    describe('matMenu', () => {
        it('should be resolved before change detection runs', () => {
            expect(component.matMenu).toBeDefined();
        });
    });

    describe('isSelected', () => {
        it('with given mode is the selected one should return true', () => {
            cardViewServiceSpy.mode = signal<CardViewMode>('description');

            const actual = component.isSelected('description');

            expect(actual).toBe(true);
        });

        it('with given mode differs from the selected one should return false', () => {
            cardViewServiceSpy.mode = signal<CardViewMode>('description');

            const actual = component.isSelected('descriptionAndImage');

            expect(actual).toBe(false);
        });
    });

    describe('onSelect', () => {
        it('should select given mode', () => {
            component.onSelect('image');

            expect(cardViewServiceSpy.select).toHaveBeenCalledWith('image');
        });
    });

    describe('template', () => {
        let matMenu: MatMenuHarness;

        async function initMenu(): Promise<void> {
            const fixture = TestBed.createComponent(CardViewMenuHostComponent);
            component = fixture.componentInstance.menu as CardViewMenuComponent;
            const harnessLoader = TestbedHarnessEnvironment.loader(fixture);
            matMenu = await harnessLoader.getHarness(MatMenuHarness);
            await matMenu.open();
        }

        function getMenuItem(label: string): Promise<MatMenuItemHarness> {
            // the text of an item starts with the ligature of its icon
            return matMenu.getHarness(
                MatMenuItemHarness.with({ text: new RegExp(`^(check)?\\s*${label}$`) }),
            );
        }

        it('should render menu that opens before its trigger', async () => {
            await initMenu();

            const actual = component.matMenu?.xPosition;

            expect(actual).toBe('before');
        });

        const menuItems: { label: string; mode: CardViewMode; otherMode: CardViewMode }[] = [
            { label: 'Compact', mode: 'compact', otherMode: 'image' },
            { label: 'Description', mode: 'description', otherMode: 'compact' },
            { label: 'Image', mode: 'image', otherMode: 'compact' },
            { label: 'Description and image', mode: 'descriptionAndImage', otherMode: 'compact' },
        ];

        menuItems.forEach(({ label, mode, otherMode }) => {
            it(`should render "${label}" menu item which selects its mode on click`, async () => {
                await initMenu();

                await (await getMenuItem(label)).click();

                expect(cardViewServiceSpy.select).toHaveBeenCalledWith(mode);
            });

            it(`should close menu after click on "${label}" menu item`, async () => {
                await initMenu();

                await (await getMenuItem(label)).click();
                const actual = await matMenu.isOpen();

                expect(actual).toBe(false);
            });

            it(`with "${label}" selected should render its menu item checked with "check" icon`, async () => {
                cardViewServiceSpy.mode = signal(mode);
                await initMenu();

                const matMenuItem = await getMenuItem(label);
                const actual = await (await matMenuItem.host()).getAttribute('aria-checked');
                const icon = await matMenuItem.getHarness(MatIconHarness);

                expect(actual).toBe('true');
                expect(await icon.getName()).toBe('check');
            });

            it(`with another mode selected should render "${label}" menu item unchecked with empty icon`, async () => {
                cardViewServiceSpy.mode = signal(otherMode);
                await initMenu();

                const matMenuItem = await getMenuItem(label);
                const actual = await (await matMenuItem.host()).getAttribute('aria-checked');
                const icon = await matMenuItem.getHarness(MatIconHarness);

                expect(actual).toBe('false');
                expect(await icon.getName()).toBe('');
            });
        });
    });
});
