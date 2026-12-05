import { SetService } from 'src/app/services/set.service';
import { CardType, CardTypeId } from 'src/app/models/card-type';
import { ConfigurationService } from './configuration.service';
import { Configuration } from './../models/configuration';
import { Injectable, inject } from '@angular/core';
import { Card } from '../models/card';
import { Edition } from '../models/edition';
import { ChanceService } from './chance.service';
import { CardService } from './card.service';
import { Set } from '../models/set';
import { SpecialCardsCount } from '../models/special-cards-count';

interface RandomizableCards {
    kingdomCards: Card[];
    events: Card[];
    landmarks: Card[];
    projects: Card[];
    ways: Card[];
    traits: Card[];
    allies: Card[];
    prophecies: Card[];
}

interface SpecialCardRule {
    countKey: keyof SpecialCardsCount;
    cardTypeId: CardTypeId;
    getCandidates: (randomizableCards: RandomizableCards) => Card[];
}

interface DependentSpecialCardRule {
    dependentCardTypeId: CardTypeId;
    triggeringCardTypeId: CardTypeId;
    getCandidates: (randomizableCards: RandomizableCards) => Card[];
}

@Injectable({
    providedIn: 'root',
})
export class ShuffleService {
    private static readonly kingdomCardsCount = 10;
    private static readonly specialCardRules: SpecialCardRule[] = [
        {
            countKey: 'events',
            cardTypeId: CardTypeId.Event,
            getCandidates: (randomizableCards: RandomizableCards) => randomizableCards.events,
        },
        {
            countKey: 'landmarks',
            cardTypeId: CardTypeId.Landmark,
            getCandidates: (randomizableCards: RandomizableCards) => randomizableCards.landmarks,
        },
        {
            countKey: 'projects',
            cardTypeId: CardTypeId.Project,
            getCandidates: (randomizableCards: RandomizableCards) => randomizableCards.projects,
        },
        {
            countKey: 'ways',
            cardTypeId: CardTypeId.Way,
            getCandidates: (randomizableCards: RandomizableCards) => randomizableCards.ways,
        },
        {
            countKey: 'traits',
            cardTypeId: CardTypeId.Trait,
            getCandidates: (randomizableCards: RandomizableCards) => randomizableCards.traits,
        },
    ];
    private static readonly dependentSpecialCardRules: DependentSpecialCardRule[] = [
        {
            dependentCardTypeId: CardTypeId.Ally,
            triggeringCardTypeId: CardTypeId.Liaison,
            getCandidates: (randomizableCards: RandomizableCards) => randomizableCards.allies,
        },
        {
            dependentCardTypeId: CardTypeId.Prophecy,
            triggeringCardTypeId: CardTypeId.Omen,
            getCandidates: (randomizableCards: RandomizableCards) => randomizableCards.prophecies,
        },
    ];

    private cardService = inject(CardService);
    private configurationService = inject(ConfigurationService);
    private chanceService = inject(ChanceService);
    private setService = inject(SetService);

    private readonly randomizableCards: RandomizableCards = {
        kingdomCards: this.cardService.findRandomizableKingdomCards(),
        events: this.cardService.findByCardType(CardTypeId.Event),
        landmarks: this.cardService.findByCardType(CardTypeId.Landmark),
        projects: this.cardService.findByCardType(CardTypeId.Project),
        ways: this.cardService.findByCardType(CardTypeId.Way),
        traits: this.cardService.findByCardType(CardTypeId.Trait),
        allies: this.cardService.findByCardType(CardTypeId.Ally),
        prophecies: this.cardService.findByCardType(CardTypeId.Prophecy),
    };

    private pickRandomCard(
        oldCard: Card,
        randomizableCards: RandomizableCards,
        configuration: Configuration,
        currentSet: Set,
    ): Card {
        const candidates = this.determineCandidatesFromOldCard(oldCard, randomizableCards);
        const cardsToIgnore = oldCard.isKingdomCard
            ? currentSet.kingdomCards
            : currentSet.specialCards;

        return this.pickRandomCards(candidates, configuration.editions, 1, cardsToIgnore)[0];
    }

    private determineCandidatesFromOldCard(
        oldCard: Card,
        randomizableCards: RandomizableCards,
    ): Card[] {
        const candidatesPerCardType = new Map<CardTypeId, Card[]>([
            ...ShuffleService.specialCardRules.map(
                (rule: SpecialCardRule): [CardTypeId, Card[]] => [
                    rule.cardTypeId,
                    rule.getCandidates(randomizableCards),
                ],
            ),
            ...ShuffleService.dependentSpecialCardRules.map(
                (rule: DependentSpecialCardRule): [CardTypeId, Card[]] => [
                    rule.dependentCardTypeId,
                    rule.getCandidates(randomizableCards),
                ],
            ),
        ]);

        for (const [typeId, candidates] of candidatesPerCardType) {
            if (oldCard.types.some((type: CardType) => type.id === typeId)) {
                return candidates;
            }
        }

        return randomizableCards.kingdomCards;
    }

    private updateSingleCard(set: Set, oldCard: Card, newCard: Card | undefined): void {
        const setPart: Card[] = oldCard.isKingdomCard ? set.kingdomCards : set.specialCards;
        const cardIndex = setPart.indexOf(oldCard);

        if (newCard === undefined) {
            setPart.splice(cardIndex, 1);
            return;
        }

        setPart[cardIndex] = newCard;
    }

    private updateDependentSpecialCards(
        currentSet: Set,
        randomizableCards: RandomizableCards,
        configuration: Configuration,
    ): void {
        for (const rule of ShuffleService.dependentSpecialCardRules) {
            const dependentCard = currentSet.specialCards.find((card) =>
                card.types.some((type) => type.id === rule.dependentCardTypeId),
            );
            const containsTriggeringCard = this.containsCardOfType(
                currentSet.kingdomCards,
                rule.triggeringCardTypeId,
            );

            if (containsTriggeringCard && dependentCard === undefined) {
                const newDependentCard = this.pickRandomCards(
                    rule.getCandidates(randomizableCards),
                    configuration.editions,
                    1,
                    [],
                )[0];

                if (newDependentCard !== undefined) {
                    currentSet.specialCards.push(newDependentCard);
                }
            }

            if (!containsTriggeringCard && dependentCard !== undefined) {
                this.updateSingleCard(currentSet, dependentCard, undefined);
            }
        }
    }

    private containsCardOfType(cards: Card[], cardTypeId: CardTypeId) {
        return cards.some((card: Card) =>
            card.types.some((cardType: CardType) => cardType.id === cardTypeId),
        );
    }

    private pickRandomCards(
        candidates: Card[],
        editions: Edition[],
        count: number,
        cardsToIgnore: Card[] = [],
    ): Card[] {
        if (count <= 0) {
            return [];
        }

        candidates = this.filterByEditions(candidates, editions);
        candidates = this.excludeCardsToIgnore(candidates, cardsToIgnore);

        return this.chanceService.pickCards(candidates, count);
    }

    private filterByEditions(cards: Card[], editions: Edition[]): Card[] {
        const editionIds = editions.map((edition: Edition) => edition.id);

        return cards.filter((card: Card) =>
            card.editions.some((edition: Edition) => editionIds.includes(edition.id)),
        );
    }

    private excludeCardsToIgnore(cards: Card[], cardsToIgnore: Card[]): Card[] {
        return cards.filter((card: Card) => !cardsToIgnore.includes(card));
    }

    /**
     * Fills a set up to the cards the configuration asks for: ten kingdom cards, the configured
     * number of every special card type and the dependent special cards its kingdom cards pull in.
     * Cards the set already contains are kept, a dependent special card without its trigger drops.
     */
    completeSet(partialSet: Set, configuration: Configuration): Set {
        const kingdomCards = [
            ...partialSet.kingdomCards,
            ...this.pickRandomCards(
                this.randomizableCards.kingdomCards,
                configuration.editions,
                ShuffleService.kingdomCardsCount - partialSet.kingdomCards.length,
                partialSet.kingdomCards,
            ),
        ];
        const specialCards = [...partialSet.specialCards];

        for (const rule of ShuffleService.specialCardRules) {
            const presentCount = specialCards.filter((card: Card) =>
                this.containsCardOfType([card], rule.cardTypeId),
            ).length;

            specialCards.push(
                ...this.pickRandomCards(
                    rule.getCandidates(this.randomizableCards),
                    configuration.editions,
                    configuration.specialCardsCount[rule.countKey] - presentCount,
                    specialCards,
                ),
            );
        }

        const set: Set = { kingdomCards, specialCards };
        this.updateDependentSpecialCards(set, this.randomizableCards, configuration);

        return set;
    }

    shuffleSet(): void {
        const emptySet: Set = { kingdomCards: [], specialCards: [] };

        this.setService.updateSet(
            this.completeSet(emptySet, this.configurationService.configuration()),
        );
    }

    shuffleSingleCard(oldCard: Card): void {
        const configuration = this.configurationService.configuration();
        const currentSet = this.setService.set();
        // change a copy, the set service only notifies about a new set
        const newSet: Set = {
            kingdomCards: [...currentSet.kingdomCards],
            specialCards: [...currentSet.specialCards],
        };

        const newCard = this.pickRandomCard(
            oldCard,
            this.randomizableCards,
            configuration,
            currentSet,
        );
        this.updateSingleCard(newSet, oldCard, newCard);
        this.updateDependentSpecialCards(newSet, this.randomizableCards, configuration);

        this.setService.updateSet(newSet);
    }
}
