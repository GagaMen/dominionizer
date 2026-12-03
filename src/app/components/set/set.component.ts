import { AppBarService } from '../../services/app-bar.service';
import { Component, OnInit, ViewChild, inject } from '@angular/core';
import { ShuffleService } from '../../services/shuffle.service';
import { SetService } from 'src/app/services/set.service';
import { SetOrderingMenuComponent } from '../set-ordering-menu/set-ordering-menu.component';
import { CardListComponent } from '../card-list/card-list.component';
import { CardViewMenuComponent } from '../card-view-menu/card-view-menu.component';
import {
    MatAccordion,
    MatExpansionPanel,
    MatExpansionPanelHeader,
    MatExpansionPanelTitle,
} from '@angular/material/expansion';

@Component({
    selector: 'app-set',
    imports: [
        CardListComponent,
        SetOrderingMenuComponent,
        CardViewMenuComponent,
        MatAccordion,
        MatExpansionPanel,
        MatExpansionPanelHeader,
        MatExpansionPanelTitle,
    ],
    templateUrl: './set.component.html',
    styleUrls: ['./set.component.scss'],
})
export class SetComponent implements OnInit {
    setService = inject(SetService);
    private shuffleService = inject(ShuffleService);
    private appBarService = inject(AppBarService);

    @ViewChild(SetOrderingMenuComponent, { static: true })
    setOrderingMenu?: SetOrderingMenuComponent;

    @ViewChild(CardViewMenuComponent, { static: true })
    cardViewMenu?: CardViewMenuComponent;

    ngOnInit(): void {
        this.shuffle();
        this.appBarService.updateConfiguration({
            navigationAction: 'back',
            // both menus are garantied to be defined because ViewChild query results
            // are resolved before change detection runs (see: static = true)
            actions: [
                {
                    icon: 'visibility',
                    label: $localize`Card view`,
                    matMenu: this.cardViewMenu!.matMenu,
                    overflow: true,
                },
                {
                    icon: 'sort',
                    label: $localize`Sort`,
                    matMenu: this.setOrderingMenu!.matMenu,
                    overflow: true,
                },
                {
                    icon: 'casino',
                    label: $localize`Shuffle set`,
                    onClick: () => this.shuffle(),
                },
            ],
        });
    }

    shuffle(): void {
        this.shuffleService.shuffleSet();
    }
}
