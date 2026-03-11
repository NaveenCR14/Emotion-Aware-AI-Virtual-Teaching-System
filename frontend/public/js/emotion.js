// Emotion Detection using face-api.js

let emotionDetectionActive = false;
let emotionModelLoaded = false;
let videoStream = null;
let emotionHistory = [];
let engagementCheckInterval = null;

// Emotion emoji mapping
const emotionEmojis = {
    'happy': '😊',
    'sad': '😢',
    'angry': '😠',
    'neutral': '😐',
    'surprised': '😲',
    'fearful': '😨',
    'disgusted': '🤢'
};

// Load face-api.js models
async function loadEmotionModels() {
    if (emotionModelLoaded) return true;
    
    try {
        console.log('Loading face-api.js models...');
        
        // Use face-api.js to load models from CDN
        const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.12/model';
        
        await Promise.all([
            faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
            faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
            faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL)
        ]);
        
        emotionModelLoaded = true;
        console.log('Emotion models loaded successfully!');
        return true;
    } catch (error) {
        console.error('Error loading emotion models:', error);
        return false;
    }
}

// Toggle emotion detection
async function toggleEmotionDetection() {
    if (emotionDetectionActive) {
        stopEmotionDetection();
    } else {
        await startEmotionDetection();
    }
}

// Start emotion detection
async function startEmotionDetection() {
    const user = getUser();
    if (!user) {
        showAuthModal('login');
        return;
    }
    
    // Load models first
    const loaded = await loadEmotionModels();
    if (!loaded) {
        alert('Failed to load emotion detection models. Please refresh and try again.');
        return;
    }
    
    try {
        // Request camera access
        const stream = await navigator.mediaDevices.getUserMedia({ 
            video: { 
                width: { ideal: 640 },
                height: { ideal: 480 }
            } 
        });
        
        videoStream = stream;
        
        const video = document.getElementById('webcam');
        video.srcObject = stream;
        video.style.display = 'none';
        
        document.getElementById('emotionStatus').style.display = 'block';
        document.getElementById('emotionToggleText').textContent = 'Stop';
        
        emotionDetectionActive = true;
        emotionHistory = [];
        
        // Start detecting emotions
        detectEmotions(video);
        
        // Start engagement monitoring
        startEngagementMonitoring();
        
    } catch (error) {
        console.error('Error starting emotion detection:', error);
        alert('Could not access webcam. Please grant camera permission.');
    }
}

// Stop emotion detection
function stopEmotionDetection() {
    emotionDetectionActive = false;
    
    if (videoStream) {
        videoStream.getTracks().forEach(track => track.stop());
        videoStream = null;
    }
    
    if (engagementCheckInterval) {
        clearInterval(engagementCheckInterval);
        engagementCheckInterval = null;
    }
    
    document.getElementById('emotionStatus').style.display = 'none';
    document.getElementById('emotionToggleText').textContent = 'Start';
    document.getElementById('currentEmotion').textContent = 'Detecting...';
    document.getElementById('emotionConfidence').textContent = '--';
    document.getElementById('emotionEmoji').textContent = '😊';
}

// Detect emotions from video
async function detectEmotions(video) {
    if (!emotionDetectionActive || video.paused || video.ended) {
        if (emotionDetectionActive) {
            requestAnimationFrame(() => detectEmotions(video));
        }
        return;
    }
    
    try {
        // Detect faces with expressions
        const detections = await faceapi.detectAllFaces(video, new faceapi.TinyFaceDetectorOptions())
            .withFaceLandmarks()
            .withFaceExpressions();
        
        if (detections.length > 0) {
            // Get the largest face
            const bestDetection = detections.reduce((prev, current) => {
                return (prev.box.area > current.box.area) ? prev : current;
            });
            
            const expressions = bestDetection.expressions;
            
            // Find dominant emotion
            let dominantEmotion = 'neutral';
            let maxConfidence = 0;
            
            for (const [emotion, confidence] of Object.entries(expressions)) {
                if (confidence > maxConfidence) {
                    maxConfidence = confidence;
                    dominantEmotion = emotion;
                }
            }
            
            // Only consider confidence above 70%
            if (maxConfidence >= 0.7) {
                updateEmotionDisplay(dominantEmotion, maxConfidence);
                emotionHistory.push({
                    emotion: dominantEmotion,
                    confidence: maxConfidence,
                    timestamp: Date.now()
                });
                
                // Keep only last 10 predictions
                if (emotionHistory.length > 10) {
                    emotionHistory.shift();
                }
            } else {
                updateEmotionDisplay('neutral', maxConfidence);
            }
        } else {
            updateEmotionDisplay('neutral', 0);
        }
    } catch (error) {
        console.error('Error detecting emotions:', error);
    }
    
    // Continue detecting
    if (emotionDetectionActive) {
        setTimeout(() => detectEmotions(video), 500);
    }
}

// Update emotion display
function updateEmotionDisplay(emotion, confidence) {
    const emoji = emotionEmojis[emotion] || '😐';
    
    document.getElementById('emotionEmoji').textContent = emoji;
    document.getElementById('currentEmotion').textContent = emotion.charAt(0).toUpperCase() + emotion.slice(1);
    document.getElementById('emotionConfidence').textContent = Math.round(confidence * 100) + '%';
    
    // Update indicator class
    const indicator = document.getElementById('emotionEmoji');
    indicator.className = 'emotion-emoji emotion-' + emotion;
}

// Start engagement monitoring
function startEngagementMonitoring() {
    // Check engagement every 10 seconds
    engagementCheckInterval = setInterval(checkEngagement, 10000);
}

// Check engagement level
function checkEngagement() {
    if (!emotionDetectionActive || emotionHistory.length < 5) {
        return;
    }
    
    // Get recent emotions (last 5)
    const recentEmotions = emotionHistory.slice(-5);
    
    // Calculate emotion counts
    const emotionCounts = {};
    for (const entry of recentEmotions) {
        emotionCounts[entry.emotion] = (emotionCounts[entry.emotion] || 0) + 1;
    }
    
    // Check for negative emotions (sad or angry) persisting
    const sadCount = emotionCounts['sad'] || 0;
    const angryCount = emotionCounts['angry'] || 0;
    const fearfulCount = emotionCounts['fearful'] || 0;
    const disgustedCount = emotionCounts['disgusted'] || 0;
    
    const negativeCount = sadCount + angryCount + fearfulCount + disgustedCount;
    
    // If negative emotions persist (3 or more in last 5), trigger engagement activity
    if (negativeCount >= 3) {
        // Pause the video
        const iframe = document.getElementById('videoPlayer');
        const videoSrc = iframe.src;
        iframe.src = ''; // Stop video
        
        // Show engagement modal
        showEngagementModal();
        
        // Stop monitoring temporarily
        if (engagementCheckInterval) {
            clearInterval(engagementCheckInterval);
            engagementCheckInterval = null;
        }
    }
}

// Show engagement modal
function showEngagementModal() {
    document.getElementById('engagementModal').classList.add('active');
}

// Close engagement modal
function closeEngagementModal() {
    document.getElementById('engagementModal').classList.remove('active');
}

// Start break activity
function startBreak() {
    closeEngagementModal();
    document.getElementById('breakModal').classList.add('active');
    
    let timeLeft = 120; // 2 minutes
    const timerElement = document.getElementById('breakTimer');
    
    const interval = setInterval(() => {
        timeLeft--;
        const minutes = Math.floor(timeLeft / 60);
        const seconds = timeLeft % 60;
        timerElement.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
        
        if (timeLeft <= 0) {
            clearInterval(interval);
            skipBreak();
        }
    }, 1000);
    
    window.breakInterval = interval;
}

// Skip break
function skipBreak() {
    if (window.breakInterval) {
        clearInterval(window.breakInterval);
    }
    document.getElementById('breakModal').classList.remove('active');
    resumeVideo();
}

// Resume video
function resumeVideo() {
    // Restart engagement monitoring
    if (emotionDetectionActive) {
        startEngagementMonitoring();
    }
    
    // Resume video if there was one playing
    if (window.currentLesson) {
        const iframe = document.getElementById('videoPlayer');
        iframe.src = window.currentLesson.video_url;
    }
}

// Quiz variables
let currentQuizQuestions = [];
let currentQuestionIndex = 0;
let quizScore = 0;
let currentQuizType = 'course';

// Start course quiz
async function startQuiz() {
    closeEngagementModal();
    
    if (!window.currentLesson || !window.currentCourse) {
        alert('Please start a lesson first');
        return;
    }
    
    try {
        const response = await quizAPI.getCourseQuiz(window.currentCourse.id, window.currentLesson.id);
        currentQuizQuestions = response.questions;
        currentQuizType = 'course';
        
        document.getElementById('quizTitle').textContent = 'Course Quiz: ' + response.lesson_title;
        
        currentQuestionIndex = 0;
        quizScore = 0;
        
        showQuizQuestion();
        document.getElementById('quizModal').classList.add('active');
        
    } catch (error) {
        alert('Error loading quiz: ' + error.message);
    }
}

// Start logical quiz
async function startLogicalQuiz() {
    closeEngagementModal();
    
    try {
        const response = await quizAPI.getLogicalQuiz();
        currentQuizQuestions = response.questions;
        currentQuizType = 'logical';
        
        document.getElementById('quizTitle').textContent = 'Brain Teasers';
        
        currentQuestionIndex = 0;
        quizScore = 0;
        
        showQuizQuestion();
        document.getElementById('quizModal').classList.add('active');
        
    } catch (error) {
        alert('Error loading quiz: ' + error.message);
    }
}

// Show quiz question
function showQuizQuestion() {
    if (currentQuestionIndex >= currentQuizQuestions.length) {
        showQuizResult();
        return;
    }
    
    const question = currentQuizQuestions[currentQuestionIndex];
    
    document.getElementById('quizProgress').textContent = 
        `Question ${currentQuestionIndex + 1}/${currentQuizQuestions.length}`;
    
    document.getElementById('quizContent').innerHTML = `
        <div class="quiz-question">
            <h3>${question.question}</h3>
            <div class="quiz-options">
                ${question.options.map((option, index) => `
                    <div class="quiz-option" onclick="selectAnswer(${index})">${option}</div>
                `).join('')}
            </div>
        </div>
        <div class="quiz-nav">
            <button class="btn btn-outline" onclick="skipQuestion()">Skip</button>
            <button class="btn btn-primary" id="submitAnswerBtn" onclick="submitAnswer()" style="display:none">Submit</button>
        </div>
    `;
    
    document.getElementById('quizContent').style.display = 'block';
    document.getElementById('quizResult').style.display = 'none';
    
    window.selectedAnswer = null;
}

// Select answer
function selectAnswer(index) {
    window.selectedAnswer = index;
    
    // Update UI
    const options = document.querySelectorAll('.quiz-option');
    options.forEach((opt, i) => {
        opt.classList.remove('selected');
        if (i === index) {
            opt.classList.add('selected');
        }
    });
    
    document.getElementById('submitAnswerBtn').style.display = 'block';
}

// Submit answer
function submitAnswer() {
    if (window.selectedAnswer === null) {
        alert('Please select an answer');
        return;
    }
    
    const question = currentQuizQuestions[currentQuestionIndex];
    const options = document.querySelectorAll('.quiz-option');
    
    // Show correct/incorrect
    if (window.selectedAnswer === question.correct_answer) {
        options[window.selectedAnswer].classList.add('correct');
        quizScore++;
    } else {
        options[window.selectedAnswer].classList.add('incorrect');
        options[question.correct_answer].classList.add('correct');
    }
    
    // Move to next question after delay
    setTimeout(() => {
        currentQuestionIndex++;
        showQuizQuestion();
    }, 1000);
}

// Skip question
function skipQuestion() {
    currentQuestionIndex++;
    showQuizQuestion();
}

// Show quiz result
async function showQuizResult() {
    document.getElementById('quizContent').style.display = 'none';
    document.getElementById('quizResult').style.display = 'block';
    
    document.getElementById('scoreDisplay').textContent = `${quizScore}/${currentQuizQuestions.length}`;
    
    // Save quiz result
    if (window.currentCourse && window.currentLesson) {
        try {
            await enrollmentAPI.saveQuizResult({
                course_id: window.currentCourse.id,
                lesson_id: window.currentLesson.id,
                score: quizScore,
                total: currentQuizQuestions.length,
                quiz_type: currentQuizType
            });
        } catch (error) {
            console.error('Error saving quiz result:', error);
        }
    }
}

// Close quiz
function closeQuiz() {
    document.getElementById('quizModal').classList.remove('active');
    resumeVideo();
}

// Make functions globally available
window.toggleEmotionDetection = toggleEmotionDetection;
window.startEmotionDetection = startEmotionDetection;
window.stopEmotionDetection = stopEmotionDetection;
window.startBreak = startBreak;
window.skipBreak = skipBreak;
window.startQuiz = startQuiz;
window.startLogicalQuiz = startLogicalQuiz;
window.selectAnswer = selectAnswer;
window.submitAnswer = submitAnswer;
window.skipQuestion = skipQuestion;
window.closeQuiz = closeQuiz;
