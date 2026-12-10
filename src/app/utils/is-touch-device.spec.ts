import { isTouchDevice } from './is-touch-device';

describe('isTouchDevice', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    function stubPointer(pointer: 'coarse' | 'fine'): void {
        vi.stubGlobal(
            'matchMedia',
            vi.fn((query: string) => ({ matches: query === `(pointer: ${pointer})` })),
        );
    }

    it('with coarse pointer should return true', () => {
        stubPointer('coarse');

        const actual = isTouchDevice();

        expect(actual).toBe(true);
    });

    it('with fine pointer should return false', () => {
        stubPointer('fine');

        const actual = isTouchDevice();

        expect(actual).toBe(false);
    });

    it('without media queries should return false', () => {
        vi.stubGlobal('matchMedia', undefined);

        const actual = isTouchDevice();

        expect(actual).toBe(false);
    });
});
