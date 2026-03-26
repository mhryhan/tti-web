const express = require('express');
const router = express.Router();
const { requireStudent } = require('../middleware/auth');
const { Students, Courses, Sessions, Announcements, Enrollments, Instructors } = require('../middleware/db');

router.use(requireStudent);

// Inject activePage + user into res.locals
router.use((req, res, next) => {
  const map = { '/': 'dashboard', '/courses': 'courses', '/sessions': 'sessions', '/profile': 'profile' };
  res.locals.activePage = map[req.path] || req.path.split('/')[1] || 'dashboard';
  res.locals.user = Students.findById(req.session.userId);
  next();
});

// Dashboard
router.get('/', (req, res) => {
  const student = res.locals.user;
  const myCourses = student.enrolledCourses.map(id => Courses.findById(id)).filter(Boolean);
  const upcomingSessions = Sessions.all()
    .filter(s => myCourses.some(c => c.id === s.courseId) && s.status === 'upcoming')
    .sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt));
  const announcements = Announcements.all()
    .filter(a => myCourses.some(c => c.id === a.courseId)).slice(0, 5);
  res.render('student/dashboard', { title: 'My Dashboard', student, myCourses, upcomingSessions, announcements });
});

// My Courses
router.get('/courses', (req, res) => {
  const student = res.locals.user;
  const myCourses = student.enrolledCourses.map(id => Courses.findById(id)).filter(Boolean)
    .map(c => ({ ...c, instructor: Instructors.findById(c.instructorId) }));
  res.render('student/my-courses', { title: 'My Courses', student, myCourses });
});

// Watch lesson
router.get('/courses/:courseId/lesson/:lessonId', (req, res) => {
  const student = res.locals.user;
  const course = Courses.findById(req.params.courseId);
  if (!course || !student.enrolledCourses.includes(course.id)) {
    req.flash('error', 'You are not enrolled in this course.');
    return res.redirect('/student/courses');
  }
  const lesson = course.lessons.find(l => l.id === req.params.lessonId);
  if (!lesson) return res.redirect('/student/courses');
  const instructor = Instructors.findById(course.instructorId);
  const announcements = Announcements.byCourse(course.id);
  res.render('student/lesson', { title: lesson.title, student, course, lesson, instructor, announcements });
});

// Live Sessions
router.get('/sessions', (req, res) => {
  const student = res.locals.user;
  const myCourses = student.enrolledCourses.map(id => Courses.findById(id)).filter(Boolean);
  const sessions = Sessions.all()
    .filter(s => myCourses.some(c => c.id === s.courseId))
    .sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt))
    .map(s => ({ ...s, course: Courses.findById(s.courseId), instructor: Instructors.findById(s.instructorId) }));
  res.render('student/sessions', { title: 'Live Sessions', student, sessions });
});

// Profile
router.get('/profile', (req, res) => {
  res.render('student/profile', { title: 'My Profile', student: res.locals.user });
});
router.post('/profile', (req, res) => {
  Students.update(req.session.userId, { name: req.body.name, phone: req.body.phone });
  req.session.userName = req.body.name;
  req.flash('success', 'Profile updated.');
  res.redirect('/student/profile');
});

// Enroll
router.post('/enroll/:courseId', (req, res) => {
  const student = res.locals.user;
  const course = Courses.findById(req.params.courseId);
  if (!course) return res.redirect('/courses');
  if (student.enrolledCourses.includes(course.id)) {
    req.flash('error', 'Already enrolled.');
    return res.redirect('/courses/' + course.slug);
  }
  const existing = Enrollments.all().find(e => e.studentId === student.id && e.courseId === course.id && e.status === 'pending');
  if (existing) {
    req.flash('error', 'Enrollment already submitted. Pending approval.');
    return res.redirect('/courses/' + course.slug);
  }
  Enrollments.create({ studentId: student.id, courseId: course.id, studentName: student.name, courseName: course.title });
  req.flash('success', 'Enrollment request sent! Admin will approve shortly.');
  res.redirect('/student');
});

module.exports = router;
