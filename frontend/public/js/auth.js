// Auth handling

let isLoginMode = true;
let isAdminMode = false;

// Show auth modal
function showAuthModal(mode = 'login') {
    document.getElementById('authModal').classList.add('active');
    isLoginMode = (mode === 'login');
    isAdminMode = false;
    updateAuthModal();
}

// Show admin login
function showAdminLogin() {
    document.getElementById('authModal').classList.add('active');
    isLoginMode = true;
    isAdminMode = true;
    updateAuthModal();
}

// Update auth modal based on mode
function updateAuthModal() {
    const title = document.getElementById('authTitle');
    const authBtn = document.getElementById('authBtn');
    const switchText = document.getElementById('authSwitchText');
    const switchLink = document.getElementById('authSwitchLink');
    const usernameGroup = document.getElementById('usernameGroup');
    const emailGroup = document.getElementById('emailGroup');

    if (isAdminMode) {
        title.textContent = 'Admin Login';
        authBtn.textContent = 'Login as Admin';
        switchText.textContent = '';
        switchLink.textContent = 'Student Login';
        usernameGroup.style.display = 'block';
        emailGroup.style.display = 'none';
    } else if (isLoginMode) {
        title.textContent = 'Login';
        authBtn.textContent = 'Login';
        switchText.textContent = "Don't have an account?";
        switchLink.textContent = 'Sign Up';
        usernameGroup.style.display = 'block';
        emailGroup.style.display = 'none';
    } else {
        title.textContent = 'Sign Up';
        authBtn.textContent = 'Sign Up';
        switchText.textContent = 'Already have an account?';
        switchLink.textContent = 'Login';
        usernameGroup.style.display = 'block';
        emailGroup.style.display = 'block';
    }
}

// Toggle between login and signup
function toggleAuthMode() {
    isLoginMode = !isLoginMode;
    isAdminMode = false;
    updateAuthModal();
}

// Close auth modal
function closeAuthModal() {
    document.getElementById('authModal').classList.remove('active');
}

// Handle auth form submission
async function handleAuth(event) {
    event.preventDefault();
    
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const email = document.getElementById('email').value;

    try {
        let response;
        
        if (isAdminMode) {
            response = await authAPI.adminLogin(username, password);
        } else if (isLoginMode) {
            response = await authAPI.login(username, password);
        } else {
            response = await authAPI.register(username, email, password);
        }

        // Store token and user
        setToken(response.access_token);
        setUser(response.user);

        // Update UI
        updateNavAfterLogin(response.user);
        closeAuthModal();
        
        // Show success message
        alert(isAdminMode ? 'Admin logged in successfully!' : 
              isLoginMode ? 'Logged in successfully!' : 'Account created successfully!');
        
    } catch (error) {
        alert(error.message);
    }
}

// Update navigation after login
function updateNavAfterLogin(user) {
    document.getElementById('navAuth').style.display = 'none';
    document.getElementById('navUser').style.display = 'flex';
    document.getElementById('userName').textContent = user.username;
    document.getElementById('navDashboard').style.display = 'block';
    document.getElementById('navCertificates').style.display = 'block';
    
    if (user.is_admin) {
        document.getElementById('navAdmin').style.display = 'block';
    }
}

// Check login status on page load
function checkLoginStatus() {
    const token = getToken();
    const user = getUser();
    
    if (token && user) {
        updateNavAfterLogin(user);
    }
}

// Logout
window.logout = function() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    document.getElementById('navAuth').style.display = 'flex';
    document.getElementById('navUser').style.display = 'none';
    document.getElementById('navDashboard').style.display = 'none';
    document.getElementById('navCertificates').style.display = 'none';
    document.getElementById('navAdmin').style.display = 'none';
    showPage('home');
};

// Initialize
document.addEventListener('DOMContentLoaded', checkLoginStatus);
