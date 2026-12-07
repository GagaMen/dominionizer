import { Injectable, inject } from '@angular/core';
import { Card } from '../models/card';
import { Configuration } from '../models/configuration';
import { Edition } from '../models/edition';
import { LoadedSet } from '../models/loaded-set';
import { Set } from '../models/set';
import { SetSnapshot } from '../models/set-snapshot';
import { CardService } from './card.service';
import { ConfigurationService } from './configuration.service';
import { EditionService } from './edition.service';
import { SetService } from './set.service';
import { ShuffleService } from './shuffle.service';

function cardIds(cards: Card[]): string[] {
    return cards.map((card: Card) => card.id);
}

/** Turns the current set into a snapshot and back, for bookmarks and shared links alike. */
@Injectable({
    providedIn: 'root',
})
export class SetSnapshotService {
    private cardService = inject(CardService);
    private configurationService = inject(ConfigurationService);
    private editionService = inject(EditionService);
    private setService = inject(SetService);
    private shuffleService = inject(ShuffleService);

    /** Returns a snapshot of the current set and the configuration it was generated with. */
    fromCurrentSet(): SetSnapshot {
        const set = this.setService.set();
        const configuration = this.configurationService.configuration();

        return {
            kingdomCardIds: cardIds(set.kingdomCards),
            specialCardIds: cardIds(set.specialCards),
            editionIds: configuration.editions.map((edition: Edition) => edition.id),
            specialCardsCount: configuration.specialCardsCount,
        };
    }

    /**
     * Makes the set and the configuration of a snapshot the current ones. A card the data no longer
     * contains is replaced by a random card drawn with the configuration of the snapshot.
     */
    load(snapshot: SetSnapshot): LoadedSet | undefined {
        const editions = this.knownEditions(snapshot.editionIds);
        if (editions.length === 0) {
            return undefined;
        }

        const configuration: Configuration = {
            editions,
            specialCardsCount: snapshot.specialCardsCount,
        };
        const storedSet: Set = {
            kingdomCards: this.findCards(snapshot.kingdomCardIds),
            specialCards: this.findCards(snapshot.specialCardIds),
        };
        const set = this.shuffleService.completeSet(storedSet, configuration);
        const replacedCardsCount =
            snapshot.kingdomCardIds.length +
            snapshot.specialCardIds.length -
            storedSet.kingdomCards.length -
            storedSet.specialCards.length;

        this.configurationService.updateEditions(configuration.editions);
        this.configurationService.updateSpecialCardsCount(configuration.specialCardsCount);
        this.setService.updateSet(set);

        return { set, replacedCardsCount };
    }

    /** Returns the expansions the cards of a snapshot come from, in the order of the editions. */
    expansionsOf(snapshot: SetSnapshot): string[] {
        const editionIds = this.findCards([...snapshot.kingdomCardIds, ...snapshot.specialCardIds])
            .flatMap((card: Card) => card.editions)
            .map((edition: Edition) => edition.id)
            .filter((id: string) => snapshot.editionIds.includes(id));
        const expansions = this.knownEditions(editionIds).map(
            (edition: Edition) => edition.expansion,
        );

        // first and second edition of an expansion share its name
        return expansions.filter(
            (expansion: string, index: number) => expansions.indexOf(expansion) === index,
        );
    }

    // ids of editions the current data no longer contains drop out here
    private knownEditions(editionIds: string[]): Edition[] {
        return this.editionService.editions.filter((edition: Edition) =>
            editionIds.includes(edition.id),
        );
    }

    private findCards(ids: string[]): Card[] {
        return ids
            .map((id: string) => this.cardService.cards.get(id))
            .filter((card: Card | undefined) => card !== undefined);
    }
}
