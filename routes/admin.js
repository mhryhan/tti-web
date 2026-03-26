const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { requireAdmin } = require('../middleware/auth');
const { Settings, Admins, Instructors, Students, Courses, Sessions, Enrollments, Announcements, CMS, Contact } = require('../middleware/db');

router.use(requireAdmin);

// Set activePage from path
router.use((req, res, next) => {
  const map = {
    '/':'dashboard','/students':'students','/instructors':'instructors',
    '/enrollments':'enrollments','/courses':'courses','/messages':'messages',
    '/settings':'settings','/cms/departments':'departments',
    '/cms/testimonials':'testimonials','/cms/counters':'counters','/password':'password'
  };
  res.locals.activePage = map[req.path] || req.path.split('/')[1] || 'dashboard';
  next();
});

// ── DASHBOARD ──────────────────────────────────────────────────────────────
router.get('/', (req, res) => {
  const stats = {
    students: Students.all().length,
    instructors: Instructors.all().length,
    courses: Courses.all().length,
    pending: Enrollments.pending().length,
    pendingInstructors: Instructors.all().filter(i => !i.approved).length,
    messages: Contact.all().length
  };
  const recentStudents = Students.all().slice(-5).reverse();
  const pendingEnrollments = Enrollments.pending().slice(0, 5).map(e => ({
    ...e, course: Courses.findById(e.courseId), student: Students.findById(e.studentId)
  }));
  res.render('admin/dashboard', { title: 'Admin Dashboard', stats, recentStudents, pendingEnrollments });
});

// ── SITE SETTINGS ──────────────────────────────────────────────────────────
router.get('/settings', (req, res) => {
  res.render('admin/settings', { title: 'Site Settings', settings: Settings.get() });
});
router.post('/settings', (req, res) => {
  Settings.update(req.body);
  req.flash('success', 'Settings saved.');
  res.redirect('/admin/settings');
});

// ── STUDENTS ───────────────────────────────────────────────────────────────
router.get('/students', (req, res) => {
  const students = Students.all().map(s => ({
    ...s, courses: s.enrolledCourses.map(id => Courses.findById(id)).filter(Boolean)
  }));
  res.render('admin/students', { title: 'Students', students });
});

// ADD student
router.post('/students/add', async (req, res) => {
  const { name, email, phone, password } = req.body;
  if (Students.findByEmail(email)) {
    req.flash('error', 'Email already registered.');
    return res.redirect('/admin/students');
  }
  const hash = await bcrypt.hash(password, 10);
  Students.create({ name, email: email.toLowerCase(), passwordHash: hash, phone: phone || '', avatar: '' });
  req.flash('success', `Student "${name}" created successfully.`);
  res.redirect('/admin/students');
});

// EDIT student
router.post('/students/:id/edit', async (req, res) => {
  const { name, email, phone, password } = req.body;
  const updates = { name, email: email.toLowerCase(), phone: phone || '' };
  if (password && password.trim().length >= 6) {
    updates.passwordHash = await bcrypt.hash(password, 10);
  }
  Students.update(req.params.id, updates);
  req.flash('success', 'Student updated.');
  res.redirect('/admin/students');
});

// DELETE student
router.post('/students/:id/delete', (req, res) => {
  Students.delete(req.params.id);
  req.flash('success', 'Student deleted.');
  res.redirect('/admin/students');
});

// ── INSTRUCTORS ────────────────────────────────────────────────────────────
router.get('/instructors', (req, res) => {
  const instructors = Instructors.all().map(i => ({ ...i, courses: Courses.byInstructor(i.id) }));
  res.render('admin/instructors', { title: 'Instructors', instructors });
});

// ADD instructor
router.post('/instructors/add', async (req, res) => {
  const { name, email, phone, password, expertise, bio, approved } = req.body;
  if (Instructors.findByEmail(email)) {
    req.flash('error', 'Email already registered.');
    return res.redirect('/admin/instructors');
  }
  const hash = await bcrypt.hash(password, 10);
  const inst = Instructors.create({ name, email: email.toLowerCase(), passwordHash: hash, phone: phone || '', expertise: expertise || '', bio: bio || '', avatar: '' });
  if (approved === '1') Instructors.approve(inst.id);
  req.flash('success', `Instructor "${name}" created successfully.`);
  res.redirect('/admin/instructors');
});

// EDIT instructor
router.post('/instructors/:id/edit', async (req, res) => {
  const { name, email, phone, expertise, bio, password, approved } = req.body;
  const updates = { name, email: email.toLowerCase(), phone: phone || '', expertise: expertise || '', bio: bio || '', approved: approved === '1' };
  if (password && password.trim().length >= 6) {
    updates.passwordHash = await bcrypt.hash(password, 10);
  }
  Instructors.update(req.params.id, updates);
  req.flash('success', 'Instructor updated.');
  res.redirect('/admin/instructors');
});

router.post('/instructors/:id/approve', (req, res) => {
  Instructors.approve(req.params.id);
  req.flash('success', 'Instructor approved.');
  res.redirect('/admin/instructors');
});
router.post('/instructors/:id/delete', (req, res) => {
  Instructors.delete(req.params.id);
  req.flash('success', 'Instructor deleted.');
  res.redirect('/admin/instructors');
});

// ── COURSES ────────────────────────────────────────────────────────────────
router.get('/courses', (req, res) => {
  const courses = Courses.all().map(c => ({
    ...c,
    instructor: Instructors.findById(c.instructorId),
    studentCount: Students.all().filter(s => s.enrolledCourses.includes(c.id)).length
  }));
  const allInstructors = Instructors.all().filter(i => i.approved);
  res.render('admin/courses', { title: 'Courses', courses, allInstructors });
});

// ADD course
router.post('/courses/add', (req, res) => {
  const { title, icon, department, instructorId, price, duration, level, description, published, featured } = req.body;
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  Courses.create({
    title, icon: icon || '📚', slug, department,
    instructorId: instructorId || '',
    price, duration: duration || '', level: level || 'Beginner',
    description: description || '',
    whatYouLearn: [],
    published: published === 'on',
    featured: featured === 'on'
  });
  req.flash('success', `Course "${title}" created.`);
  res.redirect('/admin/courses');
});

// EDIT course
router.post('/courses/:id/edit', (req, res) => {
  const { title, icon, department, price, duration, level, description, published, featured } = req.body;
  Courses.update(req.params.id, {
    title, icon: icon || '📚', department, price,
    duration: duration || '', level: level || 'Beginner',
    description: description || '',
    published: published === 'on',
    featured: featured === 'on'
  });
  req.flash('success', 'Course updated.');
  res.redirect('/admin/courses');
});

router.post('/courses/:id/toggle-publish', (req, res) => {
  const c = Courses.findById(req.params.id);
  if (c) Courses.update(req.params.id, { published: !c.published });
  req.flash('success', 'Course status updated.');
  res.redirect('/admin/courses');
});
router.post('/courses/:id/toggle-featured', (req, res) => {
  const c = Courses.findById(req.params.id);
  if (c) Courses.update(req.params.id, { featured: !c.featured });
  req.flash('success', 'Featured status updated.');
  res.redirect('/admin/courses');
});
router.post('/courses/:id/delete', (req, res) => {
  Courses.delete(req.params.id);
  req.flash('success', 'Course deleted.');
  res.redirect('/admin/courses');
});

// ── ENROLLMENTS ────────────────────────────────────────────────────────────
router.get('/enrollments', (req, res) => {
  const enrollments = Enrollments.all().map(e => ({
    ...e, course: Courses.findById(e.courseId), student: Students.findById(e.studentId)
  }));
  res.render('admin/enrollments', { title: 'Enrollments', enrollments });
});
router.post('/enrollments/:id/approve', (req, res) => {
  Enrollments.approve(req.params.id);
  req.flash('success', 'Enrollment approved. Student can now access the course.');
  res.redirect('/admin/enrollments');
});
router.post('/enrollments/:id/reject', (req, res) => {
  Enrollments.reject(req.params.id);
  req.flash('success', 'Enrollment rejected.');
  res.redirect('/admin/enrollments');
});

// ── CMS ─────────────────────────────────────────────────────────────────────
router.get('/cms/departments', (req, res) => {
  res.render('admin/cms/departments', { title: 'Departments CMS', departments: CMS.getDepartments() });
});
router.post('/cms/departments/add', (req, res) => {
  CMS.addDepartment({ icon: req.body.icon, name: req.body.name, count: parseInt(req.body.count) || 0 });
  req.flash('success', 'Department added.');
  res.redirect('/admin/cms/departments');
});
router.post('/cms/departments/:id/delete', (req, res) => {
  CMS.deleteDepartment(req.params.id);
  req.flash('success', 'Department deleted.');
  res.redirect('/admin/cms/departments');
});

router.get('/cms/testimonials', (req, res) => {
  res.render('admin/cms/testimonials', { title: 'Testimonials CMS', testimonials: CMS.getTestimonials() });
});
router.post('/cms/testimonials/add', (req, res) => {
  CMS.addTestimonial({ name: req.body.name, role: req.body.role, initial: req.body.name.charAt(0).toUpperCase(), color: req.body.color || '#1a56db', stars: parseInt(req.body.stars) || 5, text: req.body.text });
  req.flash('success', 'Testimonial added.');
  res.redirect('/admin/cms/testimonials');
});
router.post('/cms/testimonials/:id/delete', (req, res) => {
  CMS.deleteTestimonial(req.params.id);
  req.flash('success', 'Testimonial deleted.');
  res.redirect('/admin/cms/testimonials');
});

router.get('/cms/counters', (req, res) => {
  res.render('admin/cms/counters', { title: 'Counters CMS', counters: CMS.getCounters() });
});
router.post('/cms/counters', (req, res) => {
  const nums = [].concat(req.body.counter_num || []);
  const labels = [].concat(req.body.counter_label || []);
  CMS.saveCounters(nums.map((num, i) => ({ num, label: labels[i] || '' })));
  req.flash('success', 'Counters updated.');
  res.redirect('/admin/cms/counters');
});

// ── MESSAGES ───────────────────────────────────────────────────────────────
router.get('/messages', (req, res) => {
  res.render('admin/messages', { title: 'Contact Messages', messages: Contact.all().reverse() });
});

// ── PASSWORD ───────────────────────────────────────────────────────────────
router.get('/password', (req, res) => {
  res.render('admin/password', { title: 'Change Password' });
});
router.post('/password', async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const admin = Admins.findById(req.session.userId);
  const match = await bcrypt.compare(currentPassword, admin.passwordHash);
  if (!match) { req.flash('error', 'Current password incorrect.'); return res.redirect('/admin/password'); }
  Admins.updatePassword(req.session.userId, await bcrypt.hash(newPassword, 10));
  req.flash('success', 'Password changed.');
  res.redirect('/admin');
});

module.exports = router;
