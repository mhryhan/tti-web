const express = require('express');
const session = require('express-session');
const helmet = require('helmet');
const morgan = require('morgan');
const flash = require('connect-flash');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet({ contentSecurityPolicy: false }));
app.use(morgan('dev'));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(session({
  secret: 'tti-lms-secret-2025',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 8 * 60 * 60 * 1000 }
}));
app.use(flash());

// Global locals
app.use((req, res, next) => {
  res.locals.success = req.flash('success');
  res.locals.error   = req.flash('error');
  res.locals.session = req.session;
  next();
});

// Routes
app.use('/',           require('./routes/public'));
app.use('/auth',       require('./routes/auth'));
app.use('/student',    require('./routes/student'));
app.use('/instructor', require('./routes/instructor'));
app.use('/admin',      require('./routes/admin'));

// 404
app.use((req, res) => res.status(404).render('404', { title: '404 – Not Found' }));

app.listen(PORT, () => {
  console.log(`\n╔════════════════════════════════════════╗`);
  console.log(`║   TTI Learning Management System       ║`);
  console.log(`╠════════════════════════════════════════╣`);
  console.log(`║  🌐 Website:    http://localhost:${PORT}   ║`);
  console.log(`║  🎓 Students:   http://localhost:${PORT}/auth/login?role=student  ║`);
  console.log(`║  👨‍🏫 Instructors: http://localhost:${PORT}/auth/login?role=instructor ║`);
  console.log(`║  ⚙️  Admin CMS:  http://localhost:${PORT}/auth/login?role=admin   ║`);
  console.log(`╠════════════════════════════════════════╣`);
  console.log(`║  Default password for ALL: password    ║`);
  console.log(`╚════════════════════════════════════════╝\n`);
});
