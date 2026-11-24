import { TestBed } from '@angular/core/testing';
import { injectSpy, SpyObj } from 'src/testing/spy-obj';
import { StorageService } from './storage.service';

import { CardView, CardViewService } from './card-view.service';

describe('CardViewService', () => {
    let storageServiceSpy: SpyObj<StorageService>;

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

        storageServiceSpy = injectSpy(StorageService);
    });

    describe('cardView', () => {
        it('with no stored card view should return default card view', () => {
            storageServiceSpy.read.mockReturnValue(undefined);
            const cardViewService = TestBed.inject(CardViewService);

            const actual = cardViewService.cardView();

            expect(actual).toEqual(CardViewService.defaultCardView);
        });

        it('with stored card view should return stored card view', () => {
            const expected: CardView = { showDescription: true, showImage: false };
            storageServiceSpy.read.mockReturnValue(expected);
            const cardViewService = TestBed.inject(CardViewService);

            const actual = cardViewService.cardView();

            expect(actual).toEqual(expected);
        });

        it('should validate stored card view before reading it', () => {
            storageServiceSpy.read.mockReturnValue(undefined);
            TestBed.inject(CardViewService);
            const isValid = storageServiceSpy.read.mock.calls[0][1];

            const actual = [
                isValid({ showDescription: true, showImage: false }),
                isValid({ showDescription: true }),
                isValid({ showDescription: 'yes', showImage: false }),
                isValid(null),
                isValid(true),
            ];

            expect(storageServiceSpy.read.mock.calls[0][0]).toBe(CardViewService.storageKey);
            expect(actual).toEqual([true, false, false, false, false]);
        });
    });

    describe('showsDetails', () => {
        it('with description and image hidden should return false', () => {
            storageServiceSpy.read.mockReturnValue({ showDescription: false, showImage: false });
            const cardViewService = TestBed.inject(CardViewService);

            const actual = cardViewService.showsDetails();

            expect(actual).toBe(false);
        });

        it('with description shown should return true', () => {
            storageServiceSpy.read.mockReturnValue({ showDescription: true, showImage: false });
            const cardViewService = TestBed.inject(CardViewService);

            const actual = cardViewService.showsDetails();

            expect(actual).toBe(true);
        });

        it('with image shown should return true', () => {
            storageServiceSpy.read.mockReturnValue({ showDescription: false, showImage: true });
            const cardViewService = TestBed.inject(CardViewService);

            const actual = cardViewService.showsDetails();

            expect(actual).toBe(true);
        });

        it('should follow toggled card view', () => {
            storageServiceSpy.read.mockReturnValue(undefined);
            const cardViewService = TestBed.inject(CardViewService);

            cardViewService.toggleImage();
            const actual = cardViewService.showsDetails();

            expect(actual).toBe(true);
        });
    });

    describe('toggleDescription', () => {
        it('should toggle showDescription and keep showImage', () => {
            storageServiceSpy.read.mockReturnValue({ showDescription: false, showImage: true });
            const cardViewService = TestBed.inject(CardViewService);
            const expected: CardView = { showDescription: true, showImage: true };

            cardViewService.toggleDescription();
            const actual = cardViewService.cardView();

            expect(actual).toEqual(expected);
        });

        it('should store toggled card view', () => {
            storageServiceSpy.read.mockReturnValue(undefined);
            const cardViewService = TestBed.inject(CardViewService);
            const expected: CardView = { showDescription: true, showImage: false };

            cardViewService.toggleDescription();

            expect(storageServiceSpy.write).toHaveBeenCalledWith(
                CardViewService.storageKey,
                expected,
            );
        });
    });

    describe('toggleImage', () => {
        it('should toggle showImage and keep showDescription', () => {
            storageServiceSpy.read.mockReturnValue({ showDescription: true, showImage: true });
            const cardViewService = TestBed.inject(CardViewService);
            const expected: CardView = { showDescription: true, showImage: false };

            cardViewService.toggleImage();
            const actual = cardViewService.cardView();

            expect(actual).toEqual(expected);
        });

        it('should store toggled card view', () => {
            storageServiceSpy.read.mockReturnValue(undefined);
            const cardViewService = TestBed.inject(CardViewService);
            const expected: CardView = { showDescription: false, showImage: true };

            cardViewService.toggleImage();

            expect(storageServiceSpy.write).toHaveBeenCalledWith(
                CardViewService.storageKey,
                expected,
            );
        });
    });
});
