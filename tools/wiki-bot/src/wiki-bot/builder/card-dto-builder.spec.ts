import { CardTypePage, CargoCard } from './../wiki-client/api-models';
import { CardPage } from '../wiki-client/api-models';
import { CardDtoBuilder } from './card-dto-builder';
import { CardDto } from '../../../../../src/app/dtos/card-dto';
import { CardType } from '../../../../../src/app/models/card-type';
import { Edition } from 'src/app/models/edition';

describe('CardDtoBuilder', () => {
    let cardDtoBuilder: CardDtoBuilder;

    const editions: Edition[] = [
        { id: '215', expansion: 'Dominion', edition: '2', icon: '' },
        { id: '216', expansion: 'Dominion', edition: '1', icon: '' },
        { id: '218', expansion: 'Allies', edition: '1', icon: '' },
        { id: '237', expansion: 'Dark Ages', edition: '1', icon: '' },
    ];
    const cardTypes: CardType[] = [
        { id: '241', name: 'Action', scope: '' },
        { id: '242', name: 'Attack', scope: '' },
        { id: '251', name: 'Knight', scope: '' },
    ];
    const nullCargoCard: CargoCard = {
        PageId: '',
        Name: '',
        Expansion: '',
        Purpose: 'Kingdom Pile',
        CostCoin: '',
        CostPotion: '0',
        CostDebt: '',
        CostExtra: '',
        Art: '',
        Illustrator: '',
        Edition: '',
        Types: '',
    };
    const nullCardPage: CardPage = {
        pageid: 0,
        title: '',
        fullurl: 'https://wiki.dominionstrategy.com/',
        revisions: [{ slots: { main: { '*': '' } } }],
    };
    const nullCardDto: CardDto = {
        id: '',
        name: '',
        description: '',
        image: '',
        illustrator: '',
        wikiUrl: 'https://wiki.dominionstrategy.com/',
        editions: [],
        types: [],
        isKingdomCard: true,
        cost: 0,
        costModifier: undefined,
        debt: undefined,
    };

    beforeEach(() => {
        cardDtoBuilder = new CardDtoBuilder();
    });

    describe('build', () => {
        it('with basic cargoCard should return correct card', () => {
            const cargoCard: CargoCard = {
                ...nullCargoCard,
                PageId: '8442',
                Name: 'Barbarian',
                Expansion: 'Allies',
                Purpose: 'Kingdom Pile',
                CostCoin: '5',
                CostPotion: '0',
                CostDebt: '',
                CostExtra: '',
                Art: 'BarbarianArt.jpg',
                Illustrator: 'Julien Delval',
                Edition: '1',
                Types: 'Action-Attack',
            };
            const cardPage: CardPage = {
                ...nullCardPage,
                pageid: 8442,
                title: 'Barbarian',
                fullurl: 'https://wiki.dominionstrategy.com/index.php/Barbarian',
                revisions: [
                    {
                        slots: {
                            main: {
                                '*':
                                    `{{Infobox Card\n` +
                                    `|text = At the start...\n` +
                                    `|text2 = This is gained ...\n}}\n\n`,
                            },
                        },
                    },
                ],
            };
            const expected: CardDto = {
                ...nullCardDto,
                id: '8442',
                name: 'Barbarian',
                description: `At the start...{{divline}}This is gained ...`,
                image: 'BarbarianArt.jpg',
                illustrator: 'Julien Delval',
                wikiUrl: 'https://wiki.dominionstrategy.com/index.php/Barbarian',
                editions: ['218'],
                types: ['241', '242'],
                isKingdomCard: true,
                cost: 5,
            };

            const actual = cardDtoBuilder.build(cargoCard, cardPage, editions, cardTypes);

            expect(actual).toEqual(expect.objectContaining(expected));
        });

        it('with cargoCard is in one edition of a multi edition expansion should return correct card', () => {
            const cargoCard = {
                ...nullCargoCard,
                PageId: '4823',
                Expansion: 'Dominion',
                Art: '',
                Edition: '1',
                Types: '',
            };
            const expected: CardDto = {
                ...nullCardDto,
                id: '4823',
                editions: ['216'],
            };

            const actual = cardDtoBuilder.build(cargoCard, nullCardPage, editions, cardTypes);

            expect(actual).toEqual(expect.objectContaining(expected));
        });

        it('with cargoCard is in all editions of a multi edition expansion should return correct card', () => {
            const cargoCard = {
                ...nullCargoCard,
                PageId: '4818',
                Expansion: 'Dominion',
                Art: '',
                Edition: '1&2',
                Types: '',
            };
            const expected: CardDto = {
                ...nullCardDto,
                id: '4818',
                editions: ['215', '216'],
            };

            const actual = cardDtoBuilder.build(cargoCard, nullCardPage, editions, cardTypes);

            expect(actual).toEqual(expect.objectContaining(expected));
        });

        it('with cardPage contains <br/> in text1 or text2 should return correct card', () => {
            const cardPage: CardPage = {
                ...nullCardPage,
                revisions: [
                    {
                        slots: {
                            main: {
                                '*':
                                    `{{Infobox Card\n` +
                                    `|text = At the<br/>start...\n` +
                                    `|text2 = This is<br/>gained ...\n}}`,
                            },
                        },
                    },
                ],
            };
            const expected: CardDto = {
                ...nullCardDto,
                description: `At the<br>start...{{divline}}This is<br>gained ...`,
            };

            const actual = cardDtoBuilder.build(nullCargoCard, cardPage, editions, cardTypes);

            expect(actual).toEqual(expect.objectContaining(expected));
        });

        it('with http url of cardPage should return wiki url with https', () => {
            const cardPage: CardPage = {
                ...nullCardPage,
                fullurl: 'http://wiki.dominionstrategy.com/index.php/Cellar',
            };
            const expected = 'https://wiki.dominionstrategy.com/index.php/Cellar';

            const actual = cardDtoBuilder.build(nullCargoCard, cardPage, editions, cardTypes);

            expect(actual.wikiUrl).toBe(expected);
        });

        it('with invalid url of cardPage should return empty wiki url', () => {
            vi.spyOn(console, 'error').mockReturnValue(undefined);
            const cardPage: CardPage = { ...nullCardPage, fullurl: 'not a url' };

            const actual = cardDtoBuilder.build(nullCargoCard, cardPage, editions, cardTypes);

            expect(actual.wikiUrl).toBe('');
        });

        it('with invalid url of cardPage should log page and url', () => {
            const consoleErrorSpy = vi.spyOn(console, 'error').mockReturnValue(undefined);
            const cardPage: CardPage = { ...nullCardPage, title: 'Cellar', fullurl: 'not a url' };

            cardDtoBuilder.build(nullCargoCard, cardPage, editions, cardTypes);

            expect(consoleErrorSpy).toHaveBeenCalledWith(
                "Building wiki url of 'Cellar' failed. Invalid url: 'not a url'",
            );
        });

        it('with cargoCard of non-kingdom card should return correct card', () => {
            const cargoCard = {
                ...nullCargoCard,
                Purpose: 'Landscape',
            };
            const expected: CardDto = {
                ...nullCardDto,
                isKingdomCard: false,
            };

            const actual = cardDtoBuilder.build(cargoCard, nullCardPage, editions, cardTypes);

            expect(actual).toEqual(expect.objectContaining(expected));
        });

        it('with cargoCard contains cost extra should return correct card', () => {
            const cargoCard = {
                ...nullCargoCard,
                CostExtra: '*',
            };
            const expected: CardDto = {
                ...nullCardDto,
                costModifier: '*',
            };

            const actual = cardDtoBuilder.build(cargoCard, nullCardPage, editions, cardTypes);

            expect(actual).toEqual(expect.objectContaining(expected));
        });

        it('with cargoCard contains cost debt should return correct card', () => {
            const cargoCard = {
                ...nullCargoCard,
                CostDebt: '4',
            };
            const expected: CardDto = {
                ...nullCardDto,
                debt: 4,
            };

            const actual = cardDtoBuilder.build(cargoCard, nullCardPage, editions, cardTypes);

            expect(actual).toEqual(expect.objectContaining(expected));
        });

        it('with cargoCard contains cost potion should return correct card', () => {
            const cargoCard = {
                ...nullCargoCard,
                CostPotion: '1',
            };
            const expected: CardDto = {
                ...nullCardDto,
                costModifier: 'P',
            };

            const actual = cardDtoBuilder.build(cargoCard, nullCardPage, editions, cardTypes);

            expect(actual).toEqual(expect.objectContaining(expected));
        });

        it('with cargoCard of card type should return correct card', () => {
            const cargoCard: CargoCard = {
                ...nullCargoCard,
                PageId: '577',
                Name: 'Knights',
                Expansion: 'Dark Ages',
                Purpose: 'Kingdom Pile',
                CostCoin: '5',
                CostPotion: '0',
                CostDebt: '',
                CostExtra: '',
                Art: 'KnightsArt.jpg',
                Illustrator: 'Matthias Catrein',
                Edition: '1',
                Types: 'Action-Attack-Knight',
            };
            const cardTypePage: CardTypePage = {
                ...nullCardPage,
                pageid: 577,
                title: 'Knights',
                fullurl: 'https://wiki.dominionstrategy.com/index.php/Knights',
                revisions: [
                    {
                        slots: {
                            main: {
                                '*':
                                    `{{Infobox Card\n` +
                                    `|text = At the start...\n` +
                                    `|text2 = This is gained ...\n}}\n\n`,
                            },
                        },
                    },
                ],
            };
            const expected: CardDto = {
                ...nullCardDto,
                id: '577',
                name: 'Knights',
                description: `At the start...{{divline}}This is gained ...`,
                image: 'KnightsArt.jpg',
                illustrator: 'Matthias Catrein',
                wikiUrl: 'https://wiki.dominionstrategy.com/index.php/Knights',
                editions: ['237'],
                types: ['241', '242', '251'],
                isKingdomCard: true,
                cost: 5,
            };

            const actual = cardDtoBuilder.build(cargoCard, cardTypePage, editions, cardTypes);

            expect(actual).toEqual(expect.objectContaining(expected));
        });
    });
});
