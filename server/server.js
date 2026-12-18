const http = require('http');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const app = require('./app');
const connectDB = require('./config/db');
const env = require('./config/env');
const logger = require('./utils/logger');
const { setSocketIO } = require('./notifications/notificationService');
const { startPriceCheckCron } = require('./jobs/priceCheckJob');

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: env.clientUrl,
    methods: ['GET', 'POST'],
  },
});

io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) return next();
  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    socket.userId = decoded.id;
    next();
  } catch (_err) {
    next();
  }
});

io.on('connection', (socket) => {
  if (socket.userId) {
    socket.join(`user:${socket.userId}`);
  }
});

setSocketIO(io);

const startServer = async () => {
  try {
    await connectDB();
    startPriceCheckCron();
    server.listen(env.port, () => {
      logger.info(`PriceTrack server listening on http://localhost:${env.port}`);
    });
  } catch (error) {
    logger.error('Failed to start server', { message: error.message });
    process.exit(1);
  }
};

startServer();
