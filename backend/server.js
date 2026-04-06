const path = require("node:path");
require("dotenv").config({ path: path.resolve(__dirname, "..", ".env") });
const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors({ origin: process.env.FRONTEND_URL }));
app.use(express.json({ limit: "50mb" }));
app.disable("x-powered-by");

const lab1Routes = require("./routes/lab1/server");
const lab2Routes = require("./routes/lab2/server");
const lab3Routes = require("./routes/lab3/server");
const lab4Routes = require("./routes/lab4/server");
const lab5Routes = require("./routes/lab5/server");

app.use("/api/lab1", lab1Routes);
app.use("/api/lab2", lab2Routes);
app.use("/api/lab3", lab3Routes);
app.use("/api/lab4", lab4Routes);
app.use("/api/lab5", lab5Routes);

app.listen(5000, () => console.log("Server running on port 5000"));
