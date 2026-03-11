// Admin page handling

// Load admin page
async function loadAdminPage() {
    const user = getUser();
    if (!user) {
        showAuthModal('login');
        return;
    }
    
    if (!user.is_admin) {
        alert('Admin access required');
        showPage('home');
        return;
    }
    
    await loadAdminCourses();
    await loadAdminLessons();
}

// Load admin courses
async function loadAdminCourses() {
    try {
        const courses = await coursesAPI.getAll();
        renderAdminCourses(courses);
    } catch (error) {
        console.error('Error loading courses:', error);
    }
}

// Render admin courses table
function renderAdminCourses(courses) {
    const tbody = document.getElementById('adminCoursesList');
    
    tbody.innerHTML = courses.map(course => `
        <tr>
            <td>${course.id}</td>
            <td>${course.title}</td>
            <td>${course.instructor}</td>
            <td>${course.difficulty}</td>
            <td>${course.lesson_count || 0}</td>
            <td class="actions">
                <button class="btn btn-sm btn-danger" onclick="deleteCourse(${course.id})">Delete</button>
            </td>
        </tr>
    `).join('');
}

// Load admin lessons
async function loadAdminLessons() {
    try {
        const courses = await coursesAPI.getAll();
        
        // Populate course select
        const select = document.getElementById('lessonCourseSelect');
        select.innerHTML = courses.map(course => 
            `<option value="${course.id}">${course.title}</option>`
        ).join('');
        
        // Load all lessons
        let allLessons = [];
        for (const course of courses) {
            const courseData = await coursesAPI.getOne(course.id);
            for (const lesson of courseData.lessons) {
                allLessons.push({
                    ...lesson,
                    course_title: course.title
                });
            }
        }
        
        renderAdminLessons(allLessons);
    } catch (error) {
        console.error('Error loading lessons:', error);
    }
}

// Render admin lessons table
function renderAdminLessons(lessons) {
    const tbody = document.getElementById('adminLessonsList');
    
    tbody.innerHTML = lessons.map(lesson => `
        <tr>
            <td>${lesson.id}</td>
            <td>${lesson.course_title}</td>
            <td>${lesson.title}</td>
            <td>${lesson.order}</td>
            <td class="actions">
                <button class="btn btn-sm btn-danger" onclick="deleteLesson(${lesson.id})">Delete</button>
            </td>
        </tr>
    `).join('');
}

// Show admin tab
function showAdminTab(tab) {
    const coursesTab = document.getElementById('adminCoursesTab');
    const lessonsTab = document.getElementById('adminLessonsTab');
    const tabs = document.querySelectorAll('.admin-tab');
    
    tabs.forEach(t => t.classList.remove('active'));
    
    if (tab === 'courses') {
        coursesTab.style.display = 'block';
        lessonsTab.style.display = 'none';
        tabs[0].classList.add('active');
    } else {
        coursesTab.style.display = 'none';
        lessonsTab.style.display = 'block';
        tabs[1].classList.add('active');
    }
}

// Show create course modal
function showCreateCourse() {
    document.getElementById('createCourseModal').classList.add('active');
}

// Close create course modal
function closeCreateCourseModal() {
    document.getElementById('createCourseModal').classList.remove('active');
}

// Create course
async function createCourse(event) {
    event.preventDefault();
    
    const courseData = {
        title: document.getElementById('courseTitleInput').value,
        instructor: document.getElementById('courseInstructorInput').value,
        description: document.getElementById('courseDescInput').value,
        difficulty: document.getElementById('courseDifficultyInput').value,
        thumbnail: document.getElementById('courseThumbnailInput').value
    };
    
    try {
        await coursesAPI.create(courseData);
        alert('Course created successfully!');
        closeCreateCourseModal();
        loadAdminCourses();
        
        // Reset form
        event.target.reset();
    } catch (error) {
        alert('Error creating course: ' + error.message);
    }
}

// Add lesson
async function addLesson(event) {
    event.preventDefault();
    
    const courseId = document.getElementById('lessonCourseSelect').value;
    const lessonData = {
        title: document.getElementById('lessonTitleInput').value,
        description: document.getElementById('lessonDescInput').value,
        video_url: document.getElementById('lessonVideoInput').value
    };
    
    try {
        await coursesAPI.addLesson(courseId, lessonData);
        alert('Lesson added successfully!');
        loadAdminLessons();
        loadAdminCourses();
        
        // Reset form
        event.target.reset();
    } catch (error) {
        alert('Error adding lesson: ' + error.message);
    }
}

// Delete course
async function deleteCourse(courseId) {
    if (!confirm('Are you sure you want to delete this course?')) {
        return;
    }
    
    try {
        await coursesAPI.delete(courseId);
        alert('Course deleted successfully!');
        loadAdminCourses();
    } catch (error) {
        alert('Error deleting course: ' + error.message);
    }
}

// Delete lesson
async function deleteLesson(lessonId) {
    if (!confirm('Are you sure you want to delete this lesson?')) {
        return;
    }
    
    try {
        await coursesAPI.deleteLesson(lessonId);
        alert('Lesson deleted successfully!');
        loadAdminLessons();
        loadAdminCourses();
    } catch (error) {
        alert('Error deleting lesson: ' + error.message);
    }
}

// Make functions globally available
window.showAdminTab = showAdminTab;
window.showCreateCourse = showCreateCourse;
window.closeCreateCourseModal = closeCreateCourseModal;
window.createCourse = createCourse;
window.addLesson = addLesson;
window.deleteCourse = deleteCourse;
window.deleteLesson = deleteLesson;
