const express = require('express');
const session = require('express-session');
const router = require('./router');
const path = require('path');

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '../client/views'));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/public', express.static(path.join(__dirname, 'assets')));
app.use('/css', express.static(path.join(__dirname, '../client/css')));
app.use('/js', express.static(path.join(__dirname, '../client/js')));

app.use(session({
    secret: 'marvel_8bit_secret',
    resave: false,
    saveUninitialized: false,
    cookie: { 
        maxAge: 3600000
    }
}));

app.use('/', router);

app.listen(8888, () => {
    console.log('http://localhost:8888');
});