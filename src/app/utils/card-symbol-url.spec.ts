import { environment } from 'src/environments/environment';
import { cardSymbolUrl } from './card-symbol-url';

describe('cardSymbolUrl', () => {
    it('with file name should return its url in card symbol folder', () => {
        const expected = `${environment.entryPoint}/assets/card_symbols/Coin3.png`;

        const actual = cardSymbolUrl('Coin3.png');

        expect(actual).toBe(expected);
    });
});
