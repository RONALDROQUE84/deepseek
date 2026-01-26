// api.js - Cliente para comunicação com a API do Google Apps Script

// URL da API (nova implantação)
const API_URL = 'https://script.google.com/macros/s/AKfycbyNwxfsTZNsOpX44wG-P_2dRt2hmVA0_Ok-mcRcOjwuPXv4E6NzZxFYUM19dsKH2m0Nww/exec';
class ApiClient {
        // ========== CONFIGURAÇÕES DO SISTEMA ==========
        async getConfig() {
            return await this.request('get-config');
        }

        async setConfig(key, value, description = '') {
            return await this.request('set-config', { key, value, description });
        }
    constructor() {
        this.token = localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token');
        this.debug = true; // Ativar para ver logs de depuração
    }

    log(...args) {
        if (this.debug) {
            console.log('[API]', ...args);
        }
    }

    error(...args) {
        console.error('[API ERROR]', ...args);
    }

    async request(endpoint, data = {}, method = 'POST') {
        try {
            this.log(`Enviando requisição para: ${endpoint}`, data);
            
            // Prepara payload
            const payload = {
                endpoint,
                data: JSON.stringify(data),
                timestamp: Date.now(),
                ...(this.token && { token: this.token })
            };

            // Cria URL com parâmetros
            const params = new URLSearchParams();
            for (const key in payload) {
                if (payload[key] !== undefined && payload[key] !== null) {
                    params.append(key, payload[key]);
                }
            }

            const url = `${API_URL}?${params.toString()}`;
            this.log('URL completa:', url.substring(0, 100) + '...');

            const response = await fetch(url, {
                method,
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded'
                },
                mode: 'cors',
                cache: 'no-cache'
            });

            this.log('Resposta recebida, status:', response.status);

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const result = await response.json();
            this.log('Resultado parseado:', result);

            // Se token foi atualizado, salva
            if (result.token && result.token !== this.token) {
                this.setToken(result.token);
            }

            return result;

        } catch (error) {
            this.error('Erro na requisição:', error);
            return {
                success: false,
                message: 'Erro de conexão com o servidor',
                error: error.message
            };
        }
    }

    setToken(token) {
        this.token = token;
        const remember = localStorage.getItem('remember_me') === 'true';
        if (remember) {
            localStorage.setItem('auth_token', token);
        } else {
            sessionStorage.setItem('auth_token', token);
        }
    }

    clearToken() {
        this.token = null;
        localStorage.removeItem('auth_token');
        sessionStorage.removeItem('auth_token');
    }

    // ========== ENDPOINTS PÚBLICOS ==========
    
    async healthCheck() {
        return await this.request('health');
    }

    async testConnection() {
        return await this.request('test');
    }

    // ========== AUTENTICAÇÃO ==========

    async login(email, password) {
        return await this.request('login', { email, password });
    }

    async adminLogin(email, password) {
        return await this.request('admin/login', { email, password });
    }

    async register(data) {
        return await this.request('register', data);
    }


    // ========== DIAGNÓSTICO ESTRATÉGICO ==========

    async getStrategicQuestions() {
        return await this.request('strategic-questions');
    }

    async saveStrategicDiagnostic(responses, companyId) {
        return await this.request('save-strategic', { responses, companyId });
    }

    async getStrategicHistory(companyId = null) {
        const data = companyId ? { companyId } : {};
        return await this.request('get-strategic-history', data);
    }

    // ========== DIAGNÓSTICO DE GESTÃO ==========

    async getManagementQuestions() {
        return await this.request('management-questions');
    }

    async saveManagementDiagnostic(responses, companyId) {
        return await this.request('save-management', { responses, companyId });
    }

    async getManagementHistory(companyId = null) {
        const data = companyId ? { companyId } : {};
        return await this.request('get-management-history', data);
    }

    // ========== DIAGNÓSTICO IGREJA ==========

    async getIgrejaQuestions() {
        return await this.request('igreja-questions');
    }

    async saveIgrejaDiagnostic(responses, companyId) {
        return await this.request('save-igreja', { responses, companyId });
    }

    async getIgrejaHistory(companyId = null) {
        const data = companyId ? { companyId } : {};
        return await this.request('get-igreja-history', data);
    }

    // ========== DASHBOARD E PERFIL ==========

    async getDashboardStats(companyId = null) {
        const data = companyId ? { companyId } : {};
        return await this.request('dashboard-stats', data);
    }

    async getProfile() {
        return await this.request('profile');
    }

    async updateProfile(data) {
        return await this.request('update-profile', data);
    }

    async changePassword(currentPassword, newPassword) {
        return await this.request('change-password', { currentPassword, newPassword });
    }

    // ========== ADMIN - EMPRESAS ==========

    async getCompanies() {
        return await this.request('admin/companies');
    }

    async createCompany(data) {
        return await this.request('admin/create-company', data);
    }

    async updateCompany(data) {
        return await this.request('admin/update-company', data);
    }

    async deleteCompany(companyId) {
        return await this.request('admin/delete-company', { companyId });
    }

    async sendCredentials(companyId) {
        return await this.request('admin/send-credentials', { companyId });
    }

    async sendCompanyCredentials(companyId) {
        return await this.request('admin/send-credentials', { companyId });
    }

    // ========== ADMIN - ADMINISTRADORES ==========

    async getAdmins() {
        return await this.request('admin/admins');
    }

    async createAdmin(data) {
        return await this.request('admin/create-admin', data);
    }

    async sendAdminCredentials(data) {
        return await this.request('admin/send-admin-credentials', data);
    }

    async updateAdmin(data) {
        return await this.request('admin/update-admin', data);
    }

    async deleteAdmin(adminId) {
        return await this.request('admin/delete-admin', { adminId });
    }

    async resetAdminPassword(adminId) {
        return await this.request('admin/reset-admin-password', { adminId });
    }

    async promoteAdmin(adminId) {
        return await this.request('admin/promote-admin', { adminId });
    }

    async demoteAdmin(adminId) {
        return await this.request('admin/demote-admin', { adminId });
    }

    // ========== ESTATÍSTICAS E ANALYTICS ==========

    async getAdminStatistics() {
        return await this.request('admin/statistics');
    }

    async getActivityLogs(filters = {}) {
        return await this.request('admin/activity-logs', filters);
    }

    async getAdminDashboardData() {
        return await this.request('admin/dashboard-data');
    }

    // ========== RELATÓRIOS E EXPORTAÇÃO ==========

    async getAllDiagnostics() {
        return await this.request('admin/all-diagnostics');
    }


    async exportStrategicReport(id, format = 'pdf') {
        return await this.request('export-strategic', { id, format });
    }

    async exportManagementReport(id, format = 'pdf') {
        return await this.request('export-management', { id, format });
    }

    async exportIgrejaReport(id, format = 'pdf') {
        return await this.request('export-igreja', { id, format });
    }

    // ========== UTILITÁRIOS ==========

    logout() {
        this.clearToken();
        window.location.href = 'index.html';
    }

    // Helper para mostrar loading
    showLoading(container, message = 'Carregando...') {
        if (container) {
            container.innerHTML = `
                <div class="text-center py-5">
                    <div class="spinner-border text-primary" role="status">
                        <span class="visually-hidden">Carregando...</span>
                    </div>
                    <p class="mt-3 text-muted">${message}</p>
                </div>
            `;
        }
    }

    // Helper para mostrar erro
    showError(container, message) {
        if (container) {
            container.innerHTML = `
                <div class="alert alert-danger">
                    <div class="d-flex align-items-center">
                        <i class="bi bi-exclamation-triangle me-2"></i>
                        <div>
                            <strong>Erro:</strong> ${message}
                            <div class="mt-2">
                                <button class="btn btn-sm btn-outline-primary" onclick="location.reload()">
                                    <i class="bi bi-arrow-clockwise"></i> Tentar novamente
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }
    }

    // Helper para mostrar mensagem de sucesso
    showSuccess(message, duration = 3000) {
        // Remove mensagens anteriores
        const existingToasts = document.querySelectorAll('.api-toast');
        existingToasts.forEach(toast => toast.remove());

        // Cria nova mensagem
        const toast = document.createElement('div');
        toast.className = 'api-toast alert alert-success fade-in';
        toast.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            z-index: 9999;
            min-width: 300px;
            max-width: 400px;
            animation: slideIn 0.3s ease-out;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        `;
        
        toast.innerHTML = `
            <div class="d-flex align-items-center">
                <i class="bi bi-check-circle me-2"></i>
                <div class="flex-grow-1">${message}</div>
                <button type="button" class="btn-close" onclick="this.parentElement.parentElement.remove()"></button>
            </div>
        `;
        
        document.body.appendChild(toast);
        
        // Remove após a duração
        if (duration > 0) {
            setTimeout(() => {
                toast.style.animation = 'fadeOut 0.3s ease-out';
                setTimeout(() => toast.remove(), 300);
            }, duration);
        }
        
        return toast;
    }

    // Validação de email
    isValidEmail(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    }

    // Formatação de data
    formatDate(date, format = 'pt-BR') {
        if (!date) return '';
        const d = new Date(date);
        
        if (format === 'pt-BR') {
            return d.toLocaleDateString('pt-BR');
        } else if (format === 'datetime') {
            return d.toLocaleDateString('pt-BR') + ' ' + d.toLocaleTimeString('pt-BR');
        }
        
        return d.toISOString().split('T')[0];
    }

    // Download de arquivo
    downloadFile(filename, content, type = 'text/plain') {
        const blob = new Blob([content], { type });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        
        URL.revokeObjectURL(url);
    }
}

// Adiciona animação de fadeOut se não existir
if (!document.querySelector('#api-animations')) {
    const style = document.createElement('style');
    style.id = 'api-animations';
    style.textContent = `
        @keyframes fadeOut {
            from { opacity: 1; transform: translateX(0); }
            to { opacity: 0; transform: translateX(100%); }
        }
        @keyframes slideIn {
            from { transform: translateX(100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
        }
        .visually-hidden {
            position: absolute;
            width: 1px;
            height: 1px;
            padding: 0;
            margin: -1px;
            overflow: hidden;
            clip: rect(0, 0, 0, 0);
            white-space: nowrap;
            border: 0;
        }
    `;
    document.head.appendChild(style);
}

// Cria instância global da API (somente se ainda não existir)
if (!window.api) {
    window.api = new ApiClient();
    console.log('✅ API inicializada');
} else {
    console.warn('⚠️ API já estava inicializada (possível carregamento duplo)');
}

// Testa conexão automaticamente
document.addEventListener('DOMContentLoaded', async () => {
    // Aguarda um pouco para não sobrecarregar
    setTimeout(async () => {
        try {
            const test = await window.api.testConnection();
            if (test.success) {
                console.log('✅ API conectada com sucesso');
            } else {
                console.warn('⚠️ API pode estar offline');
            }
        } catch (error) {
            console.error('❌ Erro ao conectar com API:', error);
        }
    }, 1000);
});