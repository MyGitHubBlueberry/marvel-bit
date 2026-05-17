const express = require('express');
const session = require('express-session');
const httpRouter = require('./routes/httpRouter');
const path = require('path');
const { createServer } = require('node:http');
const setupSocketRouter = require('./routes/socketRouter');

const app = express();
const server = createServer(app);

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '../client/views'));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/public', express.static(path.join(__dirname, 'assets')));
app.use('/static', express.static(path.join(__dirname, 'assets/static')));
app.use('/css', express.static(path.join(__dirname, '../client/css')));
app.use('/js', express.static(path.join(__dirname, '../client/js')));

const sessionMiddleware = session({
    secret: 'marvel_8bit_secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
        maxAge: 3600000
    }
});

app.use(sessionMiddleware);

app.use('/', httpRouter);

setupSocketRouter(server, sessionMiddleware);

server.listen(8888, () => {
    console.log('http://localhost:8888');
});
