const http = require('http');
const {WebSocketServer} = require('ws');
const url = require('url');
const uuidv4 = require('uuid').v4;

const PORT = 8080;
const server = http.createServer();
const wsServer = new WebSocketServer({server});

const connections = {}
const users = {}


const handleMessage = (bytes, uuid) => {
    console.log('handleMessage', bytes, uuid);
    const message = JSON.parse(bytes.toString());
    console.log('Parsed message:', message);
    const user = users[uuid];
    if (!user) {
        console.error('User not found for UUID:', uuid);
        return;
    }
    user.state = message;
    broadcast();
}

const handleClose = (uuid) => {
    console.log('handleClose', uuid);
    if (connections[uuid]) {
        connections[uuid].close();
        delete connections[uuid];
    }
    if (users[uuid]) {
        delete users[uuid];
    }
    broadcast();

}

const broadcast = () => {
    Object.keys(connections).forEach((uuid) => {
        const ws = connections[uuid];
        const message = JSON.stringify(users)
        ws.send(message);
    });
}

wsServer.on('connection', (ws, request) => {
    const username = url.parse(request.url, true).query.username || 'Guest';
    console.log('Username:', username);
    const uuid = uuidv4();

    connections[uuid] = ws;
    users[uuid] = {
        username: username,
        state : { }
    }

    ws.on('message', (message) => {
        console.log(`Received message: ${message}`);
        handleMessage(message, uuid);
    });
    
    ws.on('close', () => {
        console.log('Client disconnected');
        handleClose(uuid);
    }); 
});




server.listen(PORT, () => {
  console.log(`Server is listening on port ${PORT}`);
});