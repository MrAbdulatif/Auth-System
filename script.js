// ============ Helper Functions ============
class AuthSystem {
    constructor() {
        this.users = this.loadUsers();
        this.currentUser = this.getCurrentUser();
    }

    // LocalStorage dan foydalanuvchilarni yuklash
    loadUsers() {
        const users = localStorage.getItem('users');
        return users ? JSON.parse(users) : [];
    }

    // Foydalanuvchilarni saqlash
    saveUsers() {
        localStorage.setItem('users', JSON.stringify(this.users));
    }

    // Hozirgi foydalanuvchini olish
    getCurrentUser() {
        const user = localStorage.getItem('currentUser');
        return user ? JSON.parse(user) : null;
    }

    // Hozirgi foydalanuvchini saqlash
    setCurrentUser(user) {
        if (user) {
            localStorage.setItem('currentUser', JSON.stringify(user));
            this.currentUser = user;
        } else {
            localStorage.removeItem('currentUser');
            this.currentUser = null;
        }
    }

    // Parolni heshlash (oddiy heshlash - production uchun bcrypt ishlatish kerak)
    hashPassword(password) {
        // Oddiy hash funksiyasi (real loyihada bcrypt ishlatiladi)
        let hash = 0;
        for (let i = 0; i < password.length; i++) {
            const char = password.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash;
        }
        return hash.toString();
    }

    // Validatsiyalar
    validateEmail(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    }

    validateUsername(username) {
        const re = /^[a-zA-Z0-9_]{3,20}$/;
        return re.test(username);
    }

    validatePassword(password) {
        return password.length >= 6;
    }

    // Foydalanuvchi ro'yxatdan o'tkazish
    register(userData) {
        const { fullname, email, username, password } = userData;

        // Validatsiya
        if (!fullname || fullname.trim().length < 3) {
            return { success: false, message: "To'liq ism kamida 3 harf bo'lishi kerak" };
        }

        if (!this.validateEmail(email)) {
            return { success: false, message: "Noto'g'ri email format" };
        }

        if (!this.validateUsername(username)) {
            return { success: false, message: "Username 3-20 belgi, faqat harflar, raqamlar va _ ishlatilishi mumkin" };
        }

        if (!this.validatePassword(password)) {
            return { success: false, message: "Parol kamida 6 belgi bo'lishi kerak" };
        }

        // Email yoki username bandligini tekshirish
        const existingUser = this.users.find(u => u.email === email || u.username === username);
        if (existingUser) {
            return { success: false, message: "Bu email yoki username allaqachon ro'yxatdan o'tgan" };
        }

        // Yangi foydalanuvchi yaratish
        const newUser = {
            id: Date.now(),
            fullname: fullname.trim(),
            email: email.toLowerCase(),
            username: username.toLowerCase(),
            password: this.hashPassword(password),
            createdAt: new Date().toISOString(),
            lastLogin: null
        };

        this.users.push(newUser);
        this.saveUsers();

        return { success: true, message: "Muvaffaqiyatli ro'yxatdan o'tdingiz!" };
    }

    // Kirish
    login(identifier, password) {
        const hashedPassword = this.hashPassword(password);
        const user = this.users.find(u => 
            (u.email === identifier.toLowerCase() || u.username === identifier.toLowerCase()) && 
            u.password === hashedPassword
        );

        if (!user) {
            return { success: false, message: "Noto'g'ri ma'lumotlar" };
        }

        // Update last login
        user.lastLogin = new Date().toISOString();
        this.saveUsers();

        // Remove password from user object before storing
        const { password: _, ...userWithoutPassword } = user;
        this.setCurrentUser(userWithoutPassword);

        return { success: true, message: "Xush kelibsiz!", user: userWithoutPassword };
    }

    // Chiqish
    logout() {
        this.setCurrentUser(null);
        return { success: true, message: "Muvaffaqiyatli chiqdingiz" };
    }

    // Hisobni o'chirish
    deleteAccount() {
        if (!this.currentUser) return { success: false, message: "Foydalanuvchi topilmadi" };
        
        this.users = this.users.filter(u => u.id !== this.currentUser.id);
        this.saveUsers();
        this.logout();
        
        return { success: true, message: "Hisob muvaffaqiyatli o'chirildi" };
    }
}

// AuthSystem obyektini yaratish
const auth = new AuthSystem();

// ============ Register Page Logic ============
if (document.getElementById('registerForm')) {
    const form = document.getElementById('registerForm');
    const passwordInput = document.getElementById('password');
    const confirmInput = document.getElementById('confirmPassword');
    const strengthIndicator = document.getElementById('passwordStrength');

    // Parol kuchliligini tekshirish
    function checkPasswordStrength(password) {
        let strength = 0;
        if (password.length >= 6) strength++;
        if (password.length >= 8) strength++;
        if (/[a-z]/.test(password) && /[A-Z]/.test(password)) strength++;
        if (/[0-9]/.test(password)) strength++;
        if (/[^a-zA-Z0-9]/.test(password)) strength++;

        if (strength <= 2) return 'weak';
        if (strength <= 4) return 'medium';
        return 'strong';
    }

    passwordInput.addEventListener('input', (e) => {
        const strength = checkPasswordStrength(e.target.value);
        strengthIndicator.className = 'password-strength ' + strength;
    });

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const fullname = document.getElementById('fullname').value;
        const email = document.getElementById('email').value;
        const username = document.getElementById('username').value;
        const password = passwordInput.value;
        const confirmPassword = confirmInput.value;
        const terms = document.getElementById('terms').checked;

        // Clear previous errors
        document.querySelectorAll('.error-message').forEach(el => el.textContent = '');

        let hasError = false;

        if (password !== confirmPassword) {
            document.getElementById('confirmError').textContent = "Parollar mos kelmadi";
            hasError = true;
        }

        if (!terms) {
            document.getElementById('termsError').textContent = "Foydalanish shartlarini qabul qiling";
            hasError = true;
        }

        if (hasError) return;

        const result = auth.register({ fullname, email, username, password });
        
        if (result.success) {
            showAlert(result.message, 'success');
            setTimeout(() => {
                window.location.href = 'login.html';
            }, 2000);
        } else {
            showAlert(result.message, 'error');
        }
    });
}

// ============ Login Page Logic ============
if (document.getElementById('loginForm')) {
    const form = document.getElementById('loginForm');
    const rememberCheckbox = document.getElementById('rememberMe');

    // Check for remembered user
    const rememberedUser = localStorage.getItem('rememberedUser');
    if (rememberedUser) {
        const { username } = JSON.parse(rememberedUser);
        document.getElementById('loginUsername').value = username;
        rememberCheckbox.checked = true;
    }

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const identifier = document.getElementById('loginUsername').value;
        const password = document.getElementById('loginPassword').value;
        const remember = rememberCheckbox.checked;

        const result = auth.login(identifier, password);
        
        if (result.success) {
            if (remember) {
                localStorage.setItem('rememberedUser', JSON.stringify({ username: identifier }));
            } else {
                localStorage.removeItem('rememberedUser');
            }
            
            showAlert(result.message, 'success');
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 1500);
        } else {
            showAlert(result.message, 'error');
        }
    });
}

// ============ Dashboard Page Logic ============
if (document.querySelector('.dashboard-container')) {
    // Check if user is logged in
    if (!auth.currentUser) {
        window.location.href = 'login.html';
    }

    // Display user info
    document.getElementById('userName').textContent = auth.currentUser.fullname;
    document.getElementById('userEmail').textContent = auth.currentUser.email;
    document.getElementById('userUsername').textContent = `@${auth.currentUser.username}`;
    
    const joinDate = new Date(auth.currentUser.createdAt);
    document.getElementById('joinDate').textContent = joinDate.toLocaleDateString('uz-UZ');

    const userInfoDiv = document.getElementById('userInfo');
    userInfoDiv.innerHTML = `
        <div class="info-item">
            <strong>To'liq ism:</strong>
            <span>${auth.currentUser.fullname}</span>
        </div>
        <div class="info-item">
            <strong>Email:</strong>
            <span>${auth.currentUser.email}</span>
        </div>
        <div class="info-item">
            <strong>Username:</strong>
            <span>${auth.currentUser.username}</span>
        </div>
        <div class="info-item">
            <strong>A'zo bo'lgan:</strong>
            <span>${joinDate.toLocaleString('uz-UZ')}</span>
        </div>
        <div class="info-item">
            <strong>Oxirgi kirish:</strong>
            <span>${auth.currentUser.lastLogin ? new Date(auth.currentUser.lastLogin).toLocaleString('uz-UZ') : 'Birinchi kirish'}</span>
        </div>
    `;

    // Logout button
    document.getElementById('logoutBtn').addEventListener('click', () => {
        auth.logout();
        window.location.href = 'index.html';
    });

    // Delete account button
    document.getElementById('deleteAccountBtn').addEventListener('click', () => {
        if (confirm("Hisobingizni o'chirmoqchimisiz? Bu amal qaytarilmas!")) {
            const result = auth.deleteAccount();
            if (result.success) {
                showAlert(result.message, 'success');
                setTimeout(() => {
                    window.location.href = 'index.html';
                }, 2000);
            }
        }
    });

    // Change password button (demo)
    document.getElementById('changePasswordBtn').addEventListener('click', () => {
        const newPassword = prompt("Yangi parolni kiriting (kamida 6 belgi):");
        if (newPassword && newPassword.length >= 6) {
            alert("Parol muvaffaqiyatli o'zgartirildi! (Demo funksiya)");
        } else if (newPassword) {
            alert("Parol kamida 6 belgi bo'lishi kerak!");
        }
    });
}

// ============ Alert Function ============
function showAlert(message, type) {
    // Remove existing alerts
    const existingAlert = document.querySelector('.alert');
    if (existingAlert) existingAlert.remove();

    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type}`;
    alertDiv.textContent = message;
    
    const form = document.querySelector('.auth-form');
    if (form) {
        form.insertBefore(alertDiv, form.firstChild);
    } else {
        document.body.insertBefore(alertDiv, document.body.firstChild);
    }

    setTimeout(() => {
        alertDiv.remove();
    }, 3000);
}

// ============ Page Navigation Protection ============
// Prevent going to dashboard without login
if (window.location.pathname.includes('dashboard.html') && !auth.currentUser) {
    window.location.href = 'login.html';
}

// Prevent going to login/register if already logged in
if ((window.location.pathname.includes('login.html') || window.location.pathname.includes('register.html')) && auth.currentUser) {
    window.location.href = 'dashboard.html';
}

// Console log
console.log('Auth System loaded successfully!');
console.log('Current user:', auth.currentUser);