// server.js
const WebSocket = require('ws');
const mysql = require('mysql');

// WebSocket port
const PORT = 8080;

// MySQL connection
const db = mysql.createConnection({
  host: 'database-1.c7uaoiwcik6f.ap-south-1.rds.amazonaws.com',
  user: 'GCRC',
  password: 'bharath#101997',
  database: 'company_db'
});

db.connect(err => {
  if (err) throw err;
  console.log("Connected to MySQL!");
});

// Create WebSocket server
const wss = new WebSocket.Server({ host: '0.0.0.0', port: PORT });

wss.on('connection', (ws) => {
  console.log('Client connected');

  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);

      if ((data.type === 'fetchByDate' || data.type === 'fetchOrders') && data.date) {
        fetchOrderDetailsByDateAndReply(ws, data.date);
      }

    } catch (err) {
      console.error('Invalid message received:', err);
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'error', message: 'Invalid message format' }));
      }
    }
  });

  ws.on('close', () => console.log('Client disconnected'));
});

// Fetch full order details and send ONLY to requesting client
function fetchOrderDetailsByDateAndReply(ws, date) {
  db.query(
    'SELECT farmer_name, place, taluk, no_of_eggs FROM farmers WHERE delivery_time = ?',
    [date],
    (err, results) => {
      if (err) {
        console.error('Error fetching order details:', err);
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'error', message: 'Database error' }));
        }
      } else {
        const totalEggs = results.reduce((sum, row) => sum + row.no_of_eggs, 0);
        const response = {
          type: 'orderDetails',
          date: date,
          total_orders: totalEggs,
          orders: results || []
        };

        console.log('Sending order details to client:', JSON.stringify(response));

        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify(response));
        }
      }
    }
  );
}

console.log(`WebSocket server running on ws://0.0.0.0:${PORT}`);

