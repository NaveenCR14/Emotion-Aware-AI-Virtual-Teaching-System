// Main App

// Page navigation
function showPage(pageId) {
    // Hide all pages
    const pages = document.querySelectorAll('.page');
    pages.forEach(page => page.style.display = 'none');
    
    // Show requested page
    const targetPage = document.getElementById(pageId + 'Page');
    if (targetPage) {
        targetPage.style.display = 'block';
    }
    
    // Load page data
    switch(pageId) {
        case 'home':
            break;
        case 'courses':
            loadCourses();
            break;
        case 'courseDetail':
            break;
        case 'lesson':
            break;
        case 'dashboard':
            loadDashboard();
            break;
        case 'certificates':
            loadCertificates();
            break;
        case 'admin':
            loadAdminPage();
            break;
    }
    
    // Scroll to top
    window.scrollTo(0, 0);
}

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    // Check if API is running
    checkAPIHealth();
    
    // Show home page
    showPage('home');
});

// Check API health
async function checkAPIHealth() {
    try {
        const response = await fetch('/api/health');
        const data = await response.json();
        console.log('API Status:', data.message);
    } catch (error) {
        console.error('API not available. Make sure Flask is running.');
    }
}

// Make showPage globally available
window.showPage = showPage;

// For backward compatibility
window.viewCourse = async function(courseId) {
    await viewCourse(courseId);
};

window.enrollInCourse = enrollInCourse;
window.continueLearning = continueLearning;
window.startLesson = startLesson;
window.prevLesson = prevLesson;
window.nextLesson = nextLesson;
window.markComplete = markComplete;
window.toggleMenu = toggleMenu;

// Add responsive menu handling
window.addEventListener('resize', function() {
    const navLinks = document.getElementById('navLinks');
    if (window.innerWidth > 768) {
        navLinks.style.display = 'flex';
    } else {
        navLinks.style.display = 'none';
    }
});
