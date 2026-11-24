import { Component, ViewChild } from '@angular/core';
import { MatMenuTrigger } from '@angular/material/menu';
import { CardViewMenuComponent } from 'src/app/components/card-view-menu/card-view-menu.component';

@Component({
    imports: [CardViewMenuComponent, MatMenuTrigger],
    template: `
        <button [matMenuTriggerFor]="menu.matMenu!" [attr.aria-hidden]="true"></button>
        <app-card-view-menu #menu></app-card-view-menu>
    `,
})
export class CardViewMenuHostComponent {
    @ViewChild(CardViewMenuComponent, { static: true })
    menu?: CardViewMenuComponent;
}
