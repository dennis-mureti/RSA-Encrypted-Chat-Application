const express = require("express");
const app = express();
const path = require("path");

const PORT = 8080;

// Serve static files (your JS/HTML/CSS)
app.use(express.static(path.join(__dirname)));

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
