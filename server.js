const express = require('express');
const admin = require('firebase-admin');
const cors = require('cors');
const bodyParser = require('body-parser');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(__dirname)); // Serve static files from current directory

// Initialize Firebase Admin SDK
let db = null;
let auth = null;

try {
    const serviceAccount = require('./serviceAccountKey.json');
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        databaseURL: "https://new-sagar-connect-default-rtdb.firebaseio.com"
    });
    console.log("Firebase Admin Initialized");
    db = admin.database();
    auth = admin.auth();
} catch (error) {
    console.error("\n!!! WARNING: Firebase Admin SDK could not be initialized. !!!");
    console.error("Missing 'serviceAccountKey.json'. Backend features (Create Post, Admin Panel) will NOT work.");
    console.error("You can still view the website, but actions requiring the server will fail.\n");
}

// Helper to check if DB is ready
const checkDb = (res) => {
    if (!db || !auth) {
        res.status(500).json({ error: 'Server misconfigured: Missing serviceAccountKey.json' });
        return false;
    }
    return true;
};

// --- Middleware to Verify Firebase ID Token ---
const verifyToken = async (req, res, next) => {
    const idToken = req.headers.authorization;
    if (!idToken) {
        return res.status(403).json({ error: 'No token provided' });
    }

    try {
        const decodedToken = await auth.verifyIdToken(idToken);
        req.user = decodedToken;
        next();
    } catch (error) {
        console.error("Token verification failed:", error);
        return res.status(403).json({ error: 'Unauthorized' });
    }
};

// --- Routes ---

// 1. Get All Posts
app.get('/api/posts', async (req, res) => {
    if (!checkDb(res)) return;
    try {
        const snapshot = await db.ref('posts').once('value');
        const posts = snapshot.val() || {};
        res.json(posts);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 2. Create a Post (Protected)
app.post('/api/posts', verifyToken, async (req, res) => {
    if (!checkDb(res)) return;
    try {
        const { title, category, audience, institution, content, eventDate, mediaUrl, mediaType } = req.body;
        const userId = req.user.uid;

        if (!title || !category || !content) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const userSnapshot = await db.ref(`users/${userId}`).once('value');
        const userProfile = userSnapshot.val();

        if (!userProfile) {
            return res.status(404).json({ error: 'User profile not found' });
        }

        if (userProfile.role === 'Student' && audience === 'faculty_only') {
            return res.status(403).json({ error: 'Students cannot create faculty-only posts.' });
        }

        const newPostRef = db.ref('posts').push();
        const newPost = {
            id: newPostRef.key,
            title,
            category,
            audience,
            institution,
            content,
            eventDate: eventDate || null,
            mediaUrl: mediaUrl || '',
            mediaType: mediaType || '',
            authorId: userId,
            date: new Date().toISOString().split('T')[0],
            pinned: false,
            archived: false,
            likes: {},
            comments: {}
        };

        await newPostRef.set(newPost);
        res.status(201).json(newPost);

    } catch (error) {
        console.error("Error creating post:", error);
        res.status(500).json({ error: error.message });
    }
});

// 3. Like a Post (Protected)
app.post('/api/posts/:postId/like', verifyToken, async (req, res) => {
    if (!checkDb(res)) return;
    try {
        const { postId } = req.params;
        const userId = req.user.uid;

        const likeRef = db.ref(`posts/${postId}/likes/${userId}`);
        const snapshot = await likeRef.once('value');

        if (snapshot.exists()) {
            await likeRef.remove();
            res.json({ status: 'unliked' });
        } else {
            await likeRef.set(true);
            const postSnapshot = await db.ref(`posts/${postId}`).once('value');
            const post = postSnapshot.val();
            if (post) {
                const userInterestsRef = db.ref(`users/${userId}/interests`);
                const interestsSnapshot = await userInterestsRef.once('value');
                let interests = interestsSnapshot.val() || [];
                if (!interests.includes(post.category)) {
                    interests.push(post.category);
                    await userInterestsRef.set(interests);
                }
            }
            res.json({ status: 'liked' });
        }
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 4. Add Comment (Protected)
app.post('/api/posts/:postId/comment', verifyToken, async (req, res) => {
    if (!checkDb(res)) return;
    try {
        const { postId } = req.params;
        const { text } = req.body;
        const userId = req.user.uid;

        if (!text) return res.status(400).json({ error: 'Comment text required' });

        const newCommentRef = db.ref(`posts/${postId}/comments`).push();
        const newComment = {
            userId,
            text,
            date: new Date().toISOString()
        };

        await newCommentRef.set(newComment);
        res.status(201).json({ id: newCommentRef.key, ...newComment });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 5. Create Faculty (Admin Only)
app.post('/api/admin/create-faculty', verifyToken, async (req, res) => {
    if (!checkDb(res)) return;
    try {
        const requesterId = req.user.uid;
        const requesterSnapshot = await db.ref(`users/${requesterId}`).once('value');
        const requesterProfile = requesterSnapshot.val();

        if (!requesterProfile || requesterProfile.role !== 'Administrator') {
            return res.status(403).json({ error: 'Access denied. Admins only.' });
        }

        const { email, password, name, institution } = req.body;

        if (!email || !password || !name || !institution) {
            return res.status(400).json({ error: 'Missing fields' });
        }

        const userRecord = await auth.createUser({
            email,
            password,
            displayName: name
        });

        const newUserProfile = {
            id: userRecord.uid,
            email,
            name,
            role: 'Faculty',
            institution,
            interests: ["event", "circular"],
            photoUrl: '',
            designation: '',
            department: '',
            bio: ''
        };

        await db.ref(`users/${userRecord.uid}`).set(newUserProfile);
        res.status(201).json({ message: 'Faculty created successfully', userId: userRecord.uid });

    } catch (error) {
        console.error("Error creating faculty:", error);
        res.status(500).json({ error: error.message });
    }
});

// 6. Get User Profile
app.get('/api/users/:userId', async (req, res) => {
    if (!checkDb(res)) return;
    try {
        const { userId } = req.params;
        const snapshot = await db.ref(`users/${userId}`).once('value');
        const user = snapshot.val();
        if (!user) return res.status(404).json({ error: 'User not found' });
        res.json(user);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 7. Update User Profile (Protected)
app.put('/api/users/:userId', verifyToken, async (req, res) => {
    if (!checkDb(res)) return;
    try {
        const { userId } = req.params;
        const requesterId = req.user.uid;

        if (userId !== requesterId) {
            const requesterSnapshot = await db.ref(`users/${requesterId}`).once('value');
            const requesterProfile = requesterSnapshot.val();
            if (!requesterProfile || requesterProfile.role !== 'Administrator') {
                return res.status(403).json({ error: 'Unauthorized' });
            }
        }

        const updates = req.body;
        if (updates.role) {
            const requesterSnapshot = await db.ref(`users/${requesterId}`).once('value');
            const requesterProfile = requesterSnapshot.val();
            if (!requesterProfile || requesterProfile.role !== 'Administrator') {
                delete updates.role;
            }
        }

        await db.ref(`users/${userId}`).update(updates);
        res.json({ message: 'Profile updated' });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// --- NEW ADMIN/FACULTY PANEL ROUTES ---

// 8. Delete Post (Admin or Author)
app.delete('/api/posts/:postId', verifyToken, async (req, res) => {
    if (!checkDb(res)) return;
    try {
        const { postId } = req.params;
        const requesterId = req.user.uid;

        const requesterSnapshot = await db.ref(`users/${requesterId}`).once('value');
        const requesterProfile = requesterSnapshot.val();

        const postSnapshot = await db.ref(`posts/${postId}`).once('value');
        const post = postSnapshot.val();

        if (!post) return res.status(404).json({ error: 'Post not found' });

        if (requesterProfile.role !== 'Administrator' && post.authorId !== requesterId) {
            return res.status(403).json({ error: 'Unauthorized to delete this post' });
        }

        await db.ref(`posts/${postId}`).remove();
        res.json({ message: 'Post deleted' });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 9. Pin Post (Admin or Faculty)
app.put('/api/posts/:postId/pin', verifyToken, async (req, res) => {
    if (!checkDb(res)) return;
    try {
        const { postId } = req.params;
        const { pinned } = req.body; // boolean
        const requesterId = req.user.uid;

        const requesterSnapshot = await db.ref(`users/${requesterId}`).once('value');
        const requesterProfile = requesterSnapshot.val();

        if (requesterProfile.role !== 'Administrator' && requesterProfile.role !== 'Faculty') {
            return res.status(403).json({ error: 'Unauthorized to pin posts' });
        }

        await db.ref(`posts/${postId}`).update({ pinned });
        res.json({ message: 'Post pin status updated' });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 10. Archive Post (Admin or Author)
app.put('/api/posts/:postId/archive', verifyToken, async (req, res) => {
    if (!checkDb(res)) return;
    try {
        const { postId } = req.params;
        const { archived } = req.body; // boolean
        const requesterId = req.user.uid;

        const requesterSnapshot = await db.ref(`users/${requesterId}`).once('value');
        const requesterProfile = requesterSnapshot.val();

        const postSnapshot = await db.ref(`posts/${postId}`).once('value');
        const post = postSnapshot.val();

        if (!post) return res.status(404).json({ error: 'Post not found' });

        if (requesterProfile.role !== 'Administrator' && post.authorId !== requesterId) {
            return res.status(403).json({ error: 'Unauthorized to archive this post' });
        }

        await db.ref(`posts/${postId}`).update({ archived });
        res.json({ message: 'Post archive status updated' });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 11. Add Institute (Admin Only)
app.post('/api/institutions', verifyToken, async (req, res) => {
    if (!checkDb(res)) return;
    try {
        const { name } = req.body;
        const requesterId = req.user.uid;

        const requesterSnapshot = await db.ref(`users/${requesterId}`).once('value');
        const requesterProfile = requesterSnapshot.val();

        if (requesterProfile.role !== 'Administrator') {
            return res.status(403).json({ error: 'Unauthorized. Admins only.' });
        }

        if (!name) return res.status(400).json({ error: 'Institute name required' });

        await db.ref(`institutions/${name}`).set(true);
        res.json({ message: 'Institute added' });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 12. Delete Institute (Admin Only)
app.delete('/api/institutions/:name', verifyToken, async (req, res) => {
    if (!checkDb(res)) return;
    try {
        const { name } = req.params;
        const requesterId = req.user.uid;

        const requesterSnapshot = await db.ref(`users/${requesterId}`).once('value');
        const requesterProfile = requesterSnapshot.val();

        if (requesterProfile.role !== 'Administrator') {
            return res.status(403).json({ error: 'Unauthorized. Admins only.' });
        }

        await db.ref(`institutions/${name}`).remove();
        res.json({ message: 'Institute deleted' });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 13. Delete User (Admin Only)
app.delete('/api/users/:userId', verifyToken, async (req, res) => {
    if (!checkDb(res)) return;
    try {
        const { userId } = req.params;
        const requesterId = req.user.uid;

        const requesterSnapshot = await db.ref(`users/${requesterId}`).once('value');
        const requesterProfile = requesterSnapshot.val();

        if (requesterProfile.role !== 'Administrator') {
            return res.status(403).json({ error: 'Unauthorized. Admins only.' });
        }

        // Note: This only deletes from DB. To delete from Auth, you need Admin SDK auth().deleteUser(uid)
        await db.ref(`users/${userId}`).remove();
        try {
            await auth.deleteUser(userId);
        } catch (e) {
            console.log("User might already be deleted from Auth or error:", e.message);
        }

        res.json({ message: 'User deleted' });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 14. Change User Role (Admin Only)
app.put('/api/users/:userId/role', verifyToken, async (req, res) => {
    if (!checkDb(res)) return;
    try {
        const { userId } = req.params;
        const { role } = req.body;
        const requesterId = req.user.uid;

        const requesterSnapshot = await db.ref(`users/${requesterId}`).once('value');
        const requesterProfile = requesterSnapshot.val();

        if (requesterProfile.role !== 'Administrator') {
            return res.status(403).json({ error: 'Unauthorized. Admins only.' });
        }

        await db.ref(`users/${userId}`).update({ role });
        res.json({ message: 'User role updated' });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
