// JWT Authentication & Session Management
(function () {
  const TOKEN_KEY = 'auraluxe_token_v1';
  const USER_KEY = 'auraluxe_user_v1';

  let currentUser = JSON.parse(localStorage.getItem(USER_KEY) || 'null');

  function getToken() {
    return localStorage.getItem(TOKEN_KEY) || '';
  }

  function setSession(token, user) {
    currentUser = user;
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    updateHeader();
  }

  function logout() {
    currentUser = null;
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    updateHeader();
    window.AuraUtils.showToast('Signed out.');
  }

  function updateHeader() {
    const label = document.getElementById('authBtnLabel');
    if (!label) return;
    label.textContent = currentUser ? `Hi, ${currentUser.name.split(' ')[0]} (Sign Out)` : 'Sign In';
  }

  function switchTab(mode) {
    const isLogin = mode === 'login';
    document.getElementById('loginTabBtn')?.classList.toggle('active', isLogin);
    document.getElementById('registerTabBtn')?.classList.toggle('active', !isLogin);
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    if (loginForm) loginForm.hidden = !isLogin;
    if (registerForm) registerForm.hidden = isLogin;
  }

  async function loginWithCredentials(email, password) {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Login failed.');
    }
    setSession(data.token, data.user);
    window.AuraUtils.closeModal('authModal');
    window.AuraUtils.showToast(data.message || 'Signed in!');
  }

  async function validateSession() {
    const token = getToken();
    if (!token) return;
    try {
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) {
        logout();
        return;
      }
      const data = await res.json();
      if (data.success && data.user) {
        setSession(token, data.user);
      }
    } catch {
      // Keep local state if transient error
    }
  }

  function init() {
    updateHeader();
    validateSession();

    document.getElementById('authBtn')?.addEventListener('click', () => {
      if (currentUser) {
        logout();
      } else {
        switchTab('login');
        window.AuraUtils.openModal('authModal');
      }
    });

    document.getElementById('loginTabBtn')?.addEventListener('click', () => switchTab('login'));
    document.getElementById('registerTabBtn')?.addEventListener('click', () => switchTab('register'));

    document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await loginWithCredentials(
          document.getElementById('loginEmail').value,
          document.getElementById('loginPassword').value
        );
      } catch (err) {
        window.AuraUtils.showToast(err.message, true);
      }
    });

    const handleDemoLogin = async () => {
      try {
        await loginWithCredentials('demo@example.com', 'password123');
      } catch (err) {
        window.AuraUtils.showToast(err.message, true);
      }
    };

    document.getElementById('demoLoginBtn')?.addEventListener('click', handleDemoLogin);
    document.getElementById('heroDemoLoginBtn')?.addEventListener('click', handleDemoLogin);

    document.getElementById('registerForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: document.getElementById('regName').value,
            email: document.getElementById('regEmail').value,
            phone: document.getElementById('regPhone').value,
            address: document.getElementById('regAddress').value,
            password: document.getElementById('regPassword').value
          })
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.message || 'Registration failed.');
        }
        setSession(data.token, data.user);
        window.AuraUtils.closeModal('authModal');
        window.AuraUtils.showToast(data.message || 'Account created!');
      } catch (err) {
        window.AuraUtils.showToast(err.message, true);
      }
    });
  }

  window.AuraAuth = {
    init,
    getToken,
    getUser: () => currentUser,
    openAuthModal: () => {
      switchTab('login');
      window.AuraUtils.openModal('authModal');
    }
  };
})();

