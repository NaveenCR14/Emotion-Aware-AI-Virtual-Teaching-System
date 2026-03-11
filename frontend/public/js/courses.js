// Courses handling

let currentCourse = null;
let currentEnrollment = null;

// Load all courses
async function loadCourses() {
    console.log('Loading courses...');
    try {
        const courses = await coursesAPI.getAll();
        console.log('Courses loaded:', courses);
        renderCourses(courses);
    } catch (error) {
        console.error('Error loading courses:', error);
    }
}

// Render courses grid
function renderCourses(courses) {
    const grid = document.getElementById('coursesGrid');
    grid.innerHTML = courses.map(course => `
        <div class="course-card" onclick="viewCourse(${course.id})">
            <div class="course-card-image" style="${course.thumbnail ? `background-image: url(${course.thumbnail})` : ''}">
                ${!course.thumbnail ? '<span style="font-size: 3rem;">📚</span>' : ''}
            </div>
            <div class="course-card-body">
                <h3 class="course-card-title">${course.title}</h3>
                <p class="course-card-instructor">By ${course.instructor}</p>
                <div class="course-card-meta">
                    <span class="course-card-difficulty ${course.difficulty.toLowerCase()}">${course.difficulty}</span>
                    <span>${course.lesson_count || 0} lessons</span>
                </div>
            </div>
        </div>
    `).join('');
}

// View course details
async function viewCourse(courseId) {
    try {
        currentCourse = await coursesAPI.getOne(courseId);
        
        document.getElementById('courseDetailTitle').textContent = currentCourse.title;
        document.getElementById('courseDetailInstructor').textContent = currentCourse.instructor;
        document.getElementById('courseDetailDifficulty').textContent = currentCourse.difficulty;
        document.getElementById('courseDetailLessons').textContent = currentCourse.lessons.length;
        document.getElementById('courseDetailDescription').textContent = currentCourse.description;
        
        if (currentCourse.thumbnail) {
            document.getElementById('courseDetailThumbnail').src = currentCourse.thumbnail;
            document.getElementById('courseDetailThumbnail').style.display = 'block';
        } else {
            document.getElementById('courseDetailThumbnail').style.display = 'none';
        }
        
        // Render lessons list
        renderLessonsList(currentCourse.lessons);
        
        // Check if enrolled
        await checkEnrollment(currentCourse.id);
        
        showPage('courseDetail');
    } catch (error) {
        console.error('Error loading course:', error);
        alert('Error loading course details');
    }
}

// Render lessons list in course detail
function renderLessonsList(lessons) {
    const list = document.getElementById('lessonsList');
    list.innerHTML = lessons.map((lesson, index) => `
        <div class="lesson-item" onclick="startLesson(${lesson.id})">
            <span class="lesson-number">${index + 1}</span>
            <span class="lesson-title">${lesson.title}</span>
        </div>
    `).join('');
}

// Check if user is enrolled
async function checkEnrollment(courseId) {
    const user = getUser();
    if (!user) {
        document.getElementById('enrollBtn').style.display = 'inline-block';
        document.getElementById('continueBtn').style.display = 'none';
        return;
    }

    try {
        const enrollments = await enrollmentAPI.getMyCourses();
        const enrollment = enrollments.find(e => e.course_id === courseId);
        
        if (enrollment) {
            currentEnrollment = enrollment;
            document.getElementById('enrollBtn').style.display = 'none';
            document.getElementById('continueBtn').style.display = 'inline-block';
        } else {
            document.getElementById('enrollBtn').style.display = 'inline-block';
            document.getElementById('continueBtn').style.display = 'none';
        }
    } catch (error) {
        document.getElementById('enrollBtn').style.display = 'inline-block';
        document.getElementById('continueBtn').style.display = 'none';
    }
}

// Enroll in course
async function enrollInCourse() {
    const user = getUser();
    if (!user) {
        showAuthModal('login');
        return;
    }

    try {
        const enrollment = await enrollmentAPI.enroll(currentCourse.id);
        currentEnrollment = enrollment;
        document.getElementById('enrollBtn').style.display = 'none';
        document.getElementById('continueBtn').style.display = 'inline-block';
        alert('Successfully enrolled in ' + currentCourse.title);
    } catch (error) {
        alert(error.message);
    }
}

// Continue learning
async function continueLearning() {
    if (!currentEnrollment) {
        await checkEnrollment(currentCourse.id);
    }
    
    if (currentEnrollment && currentCourse.lessons.length > 0) {
        startLesson(currentCourse.lessons[0].id);
    }
}

// Start a lesson
async function startLesson(lessonId) {
    const user = getUser();
    if (!user) {
        showAuthModal('login');
        return;
    }

    // Check if enrolled
    if (!currentEnrollment) {
        await checkEnrollment(currentCourse.id);
    }
    
    if (!currentEnrollment) {
        alert('Please enroll in the course first');
        return;
    }

    // Find lesson
    const lesson = currentCourse.lessons.find(l => l.id === lessonId);
    if (!lesson) {
        alert('Lesson not found');
        return;
    }

    // Load lesson page
    await loadLessonPage(lesson);
}

// Load lesson page
async function loadLessonPage(lesson) {
    document.getElementById('lessonTitle').textContent = lesson.title;
    document.getElementById('lessonDescription').textContent = lesson.description || 'No description available.';
    document.getElementById('videoPlayer').src = lesson.video_url;
    
    // Store current lesson
    window.currentLesson = lesson;
    
    // Render curriculum
    renderCurriculum();
    
    // Update navigation buttons
    updateLessonNavigation();
    
    showPage('lesson');
}

// Render curriculum sidebar
function renderCurriculum() {
    const curriculum = document.getElementById('curriculum');
    
    curriculum.innerHTML = currentCourse.lessons.map((lesson, index) => {
        const isActive = window.currentLesson && window.currentLesson.id === lesson.id;
        return `
            <div class="curriculum-item ${isActive ? 'active' : ''}" onclick="loadLessonPage(currentCourse.lessons[${index}])">
                <span class="curriculum-icon">${isActive ? '▶' : '○'}</span>
                <span class="curriculum-title">${lesson.title}</span>
            </div>
        `;
    }).join('');
}

// Update lesson navigation buttons
function updateLessonNavigation() {
    if (!window.currentLesson) return;
    
    const currentIndex = currentCourse.lessons.findIndex(l => l.id === window.currentLesson.id);
    
    document.getElementById('prevLessonBtn').style.display = currentIndex > 0 ? 'block' : 'none';
    document.getElementById('nextLessonBtn').style.display = currentIndex < currentCourse.lessons.length - 1 ? 'block' : 'none';
    document.getElementById('completeLessonBtn').style.display = 'block';
}

// Previous lesson
function prevLesson() {
    if (!window.currentLesson) return;
    
    const currentIndex = currentCourse.lessons.findIndex(l => l.id === window.currentLesson.id);
    if (currentIndex > 0) {
        loadLessonPage(currentCourse.lessons[currentIndex - 1]);
    }
}

// Next lesson
function nextLesson() {
    if (!window.currentLesson) return;
    
    const currentIndex = currentCourse.lessons.findIndex(l => l.id === window.currentLesson.id);
    if (currentIndex < currentCourse.lessons.length - 1) {
        loadLessonPage(currentCourse.lessons[currentIndex + 1]);
    }
}

// Mark lesson as complete
async function markComplete() {
    if (!window.currentLesson || !currentEnrollment) {
        alert('Please enroll in the course first');
        return;
    }

    try {
        const result = await enrollmentAPI.markComplete(currentEnrollment.id, window.currentLesson.id);
        
        if (result.all_completed) {
            alert('🎉 Congratulations! You have completed the course! Check your certificates.');
        } else {
            alert('Lesson marked as complete!');
        }
        
        // Update curriculum to show completed
        renderCurriculum();
    } catch (error) {
        alert(error.message);
    }
}

// Toggle mobile menu
function toggleMenu() {
    const navLinks = document.getElementById('navLinks');
    navLinks.style.display = navLinks.style.display === 'flex' ? 'none' : 'flex';
}
