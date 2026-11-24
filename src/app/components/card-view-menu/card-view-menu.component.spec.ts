import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatMenuHarness, MatMenuItemHarness } from '@angular/material/menu/testing';
import { MatIconHarness } from '@angular/material/icon/testing';
import { CardViewService } from 'src/app/services/card-view.service';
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
                        toggleDescription: vi.fn(),
                        toggleImage: vi.fn(),
                    },
                },
            ],
        });

        cardViewServiceSpy = injectSpy(CardViewService);
        cardViewServiceSpy.cardView = signal(CardViewService.defaultCardView);

        fixture = TestBed.createComponent(CardViewMenuComponent);
        component = fixture.componentInstance;
    });

    describe('matMenu', () => {
        it('should be resolved before change detection runs', () => {
            expect(component.matMenu).toBeDefined();
        });
    });

    describe('onToggleDescription', () => {
        it('should toggle description', () => {
            component.onToggleDescription(new MouseEvent('click'));

            expect(cardViewServiceSpy.toggleDescription).toHaveBeenCalled();
        });
    });

    describe('onToggleImage', () => {
        it('should toggle image', () => {
            component.onToggleImage(new MouseEvent('click'));

            expect(cardViewServiceSpy.toggleImage).toHaveBeenCalled();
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

        it('should render menu that opens before its trigger', async () => {
            await initMenu();

            const actual = component.matMenu?.xPosition;

            expect(actual).toBe('before');
        });

        it('should render "Description" menu item which calls onToggleDescription() on click', async () => {
            await initMenu();
            const onToggleDescriptionSpy = vi
                .spyOn(component, 'onToggleDescription')
                .mockReturnValue(undefined);

            const matMenuItem = await matMenu.getHarness(
                MatMenuItemHarness.with({ text: /Description$/ }),
            );
            await matMenuItem.click();

            expect(onToggleDescriptionSpy).toHaveBeenCalled();
        });

        it('should keep menu open after click on "Description" menu item', async () => {
            await initMenu();

            const matMenuItem = await matMenu.getHarness(
                MatMenuItemHarness.with({ text: /Description$/ }),
            );
            await matMenuItem.click();
            const actual = await matMenu.isOpen();

            expect(actual).toBe(true);
        });

        it('with description is shown should render "Description" menu item with "check" icon', async () => {
            cardViewServiceSpy.cardView = signal({ showDescription: true, showImage: false });
            await initMenu();

            const matMenuItem = await matMenu.getHarness(
                MatMenuItemHarness.with({ text: /Description$/ }),
            );
            const actual = await matMenuItem.getHarness(MatIconHarness);

            expect(await actual.getName()).toBe('check');
        });

        it('with description is hidden should render "Description" menu item with empty icon', async () => {
            cardViewServiceSpy.cardView = signal({ showDescription: false, showImage: true });
            await initMenu();

            const matMenuItem = await matMenu.getHarness(
                MatMenuItemHarness.with({ text: /Description$/ }),
            );
            const actual = await matMenuItem.getHarness(MatIconHarness);

            expect(await actual.getName()).toBe('');
        });

        it('should render "Image" menu item which calls onToggleImage() on click', async () => {
            await initMenu();
            const onToggleImageSpy = vi
                .spyOn(component, 'onToggleImage')
                .mockReturnValue(undefined);

            const matMenuItem = await matMenu.getHarness(
                MatMenuItemHarness.with({ text: /Image$/ }),
            );
            await matMenuItem.click();

            expect(onToggleImageSpy).toHaveBeenCalled();
        });

        it('should keep menu open after click on "Image" menu item', async () => {
            await initMenu();

            const matMenuItem = await matMenu.getHarness(
                MatMenuItemHarness.with({ text: /Image$/ }),
            );
            await matMenuItem.click();
            const actual = await matMenu.isOpen();

            expect(actual).toBe(true);
        });

        it('with image is shown should render "Image" menu item with "check" icon', async () => {
            cardViewServiceSpy.cardView = signal({ showDescription: false, showImage: true });
            await initMenu();

            const matMenuItem = await matMenu.getHarness(
                MatMenuItemHarness.with({ text: /Image$/ }),
            );
            const actual = await matMenuItem.getHarness(MatIconHarness);

            expect(await actual.getName()).toBe('check');
        });

        it('with image is hidden should render "Image" menu item with empty icon', async () => {
            cardViewServiceSpy.cardView = signal({ showDescription: true, showImage: false });
            await initMenu();

            const matMenuItem = await matMenu.getHarness(
                MatMenuItemHarness.with({ text: /Image$/ }),
            );
            const actual = await matMenuItem.getHarness(MatIconHarness);

            expect(await actual.getName()).toBe('');
        });
    });
});
