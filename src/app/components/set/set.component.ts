import { AppBarService } from '../../services/app-bar.service';
import { Component, OnInit, ViewChild, effect, inject } from '@angular/core';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ShuffleService } from '../../services/shuffle.service';
import { SetService } from 'src/app/services/set.service';
import { BookmarkService } from 'src/app/services/bookmark.service';
import { SetSnapshotService } from 'src/app/services/set-snapshot.service';
import { ShareService } from 'src/app/services/share.service';
import { Bookmark } from 'src/app/models/bookmark';
import { SetOrderingMenuComponent } from '../set-ordering-menu/set-ordering-menu.component';
import { CardListComponent } from '../card-list/card-list.component';
import { CardViewMenuComponent } from '../card-view-menu/card-view-menu.component';
import {
    MatAccordion,
    MatExpansionPanel,
    MatExpansionPanelHeader,
    MatExpansionPanelTitle,
} from '@angular/material/expansion';

/** Navigation state that shows a set someone loaded instead of shuffling a new one. */
export interface SetNavigationState {
    loadedSet: true;
}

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
    private bookmarkService = inject(BookmarkService);
    private setSnapshotService = inject(SetSnapshotService);
    private shareService = inject(ShareService);
    private snackBar = inject(MatSnackBar);
    private router = inject(Router);

    static readonly undoDuration = 10000;

    // read while the navigation to this page is still running, a reload of the page has no state
    private readonly isLoadedSet =
        (this.router.currentNavigation()?.extras.state as SetNavigationState | undefined)
            ?.loadedSet === true;

    @ViewChild(SetOrderingMenuComponent, { static: true })
    setOrderingMenu?: SetOrderingMenuComponent;

    @ViewChild(CardViewMenuComponent, { static: true })
    cardViewMenu?: CardViewMenuComponent;

    constructor() {
        // the bookmark action follows the current set, which changes on every shuffle
        effect(() => {
            const isBookmarked = this.bookmarkService.currentBookmark() !== undefined;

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
                        icon: isBookmarked ? 'bookmark' : 'bookmark_border',
                        label: isBookmarked ? $localize`Remove bookmark` : $localize`Add bookmark`,
                        onClick: () => this.toggleBookmark(),
                        overflow: true,
                    },
                    {
                        icon: 'share',
                        label: $localize`Share set`,
                        onClick: () => this.share(),
                        overflow: true,
                    },
                    {
                        icon: 'qr_code',
                        label: $localize`Show QR code`,
                        onClick: () => this.showQrCode(),
                        overflow: true,
                    },
                    {
                        icon: 'casino',
                        label: $localize`Shuffle set`,
                        onClick: () => this.shuffle(),
                    },
                ],
            });
        });
    }

    ngOnInit(): void {
        if (!this.isLoadedSet) {
            this.shuffle();
        }
    }

    shuffle(): void {
        this.shuffleService.shuffleSet();
    }

    share(): void {
        void this.shareService.share(this.setSnapshotService.fromCurrentSet());
    }

    showQrCode(): void {
        this.shareService.showQrCode(this.setSnapshotService.fromCurrentSet());
    }

    toggleBookmark(): void {
        const currentBookmark = this.bookmarkService.currentBookmark();

        if (currentBookmark === undefined) {
            this.bookmark();
        } else {
            this.removeBookmark(currentBookmark);
        }
    }

    private bookmark(): void {
        this.bookmarkService.add();
        this.snackBar
            .open($localize`Set bookmarked`, $localize`View`)
            .onAction()
            .subscribe(() => void this.router.navigate(['/bookmarks']));
    }

    private removeBookmark(bookmark: Bookmark): void {
        this.bookmarkService.remove(bookmark.id);
        this.snackBar
            .open($localize`Bookmark removed`, $localize`Undo`, {
                duration: SetComponent.undoDuration,
            })
            .onAction()
            .subscribe(() => this.bookmarkService.restore(bookmark));
    }
}
