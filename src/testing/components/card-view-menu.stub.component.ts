import { Component } from '@angular/core';
import { MatMenu } from '@angular/material/menu';
import { CardViewMenuComponent } from 'src/app/components/card-view-menu/card-view-menu.component';

@Component({
    selector: 'app-card-view-menu',
    standalone: true,
    providers: [
        {
            provide: CardViewMenuComponent,
            useClass: CardViewMenuStubComponent,
        },
    ],
    template: '',
})
export class CardViewMenuStubComponent {
    matMenu?: MatMenu;
}
