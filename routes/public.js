const express = require('express');
const router = express.Router();
const { Settings, Courses, CMS, Contact, Instructors } = require('../middleware/db');

router.get('/', (req, res) => {
  const settings = Settings.get();
  const courses = Courses.published().filter(c => c.featured);
  const departments = CMS.getDepartments();
  const testimonials = CMS.getTestimonials();
  const counters = CMS.getCounters();
  res.render('public/home', { title: settings.siteName, settings, courses, departments, testimonials, counters });
});

router.get('/courses', (req, res) => {
  const settings = Settings.get();
  const courses = Courses.published();
  const departments = CMS.getDepartments();
  res.render('public/courses', { title: 'All Courses – ' + settings.siteName, settings, courses, departments });
});

router.get('/courses/:slug', (req, res) => {
  const settings = Settings.get();
  const course = Courses.findBySlug(req.params.slug);
  if (!course) return res.redirect('/courses');
  const instructor = Instructors.findById(course.instructorId);
  // Check if logged-in student is enrolled
  let enrolled = false;
  if (req.session.role === 'student') {
    const { Students } = require('../middleware/db');
    const stu = Students.findById(req.session.userId);
    enrolled = stu && stu.enrolledCourses.includes(course.id);
  }
  res.render('public/course-detail', { title: course.title + ' – ' + settings.siteName, settings, course, instructor, enrolled });
});

router.post('/contact', (req, res) => {
  Contact.add(req.body);
  req.flash('success', 'Message sent! We will contact you shortly.');
  res.redirect('/#contact');
});

module.exports = router;
