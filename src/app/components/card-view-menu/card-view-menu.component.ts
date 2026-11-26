import { Component, ViewChild, inject } from '@angular/core';
import { MatMenu, MatMenuItem } from '@angular/material/menu';
import { MatIcon } from '@angular/material/icon';
import { CardViewMode, CardViewService } from 'src/app/services/card-view.service';

@Component({
    selector: 'app-card-view-menu',
    imports: [MatMenu, MatMenuItem, MatIcon],
    templateUrl: './card-view-menu.component.html',
    styleUrls: ['./card-view-menu.component.scss'],
})
export class CardViewMenuComponent {
    cardViewService = inject(CardViewService);

    @ViewChild(MatMenu, { static: true }) matMenu?: MatMenu;

    isSelected(mode: CardViewMode): boolean {
        return this.cardViewService.mode() === mode;
    }

    // a single click picks a mode and closes the menu, like the ordering menu
    onSelect(mode: CardViewMode): void {
        this.cardViewService.select(mode);
    }
}
