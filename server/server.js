const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: '*',
        methods: ['GET', 'POST']
    }
});

// Simple Matchmaking state
let waitingPlayers = [];
let activeRooms = {};

let roomIdCounter = 1;

io.on('connection', (socket) => {
    console.log('A user connected:', socket.id);

    socket.on('authenticate', (data) => {
        socket.userId = data.userId || socket.id;
        console.log('User authenticated as:', socket.userId);
    });

    socket.on('joinQuickMatch', () => {
        console.log(`${socket.id} is looking for a match.`);

        // Check if there's someone waiting
        if (waitingPlayers.length > 0) {
            // Create a match
            const opponentSocket = waitingPlayers.pop();
            const roomId = `room_${roomIdCounter++}`;

            socket.join(roomId);
            opponentSocket.join(roomId);

            activeRooms[roomId] = {
                players: [opponentSocket.id, socket.id],
                turn: 0
            };

            // Notify players
            io.to(roomId).emit('matchFound', { roomId, players: [opponentSocket.userId, socket.userId] });

            console.log(`Match created: ${roomId} with ${opponentSocket.id} and ${socket.id}`);

            // In a real game, initialize the deck, deal cards, and send state to players here
            // For MVP, we will tell the frontend to start
            io.to(roomId).emit('gameStart', { starter: opponentSocket.id });
        } else {
            // Add to waiting list
            waitingPlayers.push(socket);
            socket.emit('waitingForMatch', { message: 'Waiting for an opponent...' });
        }
    });

    socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
        waitingPlayers = waitingPlayers.filter(p => p.id !== socket.id);
        // Handle disconnection for active rooms (auto-drop)
    });
});

const PORT = 3000;
server.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
