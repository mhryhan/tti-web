# TTI LMS – Technical Training Institute
## Learning Management System

A full-stack Node.js LMS with public website, student portal, instructor portal, and admin CMS.

---

## 🚀 Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Start the server
node app.js

# 3. Open in browser
http://localhost:3000
```

---

## 🔑 Default Login Credentials

| Role       | Username / Email         | Password   |
|------------|--------------------------|------------|
| Admin      | `admin`                  | `password` |
| Instructor | `kamal@tti.edu.bd`       | `password` |
| Instructor | `rina@tti.edu.bd`        | `password` |
| Student    | `rafiul@gmail.com`       | `password` |

### Login URLs
- **Student Portal:** http://localhost:3000/auth/login?role=student
- **Instructor Panel:** http://localhost:3000/auth/login?role=instructor
- **Admin CMS:** http://localhost:3000/auth/login?role=admin

---

## 📁 Project Structure

```
tti-lms/
├── app.js                  # Main Express entry point
├── data/
│   └── db.json             # File-based database (all data stored here)
├── middleware/
│   ├── auth.js             # Role-based auth guards
│   └── db.js               # Database read/write helpers
├── routes/
│   ├── public.js           # Public website routes
│   ├── auth.js             # Login / register / logout
│   ├── student.js          # Student portal routes
│   ├── instructor.js       # Instructor portal routes
│   └── admin.js            # Admin CMS routes
├── views/
│   ├── public/             # Public website pages
│   ├── auth/               # Login & register pages
│   ├── student/            # Student portal pages
│   ├── instructor/         # Instructor portal pages
│   ├── admin/              # Admin CMS pages
│   │   └── cms/            # CMS sub-pages
│   └── partials/           # Shared layout components
└── public/
    ├── css/
    │   ├── main.css         # Public site styles
    │   └── admin.css        # Portal/admin styles
    └── js/
        ├── main.js          # Public site JS
        └── admin.js         # Portal JS
```

---

## ✨ Features

### 🌐 Public Website
- Homepage with hero, departments, courses, stats, testimonials
- All courses page with department filtering
- Individual course detail page with lesson list
- Contact form
- Fully CMS-managed content

### 🎓 Student Portal
- Register / login
- Browse and request enrollment in courses
- Watch video lessons (YouTube embed)
- View upcoming live sessions with join links
- Read course announcements
- Manage profile

### 👨‍🏫 Instructor Portal
- Register / login (requires admin approval)
- Create and manage courses (title, price, description, curriculum)
- Add/edit/delete video lessons
- Schedule live online sessions (Google Meet / Zoom)
- Post announcements to enrolled students
- View list of students in your courses
- Manage profile

### ⚙️ Admin CMS Panel
- Dashboard with stats overview
- Approve/reject enrollment requests
- Approve/reject instructor applications
- Manage all students (view, delete)
- Manage all instructors (approve, delete)
- Publish/unpublish/feature courses
- View contact form submissions
- Edit site settings (name, phone, email, address, hero text, social links)
- Manage homepage departments
- Manage homepage testimonials
- Edit homepage counter stats
- Change admin password

---

## 🛠️ Tech Stack

- **Backend:** Node.js + Express.js
- **Templates:** EJS (Embedded JavaScript)
- **Auth:** bcryptjs + express-session
- **Database:** JSON file (data/db.json) — no external DB needed
- **Styling:** Custom CSS (dark theme, responsive)
- **Security:** helmet, connect-flash

---

## 🚀 Deployment

### Deploy on Render (Free)
1. Push project to GitHub
2. Go to https://render.com → New Web Service
3. Connect your repo
4. Build command: `npm install`
5. Start command: `node app.js`
6. Done ✅

### Deploy on Railway
1. Push to GitHub
2. Go to https://railway.app → New Project
3. Deploy from GitHub repo
4. Set `PORT` env var if needed
5. Done ✅

### Deploy on VPS (Ubuntu)
```bash
# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Upload project and run
cd tti-lms
npm install
node app.js

# Keep running with PM2
npm install -g pm2
pm2 start app.js --name tti-lms
pm2 startup
pm2 save
```

---

## 🔒 Important Notes

1. **Change the default password** immediately after first login
2. The `data/db.json` file is your entire database — back it up regularly
3. For production, set a strong session secret in `app.js`
4. For production with file uploads, set `NODE_ENV=production`
5. Video lessons use YouTube embed URLs — format: `https://www.youtube.com/embed/VIDEO_ID`

---

## 📧 Support
Contact: info@tti.edu.bd
