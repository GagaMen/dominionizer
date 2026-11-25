import { Card, NullCard } from './../../models/card';
import { Edition } from './../../models/edition';
import { Component, computed, input, linkedSignal, output } from '@angular/core';
import { CardType, CardTypeId } from 'src/app/models/card-type';
import { MatIcon } from '@angular/material/icon';
import { MatIconButton } from '@angular/material/button';
import { cardSymbolUrl } from 'src/app/utils/card-symbol-url';
import { environment } from 'src/environments/environment';
import { CardDescriptionComponent } from '../card-description/card-description.component';

import {
    MatCard,
    MatCardHeader,
    MatCardTitleGroup,
    MatCardTitle,
    MatCardSubtitle,
    MatCardContent,
} from '@angular/material/card';

export type ArtState = 'loading' | 'loaded' | 'failed';

interface RGB {
    red: number;
    green: number;
    blue: number;
}

@Component({
    selector: 'app-card',
    imports: [
        MatCard,
        MatCardHeader,
        MatCardTitleGroup,
        MatCardTitle,
        MatCardSubtitle,
        MatCardContent,
        MatIconButton,
        MatIcon,
        CardDescriptionComponent,
    ],
    templateUrl: './card.component.html',
    styleUrls: ['./card.component.scss'],
})
export class CardComponent {
    private orderedPrimaryCardTypes: string[] = [
        CardTypeId.Treasure,
        CardTypeId.Duration,
        CardTypeId.Reserve,
        CardTypeId.Victory,
        CardTypeId.Reaction,
        CardTypeId.Shelter,
        CardTypeId.Event,
        CardTypeId.Ruins,
        CardTypeId.Landmark,
        CardTypeId.Project,
        CardTypeId.Way,
        CardTypeId.Trait,
        CardTypeId.Ally,
        CardTypeId.Prophecy,
    ];

    private orderedSecondaryCardTypes: string[] = [CardTypeId.Action, CardTypeId.Night];

    static readonly backgroundOfCardTypes = new Map<string, string>([
        [CardTypeId.Action, '#ede4c7'],
        [CardTypeId.Duration, '#f89a43'],
        [CardTypeId.Event, '#bbbeb7'],
        [CardTypeId.Landmark, '#59ac68'],
        [CardTypeId.Night, '#5d6a73'],
        [CardTypeId.Project, '#f5afad'],
        [CardTypeId.Reaction, '#aeb1d2'],
        [CardTypeId.Reserve, '#d5bd59'],
        [CardTypeId.Ruins, '#956415'],
        [CardTypeId.Shelter, '#e58265'],
        [CardTypeId.Treasure, '#fff095'],
        [CardTypeId.Victory, '#adcd2a'],
        [CardTypeId.Way, '#d3eef9'],
        [CardTypeId.Trait, '#cbc9e1'],
        [CardTypeId.Ally, '#ddc6a7'],
        [CardTypeId.Prophecy, '#36a4bd'],
    ]);

    readonly card = input<Card>(NullCard);
    readonly showDescription = input(false);
    readonly showImage = input(false);
    readonly reshuffle = output<void>();

    // a computed source only notifies when the image itself changes, not with every new card object
    private readonly image = computed(() => this.card().image);

    // a failed image stays failed until the card shows another image, there is no retry
    readonly artState = linkedSignal<string, ArtState>({
        source: this.image,
        computation: () => 'loading',
    });

    get artUrl(): string {
        return `${environment.entryPoint}/assets/card_art/${this.card().image}`;
    }

    get editionIconUrl(): string | null {
        // pick the latest edition explicitly instead of relying on the array order
        const icon = this.card().editions.reduce(
            (latest: Edition | undefined, edition: Edition) =>
                latest === undefined || Number(edition.edition) > Number(latest.edition)
                    ? edition
                    : latest,
            undefined,
        )?.icon;
        return icon ? cardSymbolUrl(icon) : null;
    }

    get costIconUrls(): string[] {
        const urls: string[] = [];

        if (this.shouldDisplayBasicCostIcon()) {
            urls.push(cardSymbolUrl(`Coin${this.card().cost}.png`));
        }

        switch (this.card().costModifier) {
            case 'P':
                urls.push(cardSymbolUrl('Potion.png'));
                break;
            case '*':
                urls.push(cardSymbolUrl(`Coin${this.card().cost}star.png`));
                break;
            case '+':
                urls.push(cardSymbolUrl(`Coin${this.card().cost}plus.png`));
                break;
        }

        if (this.card().debt) {
            urls.push(cardSymbolUrl(`Debt${this.card().debt}.png`));
        }

        return urls;
    }

    private shouldDisplayBasicCostIcon() {
        if (this.card().costModifier === 'P' && this.card().cost === 0) {
            return false;
        }

        if (this.card().costModifier && this.card().costModifier !== 'P') {
            return false;
        }

        if (this.card().debt && this.card().cost === 0) {
            return false;
        }

        return true;
    }

    get typesLabel(): string {
        return this.card()
            .types.map<string>((type: CardType) => type.name)
            .join(' - ');
    }

    get background(): string {
        const primaryCardTypes = this.orderedPrimaryCardTypes.filter((typeId: string) =>
            this.card().types.some((type: CardType) => type.id === typeId),
        );
        const secondaryCardTypes = this.orderedSecondaryCardTypes.filter((typeId: string) =>
            this.card().types.some((type: CardType) => type.id === typeId),
        );

        // exception rules
        if (
            secondaryCardTypes[0] === CardTypeId.Action &&
            (primaryCardTypes[0] === CardTypeId.Treasure ||
                primaryCardTypes[0] === CardTypeId.Victory ||
                primaryCardTypes[0] === CardTypeId.Shelter)
        ) {
            return this.calculateBackground(secondaryCardTypes[0], primaryCardTypes[0]);
        }

        // general rules
        if (primaryCardTypes.length === 1) {
            return this.calculateBackground(primaryCardTypes[0]);
        }
        if (primaryCardTypes.length > 1) {
            return this.calculateBackground(primaryCardTypes[0], primaryCardTypes[1]);
        }

        return this.calculateBackground(secondaryCardTypes[0]);
    }

    // split diagonally from corner to corner, a horizontal split would run straight through the
    // card art and a vertical one through the centered name; the narrow blend smooths the edge
    private calculateBackground(firstCardType: string, secondCardType?: string): string {
        const firstColor = CardComponent.backgroundOfCardTypes.get(firstCardType);
        const secondColor = secondCardType
            ? CardComponent.backgroundOfCardTypes.get(secondCardType)
            : undefined;

        if (firstColor && secondColor) {
            return `linear-gradient(to bottom right, ${firstColor} 49.5%, ${secondColor} 50.5%)`;
        }
        if (firstColor) {
            return firstColor;
        }

        return '';
    }

    get titleColor(): string {
        const baseColor = this.calculateBaseColor();

        return `rgba(${baseColor.red}, ${baseColor.green}, ${baseColor.blue}, 0.87)`;
    }

    get subtitleColor(): string {
        const baseColor = this.calculateBaseColor();

        return `rgba(${baseColor.red}, ${baseColor.green}, ${baseColor.blue}, 0.54)`;
    }

    private calculateBaseColor(): RGB {
        const containsTypeNight = this.card().types.some(
            (cardType: CardType) => cardType.id === CardTypeId.Night,
        );
        const containsPrimaryType = this.card().types.some(
            (cardType: CardType) =>
                this.orderedPrimaryCardTypes.includes(cardType.id) ||
                cardType.id === CardTypeId.Action,
        );

        if (containsTypeNight && !containsPrimaryType) {
            return { red: 255, green: 255, blue: 255 };
        }

        return { red: 0, green: 0, blue: 0 };
    }
}
