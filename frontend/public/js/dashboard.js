// Dashboard handling

// Load dashboard
async function loadDashboard() {
    const user = getUser();
    if (!user) {
        showAuthModal('login');
        return;
    }

    try {
        const enrollments = await enrollmentAPI.getMyCourses();
        
        // Update stats
        document.getElementById('statCourses').textContent = enrollments.length;
        document.getElementById('statCompleted').textContent = enrollments.filter(e => e.completed).length;
        
        // Get quiz results count
        let quizCount = 0;
        for (const enrollment of enrollments) {
            try {
                const results = await enrollmentAPI.getQuizResults(enrollment.course_id);
                quizCount += results.length;
            } catch (e) {}
        }
        document.getElementById('statQuizzes').textContent = quizCount;
        
        // Render enrolled courses
        renderEnrolledCourses(enrollments);
        
    } catch (error) {
        console.error('Error loading dashboard:', error);
    }
}

// Render enrolled courses
async function renderEnrolledCourses(enrollments) {
    const container = document.getElementById('enrolledCourses');
    
    if (enrollments.length === 0) {
        container.innerHTML = `
            <div class="no-courses">
                <p>You haven't enrolled in any courses yet.</p>
                <button class="btn btn-primary" onclick="showPage('courses')">Browse Courses</button>
            </div>
        `;
        return;
    }

    container.innerHTML = '';
    
    for (const enrollment of enrollments) {
        try {
            const course = await coursesAPI.getOne(enrollment.course_id);
            
            const card = document.createElement('div');
            card.className = 'enrolled-course-card';
            card.innerHTML = `
                <div class="enrolled-course-thumbnail">
                    ${course.thumbnail ? `<img src="${course.thumbnail}" alt="${course.title}">` : '📚'}
                </div>
                <div class="enrolled-course-info">
                    <h3 class="enrolled-course-title">${course.title}</h3>
                    <p class="course-card-instructor">By ${course.instructor}</p>
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${enrollment.progress}%"></div>
                    </div>
                    <p>${Math.round(enrollment.progress)}% complete</p>
                    <div class="course-actions">
                        <button class="btn btn-primary btn-sm" onclick="continueToLesson(${enrollment.course_id}, ${enrollment.id})">Continue</button>
                        ${enrollment.completed ? '<span class="badge">✓ Completed</span>' : ''}
                    </div>
                </div>
            `;
            container.appendChild(card);
        } catch (error) {
            console.error('Error loading course:', error);
        }
    }
}

// Continue to lesson
async function continueToLesson(courseId, enrollmentId) {
    try {
        const course = await coursesAPI.getOne(courseId);
        const progress = await enrollmentAPI.getProgress(enrollmentId);
        
        // Find first incomplete lesson or first lesson
        const incompleteLesson = progress.lessons.find(l => !l.completed);
        const lessonToLoad = incompleteLesson ? incompleteLesson.lesson : progress.lessons[0].lesson;
        
        window.currentCourse = course;
        window.currentEnrollment = { id: enrollmentId };
        
        // Load lesson page
        await loadLessonPage(lessonToLoad);
    } catch (error) {
        console.error('Error:', error);
        alert('Error loading lesson');
    }
}

// Load lesson page from dashboard
async function loadLessonPage(lesson) {
    document.getElementById('lessonTitle').textContent = lesson.title;
    document.getElementById('lessonDescription').textContent = lesson.description || 'No description available.';
    document.getElementById('videoPlayer').src = lesson.video_url;
    
    window.currentLesson = lesson;
    
    renderCurriculum();
    updateLessonNavigation();
    
    showPage('lesson');
}

// Load certificates
async function loadCertificates() {
    const user = getUser();
    if (!user) {
        showAuthModal('login');
        return;
    }

    try {
        const certificates = await enrollmentAPI.getCertificates();
        renderCertificates(certificates);
    } catch (error) {
        console.error('Error loading certificates:', error);
    }
}

// Render certificates
function renderCertificates(certificates) {
    const grid = document.getElementById('certificatesGrid');
    
    if (certificates.length === 0) {
        grid.innerHTML = `
            <div class="no-certificates" style="grid-column: 1 / -1;">
                <p>You haven't earned any certificates yet.</p>
                <button class="btn btn-primary" onclick="showPage('courses')">Start Learning</button>
            </div>
        `;
        return;
    }
    
    grid.innerHTML = certificates.map(cert => `
        <div class="certificate-card">
            <div class="certificate-preview">
                <div class="certificate-icon">🏆</div>
                <h3>Certificate of Completion</h3>
            </div>
            <div class="certificate-details">
                <p class="certificate-course">${cert.course_name}</p>
                <p class="certificate-date">Completed on ${new Date(cert.issued_at).toLocaleDateString()}</p>
                <p class="certificate-id">Certificate ID: ${cert.certificate_id}</p>
                <button class="btn btn-primary" onclick="downloadCertificate('${cert.certificate_id}')">Download PDF</button>
            </div>
        </div>
    `).join('');
}

// Download certificate as PDF
async function downloadCertificate(certificateId) {
    try {
        const cert = await enrollmentAPI.getCertificate(certificateId);
        
        // Create a printable certificate
        const printWindow = window.open('', '_blank');
        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>Certificate - ${cert.course_name}</title>
                <style>
                    body {
                        font-family: 'Georgia', serif;
                        text-align: center;
                        padding: 50px;
                        background: linear-gradient(135deg, #FFD700 0%, #FFA500 100%);
                        min-height: 100vh;
                    }
                    .certificate {
                        background: white;
                        padding: 60px;
                        border: 10px solid #FFD700;
                        max-width: 800px;
                        margin: 0 auto;
                    }
                    h1 {
                        font-size: 48px;
                        color: #FFD700;
                        margin-bottom: 20px;
                    }
                    h2 {
                        font-size: 32px;
                        margin-bottom: 30px;
                    }
                    .student-name {
                        font-size: 36px;
                        font-weight: bold;
                        color: #333;
                        margin: 30px 0;
                        border-bottom: 2px solid #333;
                        display: inline-block;
                        padding-bottom: 10px;
                    }
                    .course-name {
                        font-size: 24px;
                        color: #666;
                        margin: 20px 0;
                    }
                    .date {
                        font-size: 18px;
                        color: #999;
                        margin-top: 30px;
                    }
                    .cert-id {
                        font-size: 14px;
                        color: #999;
                        margin-top: 20px;
                    }
                    .seal {
                        font-size: 80px;
                        margin-top: 30px;
                    }
                    @media print {
                        body { background: white; }
                        .certificate { border: 5px solid #FFD700; }
                    }
                </style>
            </head>
            <body>
                <div class="certificate">
                    <h1>Certificate of Completion</h1>
                    <p>This is to certify that</p>
                    <h2 class="student-name">${cert.student_name}</h2>
                    <p>has successfully completed the course</p>
                    <h2 class="course-name">${cert.course_name}</h2>
                    <p>taught by ${cert.instructor}</p>
                    <div class="seal">🏆</div>
                    <p class="date">Issued on ${new Date(cert.issued_at).toLocaleDateString()}</p>
                    <p class="cert-id">Certificate ID: ${certificateId}</p>
                    <p style="margin-top: 30px; font-size: 18px;">EmoLearn - Emotion Aware AI Virtual Teaching System</p>
                </div>
                <script>
                    window.onload = function() {
                        window.print();
                    };
                </script>
            </body>
            </html>
        `);
        printWindow.document.close();
    } catch (error) {
        alert('Error generating certificate: ' + error.message);
    }
}
