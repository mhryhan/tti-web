const express = require('express');
const router = express.Router();
const { requireInstructor } = require('../middleware/auth');
const { Instructors, Courses, Sessions, Announcements, Students } = require('../middleware/db');

router.use(requireInstructor);

// Inject activePage + user into res.locals for every instructor route
router.use((req, res, next) => {
  const map = {
    '/': 'dashboard',
    '/courses': 'courses',
    '/sessions': 'sessions',
    '/announcements': 'announcements',
    '/students': 'students',
    '/profile': 'profile',
  };
  res.locals.activePage = map[req.path] || req.path.split('/')[1] || 'dashboard';
  res.locals.user = Instructors.findById(req.session.userId);
  next();
});

// Dashboard
router.get('/', (req, res) => {
  const instructor = res.locals.user;
  const myCourses = Courses.byInstructor(req.session.userId);
  const myStudents = Students.all().filter(s => myCourses.some(c => s.enrolledCourses.includes(c.id)));
  const sessions = Sessions.byInstructor(req.session.userId)
    .sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt));
  res.render('instructor/dashboard', { title: 'Instructor Dashboard', instructor, myCourses, myStudents, sessions });
});

// Courses list
router.get('/courses', (req, res) => {
  const myCourses = Courses.byInstructor(req.session.userId);
  res.render('instructor/courses', { title: 'My Courses', instructor: res.locals.user, myCourses });
});

// New course
router.get('/courses/new', (req, res) => {
  res.render('instructor/course-form', { title: 'New Course', instructor: res.locals.user, course: null });
});
router.post('/courses/new', (req, res) => {
  const whatYouLearn = [].concat(req.body.whatYouLearn || []).filter(Boolean);
  const slug = req.body.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  Courses.create({ ...req.body, slug, instructorId: req.session.userId, whatYouLearn, featured: false });
  req.flash('success', 'Course created! Now add lessons.');
  res.redirect('/instructor/courses');
});

// Edit course
router.get('/courses/:id/edit', (req, res) => {
  const course = Courses.findById(req.params.id);
  if (!course || course.instructorId !== req.session.userId) return res.redirect('/instructor/courses');
  res.render('instructor/course-form', { title: 'Edit Course', instructor: res.locals.user, course });
});
router.post('/courses/:id/edit', (req, res) => {
  const course = Courses.findById(req.params.id);
  if (!course || course.instructorId !== req.session.userId) return res.redirect('/instructor/courses');
  const whatYouLearn = [].concat(req.body.whatYouLearn || []).filter(Boolean);
  Courses.update(req.params.id, { ...req.body, whatYouLearn, published: req.body.published === 'on' });
  req.flash('success', 'Course updated.');
  res.redirect('/instructor/courses/' + req.params.id + '/lessons');
});

// Lessons
router.get('/courses/:id/lessons', (req, res) => {
  const course = Courses.findById(req.params.id);
  if (!course || course.instructorId !== req.session.userId) return res.redirect('/instructor/courses');
  res.render('instructor/lessons', { title: 'Lessons – ' + course.title, instructor: res.locals.user, course });
});
router.post('/courses/:id/lessons/add', (req, res) => {
  const course = Courses.findById(req.params.id);
  if (!course || course.instructorId !== req.session.userId) return res.redirect('/instructor/courses');
  Courses.addLesson(req.params.id, { title: req.body.title, description: req.body.description, videoUrl: req.body.videoUrl, duration: req.body.duration, free: req.body.free === 'on' });
  req.flash('success', 'Lesson added.');
  res.redirect('/instructor/courses/' + req.params.id + '/lessons');
});
router.post('/courses/:id/lessons/:lessonId/edit', (req, res) => {
  Courses.updateLesson(req.params.id, req.params.lessonId, { title: req.body.title, description: req.body.description, videoUrl: req.body.videoUrl, duration: req.body.duration, free: req.body.free === 'on' });
  req.flash('success', 'Lesson updated.');
  res.redirect('/instructor/courses/' + req.params.id + '/lessons');
});
router.post('/courses/:id/lessons/:lessonId/delete', (req, res) => {
  Courses.deleteLesson(req.params.id, req.params.lessonId);
  req.flash('success', 'Lesson deleted.');
  res.redirect('/instructor/courses/' + req.params.id + '/lessons');
});

// Sessions
router.get('/sessions', (req, res) => {
  const myCourses = Courses.byInstructor(req.session.userId);
  const sessions = Sessions.byInstructor(req.session.userId)
    .sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt))
    .map(s => ({ ...s, course: Courses.findById(s.courseId) }));
  res.render('instructor/sessions', { title: 'Live Sessions', instructor: res.locals.user, sessions, myCourses });
});
router.post('/sessions/create', (req, res) => {
  Sessions.create({ ...req.body, instructorId: req.session.userId });
  req.flash('success', 'Session scheduled.');
  res.redirect('/instructor/sessions');
});
router.post('/sessions/:id/delete', (req, res) => {
  Sessions.delete(req.params.id);
  req.flash('success', 'Session deleted.');
  res.redirect('/instructor/sessions');
});

// Announcements
router.get('/announcements', (req, res) => {
  const myCourses = Courses.byInstructor(req.session.userId);
  const announcements = Announcements.all()
    .filter(a => myCourses.some(c => c.id === a.courseId))
    .map(a => ({ ...a, course: Courses.findById(a.courseId) }))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.render('instructor/announcements', { title: 'Announcements', instructor: res.locals.user, announcements, myCourses });
});
router.post('/announcements/create', (req, res) => {
  Announcements.create({ courseId: req.body.courseId, instructorId: req.session.userId, title: req.body.title, body: req.body.body });
  req.flash('success', 'Announcement posted.');
  res.redirect('/instructor/announcements');
});
router.post('/announcements/:id/delete', (req, res) => {
  Announcements.delete(req.params.id);
  req.flash('success', 'Deleted.');
  res.redirect('/instructor/announcements');
});

// Students
router.get('/students', (req, res) => {
  const myCourses = Courses.byInstructor(req.session.userId);
  const myStudents = Students.all()
    .filter(s => myCourses.some(c => s.enrolledCourses.includes(c.id)))
    .map(s => ({ ...s, courses: s.enrolledCourses.map(id => Courses.findById(id)).filter(c => c && c.instructorId === req.session.userId) }));
  res.render('instructor/students', { title: 'My Students', instructor: res.locals.user, myStudents });
});

// Profile
router.get('/profile', (req, res) => {
  res.render('instructor/profile', { title: 'My Profile', instructor: res.locals.user });
});
router.post('/profile', (req, res) => {
  Instructors.update(req.session.userId, { name: req.body.name, phone: req.body.phone, bio: req.body.bio, expertise: req.body.expertise });
  req.session.userName = req.body.name;
  req.flash('success', 'Profile updated.');
  res.redirect('/instructor/profile');
});

module.exports = router;
