import { TestBed } from '@angular/core/testing';

import { StorageService } from './storage.service';

const isNumber = (value: unknown): value is number => typeof value === 'number';

describe('StorageService', () => {
    let storageService: StorageService;

    beforeEach(() => {
        TestBed.configureTestingModule({});

        localStorage.clear();
        storageService = TestBed.inject(StorageService);
    });

    describe('read', () => {
        it('with valid stored value should return it', () => {
            localStorage.setItem('key', '42');

            const actual = storageService.read('key', isNumber);

            expect(actual).toBe(42);
        });

        it('with no stored value should return undefined', () => {
            const actual = storageService.read('key', isNumber);

            expect(actual).toBeUndefined();
        });

        it('with stored value is no valid json should return undefined', () => {
            localStorage.setItem('key', '{');

            const actual = storageService.read('key', isNumber);

            expect(actual).toBeUndefined();
        });

        it('with stored value fails validation should return undefined', () => {
            localStorage.setItem('key', '"42"');

            const actual = storageService.read('key', isNumber);

            expect(actual).toBeUndefined();
        });

        it('with storage throws should return undefined', () => {
            vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
                throw new Error('SecurityError');
            });

            const actual = storageService.read('key', isNumber);

            expect(actual).toBeUndefined();
        });
    });

    describe('write', () => {
        it('should store given value as json', () => {
            storageService.write('key', { showImage: true });

            const actual = localStorage.getItem('key');

            expect(actual).toBe('{"showImage":true}');
        });

        it('with storage throws should not throw', () => {
            vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
                throw new Error('QuotaExceededError');
            });

            const actual = () => storageService.write('key', 42);

            expect(actual).not.toThrow();
        });
    });
});
