// TCP Socket Simulator
class TCPSocketSimulator {
  constructor() {
    this.connections = new Map();
    this.messageQueue = [];
    this.isServerRunning = false;
    this.serverPort = null;
    this.messageListeners = [];
  }

  // Start TCP server (Alice)
  startServer(port) {
    this.isServerRunning = true;
    this.serverPort = port;
    console.log(`TCP Server started on port ${port}`);
    return Promise.resolve();
  }

  // Connect to TCP server (Bob)
  connect(host, port) {
    if (!this.isServerRunning || this.serverPort !== port) {
      throw new Error(`No server running on ${host}:${port}`);
    }

    const connectionId = `${host}:${port}`;
    this.connections.set(connectionId, { host, port, connected: true });
    console.log(`Connected to TCP server ${connectionId}`);
    return Promise.resolve(connectionId);
  }

  // Send data via TCP socket
  send(connectionId, data) {
    const connection = this.connections.get(connectionId);
    if (!connection || !connection.connected) {
      throw new Error("Connection not established");
    }

    // Simulate network delay
    return new Promise((resolve) => {
      setTimeout(() => {
        const message = {
          from: connectionId,
          data: data,
          timestamp: Date.now(),
        };

        // Notify all listeners
        this.messageListeners.forEach((callback) => {
          try {
            callback(message);
          } catch (error) {
            console.error("Error in message listener:", error);
          }
        });

        console.log(`TCP Data sent: ${data.substring(0, 50)}...`);
        resolve();
      }, 100);
    });
  }

  // Receive data from TCP socket
  receive(callback) {
    this.messageListeners.push(callback);
    return callback; // Return the callback so it can be removed later if needed
  }

  // Close connection
  close(connectionId) {
    this.connections.delete(connectionId);
    console.log(`Connection ${connectionId} closed`);
  }

  // Stop server
  stopServer() {
    this.isServerRunning = false;
    this.serverPort = null;
    this.connections.clear();
    this.messageQueue = [];
    console.log("TCP Server stopped");
  }
}

// Make TCPSocketSimulator available globally
if (typeof window !== "undefined") {
  window.TCPSocketSimulator = TCPSocketSimulator;
  console.log("TCPSocketSimulator class loaded");
} else {
  // For Node.js environments
  module.exports = TCPSocketSimulator;
}
