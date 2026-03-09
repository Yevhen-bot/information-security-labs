const express = require("express");
const cors = require("cors");
const lab1Routes = require('./routes/lab1/server');
const lab2Routes = require('./routes/lab2/server');

const app = express();

app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '50mb' }));

app.use('/api/lab1', lab1Routes);
app.use('/api/lab2', lab2Routes);

app.listen(5000, () => console.log('Server running on port 5000'));