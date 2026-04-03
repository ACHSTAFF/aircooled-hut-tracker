const express = require('express');
const bodyParser = require('body-parser');
const session = require('express-session');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

const db = new sqlite3.Database('./database.db');

app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(session({
    secret: 'aircooled-secret',
    resave: false,
    saveUninitialized: true
}));
app.use(express.static('public'));

// Init DB
db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS jobs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        customer TEXT,
        engine TEXT,
        jobType TEXT,
        work TEXT,
        dateIn TEXT,
        status TEXT,
        notes TEXT
    )`);
    db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT,
        password TEXT
    )`);
    db.get("SELECT * FROM users WHERE email='you@example.com'", (err,row)=>{
        if(!row) db.run("INSERT INTO users (email,password) VALUES ('you@example.com','password123')");
    });
});

// Login endpoint
app.post('/login', (req,res)=>{
    const {email,password} = req.body;
    db.get("SELECT * FROM users WHERE email=? AND password=?", [email,password], (err,row)=>{
        if(row){
            req.session.user = row.email;
            res.json({success:true});
        } else {
            res.json({success:false});
        }
    });
});

// Jobs endpoints
app.get('/jobs', (req,res)=>{
    db.all("SELECT * FROM jobs", [], (err,rows)=>res.json(rows));
});

app.post('/jobs', (req,res)=>{
    const {customer,engine,jobType,work,dateIn,status,notes} = req.body;
    db.run("INSERT INTO jobs (customer,engine,jobType,work,dateIn,status,notes) VALUES (?,?,?,?,?,?,?)",
        [customer,engine,jobType,work,dateIn,status,notes], function(err){
            if(err) res.json({success:false}); else res.json({success:true,id:this.lastID});
        });
});

app.post('/jobs/:id/update', (req,res)=>{
    const {status,notes} = req.body;
    db.run("UPDATE jobs SET status=?, notes=? WHERE id=?", [status,notes,req.params.id], err=>{
        res.json({success: !err});
    });
});

app.listen(PORT, ()=>console.log(`Server running on port ${PORT}`));