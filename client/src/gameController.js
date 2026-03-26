// Game Controller

import { GameLogic } from './gameLogic.js';
import { UIController } from './uiController.js';

export const GameController = {
    state: {
        deck: [],
        hands: [],
        openDeck: [],
        wildJoker: null,
        myPlayerId: 0,
        currentPlayer: 0, // 0 = me, 1 = opponent
        hasDrawn: false
    },

    ui: new UIController(),

    startPracticeMatch() {
        console.log("Initializing Practice Match...");

        // 1. Create and Shuffle Deck
        this.state.deck = GameLogic.createDeck();
        this.state.deck = GameLogic.shuffle(this.state.deck);

        // 2. Deal Cards (2 players: Me and Bot)
        this.state.hands = GameLogic.dealCards(this.state.deck, 2, 13);

        // 3. Pick Wild Joker
        this.state.wildJoker = GameLogic.pickWildJoker(this.state.deck);
        this.ui.setWildJoker(this.state.wildJoker);

        // 4. Open first card
        const firstOpen = this.state.deck.pop();
        this.state.openDeck.push(firstOpen);
        this.ui.setOpenDeckCard(firstOpen);

        // Initial grouping (just one big group for now)
        this.state.myHandGroups = [this.state.hands[0]];

        // Setup UI Callbacks
        this.ui.onSort = () => this.sortHand();
        this.ui.onGroup = () => this.groupCards();
        this.ui.onDeclare = () => this.declareHand();
        this.ui.onDrop = () => this.dropHand();
        this.ui.onCardDrag = (cardId, tgtGIdx, tgtCIdx) => this.moveCard(cardId, tgtGIdx, tgtCIdx);

        // Setup Draw/Discard
        document.getElementById('closed-deck').addEventListener('click', () => this.drawFromClosed());
        document.getElementById('open-deck').addEventListener('click', () => this.drawFromOpen());

        this.startTurn();
    },

    startTurn() {
        this.state.hasDrawn = false;
        this.ui.renderHand(this.state.myHandGroups);
        this.ui.startPlayerTurnTimer(30);

        if (this.state.currentPlayer === this.state.myPlayerId) {
            this.ui.showTurnAnnouncement("YOUR TURN");
        } else {
            this.ui.showTurnAnnouncement("BOT'S TURN");
        }

        console.log(this.state.currentPlayer === this.state.myPlayerId ? "Your turn!" : "Bot's turn!");
    },

    drawFromClosed() {
        if (this.state.currentPlayer !== this.state.myPlayerId || this.state.hasDrawn) return;

        const card = this.state.deck.pop();
        this.state.myHandGroups[0].push(card);
        this.state.hasDrawn = true;

        this.updateUI();
    },

    drawFromOpen() {
        if (this.state.currentPlayer !== this.state.myPlayerId || this.state.hasDrawn) return;
        if (this.state.openDeck.length === 0) return;

        const card = this.state.openDeck.pop();
        this.state.myHandGroups[0].push(card);
        this.state.hasDrawn = true;

        this.ui.setOpenDeckCard(this.state.openDeck[this.state.openDeck.length - 1] || null);
        this.updateUI();
    },

    discardCard(cardId) {
        if (!this.state.hasDrawn) {
            alert("You must draw a card first!");
            return;
        }

        // Find card and remove
        let foundStr = null;
        let cardObj = null;
        for (let g = 0; g < this.state.myHandGroups.length; g++) {
            const idx = this.state.myHandGroups[g].findIndex(c => c.id === cardId);
            if (idx !== -1) {
                cardObj = this.state.myHandGroups[g].splice(idx, 1)[0];
                foundStr = true;
                break;
            }
        }

        if (foundStr) {
            this.state.openDeck.push(cardObj);
            this.ui.setOpenDeckCard(cardObj);
            this.updateUI();
            // End turn
            console.log("Turn ended");
            this.state.currentPlayer = 1; // Bot's turn
            setTimeout(() => this.playBotTurn(), 1500);
        }
    },

    sortHand() {
        // Sort logic (group by suit, then value)
        let flatHand = this.state.myHandGroups.flat();
        flatHand.sort((a, b) => {
            if (a.suit < b.suit) return -1;
            if (a.suit > b.suit) return 1;
            return a.value - b.value;
        });
        this.state.myHandGroups = [flatHand];
        this.updateUI();
    },

    groupCards() {
        const selectedIds = this.ui.getSelectedCardIds();
        if (selectedIds.length === 0) return;

        // Create a new group for selected cards
        let newGroup = [];
        for (let g = 0; g < this.state.myHandGroups.length; g++) {
            this.state.myHandGroups[g] = this.state.myHandGroups[g].filter(c => {
                if (selectedIds.includes(c.id)) {
                    newGroup.push(c);
                    return false;
                }
                return true;
            });
        }

        // Clean up empty groups
        this.state.myHandGroups = this.state.myHandGroups.filter(g => g.length > 0);

        if (newGroup.length > 0) {
            this.state.myHandGroups.push(newGroup);
        }

        this.ui.clearSelection();
        this.updateUI();
    },

    declareHand() {
        const flatHand = this.state.myHandGroups.flat();
        if (flatHand.length !== 14) {
            alert("You can only declare during your turn after drawing a card (you must have 14 cards).");
            return;
        }

        const selectedIds = this.ui.getSelectedCardIds();
        if (selectedIds.length !== 1) {
            alert("Please select exactly ONE card to discard/finish before declaring.");
            return;
        }

        const finishCardId = selectedIds[0];

        // Create a copy of groups without the finish card
        const testGroups = this.state.myHandGroups.map(g => g.filter(c => c.id !== finishCardId)).filter(g => g.length > 0);

        const result = GameLogic.validateDeclaration(testGroups);

        if (result.valid) {
            // Success! Show Premium Result Modal
            const results = [
                { name: "You (Player)", winner: true, points: 0 },
                { name: "Opponent (Bot)", winner: false, points: 40 } // Mock bot points
            ];

            this.ui.showResult(results,
                () => { window.location.reload(); }, // Lobby ref
                () => { this.startPracticeMatch(); } // Play again
            );

            // Formally end the game 
            this.state.openDeck.push(flatHand.find(c => c.id === finishCardId));
            this.updateUI();
        } else {
            const points = GameLogic.calculatePoints(testGroups);
            alert("❌ INVALID DECLARATION! ❌\n\nReason: " + result.message + "\n\nYour Points: " + points);
        }
    },

    moveCard(cardId, targetGroupIndex, targetCardIndex) {
        // Find card and remove from current group
        let cardObj = null;
        for (let g = 0; g < this.state.myHandGroups.length; g++) {
            const idx = this.state.myHandGroups[g].findIndex(c => c.id === cardId);
            if (idx !== -1) {
                cardObj = this.state.myHandGroups[g].splice(idx, 1)[0];
                break;
            }
        }
        if (!cardObj) return;

        // Clean empty groups
        this.state.myHandGroups = this.state.myHandGroups.filter(g => g.length > 0);

        targetGroupIndex = parseInt(targetGroupIndex);
        if (targetGroupIndex >= this.state.myHandGroups.length) {
            targetGroupIndex = this.state.myHandGroups.length - 1;
        }

        if (targetGroupIndex < 0) {
            this.state.myHandGroups.push([cardObj]);
        } else if (targetCardIndex !== undefined) {
            this.state.myHandGroups[targetGroupIndex].splice(parseInt(targetCardIndex), 0, cardObj);
        } else {
            this.state.myHandGroups[targetGroupIndex].push(cardObj);
        }

        this.updateUI();
    },

    dropHand() {
        if (this.state.currentPlayer !== this.state.myPlayerId) {
            alert("You can only drop on your turn.");
            return;
        }

        const penalty = this.state.hasDrawn ? 40 : 20; // Middle drop vs Initial drop
        if (confirm(`Are you sure you want to DROP? Penalty: ${penalty} points.`)) {
            alert(`You dropped! Points: ${penalty}`);
            switchScreen('home'); // Exit game back to lobby for now
        }
    },

    playBotTurn() {
        console.log("Bot is playing...");
        // Mock draw from closed
        this.state.deck.pop();
        // Mock discard from bot's hand
        const botHand = this.state.hands[1];
        const discardCard = botHand.pop();
        this.state.openDeck.push(discardCard);

        this.ui.setOpenDeckCard(discardCard);
        console.log("Bot finished turn.");

        this.state.currentPlayer = 0;
        this.startTurn();
    },

    updateUI() {
        this.ui.renderHand(this.state.myHandGroups);

        // Add dummy drop target logic on cards (double click to discard? Or dedicated button?
        // Let's add a double click on player cards to discard logic
        setTimeout(() => {
            const cards = document.querySelectorAll('.playing-card');
            cards.forEach(c => {
                c.addEventListener('dblclick', (e) => {
                    if (c.parentElement.id !== 'open-deck' && c.parentElement.id !== 'closed-deck' && c.parentElement.id !== 'joker-indicator') {
                        this.discardCard(c.id.replace('card-', ''));
                    }
                });
            });
        }, 100);
    }
};
