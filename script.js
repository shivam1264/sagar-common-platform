// Import the functions you need from the SDKs you need
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
    getAuth,
    onAuthStateChanged,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signOut,
    updateProfile,
    updatePassword,
    sendPasswordResetEmail
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

import {
    getDatabase,
    ref,
    onValue,
    set,
    push,
    remove,
    update,
    get,
    onChildAdded,
    onChildChanged,
    onChildRemoved
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

import {
    getStorage,
    ref as storageRef,
    uploadString,
    getDownloadURL
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js";

// Your web app's Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyCkYzNIJZyNzt3WcqSO5OVV8AN-9V-mRIw",
    authDomain: "new-sagar-connect.firebaseapp.com",
    databaseURL: "https://new-sagar-connect-default-rtdb.firebaseio.com",
    projectId: "new-sagar-connect",
    storageBucket: "new-sagar-connect.firebasestorage.app",
    messagingSenderId: "671207925978",
    appId: "1:671207925978:web:76309bb9ee9a2d7b99dde3",
    measurementId: "G-HQH330P6TS"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);
const storage = getStorage(app);

// --- Mock Data for First-Time Seeding ---
const initialInstitutions = [
    "SISTec-R(Ratibad)",
    "SISTec-E(Ratibad)",
    "SISTec (Gandhi Nagar)",
    "SPS (Saket Nagar)",
    "SPS (Gandhi Nagar)",
    "SPS (Rohit Nagar)",
    "SPS (Ratibad)",
    "SPS (Katara Extension)",
    "SPS (Dwarka Dham)",
    "SIPTec (Pharmacy)"
];

// --- One-Time Database Seeding ---
async function seedDatabase() {
    const seedRef = ref(db, 'hasBeenSeeded');
    const snapshot = await get(seedRef);
    if (!snapshot.exists()) {
        console.log("First-time setup: Seeding database with initial institutions...");
        const updates = {};
        initialInstitutions.forEach(inst => {
            updates[`institutions/${inst}`] = true;
        });
        updates['hasBeenSeeded'] = true;
        await update(ref(db), updates);
        console.log("Database seeded.");
    } else {
        console.log("Database already seeded. Skipping.");
    }
}

// --- Global State ---
let currentUserProfile = null;
let userNotifications = [];
const converter = new showdown.Converter();
let currentCategoryFilter = 'all';
let currentInstitutionFilter = 'all';
let currentViewFilter = 'active';

// --- Live Data Holders ---
let allPosts = {};
let allUsers = {};
let allInstitutions = {};

// --- Helper function to convert RTDB objects to arrays ---
const objectToArray = (obj) => obj ? Object.values(obj) : [];

// --- Helper function to generate a random password ---
function generatePassword() {
    const length = 12;
    const charset = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+";
    let password = "";
    for (let i = 0; i < length; i++) {
        password += charset.charAt(Math.floor(Math.random() * charset.length));
    }
    return password;
}

// --- Helper function to get Auth Token ---
async function getAuthToken() {
    if (auth.currentUser) {
        return await auth.currentUser.getIdToken();
    }
    return null;
}

// --- DOM Elements ---
const authContainer = document.getElementById('auth-container');
const loginView = document.getElementById('login-view');
const signupView = document.getElementById('signup-view');
const mainView = document.getElementById('main-view');
const loginForm = document.getElementById('login-form');
const signupForm = document.getElementById('signup-form');
const showSignupBtn = document.getElementById('show-signup');
const showLoginBtn = document.getElementById('show-login');
const loginError = document.getElementById('login-error');
const signupError = document.getElementById('signup-error');
const searchInput = document.getElementById('search-input');
const loginButton = document.getElementById('login-button');
const loginLoading = document.getElementById('login-loading');

const logoutButton = document.getElementById('logout-button');
const addPostBtn = document.getElementById('add-post-btn');
const postsFeed = document.getElementById('posts-feed');
const feedLoader = document.getElementById('feed-loader');
const mainHeader = document.getElementById('main-header');
const mainContentArea = document.getElementById('main-content-area');
const postsContainer = document.getElementById('posts-container');
const userManagementPanel = document.getElementById('user-management-panel');
const userSearchInput = document.getElementById('user-search-input');
const recommendationsGrid = document.getElementById('recommendations-grid');
const eventsGrid = document.getElementById('events-grid');
const noPostsMessage = document.getElementById('no-posts');
const postModal = document.getElementById('post-modal');
const postFormModal = document.getElementById('post-form-modal');
const settingsModal = document.getElementById('settings-modal');
const viewUserModal = document.getElementById('view-user-modal');
const notificationBellContainer = document.getElementById('notification-bell-container');
const notificationBadge = document.getElementById('notification-badge');
const notificationsPanel = document.getElementById('notifications-panel');
const filterInstitutionList = document.getElementById('filter-institution-list');
const libraryFilters = document.getElementById('library-filters');
const filterCategoryList = document.getElementById('filter-category-list');
const userInfo = document.getElementById('user-info');
const userAvatarContainer = document.getElementById('user-avatar-container');
const settingsPhotoUpload = document.getElementById('settings-photo-upload');
const settingsPhotoPreview = document.getElementById('settings-photo-preview');
const changePhotoBtn = document.getElementById('change-photo-btn');
const imageViewerModal = document.getElementById('image-viewer-modal');
const closeImageViewerBtn = document.getElementById('close-image-viewer-btn');
const fullScreenImage = document.getElementById('full-screen-image');
const rightSidebar = document.getElementById('right-sidebar');
const instituteManagementPanel = document.getElementById('institute-management-panel');
const addInstituteForm = document.getElementById('add-institute-form');
const institutesTableBody = document.getElementById('institutes-table-body');
const newInstituteNameInput = document.getElementById('new-institute-name');
const photoUploadStatus = document.getElementById('photo-upload-status');
const passwordChangeStatus = document.getElementById('password-change-status');

const forgotPasswordLink = document.getElementById('forgot-password-link');
const forgotPasswordModal = document.getElementById('forgot-password-modal');
const forgotPasswordForm = document.getElementById('forgot-password-form');
const closeForgotPasswordBtn = document.getElementById('close-forgot-password-btn');
const resetStatus = document.getElementById('reset-status');
const addFacultyForm = document.getElementById('add-faculty-form');
const facultyCreationStatus = document.getElementById('faculty-creation-status');

function isPostVisibleToUser(post, user) {
    if (!user) return false;
    if (user.role === 'Student' && post.audience === 'faculty_only') return false;
    if (user.role === 'Faculty' && post.audience === 'students_only') return false;
    return true;
}

function updateAvatar() {
    userAvatarContainer.innerHTML = '';
    if (currentUserProfile && currentUserProfile.photoUrl) {
        const img = document.createElement('img');
        img.src = currentUserProfile.photoUrl;
        img.alt = currentUserProfile.name;
        img.className = 'h-10 w-10 rounded-full object-cover';
        img.onerror = () => {
            userAvatarContainer.innerHTML = `<div class="bg-slate-200 h-10 w-10 rounded-full flex items-center justify-center font-bold text-slate-500">${currentUserProfile.name.charAt(0)}</div>`;
        };
        userAvatarContainer.appendChild(img);
    } else if (currentUserProfile) {
        userAvatarContainer.innerHTML = `<div class="bg-slate-200 h-10 w-10 rounded-full flex items-center justify-center font-bold text-slate-500">${currentUserProfile.name.charAt(0)}</div>`;
    }
}

// --- MODERN POST CARD FUNCTION ---
function createPostCardHTML(post) {
    const author = allUsers[post.authorId];
    let authorSectionHTML = '';

    if (author) {
        const authorName = author.name;
        const authorRole = author.role;
        const authorPhotoUrl = author.photoUrl;

        const authorAvatarHTML = authorPhotoUrl
            ? `<div class="p-[2px] bg-gradient-to-tr from-indigo-500 to-purple-500 rounded-full">
                         <img src="${authorPhotoUrl}" alt="${authorName}" class="h-10 w-10 rounded-full object-cover border-2 border-white" onerror="this.src='https://placehold.co/40x40/e2e8f0/64748b?text=${authorName.charAt(0)}'">
                       </div>`
            : `<div class="h-10 w-10 rounded-full bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center font-bold text-sm text-slate-600 border border-slate-300 shadow-sm">${authorName.charAt(0)}</div>`;

        authorSectionHTML = `
                    <div class="flex items-center justify-between mb-4">
                        <div class="flex items-center space-x-3 cursor-pointer group" data-action="view-author" data-authorid="${author.id}">
                            ${authorAvatarHTML}
                            <div>
                                <p class="text-sm font-bold text-slate-800 group-hover:text-indigo-600 transition-colors">${authorName}</p>
                                <p class="text-xs text-slate-500 font-medium">${authorRole}</p>
                            </div>
                        </div>
                        <div class="text-[10px] font-semibold text-slate-400 bg-slate-50 px-2 py-1 rounded-md border border-slate-100">
                            ${new Date(post.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        </div>
                    </div>
                `;
    }

    const categoryStyles = {
        event: 'bg-blue-50 text-blue-600 border-blue-100',
        announcement: 'bg-amber-50 text-amber-600 border-amber-100',
        policy: 'bg-red-50 text-red-600 border-red-100',
        circular: 'bg-indigo-50 text-indigo-600 border-indigo-100',
        achievement: 'bg-green-50 text-green-600 border-green-100',
        default: 'bg-slate-50 text-slate-600 border-slate-100'
    };
    const badgeStyle = categoryStyles[post.category] || categoryStyles.default;

    let actionButtonsHTML = '';
    if (currentUserProfile && (currentUserProfile.role === 'Administrator' || currentUserProfile.role === 'Faculty')) {
        if (currentUserProfile.role === 'Administrator' || post.authorId === currentUserProfile.id) {
            let buttons = [];
            buttons.push(`<button data-action="edit" class="p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-indigo-600 transition-all" title="Edit"><svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg></button>`);

            if (currentViewFilter === 'my-posts') {
                buttons.push(`<button data-action="delete" class="p-2 rounded-full hover:bg-red-50 text-slate-400 hover:text-red-600 transition-all" title="Delete"><svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>`);
            } else {
                const isArchived = post.archived;
                buttons.push(`<button data-action="archive" class="p-2 rounded-full hover:bg-slate-100 text-slate-400 transition-all" title="${isArchived ? 'Unarchive' : 'Archive'}"><svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" /></svg></button>`);

                const isPinned = post.pinned;
                buttons.push(`<button data-action="pin" class="p-2 rounded-full ${isPinned ? 'bg-indigo-50 text-indigo-600' : 'hover:bg-slate-100 text-slate-400'} transition-all" title="${isPinned ? 'Unpin' : 'Pin'}"><svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="${isPinned ? 'currentColor' : 'none'}" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" /></svg></button>`);
            }
            actionButtonsHTML = `<div class="flex items-center space-x-1 border-l border-slate-100 pl-2 ml-auto">${buttons.join('')}</div>`;
        }
    }

    const postLikes = post.likes || {};
    const hasLiked = currentUserProfile && postLikes[currentUserProfile.id];
    const likeCount = Object.keys(postLikes).length;
    const likeBtnClass = hasLiked ? 'text-pink-500 bg-pink-50 border-pink-200' : 'text-slate-500 bg-slate-50 border-slate-200 hover:bg-slate-100';
    const likeIconFill = hasLiked ? 'currentColor' : 'none';

    const likers = Object.keys(postLikes).map(userId => allUsers[userId] ? allUsers[userId].name : 'Unknown User').join(', ');
    const likeTooltipHtml = likeCount > 0 ? `<div class="like-tooltip text-white">${likers}</div>` : `<div class="like-tooltip">Be the first to like this!</div>`;

    const postComments = post.comments || {};
    const commentsArray = objectToArray(postComments);

    const commentsListHTML = commentsArray.map(comment => {
        const commentAuthor = allUsers[comment.userId];
        if (!commentAuthor) return '';
        return `
                    <div class="flex items-start space-x-2 mt-3 bg-slate-50 p-2 rounded-lg">
                        <img src="${commentAuthor.photoUrl || 'https://placehold.co/24x24/e2e8f0/64748b?text=' + commentAuthor.name.charAt(0)}" class="h-6 w-6 rounded-full mt-1 object-cover border border-white shadow-sm" onerror="this.src='https://placehold.co/24x24/e2e8f0/64748b?text=${commentAuthor.name.charAt(0)}'">
                        <div class="flex-1">
                            <div class="flex justify-between items-baseline">
                                <span class="text-xs font-bold text-slate-700">${commentAuthor.name}</span>
                                <span class="text-[10px] text-slate-400">${new Date(comment.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            </div>
                            <p class="text-xs text-slate-600 mt-0.5">${comment.text}</p>
                        </div>
                    </div>
                `;
    }).join('');

    let commentSectionHTML = ``;
    if (currentUserProfile && currentUserProfile.role !== 'Student') {
        commentSectionHTML = `
                    <form class="comment-form mt-3 flex items-center gap-2">
                        <img src="${currentUserProfile.photoUrl || 'https://placehold.co/24x24'}" class="h-6 w-6 rounded-full border border-slate-200">
                        <input type="text" class="comment-input flex-1 bg-white border border-slate-200 rounded-full py-1.5 px-4 text-xs focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-200 transition-all shadow-sm" placeholder="Write a comment..." required>
                        <button type="submit" class="p-1.5 bg-indigo-600 text-white rounded-full hover:bg-indigo-700 transition-colors shadow-sm">
                            <svg class="w-3 h-3 transform rotate-90" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"/></svg>
                        </button>
                    </form>
                `
    }

    const pinIconHTML = post.pinned ? `
                <span class="ml-2 flex h-2 w-2 relative">
                    <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                    <span class="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
                </span>` : '';

    // --- MAIN CARD HTML ---
    const postCard = `
                <div class="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 mb-6 interactive-card slide-in-up relative overflow-hidden group hover:border-indigo-100" data-post-id="${post.id}">
                    
                    ${post.pinned ? '<div class="absolute top-0 right-0 w-12 h-12 bg-gradient-to-bl from-indigo-50 to-transparent rounded-bl-full"></div>' : ''}

                    ${authorSectionHTML}
                    
                    <div class="relative z-10">
                        <div class="flex items-start justify-between mb-3">
                            <div class="cursor-pointer" data-action="open">
                                <div class="flex items-center">
                                    <h3 class="text-lg font-bold text-slate-800 leading-snug group-hover:text-indigo-600 transition-colors">${post.title}</h3>
                                    ${pinIconHTML}
                                </div>
                                <p class="text-xs text-slate-400 mt-1 flex items-center gap-1">
                                    <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"></path></svg>
                                    ${post.institution}
                                </p>
                            </div>
                            <div class="text-[10px] font-bold px-3 py-1 rounded-full border ${badgeStyle} capitalize tracking-wide shadow-sm">${post.category}</div>
                        </div>

                        ${(post.mediaUrl)
            ? (post.mediaType === 'image'
                ? `<div class="post-media-wrapper mb-4 rounded-xl overflow-hidden border border-slate-100 shadow-sm bg-slate-50 group-hover:shadow-md transition-shadow"><img src="${post.mediaUrl}" alt="Post media" class="post-media-image cursor-pointer hover:scale-[1.02] transition-transform duration-500" data-action="open" onerror="this.style.display='none'"></div>`
                : `<div class="mb-4 rounded-xl overflow-hidden border border-slate-100 shadow-sm"><video controls src="${post.mediaUrl}" class="w-full max-h-64 cursor-pointer" data-action="open"></video></div>`)
            : `<p class="text-sm text-slate-600 mb-4 leading-relaxed cursor-pointer line-clamp-3" data-action="open">
                                ${post.content.split('\n')[0].replace(/##|###/g, '').substring(0, 150)}...
                           </p>`
        }

                        <div class="pt-4 border-t border-slate-100 flex items-center justify-between">
                            <div class="flex items-center space-x-4">
                                <div class="like-tooltip-container">
                                    <button data-action="like" class="flex items-center space-x-2 text-xs font-bold px-3 py-1.5 rounded-full border transition-all active:scale-95 ${likeBtnClass}">
                                        <svg class="h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="${likeIconFill}" stroke="currentColor" stroke-width="1.5">
                                            <path d="M2 10.5a1.5 1.5 0 113 0v6a1.5 1.5 0 01-3 0v-6zM6 10.333v5.43a2 2 0 001.106 1.79l.05.025A4 4 0 008.943 18h5.416a2 2 0 001.962-1.608l1.2-6A2 2 0 0015.562 8H12V4a2 2 0 00-2-2 1 1 0 00-1 1v.667a4 4 0 01-.8 2.4L6.8 7.933a4 4 0 00-.8 2.4z" />
                                        </svg>
                                        <span class="like-count">${likeCount}</span>
                                    </button>
                                    ${likeTooltipHtml}
                                </div>
                                <button data-action="toggle-comment" class="flex items-center space-x-2 text-xs font-bold px-3 py-1.5 rounded-full border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-800 transition-all active:scale-95">
                                    <svg class="h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
                                    <span class="comment-count">${commentsArray.length}</span>
                                </button>
                            </div>
                            ${actionButtonsHTML}
                        </div>
                    </div>

                    <div class="comment-section hidden mt-0 pt-4 border-t border-slate-100">
                        <div class="comments-list space-y-2 max-h-60 overflow-y-auto custom-scrollbar p-1">${commentsListHTML}</div>
                        ${commentSectionHTML}
                    </div>
                </div>
            `;
    return postCard;
}

function renderPosts(posts) {
    postsFeed.innerHTML = '';
    feedLoader.classList.add('hidden');

    if (posts.length === 0) {
        noPostsMessage.classList.remove('hidden');
        return;
    }
    noPostsMessage.classList.add('hidden');

    posts.forEach(post => {
        const postCardHTML = createPostCardHTML(post);
        postsFeed.insertAdjacentHTML('beforeend', postCardHTML);
    });
}

function handleFeedClick(e) {
    const target = e.target;

    const authorTarget = target.closest('[data-action="view-author"]');
    if (authorTarget) {
        const authorId = authorTarget.dataset.authorid;
        openViewUserModal(authorId);
        return;
    }

    const card = target.closest('[data-post-id]');
    if (!card) return;

    const postId = card.dataset.postId;
    const post = allPosts[postId];
    if (!post) return;

    const actionTarget = target.closest('[data-action]');

    if (!actionTarget) return;
    const action = actionTarget.dataset.action;

    switch (action) {
        case 'open':
            openPostModal(postId);
            break;
        case 'edit':
            handleEdit(postId);
            break;
        case 'archive':
            handleArchive(postId, post);
            break;
        case 'pin':
            handlePin(postId, post);
            break;
        case 'delete':
            handleDelete(postId);
            break;
        case 'like':
            handleLike(postId, post, actionTarget);
            break;
        case 'toggle-comment':
            card.querySelector('.comment-section').classList.toggle('hidden');
            break;
    }
}

async function handleCommentSubmit(e) {
    e.preventDefault();
    const form = e.target;
    if (form.classList.contains('comment-form')) {
        const card = form.closest('[data-post-id]');
        if (card) {
            const postId = card.dataset.postId;
            handleAddComment(postId, form);
        }
    }
}

function renderRecommendations(user) {
    recommendationsGrid.innerHTML = '';
    const postsArray = objectToArray(allPosts);
    const seenNotifications = JSON.parse(localStorage.getItem(`seenNotifications_${user.id}`) || '[]');

    const viewablePosts = postsArray.filter(post =>
        isPostVisibleToUser(post, user) &&
        !post.archived
    );

    const scoredPosts = viewablePosts.map(post => {
        let score = 0;
        if (!user.interests) user.interests = [];

        if (post.institution === user.institution) score += 5;
        if (user.interests.includes(post.category)) score += 3;
        if (post.audience === 'faculty_only' && user.role === 'Faculty') score += 2;
        if (post.audience === 'students_only' && user.role === 'Student') score += 2;
        if (post.likes && Object.keys(post.likes).length > 5) score += 1;

        const postDate = new Date(post.date);
        const daysOld = (new Date() - postDate) / (1000 * 60 * 60 * 24);
        if (daysOld < 3) score += 2;

        return { post, score };
    });

    const recommendedPosts = scoredPosts
        .filter(item =>
            item.score > 0 &&
            !seenNotifications.includes(item.post.id)
        )
        .sort((a, b) => b.score - a.score)
        .map(item => item.post);

    if (recommendedPosts.length === 0) {
        recommendationsGrid.innerHTML = `<p class="text-sm text-slate-500">No new recommendations.</p>`;
        document.getElementById('ai-recommendations').classList.remove('hidden');
        return;
    }
    document.getElementById('ai-recommendations').classList.remove('hidden');

    recommendedPosts.forEach(post => {
        const recommendationCard = `
                     <div class="p-3 bg-white rounded-lg border border-slate-200 cursor-pointer hover:border-indigo-500 interactive-card" data-post-id="${post.id}" data-action="open">
                         <div class="flex justify-between items-center text-xs text-slate-500">
                             <span class="capitalize">${post.category}</span>
                             <span>${new Date(post.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                         </div>
                         <p class="text-sm font-semibold text-slate-800 mt-1 truncate">${post.title}</p>
                     </div>
                 `;
        recommendationsGrid.insertAdjacentHTML('beforeend', recommendationCard);
    });
    recommendationsGrid.querySelectorAll('[data-post-id]').forEach(card => {
        card.addEventListener('click', (e) => {
            const postId = e.currentTarget.dataset.postId;
            openPostModal(postId);
        });
    });
}

function renderUpcomingEvents() {
    eventsGrid.innerHTML = '';
    const postsArray = objectToArray(allPosts);

    const upcoming = postsArray
        .filter(p =>
            p.category === 'event' &&
            p.eventDate &&
            new Date(p.eventDate) > new Date() &&
            !p.archived
        )
        .sort((a, b) => new Date(a.eventDate) - new Date(b.eventDate));

    if (upcoming.length === 0) {
        eventsGrid.innerHTML = `<p class="text-sm text-slate-500">No new upcoming events.</p>`;
        return;
    }

    upcoming.forEach(event => {
        const eventCard = `
                    <div class="p-3 bg-white rounded-lg border border-slate-200 cursor-pointer hover:border-indigo-500 interactive-card" data-post-id="${event.id}">
                          <p class="text-sm font-semibold text-slate-800 truncate">${event.title}</p>
                          <p class="text-xs text-slate-500 mt-1">${new Date(event.eventDate).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</p>
                    </div>
                `;
        eventsGrid.insertAdjacentHTML('beforeend', eventCard);
    });
    eventsGrid.querySelectorAll('[data-post-id]').forEach(card => {
        card.addEventListener('click', (e) => {
            const postId = e.currentTarget.dataset.postId;
            openPostModal(postId);
        });
    });
}

function toggleEventDateInput() {
    const category = document.getElementById('post-category').value;
    const wrapper = document.getElementById('event-date-wrapper');
    const dateInput = document.getElementById('post-event-date');
    if (category === 'event') {
        wrapper.classList.remove('hidden');
        dateInput.required = true;
    } else {
        wrapper.classList.add('hidden');
        dateInput.required = false;
        dateInput.value = '';
    }
}

function learnUserInterest(categoryId) {
    if (!currentUserProfile.interests) {
        currentUserProfile.interests = [];
    }
    if (!currentUserProfile.interests.includes(categoryId)) {
        currentUserProfile.interests.push(categoryId);
        const userRef = ref(db, 'users/' + currentUserProfile.id);
        update(userRef, { interests: currentUserProfile.interests });
    }
}

function openPostModal(postId) {
    const post = allPosts[postId];
    if (!post) return;

    learnUserInterest(post.category);

    const seenNotifications = JSON.parse(localStorage.getItem(`seenNotifications_${currentUserProfile.id}`) || '[]');
    if (!seenNotifications.includes(postId)) {
        seenNotifications.push(postId);
        localStorage.setItem(`seenNotifications_${currentUserProfile.id}`, JSON.stringify(seenNotifications));
        updateNotifications();
        renderRecommendations(currentUserProfile);
    }

    document.getElementById('modal-title').textContent = post.title;
    document.getElementById('modal-category').textContent = post.category;
    document.getElementById('modal-institution').textContent = post.institution;
    document.getElementById('modal-date').textContent = new Date(post.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

    let mediaHTML = '';
    if (post.mediaUrl) {
        if (post.mediaType === 'image') {
            mediaHTML = `<img src="${post.mediaUrl}" alt="Post media" class="mb-4 rounded-lg w-full">`;
        } else if (post.mediaType === 'video') {
            mediaHTML = `<video controls src="${post.mediaUrl}" class="mb-4 rounded-lg w-full"></video>`;
        }
    }
    document.getElementById('modal-body').innerHTML = mediaHTML + converter.makeHtml(post.content);

    postModal.classList.remove('hidden');
}

function renderFilters() {
    const institutionsArray = allInstitutions ? Object.keys(allInstitutions).sort() : [];
    const allActive = currentInstitutionFilter === 'all';

    const activeStyle = "bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md transform translate-x-2 transition-all duration-300 ease-out";
    const inactiveStyle = "text-slate-500 hover:bg-white hover:text-indigo-600 hover:shadow-sm transition-all duration-200 hover:translate-x-1";

    const allBtnClass = allActive ? activeStyle : inactiveStyle;
    filterInstitutionList.innerHTML = `<button data-institution="all" class="w-full text-left font-semibold py-3 px-4 rounded-xl mb-2 text-sm ${allBtnClass}">All Institutions</button>`;

    institutionsArray.forEach(inst => {
        const isActive = currentInstitutionFilter === inst;
        const btnClass = isActive ? activeStyle : inactiveStyle;
        filterInstitutionList.innerHTML += `<button data-institution="${inst}" class="w-full text-left font-medium py-2.5 px-4 rounded-xl mb-1 text-sm ${btnClass}">${inst}</button>`;
    });

    const fixedCategories = [
        { id: 'all', label: 'All' },
        { id: 'event', label: 'Events' },
        { id: 'announcement', label: 'Updates' },
        { id: 'policy', label: 'Policy' },
        { id: 'circular', label: 'Circular' },
        { id: 'achievement', label: 'Awards' }
    ];

    filterCategoryList.innerHTML = '';
    fixedCategories.forEach(cat => {
        const isActive = currentCategoryFilter === cat.id;
        const classes = isActive
            ? 'font-bold py-2 px-5 rounded-full bg-slate-800 text-white text-xs shadow-lg transform scale-105 transition-all'
            : 'font-semibold py-2 px-5 rounded-full bg-white border border-slate-200 text-slate-500 hover:border-slate-400 hover:text-slate-700 text-xs transition-all';
        filterCategoryList.innerHTML += `<button data-category="${cat.id}" class="${classes}">${cat.label}</button>`;
    });

    filterInstitutionList.querySelectorAll('button').forEach(btn => {
        btn.addEventListener('click', (e) => {
            currentInstitutionFilter = e.currentTarget.dataset.institution;
            filterAndRender();
            renderFilters();
        });
    });

    filterCategoryList.querySelectorAll('button').forEach(btn => {
        btn.addEventListener('click', (e) => {
            currentCategoryFilter = e.target.dataset.category;
            filterAndRender();
            renderFilters();
        });
    });
}

function filterAndRender() {
    const searchTerm = searchInput.value.toLowerCase();
    let postsArray = objectToArray(allPosts);
    let preFilteredPosts = postsArray;

    if (currentViewFilter === 'my-posts') {
        preFilteredPosts = postsArray.filter(post => post.authorId === currentUserProfile.id);
    } else {
        preFilteredPosts = postsArray.filter(post => currentViewFilter === 'active' ? !post.archived : post.archived);
    }

    let finalFilteredPosts = preFilteredPosts.filter(post => {
        if (!isPostVisibleToUser(post, currentUserProfile)) return false;

        const categoryMatch = currentCategoryFilter === 'all' || post.category === currentCategoryFilter;
        const institutionMatch = currentInstitutionFilter === 'all' || post.institution === currentInstitutionFilter;

        const authorName = allUsers[post.authorId] ? allUsers[post.authorId].name.toLowerCase() : '';
        const searchMatch = post.title.toLowerCase().includes(searchTerm) ||
            post.content.toLowerCase().includes(searchTerm) ||
            authorName.includes(searchTerm);

        return categoryMatch && institutionMatch && searchMatch;
    });
    renderPosts(finalFilteredPosts.sort((a, b) => b.pinned - a.pinned || new Date(b.date) - new Date(a.date)));
}

function setupUserSession(userProfile) {
    currentUserProfile = userProfile;

    if (currentUserProfile.institution) {
        currentInstitutionFilter = currentUserProfile.institution;
    } else {
        currentInstitutionFilter = 'all';
    }

    userNotifications = [];
    const seenNotifications = JSON.parse(localStorage.getItem(`seenNotifications_${userProfile.id}`) || '[]');
    objectToArray(allPosts).filter(post => isPostVisibleToUser(post, currentUserProfile) && !seenNotifications.includes(post.id))
        .forEach(post => userNotifications.push(post));

    authContainer.classList.add('hidden');
    mainView.classList.remove('hidden');

    document.getElementById('user-name').textContent = currentUserProfile.name;
    document.getElementById('user-role-display').textContent = `${currentUserProfile.role}`;
    updateAvatar();

    const myPostsFilterBtn = document.querySelector('[data-view="my-posts"]');
    const userManagementBtn = document.querySelector('[data-view="user-management"]');
    const instituteManagementBtn = document.querySelector('[data-view="institute-management"]');

    if (currentUserProfile.role === 'Administrator') {
        addPostBtn.classList.remove('hidden');
        myPostsFilterBtn.classList.remove('hidden');
        userManagementBtn.classList.remove('hidden');
        instituteManagementBtn.classList.remove('hidden');
    } else if (currentUserProfile.role === 'Faculty') {
        addPostBtn.classList.remove('hidden');
        myPostsFilterBtn.classList.remove('hidden');
        userManagementBtn.classList.add('hidden');
        instituteManagementBtn.classList.add('hidden');
    } else {
        addPostBtn.classList.add('hidden');
        myPostsFilterBtn.classList.add('hidden');
        userManagementBtn.classList.add('hidden');
        instituteManagementBtn.classList.add('hidden');
    }

    populateAllInstitutionDropdowns();
    renderFilters();

    // FORCE RE-RENDER FOR NEW USER
    console.log("Forcing re-render for new user session...");
    filterAndRender();
    renderRecommendations(currentUserProfile);
    renderUpcomingEvents();
    updateNotifications();
}

// --- IMPROVED DATA LISTENERS WITH REAL-TIME UPDATES ---
function attachDataListeners() {
    // Listen for Institution Changes
    onValue(ref(db, 'institutions'), (snapshot) => {
        allInstitutions = snapshot.val() || {};
        console.log("Institutions loaded");
        populateAllInstitutionDropdowns();
        renderFilters();
        if (currentViewFilter === 'institute-management') {
            renderInstituteManagement();
        }
    });

    // Listen for User Profile Changes
    onValue(ref(db, 'users'), (snapshot) => {
        allUsers = snapshot.val() || {};
        console.log("Users loaded");
        if (auth.currentUser) {
            const userProfile = allUsers[auth.currentUser.uid];
            if (userProfile) {
                currentUserProfile = userProfile;
            }
        }
        if (currentViewFilter === 'user-management') {
            renderUsersTable();
        }
    });

    // Posts Listener - MAIN POSTS
    const postsRef = ref(db, 'posts');

    // 1. Get all posts ONCE on initial load
    get(postsRef).then((snapshot) => {
        if (snapshot.exists()) {
            allPosts = snapshot.val();
            console.log("Posts loaded (initial get)");
            // If user is logged in, render immediately
            if (currentUserProfile) {
                filterAndRender();
                renderRecommendations(currentUserProfile);
                updateNotifications();
                renderUpcomingEvents();
            }
        } else {
            console.log("No posts found.");
            feedLoader.classList.add('hidden');
        }
    });

    // 2. Listen for NEW posts being added
    onChildAdded(postsRef, (snapshot) => {
        const newPost = snapshot.val();
        if (!allPosts[newPost.id]) {
            allPosts[newPost.id] = newPost;
            console.log("New post added, re-filtering...");
            if (currentUserProfile) {
                filterAndRender();
                renderUpcomingEvents();
                renderRecommendations(currentUserProfile);
            }
        }
    });

    // 3. Listen for posts being REMOVED
    onChildRemoved(postsRef, (snapshot) => {
        const deletedPostId = snapshot.key;
        delete allPosts[deletedPostId];
        const card = document.querySelector(`[data-post-id="${deletedPostId}"]`);
        if (card) {
            card.remove();
        }
        console.log("Post removed");
        if (currentUserProfile) {
            renderUpcomingEvents();
            renderRecommendations(currentUserProfile);
        }
    });

    // 4. Listen for posts being CHANGED (title, content, etc.)
    onChildChanged(postsRef, (snapshot) => {
        const changedPost = snapshot.val();
        const postId = changedPost.id;
        const oldPost = allPosts[postId];
        allPosts[postId] = changedPost;

        // Optimistic update check - if only likes/comments changed, don't re-render entire post
        if (oldPost &&
            oldPost.title === changedPost.title &&
            oldPost.content === changedPost.content &&
            oldPost.pinned === changedPost.pinned &&
            oldPost.archived === changedPost.archived &&
            oldPost.mediaUrl === changedPost.mediaUrl &&
            oldPost.eventDate === changedPost.eventDate) {
            console.log("Optimistic update handled. Skipping re-render.");
            return;
        }

        console.log("Structural change detected. Re-filtering and rendering...");
        if (currentUserProfile) {
            filterAndRender();
            renderUpcomingEvents();
            renderRecommendations(currentUserProfile);
        }
    });

    // 5. REAL-TIME LIKES LISTENER - CRITICAL FOR LIVE UPDATES
    onChildAdded(ref(db, 'posts'), (postSnapshot) => {
        const postId = postSnapshot.key;
        const likesRef = ref(db, `posts/${postId}/likes`);

        onValue(likesRef, (likesSnapshot) => {
            if (!allPosts[postId]) return;

            allPosts[postId].likes = likesSnapshot.val() || {};

            // Update UI for this specific post
            const postCard = document.querySelector(`[data-post-id="${postId}"]`);
            if (postCard) {
                const likeCountSpan = postCard.querySelector('.like-count');
                const likeButton = postCard.querySelector('[data-action="like"]');
                const likeSvg = postCard.querySelector('[data-action="like"] svg');

                if (likeCountSpan && likeButton && likeSvg) {
                    const likeCount = Object.keys(allPosts[postId].likes || {}).length;
                    const hasLiked = currentUserProfile && allPosts[postId].likes[currentUserProfile.id];

                    likeCountSpan.textContent = likeCount;

                    // Update button appearance
                    if (hasLiked) {
                        likeSvg.setAttribute('fill', 'currentColor');
                        likeButton.classList.add('text-pink-500', 'bg-pink-50', 'border-pink-200');
                        likeButton.classList.remove('text-slate-500', 'bg-slate-50', 'border-slate-200');
                    } else {
                        likeSvg.setAttribute('fill', 'none');
                        likeButton.classList.remove('text-pink-500', 'bg-pink-50', 'border-pink-200');
                        likeButton.classList.add('text-slate-500', 'bg-slate-50', 'border-slate-200');
                    }

                    // Update tooltip
                    const likers = Object.keys(allPosts[postId].likes || {})
                        .map(userId => allUsers[userId] ? allUsers[userId].name : 'Unknown User')
                        .join(', ');

                    const tooltip = postCard.querySelector('.like-tooltip');
                    if (tooltip) {
                        tooltip.innerHTML = likeCount > 0 ?
                            `<div class="text-white">${likers}</div>` :
                            `<div>Be the first to like this!</div>`;
                    }
                }
            }
        });
    });

    // 6. REAL-TIME COMMENTS LISTENER - CRITICAL FOR LIVE UPDATES
    onChildAdded(ref(db, 'posts'), (postSnapshot) => {
        const postId = postSnapshot.key;
        const commentsRef = ref(db, `posts/${postId}/comments`);

        onValue(commentsRef, (commentsSnapshot) => {
            if (!allPosts[postId]) return;

            allPosts[postId].comments = commentsSnapshot.val() || {};

            // Update UI for this specific post
            const postCard = document.querySelector(`[data-post-id="${postId}"]`);
            if (postCard) {
                const commentCountSpan = postCard.querySelector('.comment-count');
                const commentsList = postCard.querySelector('.comments-list');

                if (commentCountSpan) {
                    const commentCount = Object.keys(allPosts[postId].comments || {}).length;
                    commentCountSpan.textContent = commentCount;
                }

                // Only update comments list if it's visible (comment section is open)
                const commentSection = postCard.querySelector('.comment-section');
                if (commentsList && commentSection && !commentSection.classList.contains('hidden')) {
                    const commentsArray = objectToArray(allPosts[postId].comments);

                    commentsList.innerHTML = commentsArray.map(comment => {
                        const commentAuthor = allUsers[comment.userId];
                        if (!commentAuthor) return '';

                        return `
                                    <div class="flex items-start space-x-2 mt-3 bg-slate-50 p-2 rounded-lg">
                                        <img src="${commentAuthor.photoUrl || 'https://placehold.co/24x24/e2e8f0/64748b?text=' + commentAuthor.name.charAt(0)}" 
                                             class="h-6 w-6 rounded-full mt-1 object-cover border border-white shadow-sm" 
                                             onerror="this.src='https://placehold.co/24x24/e2e8f0/64748b?text=${commentAuthor.name.charAt(0)}'">
                                        <div class="flex-1">
                                            <div class="flex justify-between items-baseline">
                                                <span class="text-xs font-bold text-slate-700">${commentAuthor.name}</span>
                                                <span class="text-[10px] text-slate-400">
                                                    ${new Date(comment.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                </span>
                                            </div>
                                            <p class="text-xs text-slate-600 mt-0.5">${comment.text}</p>
                                        </div>
                                    </div>
                                `;
                    }).join('');
                }
            }
        });
    });
}

// --- Auth Handlers ---
async function handleLogin(e) {
    e.preventDefault();
    console.log("Attempting login...");
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    loginError.classList.add('hidden');

    // Show loading state
    loginButton.classList.add('login-button-loading');
    loginLoading.classList.add('active');

    try {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        console.log("Login successful for user:", userCredential.user.uid);

        // The auth state change handler will handle the UI transition
    } catch (error) {
        console.error("Login Error:", error.message);
        alert("Login Failed: " + error.message);
        loginError.textContent = "Invalid email or password.";
        loginError.classList.remove('hidden');

        // Reset loading state
        loginButton.classList.remove('login-button-loading');
        loginLoading.classList.remove('active');
    }
}

async function handleSignup(e) {
    e.preventDefault();
    const name = document.getElementById('signup-name').value;
    const email = document.getElementById('signup-email').value;
    const institution = document.getElementById('signup-institution').value;
    const password = document.getElementById('signup-password').value;
    signupError.classList.add('hidden');

    if (!name || !email || !institution || !password) {
        signupError.textContent = 'Please fill all fields.';
        signupError.classList.remove('hidden');
        return;
    }

    try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        await updateProfile(user, { displayName: name });

        const newUserProfile = {
            id: user.uid,
            email,
            name,
            role: 'Student',
            institution,
            interests: ["event", "achievement", "circular"],
            photoUrl: '',
            designation: '',
            department: '',
            bio: ''
        };

        await set(ref(db, 'users/' + user.uid), newUserProfile);

    } catch (error) {
        console.error("Signup Error:", error.message);
        signupError.textContent = error.message;
        signupError.classList.remove('hidden');
    }
}

async function handleLogout() {
    // Clear all data first
    currentUserProfile = null;
    allPosts = {};
    allUsers = {};
    userNotifications = [];

    // Reset UI state
    currentCategoryFilter = 'all';
    currentInstitutionFilter = 'all';
    currentViewFilter = 'active';

    // Clear the feed
    postsFeed.innerHTML = '';
    feedLoader.classList.remove('hidden');

    // Then sign out from Firebase
    await signOut(auth);
}

async function handleForgotPassword(e) {
    e.preventDefault();
    const email = document.getElementById('reset-email').value;
    resetStatus.classList.add('hidden');

    if (!email) {
        resetStatus.textContent = 'Please enter your email.';
        resetStatus.classList.remove('hidden');
        resetStatus.classList.add('text-red-500');
        return;
    }

    try {
        await sendPasswordResetEmail(auth, email);
        resetStatus.textContent = 'Password reset link sent to your email!';
        resetStatus.classList.remove('hidden');
        resetStatus.classList.remove('text-red-500');
        resetStatus.classList.add('text-green-600');
    } catch (error) {
        console.error("Password Reset Error:", error.message);
        resetStatus.textContent = 'Error sending link. Please check the email address.';
        resetStatus.classList.remove('hidden');
        resetStatus.classList.add('text-red-500');
        resetStatus.classList.remove('text-green-600');
    }
}

// --- Post CRUD Handlers ---

function handlePostMediaPreview(event) {
    const file = event.target.files[0];
    const preview = document.getElementById('post-media-preview');
    preview.innerHTML = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
        if (file.type.startsWith('image')) {
            preview.innerHTML = `<img src="${e.target.result}" alt="Media preview" class="w-full object-cover rounded-lg">`;
        } else if (file.type.startsWith('video')) {
            preview.innerHTML = `<video controls src="${e.target.result}" class="w-full rounded-lg"></video>`;
        }
    };
    reader.readAsDataURL(file);
}

async function handleFormSubmit(e) {
    e.preventDefault();
    const postId = document.getElementById('post-id').value;
    const category = document.getElementById('post-category').value;
    const file = document.getElementById('post-media-upload').files[0];
    const statusEl = document.getElementById('post-media-upload-status');

    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalBtnText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = `<div class="spinner !w-4 !h-4 mr-2"></div> Processing...`;
    submitBtn.classList.add('opacity-75', 'cursor-not-allowed');

    let postData = {
        title: document.getElementById('post-title').value,
        category: category,
        audience: document.getElementById('post-audience').value,
        institution: document.getElementById('post-institution').value,
        content: document.getElementById('post-content').value,
        eventDate: null
    };

    if (category === 'event') {
        postData.eventDate = document.getElementById('post-event-date').value;
        if (!postData.eventDate) {
            alert('Please select an event date for the event.');
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalBtnText;
            submitBtn.classList.remove('opacity-75', 'cursor-not-allowed');
            return;
        }
    }

    try {
        let uniquePostId = postId;
        let postRef;

        if (postId) {
            postRef = ref(db, 'posts/' + postId);
        } else {
            postRef = push(ref(db, 'posts'));
            uniquePostId = postRef.key;
        }

        if (postId && document.getElementById('remove-post-media').checked) {
            postData.mediaUrl = '';
            postData.mediaType = '';
        }

        if (file) {
            statusEl.textContent = 'Uploading media (please wait)...';
            statusEl.className = 'text-sm text-indigo-600 mt-1 font-medium animate-pulse';

            const CLOUD_NAME = "dwbpbi6zu";
            const UPLOAD_PRESET = "sagar_connect_preset";

            const formData = new FormData();
            formData.append('file', file);
            formData.append('upload_preset', UPLOAD_PRESET);

            try {
                const response = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/auto/upload`, {
                    method: 'POST',
                    body: formData
                });

                const data = await response.json();

                if (data.secure_url) {
                    postData.mediaUrl = data.secure_url;
                    postData.mediaType = data.resource_type === 'image' ? 'image' : 'video';
                    statusEl.textContent = 'Upload complete!';
                    statusEl.className = 'text-sm text-green-600 mt-1';
                } else {
                    throw new Error(data.error.message || 'Cloudinary upload failed');
                }

            } catch (err) {
                console.error("Cloudinary Error:", err);
                statusEl.textContent = 'Error uploading file: ' + err.message;
                statusEl.className = 'text-sm text-red-500 mt-1';
                throw err;
            }
        }

        if (postId) {
            await update(postRef, postData);
        } else {
            // Use Node.js API for creating posts
            const token = await getAuthToken();
            const response = await fetch('/api/posts', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': token
                },
                body: JSON.stringify(postData)
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to create post');
            }
        }

        document.getElementById('post-form').reset();
        postFormModal.classList.add('hidden');

        document.getElementById('post-media-upload').value = null;
        document.getElementById('post-media-preview').innerHTML = '';
        document.getElementById('post-media-upload-status').textContent = '';
        document.getElementById('remove-media-wrapper').classList.add('hidden');
        document.getElementById('remove-post-media').checked = false;

    } catch (error) {
        console.error("Error saving post:", error);
        statusEl.textContent = "Error saving post: " + error.message;
        statusEl.classList.add('text-red-500');
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalBtnText;
        submitBtn.classList.remove('opacity-75', 'cursor-not-allowed');
    }
}

function openAddPostModal() {
    document.getElementById('post-form-title').textContent = 'Add New Post';
    document.getElementById('post-form').reset();
    document.getElementById('post-id').value = '';

    const today = new Date().toISOString().split('T')[0];
    document.getElementById('post-event-date').setAttribute('min', today);

    document.getElementById('post-event-date').value = '';
    document.getElementById('event-date-wrapper').classList.add('hidden');

    const postInstitutionSelect = document.getElementById('post-institution');
    if (currentUserProfile.role === 'Faculty') {
        postInstitutionSelect.value = currentUserProfile.institution;
        postInstitutionSelect.disabled = true;
    } else {
        postInstitutionSelect.disabled = false;
    }
    postFormModal.classList.remove('hidden');

    document.getElementById('post-media-upload').value = null;
    document.getElementById('post-media-preview').innerHTML = '';
    document.getElementById('post-media-upload-status').textContent = '';
    document.getElementById('remove-media-wrapper').classList.add('hidden');
    document.getElementById('remove-post-media').checked = false;
}

function handleEdit(postId) {
    const post = allPosts[postId];
    if (!post) return;

    document.getElementById('post-form-title').textContent = 'Edit Post';
    document.getElementById('post-id').value = post.id;

    const today = new Date().toISOString().split('T')[0];
    document.getElementById('post-event-date').setAttribute('min', today);

    document.getElementById('post-title').value = post.title;
    document.getElementById('post-category').value = post.category;
    document.getElementById('post-audience').value = post.audience;
    document.getElementById('post-institution').value = post.institution;
    document.getElementById('post-content').value = post.content;

    if (post.eventDate) {
        document.getElementById('post-event-date').value = post.eventDate;
    } else {
        document.getElementById('post-event-date').value = '';
    }
    toggleEventDateInput();

    const postInstitutionSelect = document.getElementById('post-institution');
    if (currentUserProfile.role === 'Faculty') {
        postInstitutionSelect.disabled = true;
    } else {
        postInstitutionSelect.disabled = false;
    }

    const preview = document.getElementById('post-media-preview');
    const status = document.getElementById('post-media-upload-status');
    const removeWrapper = document.getElementById('remove-media-wrapper');

    preview.innerHTML = '';
    document.getElementById('post-media-upload').value = null;
    document.getElementById('remove-post-media').checked = false;

    if (post.mediaUrl) {
        if (post.mediaType === 'image') {
            preview.innerHTML = `<img src="${post.mediaUrl}" alt="Current media" class="w-full object-cover rounded-lg">`;
        } else if (post.mediaType === 'video') {
            preview.innerHTML = `<video controls src="${post.mediaUrl}" class="w-full rounded-lg"></video>`;
        }
        status.textContent = 'A file is already attached. Uploading a new one will replace it.';
        removeWrapper.classList.remove('hidden');
    } else {
        status.textContent = '';
        removeWrapper.classList.add('hidden');
    }

    postFormModal.classList.remove('hidden');
}



async function handlePin(postId, post) {
    const newPinnedState = !post.pinned;
    try {
        const token = await getAuthToken();
        const response = await fetch(`/api/posts/${postId}/pin`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': token
            },
            body: JSON.stringify({ pinned: newPinnedState })
        });
        if (!response.ok) throw new Error('Failed to update pin status');
    } catch (error) {
        console.error("Error pinning post:", error);
        alert("Failed to pin post: " + error.message);
    }
}

async function handleArchive(postId, post) {
    const newArchivedState = !post.archived;
    try {
        const token = await getAuthToken();
        const response = await fetch(`/api/posts/${postId}/archive`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': token
            },
            body: JSON.stringify({ archived: newArchivedState })
        });
        if (!response.ok) throw new Error('Failed to update archive status');
    } catch (error) {
        console.error("Error archiving post:", error);
        alert("Failed to archive post: " + error.message);
    }
}

async function handleDelete(postId) {
    if (confirm('Are you sure you want to delete this post?')) {
        try {
            const token = await getAuthToken();
            const response = await fetch(`/api/posts/${postId}`, {
                method: 'DELETE',
                headers: { 'Authorization': token }
            });
            if (!response.ok) throw new Error('Failed to delete post');

            // Optimistic UI update
            const card = document.querySelector(`[data-post-id="${postId}"]`);
            if (card) card.remove();
            delete allPosts[postId];
        } catch (error) {
            console.error("Error deleting post:", error);
            alert("Failed to delete post: " + error.message);
        }
    }
}

async function handleLike(postId, post, buttonElement) {
    if (!currentUserProfile) return;

    const postLikes = allPosts[postId].likes || {};
    const hasLiked = postLikes[currentUserProfile.id];

    // IMMEDIATE UI UPDATE (Optimistic)
    const svg = buttonElement.querySelector('svg');
    const countSpan = buttonElement.querySelector('.like-count');
    const currentLikeCount = Object.keys(postLikes).length;

    if (hasLiked) {
        svg.setAttribute('fill', 'none');
        buttonElement.classList.remove('text-pink-500', 'bg-pink-50', 'border-pink-200');
        buttonElement.classList.add('text-slate-500', 'bg-slate-50', 'border-slate-200');
        countSpan.textContent = currentLikeCount - 1;
        if (allPosts[postId].likes && allPosts[postId].likes[currentUserProfile.id]) {
            delete allPosts[postId].likes[currentUserProfile.id];
        }
    } else {
        svg.setAttribute('fill', 'currentColor');
        buttonElement.classList.add('text-pink-500', 'bg-pink-50', 'border-pink-200');
        buttonElement.classList.remove('text-slate-500', 'bg-slate-50', 'border-slate-200');
        countSpan.textContent = currentLikeCount + 1;
        if (!allPosts[postId].likes) allPosts[postId].likes = {};
        allPosts[postId].likes[currentUserProfile.id] = true;
    }

    // FIREBASE UPDATE via Server
    try {
        const token = await getAuthToken();
        await fetch(`/api/posts/${postId}/like`, {
            method: 'POST',
            headers: { 'Authorization': token }
        });
    } catch (error) {
        console.error("Error updating like:", error);
        // Revert optimistic update if needed
    }
}

async function handleAddComment(postId, formElement) {
    if (!currentUserProfile) return;

    const input = formElement.querySelector('.comment-input');
    const text = input.value.trim();
    if (text === '') return;

    // OPTIMISTIC UI UPDATE
    const commentAuthor = currentUserProfile;
    const newCommentHTML = `
                <div class="flex items-start space-x-2 mt-3 bg-slate-50 p-2 rounded-lg">
                    <img src="${commentAuthor.photoUrl || 'https://placehold.co/24x24/e2e8f0/64748b?text=' + commentAuthor.name.charAt(0)}" 
                         class="h-6 w-6 rounded-full mt-1 object-cover border border-white shadow-sm" 
                         onerror="this.src='https://placehold.co/24x24/e2e8f0/64748b?text=${commentAuthor.name.charAt(0)}'">
                    <div class="flex-1">
                        <div class="flex justify-between items-baseline">
                            <span class="text-xs font-bold text-slate-700">${commentAuthor.name}</span>
                            <span class="text-[10px] text-slate-400">Just now</span>
                        </div>
                        <p class="text-xs text-slate-600 mt-0.5">${text}</p>
                    </div>
                </div>
            `;

    const card = formElement.closest('[data-post-id]');
    const commentsList = card.querySelector('.comments-list');
    commentsList.insertAdjacentHTML('beforeend', newCommentHTML);

    const countSpan = card.querySelector('.comment-count');
    const currentCount = parseInt(countSpan.textContent, 10);
    countSpan.textContent = currentCount + 1;

    // FIREBASE UPDATE via Server
    try {
        const token = await getAuthToken();
        const response = await fetch(`/api/posts/${postId}/comment`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': token
            },
            body: JSON.stringify({ text })
        });

        if (!response.ok) throw new Error('Failed to add comment');
    } catch (error) {
        console.error("Error adding comment:", error);
        commentsList.removeChild(commentsList.lastChild);
        countSpan.textContent = currentCount;
        alert("Failed to add comment: " + error.message);
    }

    input.value = '';
}

function openSettingsModal() {
    passwordChangeStatus.textContent = '';
    photoUploadStatus.textContent = '';
    document.getElementById('settings-name').value = currentUserProfile.name;
    document.getElementById('settings-email').value = currentUserProfile.email;
    if (currentUserProfile.photoUrl) {
        settingsPhotoPreview.src = currentUserProfile.photoUrl;
    } else {
        settingsPhotoPreview.src = `https://placehold.co/64x64/e2e8f0/64748b?text=${currentUserProfile.name.charAt(0) || 'P'}`;
    }
    document.getElementById('settings-designation').value = currentUserProfile.designation || '';
    document.getElementById('settings-department').value = currentUserProfile.department || '';
    document.getElementById('settings-bio').value = currentUserProfile.bio || '';
    document.getElementById('settings-password').value = '';
    settingsModal.classList.remove('hidden');
}

async function handleSettingsSave(e) {
    e.preventDefault();
    const newName = document.getElementById('settings-name').value;
    const newPassword = document.getElementById('settings-password').value;
    const newDesignation = document.getElementById('settings-designation').value;
    const newDepartment = document.getElementById('settings-department').value;
    const newBio = document.getElementById('settings-bio').value;

    try {
        const profileUpdates = {
            name: newName,
            designation: newDesignation,
            department: newDepartment,
            bio: newBio
        };
        const token = await getAuthToken();
        const response = await fetch(`/api/users/${currentUserProfile.id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': token
            },
            body: JSON.stringify(profileUpdates)
        });
        if (!response.ok) throw new Error('Failed to update profile');

        if (newName !== auth.currentUser.displayName) {
            await updateProfile(auth.currentUser, { displayName: newName });
        }

        if (newPassword) {
            await updatePassword(auth.currentUser, newPassword);
            passwordChangeStatus.textContent = 'Password updated successfully!';
            passwordChangeStatus.classList.add('text-green-600');
            passwordChangeStatus.classList.remove('text-red-600');
        }

        currentUserProfile = { ...currentUserProfile, ...profileUpdates };
        document.getElementById('user-name').textContent = newName;
        updateAvatar();

        if (!newPassword) {
            settingsModal.classList.add('hidden');
        } else {
            document.getElementById('settings-password').value = '';
        }

    } catch (error) {
        console.error("Error updating settings:", error);
        passwordChangeStatus.textContent = 'Error: ' + error.message;
        passwordChangeStatus.classList.add('text-red-600');
        passwordChangeStatus.classList.remove('text-green-600');
    }
}

async function handlePhotoSelect(event) {
    const file = event.target.files[0];
    if (!file) return;

    photoUploadStatus.textContent = 'Uploading...';

    const CLOUD_NAME = "dwbpbi6zu";
    const UPLOAD_PRESET = "sagar_connect_preset";

    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', UPLOAD_PRESET);

    try {
        const response = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/auto/upload`, {
            method: 'POST',
            body: formData
        });

        const data = await response.json();
        if (!data.secure_url) {
            throw new Error(data.error.message || 'Cloudinary upload failed');
        }

        const downloadURL = data.secure_url;

        await updateProfile(auth.currentUser, { photoURL: downloadURL });

        // Update via server
        const token = await getAuthToken();
        await fetch(`/api/users/${currentUserProfile.id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': token
            },
            body: JSON.stringify({ photoUrl: downloadURL })
        });

        currentUserProfile.photoUrl = downloadURL;
        settingsPhotoPreview.src = downloadURL;
        updateAvatar();
        photoUploadStatus.textContent = 'Done!';

    } catch (error) {
        console.error("Photo upload error:", error);
        photoUploadStatus.textContent = 'Upload failed.';
    }
}

function openImageViewerFromSettings() {
    const imageUrl = settingsPhotoPreview.src;
    if (imageUrl && !imageUrl.includes('placehold.co')) {
        fullScreenImage.src = imageUrl;
        imageViewerModal.classList.remove('hidden');
    }
}

function updateNotifications() {
    notificationsPanel.innerHTML = '';
    const seenNotifications = JSON.parse(localStorage.getItem(`seenNotifications_${currentUserProfile.id}`) || '[]');
    userNotifications = objectToArray(allPosts)
        .filter(post => isPostVisibleToUser(post, currentUserProfile) && !seenNotifications.includes(post.id) && !post.archived)
        .sort((a, b) => new Date(b.date) - new Date(a.date));

    const unreadCount = userNotifications.length;
    if (unreadCount > 0) {
        notificationBadge.textContent = unreadCount > 9 ? '9+' : unreadCount;
        notificationBadge.classList.remove('hidden');
        userNotifications.slice(0, 5).forEach(post => {
            notificationsPanel.insertAdjacentHTML('beforeend', `
                        <div class="p-3 border-b border-slate-200 hover:bg-slate-100 cursor-pointer text-slate-700" data-post-id-notif="${post.id}">
                            <p class="font-semibold text-sm text-slate-800 truncate">${post.title}</p>
                            <p class="text-xs text-slate-500">${post.institution}</p>
                        </div>`);
        });
        notificationsPanel.insertAdjacentHTML('beforeend', `<div class="p-2 text-center bg-slate-50"><a href="#" id="clear-notifications" class="text-sm text-indigo-600 hover:underline">Mark all as read</a></div>`);
    } else {
        notificationBadge.classList.add('hidden');
        notificationsPanel.innerHTML = '<p class="p-4 text-sm text-slate-500 text-center">No new notifications</p>';
    }
    document.getElementById('clear-notifications')?.addEventListener('click', e => {
        e.preventDefault(); e.stopPropagation(); markAllNotificationsAsRead();
    });
    notificationsPanel.querySelectorAll('[data-post-id-notif]').forEach(item => {
        item.addEventListener('click', e => {
            e.stopPropagation();
            openPostModal(e.currentTarget.dataset.postIdNotif);
            notificationsPanel.classList.add('hidden');
        });
    });
}

function markAllNotificationsAsRead() {
    const seen = JSON.parse(localStorage.getItem(`seenNotifications_${currentUserProfile.id}`) || '[]');
    userNotifications.forEach(n => !seen.includes(n.id) && seen.push(n.id));
    localStorage.setItem(`seenNotifications_${currentUserProfile.id}`, JSON.stringify(seen));
    userNotifications = [];
    updateNotifications();
    renderRecommendations(currentUserProfile);
    renderUpcomingEvents();
}

// --- User Management Functions ---
const userManagementTabs = document.getElementById('user-management-tabs');
const usersTableBody = document.getElementById('users-table-body');
let currentUserManagementTab = 'Faculty';

function renderUserManagement() {
    const tabs = ['Faculty', 'Students', 'Admins'];
    userManagementTabs.innerHTML = tabs.map(tab => `
                <button data-tab="${tab}" class="${currentUserManagementTab === tab ? 'border-indigo-500 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm">${tab}</button>
            `).join('');

    userManagementTabs.querySelectorAll('button').forEach(button => {
        button.addEventListener('click', (e) => {
            currentUserManagementTab = e.target.dataset.tab;
            userSearchInput.value = '';
            renderUserManagement();
        });
    });

    renderUsersTable();
}

async function handleFacultyCreation(e) {
    e.preventDefault();
    const email = document.getElementById('new-faculty-email').value.trim();
    const name = document.getElementById('new-faculty-name').value.trim();
    const institution = document.getElementById('new-faculty-institution').value;
    const tempPassword = generatePassword();

    facultyCreationStatus.classList.add('hidden');

    if (!email || !name || !institution) {
        facultyCreationStatus.textContent = 'Please fill all fields.';
        facultyCreationStatus.classList.remove('hidden');
        facultyCreationStatus.classList.remove('text-green-600');
        facultyCreationStatus.classList.add('text-red-500');
        return;
    }

    try {
        const token = await getAuthToken();
        const response = await fetch('/api/admin/create-faculty', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': token
            },
            body: JSON.stringify({ email, password: tempPassword, name, institution })
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create faculty');
        }

        facultyCreationStatus.innerHTML = `Faculty **${name}** created with password: **${tempPassword}**. They should change this on first login.`;
        facultyCreationStatus.classList.remove('hidden');
        facultyCreationStatus.classList.remove('text-red-500');
        facultyCreationStatus.classList.add('text-green-600');
        addFacultyForm.reset();

        // Optimistic Update (Temporary until real-time listener fires)
        const newUserId = (await response.clone().json()).userId || 'temp-' + Date.now();
        allUsers[newUserId] = {
            id: newUserId,
            email,
            name,
            role: 'Faculty',
            institution,
            photoUrl: ''
        };
        renderUsersTable();

    } catch (error) {
        console.error("Faculty Creation Error:", error.message);
        facultyCreationStatus.textContent = 'Error creating faculty: ' + error.message;
        facultyCreationStatus.classList.remove('hidden');
        facultyCreationStatus.classList.remove('text-green-600');
        facultyCreationStatus.classList.add('text-red-500');
    }
}

function renderUsersTable() {
    let usersToDisplay = objectToArray(allUsers);

    if (currentUserManagementTab === 'Students') {
        usersToDisplay = usersToDisplay.filter(u => u.role === 'Student');
    } else if (currentUserManagementTab === 'Faculty') {
        usersToDisplay = usersToDisplay.filter(u => u.role === 'Faculty');
    } else if (currentUserManagementTab === 'Admins') {
        usersToDisplay = usersToDisplay.filter(u => u.role === 'Administrator');
    }

    const searchTerm = userSearchInput.value.toLowerCase();
    if (searchTerm) {
        usersToDisplay = usersToDisplay.filter(user =>
            user.name.toLowerCase().includes(searchTerm) ||
            user.email.toLowerCase().includes(searchTerm)
        );
    }

    usersTableBody.innerHTML = '';
    if (usersToDisplay.length === 0) {
        usersTableBody.innerHTML = `<tr><td colspan="4" class="text-center text-slate-500 py-8">No users found.</td></tr>`;
        return;
    }

    usersToDisplay.forEach(user => {
        const isSelf = user.id === currentUserProfile.id;
        const deleteButton = !isSelf ? `<button data-action="delete-user" data-userid="${user.id}" class="text-red-600 hover:text-red-800">Delete</button>` : '';

        usersTableBody.innerHTML += `
                    <tr class="hover:bg-slate-50">
                        <td class="px-4 py-4 w-2/5">
                            <div class="flex items-center">
                                <div class="flex-shrink-0 h-10 w-10">
                                    <img class="h-10 w-10 rounded-full object-cover" src="${user.photoUrl || 'https://placehold.co/40x40/e2e8f0/64748b?text=' + user.name.charAt(0)}" alt="" onerror="this.src='https://placehold.co/40x40/e2e8f0/64748b?text=${user.name.charAt(0)}'">
                                </div>
                                <div class="ml-4">
                                    <div class="text-sm font-medium text-slate-900">${user.name}</div>
                                    <div class="text-sm text-slate-500">${user.email}</div>
                                </div>
                            </div>
                        </td>
                        <td class="px-4 py-4 w-1/5 text-sm text-slate-600">${user.institution}</td>
                        <td class="px-4 py-4 w-1/5">
                            <select data-action="change-role" data-userid="${user.id}" class="w-full text-sm p-1 border-slate-300 rounded-md bg-slate-50" ${isSelf ? 'disabled' : ''}>
                                <option value="Student" ${user.role === 'Student' ? 'selected' : ''}>Student</option>
                                <option value="Faculty" ${user.role === 'Faculty' ? 'selected' : ''}>Faculty</option>
                                <option value="Administrator" ${user.role === 'Administrator' ? 'selected' : ''}>Administrator</option>
                            </select>
                        </td>
                        <td class="px-4 py-4 w-1/5 whitespace-nowrap text-sm font-medium text-left space-x-4">
                            <button data-action="view-user" data-userid="${user.id}" class="text-indigo-600 hover:text-indigo-900">View</button>
                            ${deleteButton}
                        </td>
                    </tr>
                `;
    });
}

async function handleUserTableClick(e) {
    const action = e.target.dataset.action;
    const userId = e.target.dataset.userid;
    if (!action || !userId) return;

    const token = await getAuthToken();

    if (action === 'delete-user') {
        if (window.confirm("Are you sure you want to delete this user's profile? This does not delete their login, but will remove them from the app.")) {
            try {
                const response = await fetch(`/api/users/${userId}`, {
                    method: 'DELETE',
                    headers: { 'Authorization': token }
                });
                if (!response.ok) throw new Error('Failed to delete user');
                renderUsersTable(); // Re-render table
            } catch (error) {
                console.error(error);
                alert('Error deleting user');
            }
        }
    } else if (action === 'view-user') {
        openViewUserModal(userId);
    } else if (action === 'change-role') {
        const newRole = e.target.value;
        try {
            const response = await fetch(`/api/users/${userId}/role`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': token
                },
                body: JSON.stringify({ role: newRole })
            });
            if (!response.ok) throw new Error('Failed to update role');
        } catch (error) {
            console.error(error);
            alert('Error updating role');
        }
    }
}

function openViewUserModal(userId) {
    const user = allUsers[userId];
    if (!user) return;

    const content = document.getElementById('view-user-content');
    content.innerHTML = `
                <div class="flex items-center space-x-4 pb-4 border-b border-slate-200">
                    <img src="${user.photoUrl || 'https://placehold.co/80x80/e2e8f0/64748b?text=' + user.name.charAt(0)}" class="h-20 w-20 rounded-full object-cover bg-slate-200" onerror="this.src='https://placehold.co/80x80/e2e8f0/64748b?text=${user.name.charAt(0)}'">
                    <div>
                        <h3 class="text-xl font-bold text-slate-800">${user.name}</h3>
                        <p class="text-slate-500">${user.role} @ ${user.institution}</p>
                        <p class="text-indigo-600">${user.email}</p>
                    </div>
                </div>
                <div class="mt-4 space-y-2">
                    <p><strong>Designation:</strong> ${user.designation || 'Not specified'}</p>
                    <p><strong>Department:</strong> ${user.department || 'Not specified'}</p>
                    <p><strong>About:</strong> ${user.bio || 'Not specified'}</p>
                </div>
            `;
    viewUserModal.classList.remove('hidden');
}

function populateInstitutionDropdowns(selectElement, includeOverall = false) {
    const institutionsArray = allInstitutions ? Object.keys(allInstitutions).sort() : [];
    const placeholder = selectElement.querySelector('option[disabled]');
    selectElement.innerHTML = '';
    if (placeholder) {
        selectElement.appendChild(placeholder);
    }
    if (includeOverall) {
        selectElement.innerHTML += `<option value="Sagar Group">Sagar Group (Overall)</option>`;
    }

    const groups = {
        'SISTec Campuses': [],
        'Sagar Public School Campuses': [],
        'SIPTec': [],
        'Other': []
    };

    institutionsArray.forEach(inst => {
        if (inst.startsWith('SISTec')) groups['SISTec Campuses'].push(inst);
        else if (inst.startsWith('SPS')) groups['Sagar Public School Campuses'].push(inst);
        else if (inst.startsWith('SIPTec')) groups['SIPTec'].push(inst);
        else groups['Other'].push(inst);
    });

    for (const groupName in groups) {
        if (groups[groupName].length > 0) {
            const optgroup = document.createElement('optgroup');
            optgroup.label = groupName;
            groups[groupName].forEach(inst => {
                const option = document.createElement('option');
                option.value = inst;
                option.textContent = inst;
                optgroup.appendChild(option);
            });
            selectElement.appendChild(optgroup);
        }
    }
}

function populateAllInstitutionDropdowns() {
    if (Object.keys(allInstitutions).length === 0) return;
    populateInstitutionDropdowns(document.getElementById('signup-institution'));
    populateInstitutionDropdowns(document.getElementById('post-institution'), true);
    populateInstitutionDropdowns(document.getElementById('new-faculty-institution'));
}

function renderInstituteManagement() {
    const institutionsArray = allInstitutions ? Object.keys(allInstitutions).sort() : [];
    institutesTableBody.innerHTML = '';
    if (institutionsArray.length === 0) {
        institutesTableBody.innerHTML = `<tr><td colspan="2" class="text-center text-slate-500 py-8">No institutes added yet.</td></tr>`;
        return;
    }
    institutionsArray.forEach(inst => {
        institutesTableBody.innerHTML += `
                     <tr class="hover:bg-slate-50">
                          <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900">${inst}</td>
                          <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-right">
                              <button data-action="delete-institute" data-name="${inst}" class="text-red-600 hover:text-red-800">Delete</button>
                          </td>
                     </tr>
                 `;
    });
}

async function handleAddInstitute(e) {
    e.preventDefault();
    const newName = newInstituteNameInput.value.trim();
    if (newName && !allInstitutions[newName]) {
        try {
            const token = await getAuthToken();
            const response = await fetch('/api/institutions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': token
                },
                body: JSON.stringify({ name: newName })
            });
            if (!response.ok) throw new Error('Failed to add institute');

            // Optimistic Update
            allInstitutions[newName] = true;
            renderInstituteManagement();

            newInstituteNameInput.value = '';
        } catch (error) {
            console.error(error);
            alert('Error adding institute');
        }
    } else if (allInstitutions[newName]) {
        alert('This institute already exists.');
    }
}

async function handleInstituteTableClick(e) {
    const action = e.target.dataset.action;
    const name = e.target.dataset.name;
    if (action === 'delete-institute' && name) {
        if (window.confirm(`Are you sure you want to delete "${name}"?`)) {
            try {
                const token = await getAuthToken();
                const response = await fetch(`/api/institutions/${name}`, {
                    method: 'DELETE',
                    headers: { 'Authorization': token }
                });
                if (!response.ok) throw new Error('Failed to delete institute');
            } catch (error) {
                console.error(error);
                alert('Error deleting institute');
            }
        }
    }
}

// --- Main App Initialization ---
loginForm.addEventListener('submit', handleLogin);
signupForm.addEventListener('submit', handleSignup);
logoutButton.addEventListener('click', handleLogout);
showSignupBtn.addEventListener('click', e => { e.preventDefault(); loginView.classList.add('hidden'); signupView.classList.remove('hidden'); });
showLoginBtn.addEventListener('click', e => { e.preventDefault(); signupView.classList.add('hidden'); loginView.classList.remove('hidden'); });
searchInput.addEventListener('input', filterAndRender);
userSearchInput.addEventListener('input', renderUsersTable);
document.getElementById('close-modal-btn').addEventListener('click', () => postModal.classList.add('hidden'));
addPostBtn.addEventListener('click', openAddPostModal);
document.getElementById('close-post-form-btn').addEventListener('click', () => postFormModal.classList.add('hidden'));
document.getElementById('post-form').addEventListener('submit', handleFormSubmit);

document.getElementById('post-media-upload').addEventListener('change', handlePostMediaPreview);
document.getElementById('post-category').addEventListener('change', toggleEventDateInput);

notificationBellContainer.addEventListener('click', (e) => { e.stopPropagation(); notificationsPanel.classList.toggle('hidden'); });
document.addEventListener('click', e => !notificationBellContainer.contains(e.target) && notificationsPanel.classList.add('hidden'));

postsFeed.addEventListener('click', handleFeedClick);
postsFeed.addEventListener('submit', handleCommentSubmit);

userInfo.addEventListener('click', openSettingsModal);
document.getElementById('settings-form').addEventListener('submit', handleSettingsSave);
document.getElementById('close-settings-modal-btn').addEventListener('click', () => settingsModal.classList.add('hidden'));
document.getElementById('cancel-settings-btn').addEventListener('click', () => settingsModal.classList.add('hidden'));
changePhotoBtn.addEventListener('click', () => settingsPhotoUpload.click());
settingsPhotoUpload.addEventListener('change', handlePhotoSelect);
settingsPhotoPreview.addEventListener('click', openImageViewerFromSettings);
closeImageViewerBtn.addEventListener('click', () => imageViewerModal.classList.add('hidden'));
imageViewerModal.addEventListener('click', (e) => {
    if (e.target === imageViewerModal) {
        imageViewerModal.classList.add('hidden');
    }
});

document.getElementById('close-view-user-modal-btn').addEventListener('click', () => viewUserModal.classList.add('hidden'));
usersTableBody.addEventListener('input', handleUserTableClick);
usersTableBody.addEventListener('click', handleUserTableClick);

addFacultyForm.addEventListener('submit', handleFacultyCreation);

addInstituteForm.addEventListener('submit', handleAddInstitute);
institutesTableBody.addEventListener('click', handleInstituteTableClick);

forgotPasswordLink.addEventListener('click', (e) => { e.preventDefault(); forgotPasswordModal.classList.remove('hidden'); loginView.classList.add('hidden'); resetStatus.classList.add('hidden'); });
closeForgotPasswordBtn.addEventListener('click', () => { forgotPasswordModal.classList.add('hidden'); loginView.classList.remove('hidden'); });
forgotPasswordForm.addEventListener('submit', handleForgotPassword);

libraryFilters.querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', (e) => {
        currentViewFilter = e.target.dataset.view;

        libraryFilters.querySelectorAll('button').forEach(b => {
            b.classList.remove('bg-indigo-50', 'text-indigo-700');
            b.classList.add('hover:bg-indigo-100', 'hover:text-indigo-800', 'text-slate-600');
        });
        e.target.classList.add('bg-indigo-50', 'text-indigo-700');
        e.target.classList.remove('hover:bg-indigo-100', 'hover:text-indigo-800', 'text-slate-600');

        const isAdminView = currentViewFilter === 'user-management' || currentViewFilter === 'institute-management';

        mainHeader.classList.toggle('hidden', isAdminView);
        postsContainer.classList.toggle('hidden', isAdminView);
        rightSidebar.classList.toggle('hidden', isAdminView);

        if (isAdminView) {
            mainContentArea.classList.remove('col-span-6');
            mainContentArea.classList.add('col-span-9');
        } else {
            mainContentArea.classList.remove('col-span-9');
            mainContentArea.classList.add('col-span-6');
        }

        if (currentViewFilter === 'user-management') {
            instituteManagementPanel.classList.add('hidden');
            userManagementPanel.classList.remove('hidden');
            renderUserManagement();
        } else if (currentViewFilter === 'institute-management') {
            userManagementPanel.classList.add('hidden');
            instituteManagementPanel.classList.remove('hidden');
            renderInstituteManagement();
        } else {
            userManagementPanel.classList.add('hidden');
            instituteManagementPanel.classList.add('hidden');
            postsContainer.classList.remove('hidden');
            rightSidebar.classList.remove('hidden');
            mainHeader.classList.remove('hidden');
            filterAndRender();
        }
    });
});

// --- IMPROVED AUTH STATE HANDLER ---
onAuthStateChanged(auth, async (user) => {
    console.log("Auth state changed:", user ? "User signed in" : "User signed out");

    if (user) {
        console.log("User ID:", user.uid);

        // Reset login loading state
        loginButton.classList.remove('login-button-loading');
        loginLoading.classList.remove('active');

        // Get user profile from database
        const userProfileRef = ref(db, 'users/' + user.uid);

        try {
            const snapshot = await get(userProfileRef);

            if (snapshot.exists()) {
                const userProfile = snapshot.val();
                console.log("User profile loaded:", userProfile.name);

                // Set current user profile
                currentUserProfile = userProfile;

                // Setup user session
                setupUserSession(userProfile);

                console.log("User session setup complete");
            } else {
                console.error("User profile not found in database!");
                // If profile doesn't exist, create a basic one
                const basicProfile = {
                    id: user.uid,
                    email: user.email,
                    name: user.displayName || "New User",
                    role: 'Student',
                    institution: '',
                    interests: [],
                    photoUrl: user.photoURL || '',
                    designation: '',
                    department: '',
                    bio: ''
                };

                await set(userProfileRef, basicProfile);
                currentUserProfile = basicProfile;
                setupUserSession(basicProfile);
            }
        } catch (error) {
            console.error("Error loading user profile:", error);
            alert("Error loading user profile: " + error.message);
        }

    } else {
        // User is signed out
        console.log("User signed out, cleaning up...");

        // Reset loading state if still showing
        loginButton.classList.remove('login-button-loading');
        loginLoading.classList.remove('active');

        // Clear user data
        currentUserProfile = null;
        allPosts = {};
        allUsers = {};
        userNotifications = [];

        // Reset UI
        mainView.classList.add('hidden');
        authContainer.classList.remove('hidden');
        loginView.classList.remove('hidden');
        signupView.classList.add('hidden');
        forgotPasswordModal.classList.add('hidden');

        // Reset filters
        currentCategoryFilter = 'all';
        currentInstitutionFilter = 'all';
        currentViewFilter = 'active';

        // Clear the posts feed
        postsFeed.innerHTML = '';
        feedLoader.classList.remove('hidden');

        console.log("Cleanup complete");
    }
});

// --- Dark mode: simple toggle with persistence ---
(function () {
    const btn = document.getElementById('dark-mode-toggle');
    const icon = document.getElementById('dark-mode-icon');
    const SUN = '<path stroke-linecap="round" stroke-linejoin="round" d="M12 3v2m0 14v2m9-9h-2M5 12H3m15.36 6.36l-1.42-1.42M7.05 6.64 5.64 5.22M18.36 5.64 17 7M6 17l-1.36 1.36" />';
    const MOON = '<path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />';

    function updateIcon(isDark) {
        if (!icon) return;
        icon.innerHTML = isDark ? SUN : MOON;
    }

    function applyDarkMode(enable) {
        document.body.classList.toggle('dark', enable);
        try { localStorage.setItem('sagar_dark', enable ? '1' : '0'); } catch (e) { }
        updateIcon(enable);
    }

    // Initialize from localStorage or system preference
    const pref = (function () { try { return localStorage.getItem('sagar_dark'); } catch (e) { return null; } })();
    if (pref === '1') applyDarkMode(true);
    else if (pref === '0') applyDarkMode(false);
    else {
        const darkQuery = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
        applyDarkMode(darkQuery);
    }

    if (btn) btn.addEventListener('click', () => applyDarkMode(!document.body.classList.contains('dark')));
})();

// --- Initial Load ---
// --- Initial Load ---
(async () => {
    try {
        await seedDatabase();
    } catch (error) {
        console.warn("Database seeding skipped or failed (likely due to permissions or already seeded):", error);
    }
    attachDataListeners(); // Attach all live listeners
})();

