// auth.js - Sistema de autenticação e gerenciamento de sessão

class AuthManager {
    constructor() {
        this.token = null;
        this.user = null;
        this.role = null;
        this.initialized = false;
    }

    async init() {
        if (this.initialized) return;
        
        // Carrega do localStorage/sessionStorage
        this.loadFromStorage();
        
        // Sincroniza token com a API se existir
        if (this.token && window.api && window.api.setToken) {
            window.api.setToken(this.token);
            console.log('🔑 Token sincronizado com API durante init');
        }
        
        this.initialized = true;
    }
    
    loadScript(src) {
        return new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = src;
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
        });
    }

    loadFromStorage() {
        const remember = localStorage.getItem('remember_me') === 'true';
        const storage = remember ? localStorage : sessionStorage;
        
        this.token = storage.getItem('auth_token');
        this.role = storage.getItem('user_role');
        
        const userData = storage.getItem('user_data');
        if (userData) {
            try {
                this.user = JSON.parse(userData);
            } catch (e) {
                console.error('Erro ao parsear user_data:', e);
                this.user = null;
            }
        }
    }

    saveToStorage() {
        const remember = localStorage.getItem('remember_me') === 'true';
        const storage = remember ? localStorage : sessionStorage;
        
        if (this.token) storage.setItem('auth_token', this.token);
        if (this.role) storage.setItem('user_role', this.role);
        if (this.user) storage.setItem('user_data', JSON.stringify(this.user));
    }

    clearStorage() {
        localStorage.removeItem('auth_token');
        localStorage.removeItem('user_role');
        localStorage.removeItem('user_data');
        sessionStorage.removeItem('auth_token');
        sessionStorage.removeItem('user_role');
        sessionStorage.removeItem('user_data');
    }

    async login(email, password, isAdmin = false) {
        try {
            console.log('🔐 LOGIN INICIADO:', { email, isAdmin });
            
            // Garante que a API está disponível
            if (!window.api) {
                console.error('❌ window.api não está disponível');
                throw new Error('API não está disponível');
            }
            
            email = email.trim().toLowerCase();
            
            const endpoint = isAdmin ? 'admin/login' : 'login';
            console.log('📍 Chamando endpoint:', endpoint);
            const result = await window.api.request(endpoint, { email, password });
            console.log('📦 Resposta do login:', result);
            
            if (result.success && result.token) {
                console.log('✅ Login bem-sucedido! Token:', result.token.substring(0, 20) + '...');
                // Mantém sessão persistente por padrão
                localStorage.setItem('remember_me', 'true');
                // Salva os dados
                this.token = result.token;
                this.user = result.user || { email, name: email.split('@')[0] };
                this.role = isAdmin ? 'admin' : 'cliente';
                console.log('👤 Dados salvos:', { token: this.token.substring(0, 20), role: this.role, user: this.user });
                
                // Salva no storage apropriado
                this.saveToStorage();
                console.log('💾 Dados salvos em storage');
                
                // Atualiza token na API
                if (window.api && window.api.setToken) {
                    window.api.setToken(this.token);
                    console.log('🔑 Token atualizado na API');
                }
                
                // Redireciona para a página correta
                console.log('🚀 Redirecionando para:', isAdmin ? 'admin.html' : 'cliente.html');
                this.redirectToDashboard();
                console.log('✅ Redirecionamento chamado');
                
                return true;
            } else {
                console.log('❌ Login falhou:', result);
                throw new Error(result.message || 'Login falhou');
            }
        } catch (error) {
            console.error('Erro no login:', error);
            this.showError(error.message);
            return false;
        }
    }

    logout() {
        // Limpa dados
        this.token = null;
        this.user = null;
        this.role = null;
        
        // Limpa storage
        this.clearStorage();
        
        // Limpa token da API
        if (window.api && window.api.clearToken) {
            window.api.clearToken();
        }
        
        // Redireciona para login
        window.location.href = 'index.html';
    }

    redirectToDashboard() {
        if (this.role === 'admin') {
            window.location.href = 'admin.html';
        } else {
            window.location.href = 'cliente.html';
        }
    }

    isAuthenticated() {
        return !!this.token;
    }

    isAdmin() {
        return this.role === 'admin';
    }

    isCliente() {
        return this.role === 'cliente';
    }

    checkAuth() {
        if (!this.isAuthenticated()) {
            // Se não está na página de login, redireciona
            if (!window.location.pathname.includes('index.html')) {
                window.location.href = 'index.html';
            }
            return false;
        }
        
        // Verifica se está na página correta baseado no role
        const currentPage = window.location.pathname.split('/').pop();
        
        // Admin não pode acessar cliente.html
        if (this.isAdmin() && currentPage === 'cliente.html') {
            window.location.href = 'admin.html';
            return false;
        }
        
        // Cliente não pode acessar admin.html
        if (this.isCliente() && currentPage === 'admin.html') {
            window.location.href = 'cliente.html';
            return false;
        }
        
        return true;
    }

    updateUI() {
        // Atualiza informações do usuário na interface
        if (this.user) {
            // Atualiza elementos com data-user atributos
            document.querySelectorAll('[data-user="name"]').forEach(el => {
                el.textContent = this.user.name || 'Usuário';
            });
            
            document.querySelectorAll('[data-user="email"]').forEach(el => {
                el.textContent = this.user.email || '';
            });
            
            document.querySelectorAll('[data-user="company"]').forEach(el => {
                el.textContent = this.user.companyName || 'Minha Empresa';
            });
            
            // Atualiza avatar com iniciais
            document.querySelectorAll('.user-avatar').forEach(el => {
                if (this.user.name) {
                    const initials = this.user.name
                        .split(' ')
                        .map(n => n[0])
                        .join('')
                        .toUpperCase()
                        .substring(0, 2);
                    el.textContent = initials;
                }
            });
            
            // Atualiza role no header
            document.querySelectorAll('[data-user="role"]').forEach(el => {
                if (this.isAdmin()) {
                    const lvl = (this.user && (this.user.level || this.user.NIVEL)) || 'admin';
                    el.textContent = lvl === 'superadmin' ? 'Superadmin' : 'Administrador';
                } else {
                    el.textContent = 'Empresa';
                }
            });
        }
    }

    showError(message) {
        // Remove mensagens anteriores
        const existingAlerts = document.querySelectorAll('.alert:not(.persistent)');
        existingAlerts.forEach(alert => alert.remove());
        
        // Cria nova mensagem
        const alertDiv = document.createElement('div');
        alertDiv.className = 'alert alert-danger fade-in';
        alertDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            z-index: 9999;
            min-width: 300px;
            max-width: 400px;
            animation: slideIn 0.3s ease-out;
        `;
        alertDiv.innerHTML = `
            <div class="d-flex align-items-center">
                <i class="bi bi-exclamation-triangle me-2"></i>
                <div>
                    <strong>Erro:</strong> ${message}
                </div>
            </div>
        `;
        
        document.body.appendChild(alertDiv);
        
        // Remove após 5 segundos
        setTimeout(() => {
            alertDiv.style.animation = 'fadeOut 0.3s ease-out';
            setTimeout(() => alertDiv.remove(), 300);
        }, 5000);
    }

    showSuccess(message) {
        // Remove mensagens anteriores
        const existingAlerts = document.querySelectorAll('.alert:not(.persistent)');
        existingAlerts.forEach(alert => alert.remove());
        
        // Cria nova mensagem
        const alertDiv = document.createElement('div');
        alertDiv.className = 'alert alert-success fade-in';
        alertDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            z-index: 9999;
            min-width: 300px;
            max-width: 400px;
            animation: slideIn 0.3s ease-out;
        `;
        alertDiv.innerHTML = `
            <div class="d-flex align-items-center">
                <i class="bi bi-check-circle me-2"></i>
                <div>${message}</div>
            </div>
        `;
        
        document.body.appendChild(alertDiv);
        
        // Remove após 3 segundos
        setTimeout(() => {
            alertDiv.style.animation = 'fadeOut 0.3s ease-out';
            setTimeout(() => alertDiv.remove(), 300);
        }, 3000);
    }

    // Método para verificar e redirecionar automaticamente
    async autoCheck() {
        await this.init();
        
        if (this.isAuthenticated()) {
            this.updateUI();
            return true;
        }
        
        return false;
    }
}

// Adiciona animação de fadeOut
if (!document.querySelector('#auth-animations')) {
    const style = document.createElement('style');
    style.id = 'auth-animations';
    style.textContent = `
        @keyframes fadeOut {
            from { opacity: 1; transform: translateX(0); }
            to { opacity: 0; transform: translateX(100%); }
        }
    `;
    document.head.appendChild(style);
}

// Cria instância global
const auth = new AuthManager();

// Exporta para uso global
window.auth = auth;

// Inicializa automaticamente quando o DOM carregar
document.addEventListener('DOMContentLoaded', async () => {
    await auth.init();
    
    // Se não estiver na página de login, verifica autenticação
    if (!window.location.pathname.includes('index.html')) {
        if (!auth.checkAuth()) {
            return;
        }
        auth.updateUI();
    }
    
    // Adiciona handler para logout
    document.addEventListener('click', (e) => {
        if (e.target.closest('[data-action="logout"]')) {
            e.preventDefault();
            auth.logout();
        }
    });
});

// Função helper para logout (para usar em onclick)
function logout() {
    auth.logout();
}
