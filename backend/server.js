const express = require("express");
const cors = require("cors");
const lab1Routes = require('./routes/lab1/server');

const app = express();

app.use(cors({ origin: '*' }));
app.use(express.json());

app.use('/api/lab1', lab1Routes);

app.listen(5000, () => console.log('Server running on port 5000'));