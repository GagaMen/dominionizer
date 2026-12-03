import type { Mock } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CardComponent } from './card.component';
import { MatCardTitle, MatCardSubtitle, MatCard } from '@angular/material/card';
import { DataFixture } from 'src/testing/data-fixture';
import { environment } from 'src/environments/environment';
import { CardTypeId } from 'src/app/models/card-type';
import { By } from '@angular/platform-browser';
import { MatIconButton } from '@angular/material/button';
import { CardDescriptionComponent } from '../card-description/card-description.component';
import { CardDescriptionStubComponent } from 'src/testing/components/card-description.stub.component';

const cardTypeName = (id: CardTypeId): string =>
    Object.entries(CardTypeId).find(([, value]) => value === id)?.[0] ?? id;

describe('CardComponent', () => {
    let component: CardComponent;
    let fixture: ComponentFixture<CardComponent>;
    let dataFixture: DataFixture;
    const editionIconUrl = '/assets/card_symbols/Dominion_icon.png';

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [CardComponent],
        }).overrideComponent(CardComponent, {
            remove: { imports: [CardDescriptionComponent] },
            add: { imports: [CardDescriptionStubComponent] },
        });

        dataFixture = new DataFixture();

        fixture = TestBed.createComponent(CardComponent);
        component = fixture.componentInstance;
    });

    describe('editionIconUrl', () => {
        it('with card belongs to no edition should return null', () => {
            fixture.componentRef.setInput('card', dataFixture.createCard({ editions: [] }));

            const actual = component.editionIconUrl;

            expect(actual).toBeNull();
        });

        it('with edition of card has no icon should return null', () => {
            const edition = dataFixture.createEdition({ icon: '' });
            fixture.componentRef.setInput('card', dataFixture.createCard({ editions: [edition] }));

            const actual = component.editionIconUrl;

            expect(actual).toBeNull();
        });

        it('with single edition of card has icon should return correct icon url', () => {
            const edition = dataFixture.createEdition({ icon: 'edition.png' });
            fixture.componentRef.setInput('card', dataFixture.createCard({ editions: [edition] }));
            const expected = `${environment.entryPoint}/assets/card_symbols/edition.png`;

            const actual = component.editionIconUrl;

            expect(actual).toBe(expected);
        });

        it('with multiple editions of card should return icon url of the latest edition', () => {
            // the array order must not decide which icon wins, so hand in the
            // latest edition first
            const secondEdition = dataFixture.createEdition({
                id: '175-2',
                edition: '2',
                icon: 'edition.png',
            });
            const firstEdition = dataFixture.createEdition({
                id: '175-1',
                edition: '1',
                icon: 'old_edition.png',
            });
            fixture.componentRef.setInput(
                'card',
                dataFixture.createCard({
                    editions: [secondEdition, firstEdition],
                }),
            );
            const expected = `${environment.entryPoint}/assets/card_symbols/edition.png`;

            const actual = component.editionIconUrl;

            expect(actual).toBe(expected);
        });
    });

    describe('artUrl', () => {
        it('should return url of card image in card art folder', () => {
            fixture.componentRef.setInput(
                'card',
                dataFixture.createCard({ image: 'VillageArt.jpg' }),
            );
            const expected = `${environment.entryPoint}/assets/card_art/VillageArt.jpg`;

            const actual = component.artUrl;

            expect(actual).toBe(expected);
        });
    });

    describe('artState', () => {
        it('with image not loaded yet should return "loading"', () => {
            const actual = component.artState();

            expect(actual).toBe('loading');
        });

        it('with card shows another image should return "loading" again', () => {
            fixture.componentRef.setInput('card', dataFixture.createCard({ image: 'first.jpg' }));
            fixture.componentRef.setInput('showImage', true);
            fixture.detectChanges();
            component.artState.set('failed');
            fixture.componentRef.setInput('card', dataFixture.createCard({ image: 'second.jpg' }));

            const actual = component.artState();

            expect(actual).toBe('loading');
        });

        it('with card keeps its image should keep state', () => {
            const card = dataFixture.createCard({ image: 'first.jpg' });
            fixture.componentRef.setInput('card', card);
            fixture.componentRef.setInput('showImage', true);
            fixture.detectChanges();
            component.artState.set('loaded');
            fixture.componentRef.setInput('card', { ...card });

            const actual = component.artState();

            expect(actual).toBe('loaded');
        });
    });

    describe('costIconUrls', () => {
        it('with card has cost should return correct icon urls', () => {
            fixture.componentRef.setInput('card', dataFixture.createCard({ cost: 2 }));
            const expected = [`${environment.entryPoint}/assets/card_symbols/Coin2.png`];

            const actual = component.costIconUrls;

            expect(actual).toEqual(expected);
        });

        const costModifiers = [
            ['P', 'Potion.png'],
            ['*', 'Coin0star.png'],
            ['+', 'Coin0plus.png'],
        ];
        for (const [costModifier, image] of costModifiers) {
            it(`with card has '${costModifier}' cost modifier should return correct icon urls`, () => {
                fixture.componentRef.setInput(
                    'card',
                    dataFixture.createCard({ cost: 0, costModifier }),
                );
                const expected = [`${environment.entryPoint}/assets/card_symbols/${image}`];

                const actual = component.costIconUrls;

                expect(actual).toEqual(expected);
            });
        }

        it(`with card has cost and 'P' cost modifier should return correct icon urls`, () => {
            fixture.componentRef.setInput(
                'card',
                dataFixture.createCard({ cost: 3, costModifier: 'P' }),
            );
            const expected = [
                `${environment.entryPoint}/assets/card_symbols/Coin3.png`,
                `${environment.entryPoint}/assets/card_symbols/Potion.png`,
            ];

            const actual = component.costIconUrls;

            expect(actual).toEqual(expected);
        });

        it('with card has cost equals zero and debt greater than zero should return correct icon urls', () => {
            fixture.componentRef.setInput('card', dataFixture.createCard({ cost: 0, debt: 8 }));
            const expected = [`${environment.entryPoint}/assets/card_symbols/Debt8.png`];

            const actual = component.costIconUrls;

            expect(actual).toEqual(expected);
        });

        it('with card has cost and debt greater than zero should return correct icon urls', () => {
            fixture.componentRef.setInput('card', dataFixture.createCard({ cost: 4, debt: 4 }));
            const expected = [
                `${environment.entryPoint}/assets/card_symbols/Coin4.png`,
                `${environment.entryPoint}/assets/card_symbols/Debt4.png`,
            ];

            const actual = component.costIconUrls;

            expect(actual).toEqual(expected);
        });
    });

    describe('typesLabel', () => {
        it('with card has one type should return correct label', () => {
            const type = dataFixture.createCardType();
            fixture.componentRef.setInput('card', dataFixture.createCard({ types: [type] }));

            const actual = component.typesLabel;

            expect(actual).toBe(type.name);
        });

        it('with card has multiple types should return correct label', () => {
            const firstType = dataFixture.createCardType();
            const secondType = dataFixture.createCardType();
            fixture.componentRef.setInput(
                'card',
                dataFixture.createCard({ types: [firstType, secondType] }),
            );
            const expected = `${firstType.name} - ${secondType.name}`;

            const actual = component.typesLabel;

            expect(actual).toBe(expected);
        });
    });

    describe('background', () => {
        const calculateBackground = (firstCardType: CardTypeId, secondCardType?: CardTypeId) => {
            const firstColor = CardComponent.backgroundOfCardTypes.get(firstCardType);
            const secondColor = secondCardType
                ? CardComponent.backgroundOfCardTypes.get(secondCardType)
                : undefined;

            if (firstColor && secondColor) {
                return `linear-gradient(to bottom right, ${firstColor} 49.5%, ${secondColor} 50.5%)`;
            }
            if (firstColor) {
                return firstColor;
            }

            return '';
        };
        const cardTypeCompinations: {
            typeIds: CardTypeId[];
            expected: string;
        }[] = [
            { typeIds: [CardTypeId.Action], expected: calculateBackground(CardTypeId.Action) },
            { typeIds: [CardTypeId.Duration], expected: calculateBackground(CardTypeId.Duration) },
            { typeIds: [CardTypeId.Event], expected: calculateBackground(CardTypeId.Event) },
            { typeIds: [CardTypeId.Landmark], expected: calculateBackground(CardTypeId.Landmark) },
            { typeIds: [CardTypeId.Night], expected: calculateBackground(CardTypeId.Night) },
            { typeIds: [CardTypeId.Project], expected: calculateBackground(CardTypeId.Project) },
            { typeIds: [CardTypeId.Reaction], expected: calculateBackground(CardTypeId.Reaction) },
            { typeIds: [CardTypeId.Reserve], expected: calculateBackground(CardTypeId.Reserve) },
            { typeIds: [CardTypeId.Ruins], expected: calculateBackground(CardTypeId.Ruins) },
            { typeIds: [CardTypeId.Shelter], expected: calculateBackground(CardTypeId.Shelter) },
            { typeIds: [CardTypeId.Treasure], expected: calculateBackground(CardTypeId.Treasure) },
            { typeIds: [CardTypeId.Victory], expected: calculateBackground(CardTypeId.Victory) },
            { typeIds: [CardTypeId.Way], expected: calculateBackground(CardTypeId.Way) },
            { typeIds: [CardTypeId.Trait], expected: calculateBackground(CardTypeId.Trait) },
            { typeIds: [CardTypeId.Ally], expected: calculateBackground(CardTypeId.Ally) },
            {
                typeIds: [CardTypeId.Prophecy],
                expected: calculateBackground(CardTypeId.Prophecy),
            },
            {
                typeIds: [CardTypeId.Action, CardTypeId.Duration],
                expected: calculateBackground(CardTypeId.Duration),
            },
            {
                typeIds: [CardTypeId.Action, CardTypeId.Night],
                expected: calculateBackground(CardTypeId.Action),
            },
            {
                typeIds: [CardTypeId.Action, CardTypeId.Reaction],
                expected: calculateBackground(CardTypeId.Reaction),
            },
            {
                typeIds: [CardTypeId.Action, CardTypeId.Ruins],
                expected: calculateBackground(CardTypeId.Ruins),
            },
            {
                typeIds: [CardTypeId.Action, CardTypeId.Shelter],
                expected: calculateBackground(CardTypeId.Action, CardTypeId.Shelter),
            },
            {
                typeIds: [CardTypeId.Action, CardTypeId.Treasure],
                expected: calculateBackground(CardTypeId.Action, CardTypeId.Treasure),
            },
            {
                typeIds: [CardTypeId.Action, CardTypeId.Victory],
                expected: calculateBackground(CardTypeId.Action, CardTypeId.Victory),
            },
            {
                typeIds: [CardTypeId.Duration, CardTypeId.Reaction],
                expected: calculateBackground(CardTypeId.Duration, CardTypeId.Reaction),
            },
            {
                typeIds: [CardTypeId.Night, CardTypeId.Duration],
                expected: calculateBackground(CardTypeId.Duration),
            },
            {
                typeIds: [CardTypeId.Reaction, CardTypeId.Shelter],
                expected: calculateBackground(CardTypeId.Reaction, CardTypeId.Shelter),
            },
            {
                typeIds: [CardTypeId.Reserve, CardTypeId.Victory],
                expected: calculateBackground(CardTypeId.Reserve, CardTypeId.Victory),
            },
            {
                typeIds: [CardTypeId.Treasure, CardTypeId.Reserve],
                expected: calculateBackground(CardTypeId.Treasure, CardTypeId.Reserve),
            },
            {
                typeIds: [CardTypeId.Treasure, CardTypeId.Victory],
                expected: calculateBackground(CardTypeId.Treasure, CardTypeId.Victory),
            },
            {
                typeIds: [CardTypeId.Treasure, CardTypeId.Reaction],
                expected: calculateBackground(CardTypeId.Treasure, CardTypeId.Reaction),
            },
            {
                typeIds: [CardTypeId.Victory, CardTypeId.Shelter],
                expected: calculateBackground(CardTypeId.Victory, CardTypeId.Shelter),
            },
            {
                typeIds: [CardTypeId.Victory, CardTypeId.Reaction],
                expected: calculateBackground(CardTypeId.Victory, CardTypeId.Reaction),
            },
            {
                typeIds: [CardTypeId.Action, CardTypeId.Duration, CardTypeId.Reaction],
                expected: calculateBackground(CardTypeId.Duration, CardTypeId.Reaction),
            },
            {
                typeIds: [CardTypeId.Treasure, CardTypeId.Duration],
                expected: calculateBackground(CardTypeId.Treasure, CardTypeId.Duration),
            },
            {
                typeIds: [CardTypeId.Action, CardTypeId.Reserve, CardTypeId.Victory],
                expected: calculateBackground(CardTypeId.Reserve, CardTypeId.Victory),
            },
        ];

        it('with card has given card types should return correct background', () => {
            cardTypeCompinations.forEach(({ typeIds, expected }) => {
                const types = typeIds.map((typeId: CardTypeId) =>
                    dataFixture.createCardType({ id: typeId }),
                );
                fixture.componentRef.setInput('card', dataFixture.createCard({ types }));

                const actual = component.background;

                expect(actual, `for types [${typeIds.map(cardTypeName).join(', ')}]`).toBe(
                    expected,
                );
            });
        });

        it('with two colors should split them diagonally', () => {
            const types = [
                dataFixture.createCardType({ id: CardTypeId.Action }),
                dataFixture.createCardType({ id: CardTypeId.Treasure }),
            ];
            fixture.componentRef.setInput('card', dataFixture.createCard({ types }));
            const expected = 'linear-gradient(to bottom right, #ede4c7 49.5%, #fff095 50.5%)';

            const actual = component.background;

            expect(actual).toBe(expected);
        });
    });

    describe('titleColor', () => {
        it('with card of type Night should return correct titleColor', () => {
            fixture.componentRef.setInput(
                'card',
                dataFixture.createCard({
                    types: [dataFixture.createCardType({ id: CardTypeId.Night })],
                }),
            );

            const actual = component.titleColor;

            expect(actual).toBe('rgba(255, 255, 255, 0.87)');
        });

        it('with card not of type Night should return correct titleColor', () => {
            fixture.componentRef.setInput(
                'card',
                dataFixture.createCard({
                    types: [dataFixture.createCardType({ id: CardTypeId.Action })],
                }),
            );

            const actual = component.titleColor;

            expect(actual).toBe('rgba(0, 0, 0, 0.87)');
        });

        it('with card of type Night and one primary card type should return correct titleColor', () => {
            fixture.componentRef.setInput(
                'card',
                dataFixture.createCard({
                    types: [
                        dataFixture.createCardType({ id: CardTypeId.Duration }),
                        dataFixture.createCardType({ id: CardTypeId.Night }),
                    ],
                }),
            );

            const actual = component.titleColor;

            expect(actual).toBe('rgba(0, 0, 0, 0.87)');
        });

        it('with card of type Night and Action should return correct titleColor', () => {
            fixture.componentRef.setInput(
                'card',
                dataFixture.createCard({
                    types: [
                        dataFixture.createCardType({ id: CardTypeId.Action }),
                        dataFixture.createCardType({ id: CardTypeId.Night }),
                    ],
                }),
            );

            const actual = component.titleColor;

            expect(actual).toBe('rgba(0, 0, 0, 0.87)');
        });
    });

    describe('subtitleColor', () => {
        it('with card of type Night should return correct subtitleColor', () => {
            fixture.componentRef.setInput(
                'card',
                dataFixture.createCard({
                    types: [dataFixture.createCardType({ id: CardTypeId.Night })],
                }),
            );

            const actual = component.subtitleColor;

            expect(actual).toBe('rgba(255, 255, 255, 0.54)');
        });

        it('with card not of type Night should return correct subtitleColor', () => {
            fixture.componentRef.setInput(
                'card',
                dataFixture.createCard({
                    types: [dataFixture.createCardType({ id: CardTypeId.Action })],
                }),
            );

            const actual = component.subtitleColor;

            expect(actual).toBe('rgba(0, 0, 0, 0.54)');
        });

        it('with card of type Night and one primary card type should return correct subtitleColor', () => {
            fixture.componentRef.setInput(
                'card',
                dataFixture.createCard({
                    types: [
                        dataFixture.createCardType({ id: CardTypeId.Duration }),
                        dataFixture.createCardType({ id: CardTypeId.Night }),
                    ],
                }),
            );

            const actual = component.subtitleColor;

            expect(actual).toBe('rgba(0, 0, 0, 0.54)');
        });
    });

    describe('template', () => {
        let editionIconUrlSpy: Mock;
        let costIconUrlsSpy: Mock;

        beforeEach(() => {
            editionIconUrlSpy = vi
                .spyOn(component, 'editionIconUrl', 'get')
                .mockReturnValue(editionIconUrl);
            costIconUrlsSpy = vi.spyOn(component, 'costIconUrls', 'get').mockReturnValue([]);
        });

        it('should bind "background" style of MatCard correctly', () => {
            const background = '#999';
            const expected = 'rgb(153, 153, 153)';
            vi.spyOn(component, 'background', 'get').mockReturnValue(background);
            fixture.detectChanges();

            const actual = fixture.debugElement.query(By.directive(MatCard)).styles['background'];

            expect(actual).toBe(expected);
        });

        it('should bind "color" style of MatCardTitle correctly', () => {
            const titleColor = 'rgba(255, 255, 255, 0.87)';
            const expected = 'rgba(255, 255, 255, 0.87)';
            vi.spyOn(component, 'titleColor', 'get').mockReturnValue(titleColor);
            fixture.detectChanges();

            const actual = fixture.debugElement.query(By.directive(MatCardTitle)).styles['color'];

            expect(actual).toBe(expected);
        });

        it('should bind "color" style of shuffle button correctly', () => {
            const titleColor = 'rgba(255, 255, 255, 0.87)';
            const expected = 'rgba(255, 255, 255, 0.87)';
            vi.spyOn(component, 'titleColor', 'get').mockReturnValue(titleColor);
            fixture.detectChanges();

            const actual = fixture.debugElement.query(By.css('button[mat-icon-button]')).styles[
                'color'
            ];

            expect(actual).toBe(expected);
        });

        it('should bind "color" style of wiki link correctly', () => {
            const titleColor = 'rgba(255, 255, 255, 0.87)';
            const expected = 'rgba(255, 255, 255, 0.87)';
            vi.spyOn(component, 'titleColor', 'get').mockReturnValue(titleColor);
            fixture.detectChanges();

            const actual = fixture.debugElement.query(By.css('a[mat-icon-button]')).styles['color'];

            expect(actual).toBe(expected);
        });

        it('should bind "color" style of MatCardSubtitle correctly', () => {
            const subtitleColor = 'rgba(255, 255, 255, 0.54)';
            const expected = 'rgba(255, 255, 255, 0.54)';
            vi.spyOn(component, 'subtitleColor', 'get').mockReturnValue(subtitleColor);
            fixture.detectChanges();

            const actual = fixture.debugElement.query(By.directive(MatCardSubtitle)).styles[
                'color'
            ];

            expect(actual).toBe(expected);
        });

        it('with editionIconUrl is null should not display edition icon', () => {
            editionIconUrlSpy.mockReturnValue(null);
            fixture.detectChanges();

            const actual = fixture.debugElement.query(By.css('.edition-icon'));

            expect(actual).toBeNull();
        });

        it('with editionIconUrl is not null should display edition icon', () => {
            editionIconUrlSpy.mockReturnValue(editionIconUrl);
            fixture.detectChanges();

            const actual = fixture.debugElement.query(By.css('.edition-icon'));

            expect(actual).not.toBeNull();
        });

        it('with editionIconUrl is not null should bind src of edition icon correctly', () => {
            const expected = editionIconUrl;
            editionIconUrlSpy.mockReturnValue(expected);
            fixture.detectChanges();

            const actual = fixture.debugElement.query(By.css('.edition-icon')).properties['src'];

            expect(actual).toBe(expected);
        });

        it('should display cost icons correctly', () => {
            const expected = ['/assets/card_symbols/Coin1.png', '/assets/card_symbols/Potion.png'];
            costIconUrlsSpy.mockReturnValue(expected);
            fixture.detectChanges();

            const actual = fixture.debugElement
                .queryAll(By.css('.cost-icon'))
                .map((costIcon) => costIcon.properties['src'] as string);

            expect(actual).toEqual(expected);
        });

        it('should bind content of MatCardTitle correctly', () => {
            const card = dataFixture.createCard();
            fixture.componentRef.setInput('card', card);
            fixture.detectChanges();

            const actual = (
                fixture.debugElement.query(By.directive(MatCardTitle)).nativeElement as HTMLElement
            ).textContent;

            expect(actual).toBe(card.name);
        });

        it('should bind content of MatCardSubtitle correctly', () => {
            const card = dataFixture.createCard();
            fixture.componentRef.setInput('card', card);
            const expected = 'Action - Attack';
            vi.spyOn(component, 'typesLabel', 'get').mockReturnValue(expected);
            fixture.detectChanges();

            const actual = (
                fixture.debugElement.query(By.directive(MatCardSubtitle))
                    .nativeElement as HTMLElement
            ).textContent;

            expect(actual).toBe(expected);
        });

        it('with showImage is false should not render image', () => {
            fixture.componentRef.setInput('showImage', false);
            fixture.detectChanges();

            const actual = fixture.debugElement.query(By.css('.art'));

            expect(actual).toBeNull();
        });

        it('with showImage is true should render placeholder and image of card', () => {
            const card = dataFixture.createCard();
            fixture.componentRef.setInput('card', card);
            fixture.componentRef.setInput('showImage', true);
            fixture.detectChanges();

            const actual = fixture.debugElement.query(By.css('.art'));

            expect(actual.query(By.css('.art-placeholder')), 'placeholder').not.toBeNull();
            expect(actual.query(By.css('.art-image')).properties['src'], 'src').toBe(
                component.artUrl,
            );
            expect(actual.query(By.css('.art-image')).properties['alt'], 'alt').toBe(card.name);
        });

        it('with image is still loading should render art frame without "loaded" class', () => {
            fixture.componentRef.setInput('showImage', true);
            fixture.detectChanges();

            const actual = fixture.debugElement.query(By.css('.art-frame')).classes['loaded'];

            expect(actual).toBeFalsy();
        });

        it('with image has loaded should render art frame with "loaded" class', () => {
            fixture.componentRef.setInput('showImage', true);
            fixture.detectChanges();

            fixture.debugElement.query(By.css('.art-image')).triggerEventHandler('load');
            fixture.detectChanges();
            const actual = fixture.debugElement.query(By.css('.art-frame')).classes['loaded'];

            expect(actual).toBe(true);
        });

        it('with kingdom card should render art frame without "landscape" class', () => {
            fixture.componentRef.setInput('card', dataFixture.createCard({ isKingdomCard: true }));
            fixture.componentRef.setInput('showImage', true);
            fixture.detectChanges();

            const actual = fixture.debugElement.query(By.css('.art-frame')).classes['landscape'];

            expect(actual).toBeFalsy();
        });

        it('with special card should render art frame with "landscape" class', () => {
            fixture.componentRef.setInput('card', dataFixture.createCard({ isKingdomCard: false }));
            fixture.componentRef.setInput('showImage', true);
            fixture.detectChanges();

            const actual = fixture.debugElement.query(By.css('.art-frame')).classes['landscape'];

            expect(actual).toBe(true);
        });

        it('with image failed to load should render placeholder only', () => {
            fixture.componentRef.setInput('showImage', true);
            fixture.detectChanges();

            fixture.debugElement.query(By.css('.art-image')).triggerEventHandler('error');
            fixture.detectChanges();
            const actual = fixture.debugElement.query(By.css('.art'));

            expect(actual.query(By.css('.art-image')), 'image').toBeNull();
            expect(actual.query(By.css('.art-placeholder')), 'placeholder').not.toBeNull();
        });

        it('with showImage is true should render illustrator below image', () => {
            fixture.componentRef.setInput(
                'card',
                dataFixture.createCard({ illustrator: 'Claus Stephan' }),
            );
            fixture.componentRef.setInput('showImage', true);
            fixture.detectChanges();

            const actual = (
                fixture.debugElement.query(By.css('.art figcaption')).nativeElement as HTMLElement
            ).textContent.trim();

            expect(actual).toBe('Illustrator: Claus Stephan');
        });

        it('should bind "color" style of image figure correctly', () => {
            const subtitleColor = 'rgba(255, 255, 255, 0.54)';
            vi.spyOn(component, 'subtitleColor', 'get').mockReturnValue(subtitleColor);
            fixture.componentRef.setInput('showImage', true);
            fixture.detectChanges();

            const actual = fixture.debugElement.query(By.css('.art')).styles['color'];

            expect(actual).toBe(subtitleColor);
        });

        it('with card has no illustrator should not render illustrator', () => {
            fixture.componentRef.setInput('card', dataFixture.createCard({ illustrator: '' }));
            fixture.componentRef.setInput('showImage', true);
            fixture.detectChanges();

            const actual = fixture.debugElement.query(By.css('.art figcaption'));

            expect(actual).toBeNull();
        });

        it('with showDescription is false should not render description', () => {
            fixture.componentRef.setInput('showDescription', false);
            fixture.detectChanges();

            const actual = fixture.debugElement.query(By.directive(CardDescriptionStubComponent));

            expect(actual).toBeNull();
        });

        it('with showDescription is true should render description of card', () => {
            const card = dataFixture.createCard();
            fixture.componentRef.setInput('card', card);
            fixture.componentRef.setInput('showDescription', true);
            fixture.detectChanges();

            const actual = fixture.debugElement.query(By.directive(CardDescriptionStubComponent))
                .componentInstance as CardDescriptionStubComponent;

            expect(actual.description()).toBe(card.description);
        });

        it('should label shuffle button', () => {
            fixture.detectChanges();

            const actual = fixture.debugElement.query(By.css('button[mat-icon-button]'));

            expect(actual.attributes['aria-label']).toBe('Shuffle card');
        });

        it('should bind click event of shuffle button correctly', () => {
            const reshuffleEmitSpy = vi
                .spyOn(component.reshuffle, 'emit')
                .mockReturnValue(undefined);
            fixture.detectChanges();

            fixture.debugElement.query(By.css('button[mat-icon-button]')).nativeElement.click();

            expect(reshuffleEmitSpy).toHaveBeenCalled();
        });

        it('should render wiki link as MatIconButton left of shuffle button', () => {
            fixture.detectChanges();

            const actual = fixture.debugElement
                .queryAll(By.directive(MatIconButton))
                .map((button) => (button.nativeElement as HTMLElement).tagName);

            expect(actual).toEqual(['A', 'BUTTON']);
        });

        it('should link wiki link to wiki page of card', () => {
            const card = dataFixture.createCard();
            fixture.componentRef.setInput('card', card);
            fixture.detectChanges();

            const actual = fixture.debugElement.query(By.css('a[mat-icon-button]'));

            expect(actual.attributes['href']).toBe(card.wikiUrl);
        });

        it('should open wiki link in new tab without access to the app', () => {
            fixture.detectChanges();

            const actual = fixture.debugElement.query(By.css('a[mat-icon-button]'));

            expect(actual.attributes['target'], 'target').toBe('_blank');
            expect(actual.attributes['rel'], 'rel').toBe('noopener');
        });

        it('should label wiki link', () => {
            fixture.detectChanges();

            const actual = fixture.debugElement.query(By.css('a[mat-icon-button]'));

            expect(actual.attributes['aria-label']).toBe('Open in wiki');
        });

        it('should render wiki link with "open_in_new" icon', () => {
            fixture.detectChanges();

            const actual = fixture.debugElement.query(By.css('a[mat-icon-button] mat-icon'));

            expect(actual.nativeElement.textContent).toBe('open_in_new');
        });
    });
});
