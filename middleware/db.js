const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const DB_FILE = path.join(__dirname, '../data/db.json');

function read() {
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
}

function write(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
}

// ── SETTINGS ──────────────────────────────────────────────────────────────
const Settings = {
  get: () => read().settings,
  update: (fields) => {
    const db = read();
    db.settings = { ...db.settings, ...fields };
    write(db);
  }
};

// ── ADMINS ─────────────────────────────────────────────────────────────────
const Admins = {
  findByUsername: (username) => read().admins.find(a => a.username === username),
  findById: (id) => read().admins.find(a => a.id === id),
  updatePassword: (id, hash) => {
    const db = read();
    const idx = db.admins.findIndex(a => a.id === id);
    if (idx !== -1) { db.admins[idx].passwordHash = hash; write(db); }
  }
};

// ── INSTRUCTORS ────────────────────────────────────────────────────────────
const Instructors = {
  all: () => read().instructors,
  findById: (id) => read().instructors.find(i => i.id === id),
  findByEmail: (email) => read().instructors.find(i => i.email === email.toLowerCase()),
  create: (data) => {
    const db = read();
    const inst = { id: 'inst-' + uuidv4().slice(0,8), ...data, approved: false, courseIds: [], createdAt: new Date().toISOString().slice(0,10) };
    db.instructors.push(inst);
    write(db);
    return inst;
  },
  update: (id, fields) => {
    const db = read();
    const idx = db.instructors.findIndex(i => i.id === id);
    if (idx !== -1) { db.instructors[idx] = { ...db.instructors[idx], ...fields }; write(db); }
  },
  approve: (id) => {
    const db = read();
    const idx = db.instructors.findIndex(i => i.id === id);
    if (idx !== -1) { db.instructors[idx].approved = true; write(db); }
  },
  delete: (id) => {
    const db = read();
    db.instructors = db.instructors.filter(i => i.id !== id);
    write(db);
  }
};

// ── STUDENTS ───────────────────────────────────────────────────────────────
const Students = {
  all: () => read().students,
  findById: (id) => read().students.find(s => s.id === id),
  findByEmail: (email) => read().students.find(s => s.email === email.toLowerCase()),
  create: (data) => {
    const db = read();
    const stu = { id: 'stu-' + uuidv4().slice(0,8), ...data, approved: true, enrolledCourses: [], createdAt: new Date().toISOString().slice(0,10) };
    db.students.push(stu);
    write(db);
    return stu;
  },
  update: (id, fields) => {
    const db = read();
    const idx = db.students.findIndex(s => s.id === id);
    if (idx !== -1) { db.students[idx] = { ...db.students[idx], ...fields }; write(db); }
  },
  enroll: (studentId, courseId) => {
    const db = read();
    const idx = db.students.findIndex(s => s.id === studentId);
    if (idx !== -1 && !db.students[idx].enrolledCourses.includes(courseId)) {
      db.students[idx].enrolledCourses.push(courseId);
      write(db);
    }
  },
  delete: (id) => {
    const db = read();
    db.students = db.students.filter(s => s.id !== id);
    write(db);
  }
};

// ── COURSES ────────────────────────────────────────────────────────────────
const Courses = {
  all: () => read().courses,
  published: () => read().courses.filter(c => c.published),
  findById: (id) => read().courses.find(c => c.id === id),
  findBySlug: (slug) => read().courses.find(c => c.slug === slug),
  byInstructor: (instructorId) => read().courses.filter(c => c.instructorId === instructorId),
  create: (data) => {
    const db = read();
    const course = { id: 'course-' + uuidv4().slice(0,8), ...data, lessons: [], published: false, createdAt: new Date().toISOString().slice(0,10) };
    db.courses.push(course);
    write(db);
    return course;
  },
  update: (id, fields) => {
    const db = read();
    const idx = db.courses.findIndex(c => c.id === id);
    if (idx !== -1) { db.courses[idx] = { ...db.courses[idx], ...fields }; write(db); }
  },
  delete: (id) => {
    const db = read();
    db.courses = db.courses.filter(c => c.id !== id);
    write(db);
  },
  // Lessons
  addLesson: (courseId, lessonData) => {
    const db = read();
    const idx = db.courses.findIndex(c => c.id === courseId);
    if (idx !== -1) {
      const lesson = { id: 'lesson-' + uuidv4().slice(0,8), ...lessonData, order: db.courses[idx].lessons.length + 1 };
      db.courses[idx].lessons.push(lesson);
      write(db);
      return lesson;
    }
  },
  updateLesson: (courseId, lessonId, fields) => {
    const db = read();
    const cIdx = db.courses.findIndex(c => c.id === courseId);
    if (cIdx !== -1) {
      const lIdx = db.courses[cIdx].lessons.findIndex(l => l.id === lessonId);
      if (lIdx !== -1) { db.courses[cIdx].lessons[lIdx] = { ...db.courses[cIdx].lessons[lIdx], ...fields }; write(db); }
    }
  },
  deleteLesson: (courseId, lessonId) => {
    const db = read();
    const idx = db.courses.findIndex(c => c.id === courseId);
    if (idx !== -1) { db.courses[idx].lessons = db.courses[idx].lessons.filter(l => l.id !== lessonId); write(db); }
  }
};

// ── ONLINE SESSIONS ────────────────────────────────────────────────────────
const Sessions = {
  all: () => read().onlineSessions,
  byCourse: (courseId) => read().onlineSessions.filter(s => s.courseId === courseId),
  byInstructor: (instructorId) => read().onlineSessions.filter(s => s.instructorId === instructorId),
  findById: (id) => read().onlineSessions.find(s => s.id === id),
  create: (data) => {
    const db = read();
    const session = { id: 'session-' + uuidv4().slice(0,8), ...data, status: 'upcoming', createdAt: new Date().toISOString() };
    db.onlineSessions.push(session);
    write(db);
    return session;
  },
  update: (id, fields) => {
    const db = read();
    const idx = db.onlineSessions.findIndex(s => s.id === id);
    if (idx !== -1) { db.onlineSessions[idx] = { ...db.onlineSessions[idx], ...fields }; write(db); }
  },
  delete: (id) => {
    const db = read();
    db.onlineSessions = db.onlineSessions.filter(s => s.id !== id);
    write(db);
  }
};

// ── ANNOUNCEMENTS ──────────────────────────────────────────────────────────
const Announcements = {
  all: () => read().announcements,
  byCourse: (courseId) => read().announcements.filter(a => a.courseId === courseId),
  create: (data) => {
    const db = read();
    const ann = { id: 'ann-' + uuidv4().slice(0,8), ...data, createdAt: new Date().toISOString().slice(0,10) };
    db.announcements.push(ann);
    write(db);
    return ann;
  },
  delete: (id) => {
    const db = read();
    db.announcements = db.announcements.filter(a => a.id !== id);
    write(db);
  }
};

// ── ENROLLMENT REQUESTS ────────────────────────────────────────────────────
const Enrollments = {
  all: () => read().enrollmentRequests,
  pending: () => read().enrollmentRequests.filter(e => e.status === 'pending'),
  create: (data) => {
    const db = read();
    const req = { id: 'enr-' + uuidv4().slice(0,8), ...data, status: 'pending', createdAt: new Date().toISOString().slice(0,10) };
    db.enrollmentRequests.push(req);
    write(db);
    return req;
  },
  approve: (id) => {
    const db = read();
    const idx = db.enrollmentRequests.findIndex(e => e.id === id);
    if (idx !== -1) {
      db.enrollmentRequests[idx].status = 'approved';
      // Also enroll the student
      const { studentId, courseId } = db.enrollmentRequests[idx];
      const sIdx = db.students.findIndex(s => s.id === studentId);
      if (sIdx !== -1 && !db.students[sIdx].enrolledCourses.includes(courseId)) {
        db.students[sIdx].enrolledCourses.push(courseId);
      }
      write(db);
    }
  },
  reject: (id) => {
    const db = read();
    const idx = db.enrollmentRequests.findIndex(e => e.id === id);
    if (idx !== -1) { db.enrollmentRequests[idx].status = 'rejected'; write(db); }
  }
};

// ── CMS ────────────────────────────────────────────────────────────────────
const CMS = {
  getDepartments: () => read().departments,
  getTestimonials: () => read().testimonials,
  getCounters: () => read().counters,
  saveDepartments: (depts) => { const db = read(); db.departments = depts; write(db); },
  saveTestimonials: (t) => { const db = read(); db.testimonials = t; write(db); },
  saveCounters: (c) => { const db = read(); db.counters = c; write(db); },
  addDepartment: (data) => {
    const db = read();
    db.departments.push({ id: 'dept-' + uuidv4().slice(0,8), ...data });
    write(db);
  },
  deleteDepartment: (id) => {
    const db = read(); db.departments = db.departments.filter(d => d.id !== id); write(db);
  },
  addTestimonial: (data) => {
    const db = read();
    db.testimonials.push({ id: 't-' + uuidv4().slice(0,8), ...data });
    write(db);
  },
  deleteTestimonial: (id) => {
    const db = read(); db.testimonials = db.testimonials.filter(t => t.id !== id); write(db);
  }
};

// ── CONTACT ────────────────────────────────────────────────────────────────
const Contact = {
  all: () => read().contactSubmissions,
  add: (data) => {
    const db = read();
    db.contactSubmissions.push({ id: 'msg-' + uuidv4().slice(0,8), ...data, createdAt: new Date().toISOString().slice(0,10) });
    write(db);
  }
};

module.exports = { Settings, Admins, Instructors, Students, Courses, Sessions, Announcements, Enrollments, CMS, Contact };
