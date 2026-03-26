// UI Controller for the Game Table

import { GameLogic } from './gameLogic.js';

export class UIController {
    constructor() {
        this.playerHandEl = document.getElementById('player-hand');
        this.closedDeckEl = document.getElementById('closed-deck');
        this.openDeckEl = document.getElementById('open-deck');
        this.jokerIndicatorEl = document.getElementById('joker-indicator');

        // Bind UI actions
        document.getElementById('btn-sort').addEventListener('click', () => {
            if (this.onSort) this.onSort();
        });

        document.getElementById('btn-group').addEventListener('click', () => {
            if (this.onGroup) this.onGroup();
        });

        document.getElementById('btn-declare').addEventListener('click', () => {
            if (this.onDeclare) this.onDeclare();
        });

        document.getElementById('btn-drop').addEventListener('click', () => {
            if (this.onDrop) this.onDrop();
        });

        this.selectedCards = new Set();
    }

    // Define callbacks that GameController will inject
    onSort = null;
    onGroup = null;
    onDeclare = null;
    onDrop = null;
    onCardSelect = null;
    onCardDrag = null;
    onDrawClosedDeck = null;
    onDrawOpenDeck = null;
    onDiscard = null; // Dragging to open deck

    // Render player hand
    renderHand(hand) {
        this.playerHandEl.innerHTML = '';

        hand.forEach((group, groupIndex) => {
            // Create group container
            const groupEl = document.createElement('div');
            groupEl.className = 'hand-group';
            groupEl.dataset.group = groupIndex;
            
            // Calculate group status (OG Rummy Style)
            const type = GameLogic.analyzeGroup(group);
            const labelEl = document.createElement('div');
            labelEl.className = `group-label status-${type.toLowerCase()}`;
            
            let labelText = type.replace('_', ' ');
            if (type === 'INVALID') labelText = 'Invalid';
            labelEl.innerText = labelText;
            
            groupEl.appendChild(labelEl);

            groupEl.style.display = 'flex';
            groupEl.style.gap = '-30px'; 
            groupEl.style.marginRight = '15px';
            groupEl.style.minWidth = '80px';
            groupEl.style.position = 'relative';
            groupEl.style.paddingTop = '20px'; // Space for label

            // Drag and Drop Zone (Group Level)
            groupEl.addEventListener('dragover', e => e.preventDefault());
            groupEl.addEventListener('drop', e => {
                e.preventDefault();
                const cardId = e.dataTransfer.getData('text/plain');
                if (this.onCardDrag && cardId) this.onCardDrag(cardId, groupIndex);
            });

            group.forEach((card, cardIndex) => {
                const cardEl = this.createCardElement(card);
                cardEl.dataset.group = groupIndex;
                cardEl.dataset.index = cardIndex;

                if (this.selectedCards.has(card.id)) {
                    cardEl.classList.add('selected');
                }

                // Drag and Drop (Card Level Insert)
                cardEl.addEventListener('dragover', e => e.preventDefault());
                cardEl.addEventListener('drop', e => {
                    e.preventDefault();
                    e.stopPropagation(); // don't trigger group drop
                    const cardId = e.dataTransfer.getData('text/plain');
                    if (this.onCardDrag && cardId && cardId !== card.id) {
                        this.onCardDrag(cardId, groupIndex, cardIndex);
                    }
                });

                // Add to group
                groupEl.appendChild(cardEl);
            });

            this.playerHandEl.appendChild(groupEl);
        });
    }

    createCardElement(card) {
        const el = document.createElement('div');
        const isRed = card.suit === 'hearts' || card.suit === 'diamonds';
        let faceClass = '';
        if (card.rank === 'K' || card.rank === 'Q' || card.rank === 'J') {
            faceClass = ` face-card face-${card.rank}`;
        }

        el.className = `playing-card ${isRed ? 'red' : 'black'}${faceClass}`;
        el.id = `card-${card.id}`;

        const suitSymbol = this.getSuitSymbol(card.suit);

        if (card.isJoker && card.suit === 'joker') {
            el.className += ' face-joker';
            el.innerHTML = `<div class="card-top"><span class="card-rank">JKR</span><span class="card-suit">🃏</span></div>`;
        } else {
            el.innerHTML = `
        <div class="card-top">
          <span class="card-rank">${card.rank}</span>
          <span class="card-suit">${suitSymbol}</span>
        </div>
        <div class="card-center">${suitSymbol}</div>
        <div class="card-bottom">
          <span class="card-rank">${card.rank}</span>
          <span class="card-suit">${suitSymbol}</span>
        </div>
        ${card.isWild ? '<span style="color:var(--accent); font-size:0.6rem; position:absolute; bottom:5px;">JOKER</span>' : ''}
      `;
        }

        // Interactions
        el.addEventListener('click', () => this.toggleCardSelection(card.id, el));

        // Draggable configuration
        el.setAttribute('draggable', 'true');
        el.addEventListener('dragstart', (e) => {
            e.dataTransfer.setData('text/plain', card.id);
            el.classList.add('dragging');
            el.style.opacity = '0.5';
        });
        el.addEventListener('dragend', () => {
            el.classList.remove('dragging');
            el.style.opacity = '1';
        });

        return el;
    }

    toggleCardSelection(cardId, el) {
        if (this.selectedCards.has(cardId)) {
            this.selectedCards.delete(cardId);
            el.classList.remove('selected');
        } else {
            this.selectedCards.add(cardId);
            el.classList.add('selected');
        }
    }

    clearSelection() {
        this.selectedCards.clear();
        const els = this.playerHandEl.querySelectorAll('.playing-card.selected');
        els.forEach(el => el.classList.remove('selected'));
    }

    getSelectedCardIds() {
        return Array.from(this.selectedCards);
    }

    setWildJoker(card) {
        let oldJoker = this.jokerIndicatorEl.querySelector('.playing-card');
        if (oldJoker) oldJoker.remove();

        const jokerEl = this.createCardElement(card);
        jokerEl.style.transform = 'scale(0.8)'; // Make it smaller
        jokerEl.setAttribute('draggable', 'false'); // Don't drag the indicator

        this.jokerIndicatorEl.appendChild(jokerEl);
    }

    setOpenDeckCard(card) {
        this.openDeckEl.innerHTML = '';
        if (card) {
            const cardEl = this.createCardElement(card);
            cardEl.style.margin = '0';
            cardEl.setAttribute('draggable', 'false');
            this.openDeckEl.appendChild(cardEl);
        }
    }

    getSuitSymbol(suit) {
        switch (suit) {
            case 'hearts': return '♥';
            case 'diamonds': return '♦';
            case 'clubs': return '♣';
            case 'spades': return '♠';
            default: return '';
        }
    }

    startPlayerTurnTimer(seconds) {
        const fill = document.getElementById('player-timer');
        fill.style.transition = 'none';
        fill.style.width = '100%';

        // Force reflow
        void fill.offsetWidth;

        fill.style.transition = `width ${seconds}s linear`;
        fill.style.width = '0%';
    }

    showTurnAnnouncement(text) {
        const el = document.getElementById('turn-announcement');
        const txtEl = document.getElementById('turn-text');
        txtEl.innerText = text;

        el.classList.add('active');
        setTimeout(() => {
            el.classList.remove('active');
        }, 1500);
    }

    showResult(results, onLobby, onPlayAgain) {
        const modal = document.getElementById('result-modal');
        const tbody = document.getElementById('result-tbody');
        tbody.innerHTML = '';

        results.forEach(res => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${res.name}</td>
                <td><span class="badge ${res.winner ? 'gold-text' : ''}">${res.winner ? 'WINNER' : 'LOSER'}</span></td>
                <td>${res.points}</td>
            `;
            tbody.appendChild(tr);
        });

        modal.classList.add('active');

        document.getElementById('btn-result-lobby').onclick = () => {
            modal.classList.remove('active');
            if (onLobby) onLobby();
        };

        document.getElementById('btn-result-play').onclick = () => {
            modal.classList.remove('active');
            if (onPlayAgain) onPlayAgain();
        };
    }
}
