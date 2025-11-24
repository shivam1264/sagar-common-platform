# Sagar Common Platform

A modern, secure college announcement and event management platform built with Node.js, Express, and Firebase.

## Features

- 🔐 **Secure Authentication** - Role-based access control (Student, Faculty, Administrator)
- 📢 **Post Management** - Create, edit, pin, archive announcements and events
- 🏫 **Multi-Institution Support** - Manage multiple colleges/institutions
- 👥 **User Management** - Faculty creation and role management (Admin only)
- 💬 **Interactive Posts** - Like and comment system
- 🔔 **Real-time Notifications** - Stay updated with new posts
- 🎨 **Modern UI** - Beautiful, responsive design with dark mode support

## Tech Stack

- **Backend**: Node.js, Express.js
- **Database**: Firebase Realtime Database
- **Authentication**: Firebase Authentication
- **Storage**: Cloudinary (for media uploads)
- **Frontend**: Vanilla JavaScript, HTML, CSS

## Prerequisites

- Node.js (v14 or higher)
- Firebase project with Realtime Database enabled
- Firebase Admin SDK service account key

## Installation

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd projectwithmiddlewere.html
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up Firebase**
   - Go to [Firebase Console](https://console.firebase.google.com/)
   - Create a new project or use an existing one
   - Enable Firebase Realtime Database and Authentication
   - Download your `serviceAccountKey.json` from Project Settings → Service Accounts
   - Place it in the root directory (it's gitignored for security)

4. **Run the application**
   ```bash
   npm start
   ```
   The app will run on `http://localhost:3000`

## Deployment

### Deploying to Render/Railway/Heroku

1. **Push to GitHub** (make sure `.gitignore` is working)
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin <your-github-repo-url>
   git push -u origin main
   ```

2. **Upload Service Account Key Securely**
   - On your hosting platform (Render, Railway, etc.)
   - Upload `serviceAccountKey.json` as a **Secret File** or set it as an environment variable
   - Do NOT commit this file to GitHub

3. **Deploy**
   - Connect your GitHub repo to the hosting provider
   - Set build command: `npm install`
   - Set start command: `npm start`

## Environment Variables

The app uses the following environment variable:
- `PORT` - Server port (default: 3000, automatically set by most hosting providers)

## Project Structure

```
├── index.html           # Main HTML file
├── script.js           # Frontend JavaScript (Firebase SDK, UI logic)
├── style.css           # Styles
├── server.js           # Backend API (Express + Firebase Admin)
├── package.json        # Dependencies
├── .gitignore          # Git ignore rules
└── serviceAccountKey.json  # Firebase Admin credentials (NOT in git)
```

## Security Features

- Server-side authentication verification
- Role-based authorization for all admin actions
- Protected API endpoints with token verification
- Secure Firebase Admin SDK integration

## License

ISC

## Support

For issues or questions, please contact the development team.
