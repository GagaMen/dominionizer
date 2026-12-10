import { CardService } from './../../services/card.service';
import { AppBarService } from './../../services/app-bar.service';
import { Component, OnInit, inject, viewChild, computed } from '@angular/core';
import { EditionService } from 'src/app/services/edition.service';
import { ConfigurationService } from 'src/app/services/configuration.service';
import { CardTypeId } from 'src/app/models/card-type';
import { SpecialCardsAvailability } from 'src/app/models/special-cards-availability';
import { SpecialCardsCount } from 'src/app/models/special-cards-count';
import { Edition } from 'src/app/models/edition';
import { Card } from 'src/app/models/card';
import { MatIcon } from '@angular/material/icon';
import { Router, RouterLink } from '@angular/router';
import { MatAnchor, MatButton, MatFabButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { SetSnapshot } from 'src/app/models/set-snapshot';
import { SetSnapshotService } from 'src/app/services/set-snapshot.service';
import { replacedCardsMessage } from 'src/app/utils/replaced-cards-message';
import { isTouchDevice } from 'src/app/utils/is-touch-device';
import { LoadFromCodeDialogComponent } from '../load-from-code-dialog/load-from-code-dialog.component';
import { SetNavigationState } from '../set/set.component';
import { BookmarkService } from 'src/app/services/bookmark.service';
import { SpecialCardSelectComponent } from '../special-card-select/special-card-select.component';
import { EditionSelectComponent } from '../edition-select/edition-select.component';
import { MatStepper, MatStep, MatStepLabel } from '@angular/material/stepper';
import { STEPPER_GLOBAL_OPTIONS } from '@angular/cdk/stepper';

export interface EditionSelectViewData {
    editions: Edition[];
    initialValue: Edition[];
}

export interface SpecialCardSelectViewData {
    initialValue: SpecialCardsCount;
    availability: SpecialCardsAvailability;
}

@Component({
    selector: 'app-configuration',
    imports: [
        EditionSelectComponent,
        SpecialCardSelectComponent,
        MatStepper,
        MatStep,
        MatStepLabel,
        MatAnchor,
        MatButton,
        MatFabButton,
        MatIcon,
        RouterLink,
    ],
    providers: [{ provide: STEPPER_GLOBAL_OPTIONS, useValue: { showError: true } }],
    templateUrl: './configuration.component.html',
    styleUrls: ['./configuration.component.scss'],
})
export class ConfigurationComponent implements OnInit {
    private appBarService = inject(AppBarService);
    private router = inject(Router);
    editionService = inject(EditionService);
    configurationService = inject(ConfigurationService);
    cardService = inject(CardService);
    bookmarkService = inject(BookmarkService);
    private setSnapshotService = inject(SetSnapshotService);
    private dialog = inject(MatDialog);
    private snackBar = inject(MatSnackBar);

    private readonly editionSelect = viewChild.required(EditionSelectComponent);

    private readonly editionsWithCards = computed(() => {
        const cards = Array.from(this.cardService.cards.values());

        // remove editions which do not have cards yet
        return this.editionService.editions.filter((edition: Edition) =>
            cards.some((card: Card) =>
                card.editions.some((cardEdition: Edition) => cardEdition.id === edition.id),
            ),
        );
    });

    readonly editionSelectViewData = computed<EditionSelectViewData>(() => ({
        editions: this.editionsWithCards(),
        initialValue: this.configurationService.configuration().editions,
    }));

    readonly specialCardSelectViewData = computed<SpecialCardSelectViewData | null>(() => {
        const availability: SpecialCardsAvailability = {
            events: this.configurationService.isCardTypeAvailable(CardTypeId.Event),
            landmarks: this.configurationService.isCardTypeAvailable(CardTypeId.Landmark),
            projects: this.configurationService.isCardTypeAvailable(CardTypeId.Project),
            ways: this.configurationService.isCardTypeAvailable(CardTypeId.Way),
            traits: this.configurationService.isCardTypeAvailable(CardTypeId.Trait),
        };

        if (!Object.values(availability).some((isAvailable: boolean) => isAvailable)) {
            return null;
        }

        return {
            initialValue: this.configurationService.configuration().specialCardsCount,
            availability,
        };
    });

    ngOnInit(): void {
        this.appBarService.updateConfiguration({
            navigationAction: 'none',
            actions: [],
        });
    }

    navigateToSet(): void {
        const editionSelect = this.editionSelect();

        if (editionSelect.formGroup.invalid) {
            editionSelect.showValidationError();
            return;
        }

        void this.router.navigate(['/set']);
    }

    /** Asks for a shared link or code and shows its set, like loading a bookmark. */
    loadFromCode(): void {
        this.dialog
            .open<LoadFromCodeDialogComponent, undefined, SetSnapshot>(
                LoadFromCodeDialogComponent,
                {
                    // the camera preview of the scanner gets the width of a phone
                    width: '480px',
                    maxWidth: 'calc(100vw - 32px)',
                    // a focused field opens the keyboard of a phone, which covers the camera
                    // preview; elsewhere the field is focused, so a link can be pasted right away
                    autoFocus: isTouchDevice() ? 'dialog' : 'first-tabbable',
                },
            )
            .afterClosed()
            .subscribe((snapshot: SetSnapshot | undefined) => {
                if (snapshot !== undefined) {
                    this.load(snapshot);
                }
            });
    }

    private load(snapshot: SetSnapshot): void {
        const loadedSet = this.setSnapshotService.load(snapshot);

        // the dialog checked the code against the editions already, so this is not expected
        if (loadedSet === undefined) {
            this.snackBar.open($localize`This link is invalid.`);
            return;
        }

        const message = replacedCardsMessage(loadedSet.replacedCardsCount);
        if (message !== undefined) {
            this.snackBar.open(message);
        }

        const state: SetNavigationState = { loadedSet: true };
        void this.router.navigate(['/set'], { state });
    }
}
