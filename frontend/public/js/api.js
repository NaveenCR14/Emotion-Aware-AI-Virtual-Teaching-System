// API Service for communicating with Flask backend

const API_BASE = '/api';

// Store token in localStorage
function setToken(token) {
    localStorage.setItem('token', token);
}

function getToken() {
    return localStorage.getItem('token');
}

function setUser(user) {
    localStorage.setItem('user', JSON.stringify(user));
}

function getUser() {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.reload();
}

// API request helper
async function apiRequest(endpoint, options = {}) {
    const token = getToken();
    const headers = {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` }),
        ...options.headers
    };

    try {
        const response = await fetch(`${API_BASE}${endpoint}`, {
            ...options,
            headers
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'An error occurred');
        }

        return data;
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
}

// Auth API
export const authAPI = {
    register: (username, email, password) => 
        apiRequest('/auth/register', {
            method: 'POST',
            body: JSON.stringify({ username, email, password })
        }),

    login: (username, password) =>
        apiRequest('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ username, password })
        }),

    adminLogin: (username, password) =>
        apiRequest('/auth/admin-login', {
            method: 'POST',
            body: JSON.stringify({ username, password })
        }),

    me: () => apiRequest('/auth/me')
};

// Courses API
export const coursesAPI = {
    getAll: () => apiRequest('/courses'),
    
    getOne: (id) => apiRequest(`/courses/${id}`),
    
    create: (courseData) => 
        apiRequest('/courses', {
            method: 'POST',
            body: JSON.stringify(courseData)
        }),
    
    update: (id, courseData) =>
        apiRequest(`/courses/${id}`, {
            method: 'PUT',
            body: JSON.stringify(courseData)
        }),
    
    delete: (id) =>
        apiRequest(`/courses/${id}`, {
            method: 'DELETE'
        }),

    addLesson: (courseId, lessonData) =>
        apiRequest(`/courses/${courseId}/lessons`, {
            method: 'POST',
            body: JSON.stringify(lessonData)
        }),

    updateLesson: (lessonId, lessonData) =>
        apiRequest(`/courses/lessons/${lessonId}`, {
            method: 'PUT',
            body: JSON.stringify(lessonData)
        }),

    deleteLesson: (lessonId) =>
        apiRequest(`/courses/lessons/${lessonId}`, {
            method: 'DELETE'
        })
};

// Enrollment API
export const enrollmentAPI = {
    enroll: (courseId) =>
        apiRequest(`/enrollment/enroll/${courseId}`, {
            method: 'POST'
        }),

    getMyCourses: () =>
        apiRequest('/enrollment/my-courses'),

    getProgress: (enrollmentId) =>
        apiRequest(`/enrollment/${enrollmentId}/progress`),

    markComplete: (enrollmentId, lessonId) =>
        apiRequest(`/enrollment/${enrollmentId}/lessons/${lessonId}/complete`, {
            method: 'POST'
        }),

    saveQuizResult: (data) =>
        apiRequest('/enrollment/quiz-results', {
            method: 'POST',
            body: JSON.stringify(data)
        }),

    getQuizResults: (courseId) =>
        apiRequest(`/enrollment/quiz-results/${courseId}`),

    getCertificates: () =>
        apiRequest('/enrollment/certificates'),

    getCertificate: (certificateId) =>
        apiRequest(`/enrollment/certificates/${certificateId}`)
};

// Quiz API
export const quizAPI = {
    getCourseQuiz: (courseId, lessonId) =>
        apiRequest('/quiz/course-quiz', {
            method: 'POST',
            body: JSON.stringify({ course_id: courseId, lesson_id: lessonId })
        }),

    getLogicalQuiz: () =>
        apiRequest('/quiz/logical-quiz')
};

// Make available globally
window.authAPI = authAPI;
window.coursesAPI = coursesAPI;
window.enrollmentAPI = enrollmentAPI;
window.quizAPI = quizAPI;
