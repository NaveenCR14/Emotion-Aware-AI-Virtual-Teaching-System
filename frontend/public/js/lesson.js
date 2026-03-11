// Lesson page handling

let currentLesson = null;

// Load lesson page (this is also called from courses.js)
async function loadLesson(lessonId, enrollmentId) {
    try {
        const progress = await enrollmentAPI.getProgress(enrollmentId);
        
        // Find the lesson
        const lessonData = progress.lessons.find(l => l.lesson.id === lessonId);
        if (!lessonData) {
            alert('Lesson not found');
            return;
        }
        
        window.currentLesson = lessonData.lesson;
        window.currentEnrollment = { id: enrollmentId };
        
        document.getElementById('lessonTitle').textContent = lessonData.lesson.title;
        document.getElementById('lessonDescription').textContent = lessonData.lesson.description || 'No description available.';
        document.getElementById('videoPlayer').src = lessonData.lesson.video_url;
        
        renderCurriculumFromProgress(progress);
        updateLessonNavigation(progress.lessons);
        
        showPage('lesson');
    } catch (error) {
        console.error('Error loading lesson:', error);
        alert('Error loading lesson');
    }
}

// Render curriculum with progress
function renderCurriculumFromProgress(lessons) {
    const curriculum = document.getElementById('curriculum');
    
    curriculum.innerHTML = lessons.map((item, index) => {
        const isActive = window.currentLesson && window.currentLesson.id === item.lesson.id;
        const isCompleted = item.completed;
        
        let icon = '○';
        if (isCompleted) icon = '✓';
        else if (isActive) icon = '▶';
        
        return `
            <div class="curriculum-item ${isActive ? 'active' : ''} ${isCompleted ? 'completed' : ''}" 
                 onclick="loadLesson(${item.lesson.id}, ${window.currentEnrollment.id})">
                <span class="curriculum-icon">${icon}</span>
                <span class="curriculum-title">${item.lesson.title}</span>
            </div>
        `;
    }).join('');
}

// Update navigation with progress
function updateLessonNavigation(lessons) {
    const currentIndex = lessons.findIndex(l => l.lesson.id === window.currentLesson.id);
    
    document.getElementById('prevLessonBtn').style.display = currentIndex > 0 ? 'block' : 'none';
    document.getElementById('nextLessonBtn').style.display = currentIndex < lessons.length - 1 ? 'block' : 'none';
    document.getElementById('completeLessonBtn').style.display = 'block';
}

// Previous lesson
function prevLesson() {
    if (!window.currentLesson || !window.currentEnrollment) return;
    
    loadLesson(window.currentLesson.id, window.currentEnrollment.id);
}

// Next lesson
function nextLesson() {
    if (!window.currentLesson || !window.currentEnrollment) return;
    
    loadLesson(window.currentLesson.id, window.currentEnrollment.id);
}

// Export functions
window.loadLesson = loadLesson;
window.prevLesson = prevLesson;
window.nextLesson = nextLesson;
