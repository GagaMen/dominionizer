import { Component, ViewChild, inject } from '@angular/core';
import { MatMenu, MatMenuItem } from '@angular/material/menu';
import { MatIcon } from '@angular/material/icon';
import { CardViewService } from 'src/app/services/card-view.service';

@Component({
    selector: 'app-card-view-menu',
    imports: [MatMenu, MatMenuItem, MatIcon],
    templateUrl: './card-view-menu.component.html',
    styleUrls: ['./card-view-menu.component.scss'],
})
export class CardViewMenuComponent {
    cardViewService = inject(CardViewService);

    @ViewChild(MatMenu, { static: true }) matMenu?: MatMenu;

    // the menu stays open, both options are often switched together and
    // the cards behind it show the result right away
    onToggleDescription(event: Event): void {
        event.stopPropagation();
        this.cardViewService.toggleDescription();
    }

    onToggleImage(event: Event): void {
        event.stopPropagation();
        this.cardViewService.toggleImage();
    }
}
