// Initialize the application when the DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
  console.log("Initializing RSA-AES Encrypted Chat Application...");

  // Wait a bit to ensure all scripts are loaded
  setTimeout(() => {
    try {
      // Check if all required classes are available
      if (typeof window.RSA === "undefined") {
        throw new Error("RSA class not loaded");
      }
      if (typeof window.TCPSocketSimulator === "undefined") {
        throw new Error("TCPSocketSimulator class not loaded");
      }
      if (typeof window.TCPChatApp === "undefined") {
        throw new Error("TCPChatApp class not loaded");
      }

      console.log("All classes loaded successfully");
      const app = new window.TCPChatApp();
      console.log("Application initialized successfully");

      // Make app available globally for debugging
      window.chatApp = app;

      // Add global error handler
      window.addEventListener("error", (event) => {
        console.error("Global error:", event.error);
      });

      // Add unhandled promise rejection handler
      window.addEventListener("unhandledrejection", (event) => {
        console.error("Unhandled promise rejection:", event.reason);
      });
    } catch (error) {
      console.error("Failed to initialize application:", error);
      alert(
        "Failed to initialize the chat application. Error: " + error.message
      );
    }
  }, 100); // Small delay to ensure all scripts are loaded
});
