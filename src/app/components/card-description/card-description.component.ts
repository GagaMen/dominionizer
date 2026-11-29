import { Component, computed, input } from '@angular/core';
import { cardSymbolUrl } from 'src/app/utils/card-symbol-url';
import { DescriptionSymbol, parseCardDescription, symbolFile } from './card-description-parser';

@Component({
    selector: 'app-card-description',
    templateUrl: './card-description.component.html',
    styleUrls: ['./card-description.component.scss'],
})
export class CardDescriptionComponent {
    readonly description = input<string>('');

    readonly blocks = computed(() => parseCardDescription(this.description()));

    symbolUrl(symbol: DescriptionSymbol): string {
        return cardSymbolUrl(symbolFile(symbol));
    }

    /** Returns the text in front of the symbol: the plus, and the amount of victory points. */
    symbolPrefix(symbol: DescriptionSymbol): string {
        const plus = symbol.plus ? '+' : '';
        // the coin and debt images carry their amount, the victory point image doesn't
        const amount = symbol.symbol === 'vp' ? symbol.amount : '';

        return `${plus}${amount}`;
    }

    fileUrl(file: string): string {
        return cardSymbolUrl(file);
    }

    symbolAlt(symbol: DescriptionSymbol): string {
        switch (symbol.symbol) {
            case 'coin':
                return `$${symbol.amount}`;
            case 'debt':
                return $localize`:symbol of debt tokens:${symbol.amount}:amount: Debt`;
            case 'vp':
                return $localize`:symbol of victory points:VP`;
            case 'potion':
                return $localize`:symbol of a potion:Potion`;
            case 'sun':
                return $localize`:symbol of the sun:Sun`;
        }
    }
}
