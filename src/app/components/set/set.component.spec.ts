import { SetService } from '../../services/set.service';
import { ShuffleService } from '../../services/shuffle.service';
import { AppBarConfiguration } from '../../models/app-bar-configuration';
import { injectSpy, SpyObj } from '../../../testing/spy-obj';
import { AppBarService } from '../../services/app-bar.service';
import { signal } from '@angular/core';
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
import { CardViewService } from 'src/app/services/card-view.service';

describe('SetComponent', () => {
    let component: SetComponent;
    let fixture: ComponentFixture<SetComponent>;
    let harnessLoader: HarnessLoader;
    let shuffleServiceSpy: SpyObj<ShuffleService>;
    let setServiceSpy: SpyObj<SetService>;
    let appBarServiceSpy: SpyObj<AppBarService>;
    let cardViewServiceSpy: SpyObj<CardViewService>;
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
                    provide: CardViewService,
                    useValue: {},
                },
                {
                    provide: AppBarService,
                    useValue: {
                        updateConfiguration: vi.fn(),
                    },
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
        cardViewServiceSpy = injectSpy(CardViewService);
        cardViewServiceSpy.showsDetails = signal(false);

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
                        matMenu: cardViewMatMenu,
                    },
                    {
                        icon: 'sort',
                        matMenu: setOrderingMatMenu,
                    },
                    {
                        icon: 'casino',
                        onClick: expect.any(Function),
                    },
                ],
            });
            const shuffleSpy = vi.spyOn(component, 'shuffle').mockReturnValue(undefined);

            fixture.detectChanges();
            appBarServiceSpy.updateConfiguration.mock.calls[0][0].actions[2].onClick?.();

            expect(appBarServiceSpy.updateConfiguration).toHaveBeenCalledWith(configuration);
            expect(shuffleSpy).toHaveBeenCalled();
        });
    });

    describe('shuffle', () => {
        it('should shuffle set', () => {
            component.shuffle();

            expect(shuffleServiceSpy.shuffleSet).toHaveBeenCalled();
        });
    });

    describe('template', () => {
        it('with details shown should render wide container', () => {
            cardViewServiceSpy.showsDetails = signal(true);

            fixture.detectChanges();
            const actual = fixture.debugElement.query(By.css('.container'));

            expect(actual.classes['wide']).toBe(true);
        });

        it('with details hidden should render container of default width', () => {
            cardViewServiceSpy.showsDetails = signal(false);

            fixture.detectChanges();
            const actual = fixture.debugElement.query(By.css('.container'));

            expect(actual.classes['wide']).toBeUndefined();
        });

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
