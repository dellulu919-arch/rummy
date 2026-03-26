// Core Rummy Game Logic

const SUITS = ['hearts', 'diamonds', 'clubs', 'spades'];
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const RANK_VALUES = {
    'A': 1, '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, '10': 10, 'J': 11, 'Q': 12, 'K': 13
};

export class GameLogic {
    static createDeck() {
        let deck = [];
        for (let suit of SUITS) {
            for (let rank of RANKS) {
                deck.push({
                    suit,
                    rank,
                    value: RANK_VALUES[rank],
                    isJoker: false,
                    isWild: false,
                    id: `${suit}_${rank}`
                });
            }
        }
        deck.push({ suit: 'joker', rank: 'JOKER', value: 0, isJoker: true, isWild: true, id: 'joker_1' });
        deck.push({ suit: 'joker', rank: 'JOKER', value: 0, isJoker: true, isWild: true, id: 'joker_2' });
        return deck;
    }

    static shuffle(deck) {
        for (let i = deck.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [deck[i], deck[j]] = [deck[j], deck[i]];
        }
        return deck;
    }

    static dealCards(deck, numPlayers, cardsPerPlayer = 13) {
        let hands = [];
        for (let i = 0; i < numPlayers; i++) {
            hands.push(deck.splice(0, cardsPerPlayer));
        }
        return hands;
    }

    static pickWildJoker(deck) {
        const randomIndex = Math.floor(Math.random() * deck.length);
        const wildJoker = deck.splice(randomIndex, 1)[0];

        // Mark all cards with same rank as joker
        if (!wildJoker.isJoker) {
            deck.forEach(card => {
                if (card.rank === wildJoker.rank) {
                    card.isJoker = true;
                    card.isWild = true;
                }
            });
        }
        return wildJoker;
    }

    static isConsecutive(vals) {
        let isSeq = true;
        for (let i = 1; i < vals.length; i++) {
            if (vals[i] !== vals[i - 1] + 1) isSeq = false;
        }
        if (isSeq) return true;

        if (vals[0] === 1) { // Ace
            let altVals = vals.slice(1);
            altVals.push(14);
            altVals.sort((a, b) => a - b);
            let isAltSeq = true;
            for (let i = 1; i < altVals.length; i++) {
                if (altVals[i] !== altVals[i - 1] + 1) isAltSeq = false;
            }
            if (isAltSeq) return true;
        }
        return false;
    }

    static isPureSequence(group) {
        if (group.length < 3) return false;
        if (group.some(c => c.suit === 'joker')) return false;

        const suit = group[0].suit;
        if (group.some(c => c.suit !== suit)) return false;

        let vals = group.map(c => c.value);
        vals.sort((a, b) => a - b);
        return this.isConsecutive(vals);
    }

    static canFormSequenceWithJokers(vals, jokersCount) {
        if (new Set(vals).size !== vals.length) return false; // Duplicate naturals not allowed in sequence

        let requiredJokers = 0;
        for (let i = 1; i < vals.length; i++) {
            requiredJokers += (vals[i] - vals[i - 1] - 1);
        }
        if (requiredJokers <= jokersCount) return true;

        if (vals[0] === 1) {
            let altVals = vals.slice(1);
            altVals.push(14);
            altVals.sort((a, b) => a - b);

            let req2 = 0;
            for (let i = 1; i < altVals.length; i++) {
                req2 += (altVals[i] - altVals[i - 1] - 1);
            }
            if (req2 <= jokersCount) return true;
        }
        return false;
    }

    static isImpureSequence(group) {
        if (group.length < 3) return false;

        let naturals = group.filter(c => !c.isJoker);
        let jokersCount = group.length - naturals.length;

        if (naturals.length === 0) return false;

        const suit = naturals[0].suit;
        if (naturals.some(c => c.suit !== suit)) return false;

        let vals = naturals.map(c => c.value);
        vals.sort((a, b) => a - b);

        return this.canFormSequenceWithJokers(vals, jokersCount);
    }

    static isSet(group) {
        if (group.length < 3 || group.length > 4) return false;

        let naturals = group.filter(c => !c.isJoker);
        if (naturals.length === 0) return true;

        const rank = naturals[0].rank;
        if (naturals.some(c => c.rank !== rank)) return false;

        const suits = new Set(naturals.map(c => c.suit));
        if (suits.size !== naturals.length) return false;

        return true;
    }

    static analyzeGroup(group) {
        if (this.isPureSequence(group)) return 'PURE_SEQUENCE';
        if (this.isImpureSequence(group)) return 'IMPURE_SEQUENCE';
        if (this.isSet(group)) return 'SET';
        return 'INVALID';
    }

    static validateDeclaration(groups) {
        let hasPure = false;
        let sequenceCount = 0;
        let totalValidCards = 0;

        for (let group of groups) {
            let type = this.analyzeGroup(group);
            if (type === 'PURE_SEQUENCE') {
                hasPure = true;
                sequenceCount++;
                totalValidCards += group.length;
            } else if (type === 'IMPURE_SEQUENCE') {
                sequenceCount++;
                totalValidCards += group.length;
            } else if (type === 'SET') {
                totalValidCards += group.length;
            } else {
                return { valid: false, message: "One or more groups are invalid." };
            }
        }

        if (totalValidCards !== 13) {
            return { valid: false, message: `You must group exactly 13 cards to declare (You have ${totalValidCards}).` };
        }

        if (sequenceCount < 2) {
            return { valid: false, message: "You need at least 2 valid sequences." };
        }

        if (!hasPure) {
            return { valid: false, message: "You need at least 1 PURE sequence to declare." };
        }

        return { valid: true, message: "Valid Declaration! You win!" };
    }

    static getCardPoints(card) {
        if (card.isJoker) return 0;
        if (['A', 'K', 'Q', 'J', '10'].includes(card.rank)) return 10;
        return card.value;
    }

    static calculatePoints(groups) {
        let hasPure = false;
        let hasSecondSeq = false;

        // Find first pure sequence
        let pureSeqIdx = -1;
        for (let i = 0; i < groups.length; i++) {
            if (this.isPureSequence(groups[i])) {
                hasPure = true;
                pureSeqIdx = i;
                break;
            }
        }

        if (!hasPure) {
            let pts = groups.flat().reduce((sum, c) => sum + this.getCardPoints(c), 0);
            return Math.min(pts, 80);
        }

        // Find second sequence (pure or impure)
        let secondSeqIdx = -1;
        for (let i = 0; i < groups.length; i++) {
            if (i === pureSeqIdx) continue;
            if (this.isPureSequence(groups[i]) || this.isImpureSequence(groups[i])) {
                hasSecondSeq = true;
                secondSeqIdx = i;
                break;
            }
        }

        if (!hasSecondSeq) {
            // Only first pure sequence is exempt
            let exemptIds = new Set(groups[pureSeqIdx].map(c => c.id));
            let pts = groups.flat().filter(c => !exemptIds.has(c.id)).reduce((sum, c) => sum + this.getCardPoints(c), 0);
            return Math.min(pts, 80);
        }

        // Both sequences exist. All valid groups (sequences/sets) are exempt.
        let exemptIds = new Set();
        for (let group of groups) {
            if (this.analyzeGroup(group) !== 'INVALID') {
                group.forEach(c => exemptIds.add(c.id));
            }
        }

        let pts = groups.flat().filter(c => !exemptIds.has(c.id)).reduce((sum, c) => sum + this.getCardPoints(c), 0);
        return Math.min(pts, 80);
    }
}
