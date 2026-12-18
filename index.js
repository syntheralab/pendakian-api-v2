// index.js - entry point: setup + start the server
const express = require('express');
const logging = require('./middleware/logging');
const errorHandler = require('./middleware/errorHandler');

const app = express();
app.use(express.json());
app.use(logging);

app.use('/', require('./router/route'));

app.use(errorHandler);

app.listen(3000, () => console.log('Running on port 3000'));