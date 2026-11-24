import { ShuffleService } from 'src/app/services/shuffle.service';
import { Component, inject, input } from '@angular/core';
import { Card } from '../../models/card';
import { CardComponent } from '../card/card.component';
import { CardViewService } from 'src/app/services/card-view.service';

@Component({
    selector: 'app-card-list',
    imports: [CardComponent],
    templateUrl: './card-list.component.html',
    styleUrls: ['./card-list.component.scss'],
    host: {
        '[class.detailed]': 'cardViewService.showsDetails()',
    },
})
export class CardListComponent {
    private shuffleService = inject(ShuffleService);
    cardViewService = inject(CardViewService);

    readonly cardList = input<Card[]>([]);

    onReshuffle(card: Card): void {
        this.shuffleService.shuffleSingleCard(card);
    }
}
