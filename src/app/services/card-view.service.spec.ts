import { TestBed } from '@angular/core/testing';
import { injectSpy, SpyObj } from 'src/testing/spy-obj';
import { StorageService } from './storage.service';

import { CardViewMode, CardViewService } from './card-view.service';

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

    describe('mode', () => {
        it('with no stored mode should return default mode', () => {
            storageServiceSpy.read.mockReturnValue(undefined);
            const cardViewService = TestBed.inject(CardViewService);

            const actual = cardViewService.mode();

            expect(actual).toBe(CardViewService.defaultMode);
        });

        it('with stored mode should return stored mode', () => {
            storageServiceSpy.read.mockReturnValue('image');
            const cardViewService = TestBed.inject(CardViewService);

            const actual = cardViewService.mode();

            expect(actual).toBe('image');
        });

        it('should validate stored mode before reading it', () => {
            storageServiceSpy.read.mockReturnValue(undefined);
            TestBed.inject(CardViewService);
            const isValid = storageServiceSpy.read.mock.calls[0][1];

            const actual = [
                isValid('compact'),
                isValid('description'),
                isValid('image'),
                isValid('descriptionAndImage'),
                isValid('full'),
                isValid({ showDescription: true, showImage: false }),
                isValid(null),
            ];

            expect(storageServiceSpy.read.mock.calls[0][0]).toBe(CardViewService.storageKey);
            expect(actual).toEqual([true, true, true, true, false, false, false]);
        });
    });

    describe('showDescription and showImage', () => {
        const modes: { mode: CardViewMode; showDescription: boolean; showImage: boolean }[] = [
            { mode: 'compact', showDescription: false, showImage: false },
            { mode: 'description', showDescription: true, showImage: false },
            { mode: 'image', showDescription: false, showImage: true },
            { mode: 'descriptionAndImage', showDescription: true, showImage: true },
        ];

        modes.forEach(({ mode, showDescription, showImage }) => {
            it(`with mode "${mode}" should show description: ${showDescription}, image: ${showImage}`, () => {
                storageServiceSpy.read.mockReturnValue(mode);
                const cardViewService = TestBed.inject(CardViewService);

                const actual = {
                    showDescription: cardViewService.showDescription(),
                    showImage: cardViewService.showImage(),
                };

                expect(actual).toEqual({ showDescription, showImage });
            });
        });
    });

    describe('select', () => {
        it('should select given mode', () => {
            storageServiceSpy.read.mockReturnValue(undefined);
            const cardViewService = TestBed.inject(CardViewService);

            cardViewService.select('description');
            const actual = cardViewService.mode();

            expect(actual).toBe('description');
        });

        it('should store selected mode', () => {
            storageServiceSpy.read.mockReturnValue(undefined);
            const cardViewService = TestBed.inject(CardViewService);

            cardViewService.select('image');

            expect(storageServiceSpy.write).toHaveBeenCalledWith(
                CardViewService.storageKey,
                'image',
            );
        });
    });
});
