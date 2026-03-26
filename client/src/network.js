import { io } from 'socket.io-client';
import { GameController } from './gameController.js';

export const Network = {
    socket: null,

    init(userId) {
        console.log(`Connecting to server as ${userId}...`);
        // Connect to the local Node.js server
        this.socket = io('http://localhost:3000');

        this.socket.on('connect', () => {
            console.log('Connected to server with ID:', this.socket.id);
            this.socket.emit('authenticate', { userId });
        });

        this.socket.on('waitingForMatch', (data) => {
            console.log(data.message);
            // Wait UI
            let tableInfo = document.querySelector('.table-info');
            if (tableInfo) tableInfo.innerHTML = "Looking for opponent... ⌛";
        });

        this.socket.on('matchFound', (data) => {
            console.log('Match Found!', data);
            let tableInfo = document.querySelector('.table-info');
            if (tableInfo) tableInfo.innerHTML = `Table: ${data.roomId}`;
        });

        this.socket.on('gameStart', (data) => {
            console.log('Game Starting via Network!');
            // Reset the practice match or start a multiplayer one
            // For MVP we just piggy back on Practice logic but ideally server deals
            GameController.startPracticeMatch();
        });
    },

    joinQuickMatch() {
        if (this.socket) {
            this.socket.emit('joinQuickMatch');
        } else {
            console.error("Not connected to server");
        }
    }
};
