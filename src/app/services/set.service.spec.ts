import { TestBed } from '@angular/core/testing';
import { DataFixture } from 'src/testing/data-fixture';
import { Card } from '../models/card';
import { Set } from '../models/set';

import { injectSpy, SpyObj } from 'src/testing/spy-obj';
import { when } from 'vitest-when';
import { StorageService } from './storage.service';

import { GroupingOption, SetService, SortingOption } from './set.service';

describe('SetService', () => {
    let setService: SetService;
    let storageServiceSpy: SpyObj<StorageService>;
    let dataFixture: DataFixture;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [
                {
                    provide: StorageService,
                    useValue: {
                        read: vi.fn(),
                        write: vi.fn(),
                    },
                },
            ],
        });

        dataFixture = new DataFixture();
        storageServiceSpy = injectSpy(StorageService);
        storageServiceSpy.read.mockReturnValue(undefined);
        setService = TestBed.inject(SetService);
    });

    const anyGuard = expect.any(Function) as (value: unknown) => value is unknown;

    /** Creates a second service, which reads the stored options the spec has set up. */
    function createSetService(): SetService {
        return TestBed.runInInjectionContext(() => new SetService());
    }

    /** Returns the guard the service passed when it read the given key. */
    function storedValueGuard(key: string): (value: unknown) => boolean {
        const call = storageServiceSpy.read.mock.calls.find(([readKey]) => readKey === key);

        return call![1];
    }

    describe('set', () => {
        it('with service just initialized should return default set', () => {
            const expected = SetService.defaultSet;

            const actual = setService.set();

            expect(actual).toEqual(expected);
        });

        it('should return set with correctly ordered kingdom cards', () => {
            const set = dataFixture.createSet({ specialCards: [] });
            const groupingOption = dataFixture.createGroupingOption();
            const sortingOption = dataFixture.createSortingOption();
            setService.updateSet(set);
            setService.updateGroupingOption(groupingOption);
            setService.updateSortingOption(sortingOption);
            const expected: Set = {
                ...set,
                kingdomCards: [...set.kingdomCards].sort((a: Card, b: Card) =>
                    SetService.orderCards(a, b, groupingOption, sortingOption),
                ),
            };

            const actual = setService.set();

            expect(actual).toEqual(expected);
        });

        it('should return set with correctly ordered special cards', () => {
            const set = dataFixture.createSet({
                kingdomCards: [],
                specialCards: dataFixture.createCards(10),
            });
            const groupingOption = dataFixture.createGroupingOption();
            const sortingOption = dataFixture.createSortingOption();
            setService.updateSet(set);
            setService.updateGroupingOption(groupingOption);
            setService.updateSortingOption(sortingOption);
            const expected: Set = {
                ...set,
                specialCards: [...set.specialCards].sort((a: Card, b: Card) =>
                    SetService.orderCards(a, b, groupingOption, sortingOption),
                ),
            };

            const actual = setService.set();

            expect(actual).toEqual(expected);
        });
        it('should leave the cards of the given set in their order', () => {
            const firstCard = dataFixture.createCard({ name: 'b' });
            const secondCard = dataFixture.createCard({ name: 'a' });
            const set = dataFixture.createSet({ kingdomCards: [firstCard, secondCard] });
            const expected = [firstCard, secondCard];
            setService.updateSet(set);
            setService.updateSortingOption('byName');

            setService.set();
            const actual = set.kingdomCards;

            expect(actual).toEqual(expected);
        });
    });

    describe('groupingOption', () => {
        it('with service just initialized should return default grouping option', () => {
            const expected = SetService.defaultGroupingOption;

            const actual = setService.groupingOption();

            expect(actual).toEqual(expected);
        });

        it('with stored grouping option should return stored grouping option', () => {
            when(storageServiceSpy.read)
                .calledWith(SetService.groupingOptionStorageKey, anyGuard)
                .thenReturn('byExpansion');

            const actual = createSetService().groupingOption();

            expect(actual).toBe('byExpansion');
        });

        it('should validate stored grouping option before reading it', () => {
            const isValid = storedValueGuard(SetService.groupingOptionStorageKey);

            const actual = [
                isValid('without'),
                isValid('byExpansion'),
                isValid('byEdition'),
                isValid(null),
            ];

            expect(actual).toEqual([true, true, false, false]);
        });
    });

    describe('sortingOption', () => {
        it('with service just initialized should return default sorting option', () => {
            const expected = SetService.defaultSortingOption;

            const actual = setService.sortingOption();

            expect(actual).toEqual(expected);
        });

        it('with stored sorting option should return stored sorting option', () => {
            when(storageServiceSpy.read)
                .calledWith(SetService.sortingOptionStorageKey, anyGuard)
                .thenReturn('byCost');

            const actual = createSetService().sortingOption();

            expect(actual).toBe('byCost');
        });

        it('should validate stored sorting option before reading it', () => {
            const isValid = storedValueGuard(SetService.sortingOptionStorageKey);

            const actual = [isValid('byName'), isValid('byCost'), isValid('byPrice'), isValid(1)];

            expect(actual).toEqual([true, true, false, false]);
        });
    });

    describe('orderCards', () => {
        it('with grouping option "without" and sorting option "byName" should order cards correctly', () => {
            const firstCard = dataFixture.createCard({ name: 'a' });
            const secondCard = dataFixture.createCard({ name: 'b' });
            const unorderedCards = [secondCard, firstCard];
            const expected = [firstCard, secondCard];

            const actual = [...unorderedCards].sort((a: Card, b: Card) =>
                SetService.orderCards(a, b, 'without', 'byName'),
            );

            expect(actual).toEqual(expected);
        });

        it('with grouping option "without" and sorting option "byCost" should order cards correctly', () => {
            const firstCard = dataFixture.createCard({ cost: 1 });
            const secondCard = dataFixture.createCard({ cost: 2, name: 'a' });
            const thirdCard = dataFixture.createCard({ cost: 2, name: 'b' });
            const unorderedCards = [thirdCard, secondCard, firstCard];
            const expected = [firstCard, secondCard, thirdCard];

            const actual = [...unorderedCards].sort((a: Card, b: Card) =>
                SetService.orderCards(a, b, 'without', 'byCost'),
            );

            expect(actual).toEqual(expected);
        });

        it('with grouping option "byExpansion" and sorting option "byName" should order cards correctly', () => {
            const firstEdition = dataFixture.createEdition({ expansion: 'a' });
            const secondEdition = dataFixture.createEdition({ expansion: 'b' });
            const firstCard = dataFixture.createCard({ editions: [firstEdition] });
            const secondCard = dataFixture.createCard({ editions: [secondEdition], name: 'a' });
            const thirdCard = dataFixture.createCard({ editions: [secondEdition], name: 'b' });
            const unorderedCards = [thirdCard, secondCard, firstCard];
            const expected = [firstCard, secondCard, thirdCard];

            const actual = [...unorderedCards].sort((a: Card, b: Card) =>
                SetService.orderCards(a, b, 'byExpansion', 'byName'),
            );

            expect(actual).toEqual(expected);
        });

        it('with grouping option "byExpansion" and sorting option "byCost" should order cards correctly', () => {
            const firstEdition = dataFixture.createEdition({ expansion: 'a' });
            const secondEdition = dataFixture.createEdition({ expansion: 'b' });
            const firstCard = dataFixture.createCard({ editions: [firstEdition] });
            const secondCard = dataFixture.createCard({ editions: [secondEdition], cost: 1 });
            const thirdCard = dataFixture.createCard({
                editions: [secondEdition],
                cost: 2,
                name: 'a',
            });
            const fourthCard = dataFixture.createCard({
                editions: [secondEdition],
                cost: 2,
                name: 'b',
            });
            const unorderedCards = [fourthCard, thirdCard, secondCard, firstCard];
            const expected = [firstCard, secondCard, thirdCard, fourthCard];

            const actual = [...unorderedCards].sort((a: Card, b: Card) =>
                SetService.orderCards(a, b, 'byExpansion', 'byCost'),
            );

            expect(actual).toEqual(expected);
        });
    });

    describe('updateSet', () => {
        it('should update set', () => {
            const set = dataFixture.createSet({
                kingdomCards: dataFixture.createCards(1),
                specialCards: [],
            });
            const expected = set;

            setService.updateSet(set);
            const actual = setService.set();

            expect(actual).toEqual(expected);
        });
    });

    describe('updateGroupingOption', () => {
        it('should update grouping option', () => {
            const groupingOption: GroupingOption = 'byExpansion';
            const expected = groupingOption;

            setService.updateGroupingOption(groupingOption);
            const actual = setService.groupingOption();

            expect(groupingOption, 'test value').not.toBe(SetService.defaultGroupingOption);
            expect(actual).toEqual(expected);
        });

        it('should store grouping option', () => {
            const groupingOption: GroupingOption = 'byExpansion';

            setService.updateGroupingOption(groupingOption);

            expect(storageServiceSpy.write).toHaveBeenCalledWith(
                SetService.groupingOptionStorageKey,
                groupingOption,
            );
        });
    });

    describe('updateSortingOption', () => {
        it('should update sorting option', () => {
            const sortingOption: SortingOption = 'byCost';
            const expected = sortingOption;

            setService.updateSortingOption(sortingOption);
            const actual = setService.sortingOption();

            expect(sortingOption, 'test value').not.toBe(SetService.defaultSortingOption);
            expect(actual).toEqual(expected);
        });

        it('should store sorting option', () => {
            const sortingOption: SortingOption = 'byCost';

            setService.updateSortingOption(sortingOption);

            expect(storageServiceSpy.write).toHaveBeenCalledWith(
                SetService.sortingOptionStorageKey,
                sortingOption,
            );
        });
    });
});
