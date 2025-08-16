// Enhanced Chat Application with TCP
class TCPChatApp {
  constructor() {
    this.rsa = new window.RSA();
    this.tcpSocket = new window.TCPSocketSimulator();
    this.aliceConnection = null;
    this.bobConnection = null;
    this.bobPublicKey = null;
    this.initializeUI();
    this.startTCPListener();
  }

  initializeUI() {
    try {
      // Alice controls
      document
        .getElementById("generateKeys")
        .addEventListener("click", () => this.generateKeys());
      document
        .getElementById("startAliceServer")
        .addEventListener("click", () => this.startAliceServer());
      document
        .getElementById("sendPublicKey")
        .addEventListener("click", () => this.sendPublicKeyViaTCP());
      document
        .getElementById("aliceSend")
        .addEventListener("click", () => this.sendMessage("alice"));
      document
        .getElementById("aliceInput")
        .addEventListener("keypress", (e) => {
          if (e.key === "Enter") this.sendMessage("alice");
        });

      // Bob controls
      document
        .getElementById("connectBob")
        .addEventListener("click", () => this.connectBobViaTCP());
      document
        .getElementById("bobSend")
        .addEventListener("click", () => this.sendMessage("bob"));
      document.getElementById("bobInput").addEventListener("keypress", (e) => {
        if (e.key === "Enter") this.sendMessage("bob");
      });

      // Bob file input logic
      const bobFileInput = document.getElementById("bobFileInput");
      const bobFileName = document.getElementById("bobFileName");
      const bobSendFile = document.getElementById("bobSendFile");
      bobFileInput.addEventListener("change", () => {
        if (bobFileInput.files && bobFileInput.files.length > 0) {
          // Browsers only expose the file name, not the full path
          bobFileName.textContent = bobFileInput.files[0].name;
          bobSendFile.disabled = false;
        } else {
          bobFileName.textContent = "No file chosen";
          bobSendFile.disabled = true;
        }
      });
      // Bob file send logic
      bobSendFile.addEventListener("click", async () => {
        const file = bobFileInput.files[0];
        if (!file) return;

        // Check if we have Alice's public key
        if (!this.bobPublicKey) {
          alert(
            "Alice's public key not received yet. Please wait for the key exchange to complete."
          );
          return;
        }

        // Read file as ArrayBuffer
        const reader = new FileReader();
        reader.onload = async (e) => {
          const arrayBuffer = e.target.result;
          // Convert ArrayBuffer to Uint8Array
          const fileBytes = new Uint8Array(arrayBuffer);

          try {
            // For large files, you should use hybrid encryption (e.g., AES + RSA), but for demo, we'll chunk and encrypt each chunk with RSA.
            const chunkSize = 32; // 32 bytes for 256-bit RSA block
            let encryptedChunks = [];
            for (let i = 0; i < fileBytes.length; i += chunkSize) {
              const chunk = fileBytes.slice(i, i + chunkSize);
              const encrypted = this.rsa.encryptBytes(chunk, this.bobPublicKey);
              encryptedChunks.push(Array.from(encrypted)); // store as array for JSON
            }

            // Prepare message
            const fileMsg = {
              type: "file",
              filename: file.name,
              totalChunks: encryptedChunks.length,
              encryptedChunks: encryptedChunks,
              sender: "bob",
            };

            // Send as JSON string
            await this.tcpSocket.send(
              this.bobConnection,
              JSON.stringify(fileMsg)
            );
            this.addMessage("bob", "file", `📤 File sent: ${file.name}`);

            // Reset file input
            bobFileInput.value = "";
            bobFileName.textContent = "No file chosen";
            bobSendFile.disabled = true;
          } catch (error) {
            console.error("Error encrypting/sending file:", error);
            this.addMessage(
              "bob",
              "system",
              `⚠️ Failed to send file: ${error.message}`
            );
          }
        };
        reader.readAsArrayBuffer(file);
      });
      // Optionally, disable send file button initially
      bobSendFile.disabled = true;

      console.log("UI initialized successfully");
    } catch (error) {
      console.error("Error initializing UI:", error);
    }
  }

  startTCPListener() {
    this.tcpSocket.receive((message) => {
      this.handleTCPMessage(message);
    });
  }

  generateKeys() {
    const btn = document.getElementById("generateKeys");
    btn.innerHTML = '<span class="loading"></span> Generating RSA Keys...';
    btn.disabled = true;

    // Use setTimeout to allow UI to update
    setTimeout(() => {
      try {
        console.log("Starting RSA key generation...");
        const keys = this.rsa.generateKeyPair(256); // 512-bit modulus
        this.displayKeys(keys);
        btn.innerHTML = "Generate RSA Keys (512-bit)";
        btn.disabled = false;
        document.getElementById("startAliceServer").disabled = false;

        this.addMessage(
          "alice",
          "system",
          "✅ RSA key pair generated (512-bit modulus)"
        );
        this.addMessage(
          "alice",
          "system",
          `📊 Modulus length: ${keys.publicKey.n.toString(2).length} bits`
        );
      } catch (error) {
        console.error("Key generation failed:", error);
        btn.innerHTML = "Generate RSA Keys (512-bit)";
        btn.disabled = false;
        this.addMessage(
          "alice",
          "system",
          "❌ Key generation failed: " + error.message
        );
      }
    }, 100);
  }

  displayKeys(keys) {
    try {
      const publicKeyDiv = document.getElementById("alicePublicKey");
      const privateKeyDiv = document.getElementById("alicePrivateKey");

      publicKeyDiv.textContent = `n: ${keys.publicKey.n.toString(
        16
      )}\ne: ${keys.publicKey.e.toString(16)}`;
      privateKeyDiv.textContent = `d: ${keys.privateKey.d.toString(16)}`;

      document.getElementById("aliceKeys").style.display = "block";
      document.getElementById("aliceKeys").classList.add("fade-in");
    } catch (error) {
      console.error("Error displaying keys:", error);
    }
  }

  async startAliceServer() {
    const port = Number.parseInt(document.getElementById("alicePort").value);
    const btn = document.getElementById("startAliceServer");

    try {
      btn.disabled = true;
      btn.innerHTML = '<span class="loading"></span> Starting Server...';

      await this.tcpSocket.startServer(port);

      btn.innerHTML = "Stop TCP Server";
      btn.classList.remove("btn-success");
      btn.classList.add("btn-danger");
      btn.onclick = () => this.stopAliceServer();

      document.getElementById("sendPublicKey").disabled = false;
      document.getElementById("aliceStatus").textContent =
        "Server running on port " + port;
      document.getElementById("aliceStatus").className = "status connected";

      this.activateStep("alice-step-1");
      this.addMessage(
        "alice",
        "system",
        "✅ TCP server started on port " + port
      );
    } catch (error) {
      console.error("Server start failed:", error);
      btn.disabled = false;
      btn.innerHTML = "Start TCP Server";
      document.getElementById("aliceStatus").textContent =
        "Server start failed: " + error.message;
      document.getElementById("aliceStatus").className = "status disconnected";
    }
  }

  stopAliceServer() {
    const btn = document.getElementById("startAliceServer");
    btn.disabled = true;
    btn.innerHTML = '<span class="loading"></span> Stopping...';

    setTimeout(() => {
      this.tcpSocket.stopServer();

      btn.innerHTML = "Start TCP Server";
      btn.classList.remove("btn-danger");
      btn.classList.add("btn-success");
      btn.onclick = () => this.startAliceServer();
      btn.disabled = false;

      document.getElementById("sendPublicKey").disabled = true;
      document.getElementById("aliceStatus").textContent = "Server stopped";
      document.getElementById("aliceStatus").className = "status disconnected";

      this.resetSteps("alice");
      this.addMessage("alice", "system", "⏹ TCP server stopped");

      if (this.aliceConnection) {
        this.tcpSocket.close(this.aliceConnection);
        this.aliceConnection = null;
      }
    }, 500);
  }

  async connectBobViaTCP() {
    const host = document.getElementById("bobHost").value;
    const port = Number.parseInt(document.getElementById("bobPort").value);
    const btn = document.getElementById("connectBob");

    try {
      btn.disabled = true;
      btn.innerHTML = '<span class="loading"></span> Connecting...';

      this.bobConnection = await this.tcpSocket.connect(host, port);

      btn.innerHTML = "Disconnect";
      btn.classList.remove("btn-primary");
      btn.classList.add("btn-danger");
      btn.onclick = () => this.disconnectBob();

      document.getElementById("bobStatus").textContent =
        "Connected to " + host + ":" + port;
      document.getElementById("bobStatus").className = "status connected";
      document.getElementById("bobSend").disabled = false;
      document.getElementById("bobInput").disabled = false;

      this.activateStep("bob-step-1");
      this.addMessage(
        "bob",
        "system",
        "✅ Connected to Alice's TCP server at " + host + ":" + port
      );
    } catch (error) {
      console.error("Connection failed:", error);
      btn.disabled = false;
      btn.innerHTML = "Connect to Alice's TCP Server";
      document.getElementById("bobStatus").textContent =
        "Connection failed: " + error.message;
      document.getElementById("bobStatus").className = "status disconnected";
    }
  }

  disconnectBob() {
    const btn = document.getElementById("connectBob");
    btn.disabled = true;
    btn.innerHTML = '<span class="loading"></span> Disconnecting...';

    setTimeout(() => {
      this.tcpSocket.close(this.bobConnection);
      this.bobConnection = null;

      btn.innerHTML = "Connect to Alice's TCP Server";
      btn.classList.remove("btn-danger");
      btn.classList.add("btn-primary");
      btn.onclick = () => this.connectBobViaTCP();
      btn.disabled = false;

      document.getElementById("bobStatus").textContent = "Disconnected";
      document.getElementById("bobStatus").className = "status disconnected";
      document.getElementById("bobSend").disabled = true;
      document.getElementById("bobInput").disabled = true;

      this.resetSteps("bob");
      this.addMessage("bob", "system", "⏹ Disconnected from Alice's server");
    }, 500);
  }

  async sendPublicKeyViaTCP() {
    if (!this.bobConnection) {
      this.addMessage(
        "alice",
        "system",
        "⚠️ No client connected to send public key to"
      );
      return;
    }

    try {
      const btn = document.getElementById("sendPublicKey");
      btn.disabled = true;
      btn.innerHTML = '<span class="loading"></span> Sending...';

      const serializedKey = this.rsa.serializePublicKey();
      await this.tcpSocket.send(this.bobConnection, serializedKey);

      btn.innerHTML = "Public Key Sent";
      btn.disabled = true;

      this.activateStep("alice-step-3");
      this.addMessage(
        "alice",
        "system",
        "🔑 Sent RSA public key to Bob via TCP"
      );
      this.addMessage("alice", "tcp", "TCP: Public key sent to client");

      // Show TCP data
      document.getElementById("aliceTcpInfo").style.display = "block";
      document.getElementById("aliceTcpData").textContent = serializedKey;
    } catch (error) {
      console.error("Failed to send public key:", error);
      document.getElementById("sendPublicKey").disabled = false;
      document.getElementById("sendPublicKey").innerHTML =
        "Send Public Key to Bob";
      this.addMessage(
        "alice",
        "system",
        "⚠️ Failed to send public key: " + error.message
      );
    }
  }

  handleTCPMessage(message) {
    try {
      // Check if this is a public key message
      if (
        message.data &&
        typeof message.data === "string" &&
        message.data.includes('"n"') &&
        message.data.includes('"e"')
      ) {
        try {
          const keyData = JSON.parse(message.data);
          if (keyData.n && keyData.e) {
            // This is a public key message
            this.bobPublicKey = {
              n: BigInt("0x" + keyData.n),
              e: BigInt("0x" + keyData.e),
            };

            // Update UI to show the received public key
            const bobPublicKeyElement = document.getElementById("bobPublicKey");
            if (bobPublicKeyElement) {
              bobPublicKeyElement.textContent = `n: ${this.bobPublicKey.n.toString(
                16
              )}\ne: ${this.bobPublicKey.e.toString(16)}`;
            }

            this.addMessage("bob", "system", "🔑 Received Alice's public key");
            this.activateStep("bob-step-2");

            // Show TCP data
            document.getElementById("bobTcpInfo").style.display = "block";
            document.getElementById("bobTcpData").textContent = message.data;

            return;
          }
        } catch (e) {
          console.error("Error parsing public key:", e);
        }
      }

      // Try to parse as JSON for file messages
      let msgObj = null;
      try {
        msgObj = JSON.parse(message.data || message);
      } catch (e) {}

      if (msgObj && msgObj.type === "file") {
        // File transfer
        if (msgObj.sender === "bob") {
          // Alice receives
          const decryptedChunks = msgObj.encryptedChunks.map((chunkArr) => {
            const chunkBytes = new Uint8Array(chunkArr);
            // Decrypt with Alice's private key
            return this.rsa.decryptBytes(chunkBytes, this.rsa.privateKey);
          });
          // Concatenate all chunks
          const fileBytes = new Uint8Array(
            [].concat(...decryptedChunks.map((arr) => Array.from(arr)))
          );
          // Create blob and download link
          const blob = new Blob([fileBytes]);
          const url = URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = url;
          link.download = msgObj.filename;
          link.textContent = `Download file: ${msgObj.filename}`;
          document.getElementById("aliceMessages").appendChild(link);
          this.addMessage(
            "alice",
            "file",
            `📥 File received: ${msgObj.filename}`
          );
        }
        return;
      }

      // Only handle as text if not a file message
      if (message.from === this.bobConnection) {
        // Alice received a message from Bob
        try {
          // Try to decrypt the message
          const decrypted = this.rsa.decrypt(message.data, this.rsa.privateKey);

          this.addMessage("alice", "received", "Bob: " + decrypted);
          this.activateStep("alice-step-4");

          // Show encryption info
          document.getElementById("aliceEncryption").style.display = "block";
          document.getElementById(
            "aliceDecrypted"
          ).textContent = `Encrypted: ${message.data.substring(
            0,
            50
          )}...\nDecrypted: ${decrypted}`;

          // Enable reply
          document.getElementById("aliceSend").disabled = false;
          document.getElementById("aliceInput").disabled = false;
        } catch (error) {
          // If decryption fails, it might be the initial connection
          try {
            // Try to parse as public key
            this.bobPublicKey = window.RSA.deserializePublicKey(message.data);

            document.getElementById(
              "bobPublicKey"
            ).textContent = `n: ${this.bobPublicKey.n.toString(
              16
            )}\ne: ${this.bobPublicKey.e.toString(16)}`;

            this.addMessage(
              "bob",
              "system",
              "🔑 Received Alice's RSA public key via TCP"
            );
            this.activateStep("bob-step-2");

            // Show TCP data
            document.getElementById("bobTcpInfo").style.display = "block";
            document.getElementById("bobTcpData").textContent = message.data;
          } catch (parseError) {
            console.error("Failed to parse incoming message:", parseError);
            this.addMessage(
              "alice",
              "system",
              "⚠️ Received unreadable data from TCP connection"
            );
          }
        }
      }
    } catch (error) {
      console.error("Error handling TCP message:", error);
    }
  }

  async sendMessage(sender) {
    const inputField =
      sender === "alice"
        ? document.getElementById("aliceInput")
        : document.getElementById("bobInput");

    const message = inputField.value.trim();
    if (!message) return;

    const sendBtn =
      sender === "alice"
        ? document.getElementById("aliceSend")
        : document.getElementById("bobSend");

    sendBtn.disabled = true;
    inputField.disabled = true;

    try {
      if (sender === "alice") {
        // Alice just sends plaintext replies
        this.addMessage("alice", "sent", "Alice: " + message);
        await this.tcpSocket.send(this.bobConnection, message);
        this.addMessage("alice", "tcp", "TCP: Plaintext message sent to Bob");

        // Show TCP data
        document.getElementById("aliceTcpData").textContent = message;
      } else {
        // Bob encrypts with Alice's public key
        this.addMessage("bob", "sent", "Bob: " + message);

        const encrypted = this.rsa.encrypt(message, this.bobPublicKey);
        await this.tcpSocket.send(this.bobConnection, encrypted);

        this.addMessage("bob", "tcp", "TCP: Encrypted message sent to Alice");
        this.activateStep("bob-step-4");

        // Show encryption info
        document.getElementById("bobEncryption").style.display = "block";
        document.getElementById(
          "bobEncrypted"
        ).textContent = `Original: ${message}\nEncrypted: ${encrypted.substring(
          0,
          50
        )}...`;

        // Show TCP data
        document.getElementById("bobTcpData").textContent =
          encrypted.substring(0, 100) + "...";
      }

      inputField.value = "";
    } catch (error) {
      console.error("Failed to send message:", error);
      this.addMessage(
        sender,
        "system",
        "⚠️ Failed to send message: " + error.message
      );
    } finally {
      sendBtn.disabled = false;
      inputField.disabled = false;
      inputField.focus();
    }
  }

  addMessage(panel, type, text) {
    try {
      const messagesDiv = document.getElementById(panel + "Messages");
      const messageDiv = document.createElement("div");

      messageDiv.className = "message " + type;
      messageDiv.textContent = text;
      messageDiv.classList.add("fade-in");

      messagesDiv.appendChild(messageDiv);
      messagesDiv.scrollTop = messagesDiv.scrollHeight;
    } catch (error) {
      console.error("Error adding message:", error);
    }
  }

  activateStep(stepId) {
    const step = document.getElementById(stepId);
    if (step) {
      step.classList.add("active");
    }
  }

  resetSteps(panel) {
    const steps = document.querySelectorAll(
      `#${panel}-step-1, #${panel}-step-2, #${panel}-step-3, #${panel}-step-4`
    );
    steps.forEach((step) => {
      step.classList.remove("active");
    });
  }
}

// Make TCPChatApp available globally
if (typeof window !== "undefined") {
  window.TCPChatApp = TCPChatApp;
} else {
  // For Node.js environments
  module.exports = TCPChatApp;
}
