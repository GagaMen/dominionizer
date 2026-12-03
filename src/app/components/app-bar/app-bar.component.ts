import { AppBarService } from './../../services/app-bar.service';
import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { RouterLink } from '@angular/router';
import { MatIcon } from '@angular/material/icon';
import { MatIconButton, MatIconAnchor } from '@angular/material/button';
import { MatToolbar } from '@angular/material/toolbar';
import { map } from 'rxjs';
import { Action } from 'src/app/models/app-bar-configuration';

@Component({
    selector: 'app-bar',
    imports: [
        MatToolbar,
        MatIconButton,
        MatIcon,
        MatIconAnchor,
        MatMenu,
        MatMenuItem,
        MatMenuTrigger,
        RouterLink,
    ],
    templateUrl: './app-bar.component.html',
    styleUrls: ['./app-bar.component.scss'],
})
export class AppBarComponent {
    appBarService = inject(AppBarService);

    // below 600 px the actions that may overflow move into a menu, so the others stay visible
    private isNarrow = toSignal(
        inject(BreakpointObserver)
            .observe(Breakpoints.XSmall)
            .pipe(map((state) => state.matches)),
        { initialValue: false },
    );

    readonly visibleActions = computed<Action[]>(() => {
        const actions = this.appBarService.configuration().actions;

        return this.isNarrow() ? actions.filter((action) => !action.overflow) : actions;
    });

    readonly overflowActions = computed<Action[]>(() => {
        const actions = this.appBarService.configuration().actions;

        return this.isNarrow() ? actions.filter((action) => action.overflow) : [];
    });
}
