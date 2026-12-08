import { SetService } from '../../services/set.service';
import { ShuffleService } from '../../services/shuffle.service';
import { AppBarConfiguration } from '../../models/app-bar-configuration';
import { injectSpy, SpyObj } from '../../../testing/spy-obj';
import { AppBarService } from '../../services/app-bar.service';
import { signal, WritableSignal } from '@angular/core';
import { Navigation, Router } from '@angular/router';
import { MatSnackBar, MatSnackBarRef, TextOnlySnackBar } from '@angular/material/snack-bar';
import { Subject } from 'rxjs';
import { BookmarkService } from '../../services/bookmark.service';
import { SetSnapshotService } from '../../services/set-snapshot.service';
import { ShareService } from '../../services/share.service';
import { Bookmark } from '../../models/bookmark';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SetComponent } from './set.component';
import { MatMenu } from '@angular/material/menu';
import { DataFixture } from 'src/testing/data-fixture';
import { MatAccordion, MatExpansionPanel } from '@angular/material/expansion';
import { By } from '@angular/platform-browser';
import { CardListStubComponent } from 'src/testing/components/card-list.stub.component';
import { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { MatAccordionHarness } from '@angular/material/expansion/testing';
import { CardListComponent } from '../card-list/card-list.component';
import { SetOrderingMenuStubComponent } from 'src/testing/components/set-ordering-menu.stub.component';
import { SetOrderingMenuComponent } from '../set-ordering-menu/set-ordering-menu.component';
import { CardViewMenuStubComponent } from 'src/testing/components/card-view-menu.stub.component';
import { CardViewMenuComponent } from '../card-view-menu/card-view-menu.component';

describe('SetComponent', () => {
    let component: SetComponent;
    let fixture: ComponentFixture<SetComponent>;
    let harnessLoader: HarnessLoader;
    let shuffleServiceSpy: SpyObj<ShuffleService>;
    let setServiceSpy: SpyObj<SetService>;
    let appBarServiceSpy: SpyObj<AppBarService>;
    let bookmarkServiceSpy: SpyObj<BookmarkService>;
    let setSnapshotServiceSpy: SpyObj<SetSnapshotService>;
    let shareServiceSpy: SpyObj<ShareService>;
    let snackBarSpy: SpyObj<MatSnackBar>;
    let snackBarAction: Subject<void>;
    let routerSpy: SpyObj<Router>;
    let currentBookmark: WritableSignal<Bookmark | undefined>;
    let dataFixture: DataFixture;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [SetComponent],
            providers: [
                {
                    provide: ShuffleService,
                    useValue: {
                        shuffleSet: vi.fn(),
                    },
                },
                {
                    provide: SetService,
                    useValue: {},
                },
                {
                    provide: AppBarService,
                    useValue: {
                        updateConfiguration: vi.fn(),
                    },
                },
                {
                    provide: BookmarkService,
                    useValue: { add: vi.fn(), remove: vi.fn(), restore: vi.fn() },
                },
                { provide: SetSnapshotService, useValue: { fromCurrentSet: vi.fn() } },
                { provide: ShareService, useValue: { share: vi.fn(), showQrCode: vi.fn() } },
                { provide: MatSnackBar, useValue: { open: vi.fn() } },
                {
                    provide: Router,
                    useValue: { currentNavigation: signal(null), navigate: vi.fn() },
                },
            ],
        }).overrideComponent(SetComponent, {
            remove: {
                imports: [CardListComponent, SetOrderingMenuComponent, CardViewMenuComponent],
            },
            add: {
                imports: [
                    CardListStubComponent,
                    SetOrderingMenuStubComponent,
                    CardViewMenuStubComponent,
                ],
            },
        });

        dataFixture = new DataFixture();

        shuffleServiceSpy = injectSpy(ShuffleService);
        setServiceSpy = injectSpy(SetService);
        setServiceSpy.set = signal(dataFixture.createSet());
        appBarServiceSpy = injectSpy(AppBarService);
        currentBookmark = signal(undefined);
        bookmarkServiceSpy = injectSpy(BookmarkService);
        bookmarkServiceSpy.currentBookmark = currentBookmark;
        setSnapshotServiceSpy = injectSpy(SetSnapshotService);
        shareServiceSpy = injectSpy(ShareService);
        shareServiceSpy.share.mockResolvedValue(undefined);
        snackBarAction = new Subject<void>();
        snackBarSpy = injectSpy(MatSnackBar);
        snackBarSpy.open.mockReturnValue({
            onAction: () => snackBarAction,
        } as unknown as MatSnackBarRef<TextOnlySnackBar>);
        routerSpy = injectSpy(Router);

        fixture = TestBed.createComponent(SetComponent);
        harnessLoader = TestbedHarnessEnvironment.loader(fixture);
        component = fixture.componentInstance;
    });

    describe('setOrderingMenu', () => {
        it('should be resolved before change detection runs', () => {
            expect(component.setOrderingMenu).toBeDefined();
        });
    });

    describe('cardViewMenu', () => {
        it('should be resolved before change detection runs', () => {
            expect(component.cardViewMenu).toBeDefined();
        });
    });

    describe('ngOnInit', () => {
        it('should shuffle', () => {
            const shuffleSpy = vi.spyOn(component, 'shuffle').mockReturnValue(undefined);

            fixture.detectChanges();

            expect(shuffleSpy).toHaveBeenCalled();
        });

        it('with navigation to a loaded set should not shuffle', () => {
            routerSpy.currentNavigation = signal({
                extras: { state: { loadedSet: true } },
            } as unknown as Navigation);
            fixture = TestBed.createComponent(SetComponent);
            component = fixture.componentInstance;
            const shuffleSpy = vi.spyOn(component, 'shuffle').mockReturnValue(undefined);

            fixture.detectChanges();

            expect(shuffleSpy).not.toHaveBeenCalled();
        });
    });

    describe('constructor', () => {
        it('should update AppBarConfiguration correctly', () => {
            // distinct contents, the configuration is compared by deep equality
            const cardViewMatMenu = { panelId: 'card-view-menu' } as MatMenu;
            const setOrderingMatMenu = { panelId: 'set-ordering-menu' } as MatMenu;

            component.cardViewMenu!.matMenu = cardViewMatMenu;
            component.setOrderingMenu!.matMenu = setOrderingMatMenu;
            const configuration = expect.objectContaining<AppBarConfiguration>({
                navigationAction: 'back',
                actions: [
                    {
                        icon: 'visibility',
                        label: 'Card view',
                        matMenu: cardViewMatMenu,
                        overflow: true,
                    },
                    {
                        icon: 'sort',
                        label: 'Sort',
                        matMenu: setOrderingMatMenu,
                        overflow: true,
                    },
                    {
                        icon: 'bookmark_border',
                        label: 'Add bookmark',
                        onClick: expect.any(Function),
                        overflow: true,
                    },
                    {
                        icon: 'share',
                        label: 'Share set',
                        onClick: expect.any(Function),
                        overflow: true,
                    },
                    {
                        icon: 'qr_code',
                        label: 'Show QR code',
                        onClick: expect.any(Function),
                        overflow: true,
                    },
                    {
                        icon: 'casino',
                        label: 'Shuffle set',
                        onClick: expect.any(Function),
                    },
                ],
            });
            const shuffleSpy = vi.spyOn(component, 'shuffle').mockReturnValue(undefined);
            const toggleBookmarkSpy = vi
                .spyOn(component, 'toggleBookmark')
                .mockReturnValue(undefined);
            const shareSpy = vi.spyOn(component, 'share').mockReturnValue(undefined);
            const showQrCodeSpy = vi.spyOn(component, 'showQrCode').mockReturnValue(undefined);

            fixture.detectChanges();
            const actions = appBarServiceSpy.updateConfiguration.mock.lastCall![0].actions;
            actions[2].onClick?.();
            actions[3].onClick?.();
            actions[4].onClick?.();
            actions[5].onClick?.();

            expect(appBarServiceSpy.updateConfiguration).toHaveBeenCalledWith(configuration);
            expect(toggleBookmarkSpy).toHaveBeenCalled();
            expect(shareSpy).toHaveBeenCalled();
            expect(showQrCodeSpy).toHaveBeenCalled();
            expect(shuffleSpy).toHaveBeenCalled();
        });

        it('with current set is bookmarked should offer to remove bookmark', () => {
            vi.spyOn(component, 'shuffle').mockReturnValue(undefined);
            fixture.detectChanges();

            currentBookmark.set(dataFixture.createBookmark());
            fixture.detectChanges();
            const actual = appBarServiceSpy.updateConfiguration.mock.lastCall![0].actions[2];

            expect(actual).toEqual(
                expect.objectContaining({ icon: 'bookmark', label: 'Remove bookmark' }),
            );
        });
    });

    describe('share', () => {
        it('should share snapshot of current set', () => {
            const snapshot = dataFixture.createSetSnapshot();
            setSnapshotServiceSpy.fromCurrentSet.mockReturnValue(snapshot);

            component.share();

            expect(shareServiceSpy.share).toHaveBeenCalledWith(snapshot);
        });
    });

    describe('showQrCode', () => {
        it('should show snapshot of current set as QR code', () => {
            const snapshot = dataFixture.createSetSnapshot();
            setSnapshotServiceSpy.fromCurrentSet.mockReturnValue(snapshot);

            component.showQrCode();

            expect(shareServiceSpy.showQrCode).toHaveBeenCalledWith(snapshot);
        });
    });

    describe('toggleBookmark', () => {
        it('with current set is not bookmarked should bookmark it', () => {
            component.toggleBookmark();

            expect(bookmarkServiceSpy.add).toHaveBeenCalled();
            expect(snackBarSpy.open).toHaveBeenCalledWith('Set bookmarked', 'View');
        });

        it('with "View" clicked after bookmarking should navigate to bookmarks', () => {
            component.toggleBookmark();

            snackBarAction.next();

            expect(routerSpy.navigate).toHaveBeenCalledWith(['/bookmarks']);
        });

        it('with current set is bookmarked should remove bookmark', () => {
            const bookmark = dataFixture.createBookmark();
            currentBookmark.set(bookmark);

            component.toggleBookmark();

            expect(bookmarkServiceSpy.remove).toHaveBeenCalledWith(bookmark.id);
            expect(snackBarSpy.open).toHaveBeenCalledWith('Bookmark removed', 'Undo', {
                duration: SetComponent.undoDuration,
            });
        });

        it('with "Undo" clicked after removing should restore bookmark', () => {
            const bookmark = dataFixture.createBookmark();
            currentBookmark.set(bookmark);
            component.toggleBookmark();

            snackBarAction.next();

            expect(bookmarkServiceSpy.restore).toHaveBeenCalledWith(bookmark);
        });
    });

    describe('shuffle', () => {
        it('should shuffle set', () => {
            component.shuffle();

            expect(shuffleServiceSpy.shuffleSet).toHaveBeenCalled();
        });
    });

    describe('template', () => {
        it('should render MatAccordion', () => {
            fixture.detectChanges();
            const actual = fixture.debugElement.query(By.directive(MatAccordion));

            expect(actual).not.toBeNull();
        });

        it('should render MatAccordion that allows multiple expanded accordian items simultaneously', async () => {
            fixture.detectChanges();
            const matAccordion = await harnessLoader.getHarness(MatAccordionHarness);
            const actual = await matAccordion.isMulti();

            expect(actual).toBe(true);
        });

        it('should render MatExpansionPanel for kingdom cards inside MatAccordion correctly', async () => {
            fixture.detectChanges();
            const matAccordion = await harnessLoader.getHarness(MatAccordionHarness);
            const actual = (await matAccordion.getExpansionPanels())[0];

            expect(actual).toBeDefined();
            expect(await actual.isExpanded(), 'expanded').toBe(true);
            expect(await actual.getTitle(), 'title').toBe('Kingdom Cards');
        });

        it('should render CardList for kingdom cards inside MatExpansionPanel correctly', () => {
            const set = dataFixture.createSet();
            setServiceSpy.set = signal(set);
            const expectedCardList = set.kingdomCards;

            fixture.detectChanges();
            const actual = fixture.debugElement
                .query(By.directive(MatExpansionPanel))
                .query(By.directive(CardListStubComponent))
                .injector.get(CardListStubComponent);

            expect(actual).toBeDefined();
            expect(actual.cardList(), 'cardList').toBe(expectedCardList);
        });

        it('should render MatExpansionPanel for special cards inside MatAccordion correctly', async () => {
            fixture.detectChanges();
            const matAccordion = await harnessLoader.getHarness(MatAccordionHarness);
            const actual = (await matAccordion.getExpansionPanels())[1];

            expect(actual).toBeDefined();
            expect(await actual.isExpanded(), 'expanded').toBe(true);
            expect(await actual.getTitle(), 'title').toBe('Special Cards');
        });

        it('should render CardList for special cards inside MatExpansionPanel correctly', () => {
            const set = dataFixture.createSet();
            setServiceSpy.set = signal(set);
            const expectedCardList = set.specialCards;

            fixture.detectChanges();
            const actual = fixture.debugElement
                .queryAll(By.directive(MatExpansionPanel))[1]
                .query(By.directive(CardListStubComponent))
                .injector.get(CardListStubComponent);

            expect(actual).toBeDefined();
            expect(actual.cardList(), 'cardList').toBe(expectedCardList);
        });

        it('with no special cards should render MatExpansionPanel only for kingdom cards', async () => {
            const set = dataFixture.createSet({ specialCards: [] });
            setServiceSpy.set = signal(set);

            fixture.detectChanges();
            const matAccordion = await harnessLoader.getHarness(MatAccordionHarness);
            const actual = await matAccordion.getExpansionPanels();

            expect(actual.length).toBe(1);
        });
    });
});
