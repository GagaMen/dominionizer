import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIcon } from '@angular/material/icon';
import { MatMenu, MatMenuContent, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { MatRipple } from '@angular/material/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { Bookmark } from 'src/app/models/bookmark';
import { AppBarService } from 'src/app/services/app-bar.service';
import { BookmarkService } from 'src/app/services/bookmark.service';
import { SetSnapshotService } from 'src/app/services/set-snapshot.service';
import { ShareService } from 'src/app/services/share.service';
import { replacedCardsMessage } from 'src/app/utils/replaced-cards-message';
import {
    BookmarkRenameDialogComponent,
    BookmarkRenameDialogData,
} from '../bookmark-rename-dialog/bookmark-rename-dialog.component';
import { SetComponent, SetNavigationState } from '../set/set.component';

export interface BookmarkEntry {
    bookmark: Bookmark;
    expansions: string;
}

@Component({
    selector: 'app-bookmarks',
    imports: [
        DatePipe,
        MatIcon,
        MatIconButton,
        MatMenu,
        MatMenuContent,
        MatMenuItem,
        MatMenuTrigger,
        MatRipple,
    ],
    templateUrl: './bookmarks.component.html',
    styleUrls: ['./bookmarks.component.scss'],
})
export class BookmarksComponent implements OnInit {
    private appBarService = inject(AppBarService);
    private bookmarkService = inject(BookmarkService);
    private setSnapshotService = inject(SetSnapshotService);
    private shareService = inject(ShareService);
    private dialog = inject(MatDialog);
    private router = inject(Router);
    private snackBar = inject(MatSnackBar);

    readonly entries = computed<BookmarkEntry[]>(() =>
        this.bookmarkService.bookmarks().map((bookmark: Bookmark) => ({
            bookmark,
            expansions: this.setSnapshotService.expansionsOf(bookmark).join(', '),
        })),
    );

    ngOnInit(): void {
        this.appBarService.updateConfiguration({
            navigationAction: 'back',
            actions: [],
        });
    }

    load(bookmark: Bookmark): void {
        const loadedBookmark = this.bookmarkService.load(bookmark);

        if (loadedBookmark === undefined) {
            this.snackBar.open($localize`This bookmark can no longer be loaded.`);
            return;
        }

        const message = replacedCardsMessage(loadedBookmark.replacedCardsCount);
        if (message !== undefined) {
            this.snackBar.open(message);
        }

        const state: SetNavigationState = { loadedSet: true };
        void this.router.navigate(['/set'], { state });
    }

    share(bookmark: Bookmark): void {
        void this.shareService.share(bookmark);
    }

    showQrCode(bookmark: Bookmark): void {
        this.shareService.showQrCode(bookmark);
    }

    rename(bookmark: Bookmark): void {
        this.dialog
            .open<BookmarkRenameDialogComponent, BookmarkRenameDialogData, string>(
                BookmarkRenameDialogComponent,
                { data: { name: bookmark.name ?? '' } },
            )
            .afterClosed()
            .subscribe((name: string | undefined) => {
                if (name !== undefined) {
                    this.bookmarkService.rename(bookmark.id, name);
                }
            });
    }

    delete(bookmark: Bookmark): void {
        this.bookmarkService.remove(bookmark.id);
        this.snackBar
            .open($localize`Bookmark deleted`, $localize`Undo`, {
                duration: SetComponent.undoDuration,
            })
            .onAction()
            .subscribe(() => this.bookmarkService.restore(bookmark));
    }
}
