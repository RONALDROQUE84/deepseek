// ============================================
// SISTEMA ADMINISTRATIVO - DIAGNÓSTICO ESTRATÉGICO
// ============================================

// Estado do admin
const AdminState = {
    currentScreen: 'admin-login-screen',
    currentAdmin: null,
    isAuthenticated: false
};

// Inicialização
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Sistema Admin Inicializado');
    initializeAdminApp();
});

function initializeAdminApp() {
    setupAdminEventListeners();
    checkAdminSession();
    
    // Verificar se veio do login do sistema cliente
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.has('admin') && urlParams.get('admin') === 'true') {
        // Tentar login automático
        autoAdminLogin();
    }
}

function setupAdminEventListeners() {
    // Login admin
    document.getElementById('admin-login-form')?.addEventListener('submit', function(e) {
        e.preventDefault();
        handleAdminLogin();
    });
}

// ============ AUTENTICAÇÃO ADMIN ============
async function handleAdminLogin() {
    const email = document.getElementById('admin-email').value;
    const password = document.getElementById('admin-password').value;
    
    if (!email || !password) {
        showAdminAlert('Preencha todos os campos', 'warning');
        return;
    }
    
    showAdminLoading('Verificando acesso...');
    
    try {
        // Buscar administradores
        const admins = JSON.parse(localStorage.getItem('admins') || '[]');
        const admin = admins.find(a => a.email === email && a.password === password);
        
        if (!admin) {
            throw new Error('Credenciais inválidas');
        }
        
        // Configurar sessão
        AdminState.currentAdmin = admin;
        AdminState.isAuthenticated = true;
        
        // Salvar sessão
        saveAdminSession();
        
        showAdminAlert('Login realizado com sucesso!', 'success');
        
        // Redirecionar para dashboard
        setTimeout(() => {
            showAdminScreen('admin-dashboard');
            loadAdminDashboard();
        }, 1000);
        
    } catch (error) {
        showAdminAlert(error.message, 'danger');
    } finally {
        hideAdminLoading();
    }
}

async function autoAdminLogin() {
    try {
        // Tentar login com admin padrão
        const admins = JSON.parse(localStorage.getItem('admins') || '[]');
        const defaultAdmin = admins.find(a => a.email === 'admin@diagnostico.com');
        
        if (defaultAdmin) {
            AdminState.currentAdmin = defaultAdmin;
            AdminState.isAuthenticated = true;
            saveAdminSession();
            
            showAdminScreen('admin-dashboard');
            loadAdminDashboard();
        }
    } catch (error) {
        console.log('Auto-login falhou:', error);
    }
}

// ============ FUNÇÕES DE TELA ============
function showAdminScreen(screenId) {
    // Esconder todas as telas
    document.querySelectorAll('.admin-screen').forEach(screen => {
        screen.classList.remove('active');
    });
    
    // Mostrar tela solicitada
    const screen = document.getElementById(screenId);
    if (screen) {
        screen.classList.add('active');
        AdminState.currentScreen = screenId;
    }
}

// ============ DASHBOARD ============
function loadAdminDashboard() {
    // 1. Criar estrutura do dashboard
    const dashboard = document.getElementById('admin-dashboard');
    if (!dashboard) {
        console.error('Elemento admin-dashboard não encontrado');
        return;
    }
    
    dashboard.innerHTML = `
        <!-- Cabeçalho -->
        <nav class="navbar navbar-expand-lg navbar-dark bg-dark shadow">
            <div class="container-fluid">
                <a class="navbar-brand" href="#">
                    <i class="bi bi-shield-check me-2"></i>
                    Painel Administrativo
                </a>
                <div class="d-flex align-items-center text-white">
                    <span class="me-3">${AdminState.currentAdmin?.name || 'Admin'}</span>
                    <button class="btn btn-outline-light btn-sm" onclick="adminLogout()">
                        <i class="bi bi-box-arrow-right me-1"></i>Sair
                    </button>
                </div>
            </div>
        </nav>

        <!-- Menu Lateral e Conteúdo -->
        <div class="container-fluid mt-4">
            <div class="row">
                <!-- Menu -->
                <div class="col-lg-2">
                    <div class="list-group">
                        <button class="list-group-item list-group-item-action active" onclick="showAdminSection('dashboard-content')">
                            <i class="bi bi-speedometer2 me-2"></i>Dashboard
                        </button>
                        <button class="list-group-item list-group-item-action" onclick="showAdminSection('companies-section')">
                            <i class="bi bi-building me-2"></i>Empresas
                        </button>
                        <button class="list-group-item list-group-item-action" onclick="showAdminSection('register-section')">
                            <i class="bi bi-person-plus me-2"></i>Cadastrar Empresa
                        </button>
                        <button class="list-group-item list-group-item-action" onclick="showAdminSection('admins-section')">
                            <i class="bi bi-people me-2"></i>Administradores
                        </button>
                        <button class="list-group-item list-group-item-action" onclick="showAdminSection('reports-section')">
                            <i class="bi bi-graph-up me-2"></i>Relatórios
                        </button>
                    </div>
                </div>

                <!-- Conteúdo -->
                <div class="col-lg-10">
                    <div id="dashboard-content" class="admin-section">
                        <h3><i class="bi bi-speedometer2 me-2"></i>Dashboard</h3>
                        <p>Bem-vindo ao painel administrativo!</p>
                        
                        <!-- Estatísticas -->
                        <div class="row">
                            <div class="col-md-4">
                                <div class="card bg-primary text-white">
                                    <div class="card-body">
                                        <h5>Empresas</h5>
                                        <h2 id="total-companies">0</h2>
                                    </div>
                                </div>
                            </div>
                            <div class="col-md-4">
                                <div class="card bg-success text-white">
                                    <div class="card-body">
                                        <h5>Diagnósticos</h5>
                                        <h2 id="total-diagnostics">0</h2>
                                    </div>
                                </div>
                            </div>
                            <div class="col-md-4">
                                <div class="card bg-warning text-white">
                                    <div class="card-body">
                                        <h5>Admins</h5>
                                        <h2 id="total-admins">0</h2>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Seção de Empresas -->
                    <div id="companies-section" class="admin-section" style="display: none;">
                        <h3><i class="bi bi-building me-2"></i>Empresas Cadastradas</h3>
                        <div class="table-responsive">
                            <table class="table table-hover">
                                <thead>
                                    <tr>
                                        <th>Empresa</th>
                                        <th>CNPJ</th>
                                        <th>E-mail</th>
                                        <th>Status</th>
                                        <th>Ações</th>
                                    </tr>
                                </thead>
                                <tbody id="companies-table">
                                    <tr><td colspan="5">Carregando...</td></tr>
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <!-- Seção de Cadastro -->
                    <div id="register-section" class="admin-section" style="display: none;">
                        <h3><i class="bi bi-person-plus me-2"></i>Cadastrar Nova Empresa</h3>
                        <div class="card">
                            <div class="card-body">
                                <form id="register-company-form">
                                    <div class="row">
                                        <div class="col-md-6 mb-3">
                                            <label class="form-label">Nome da Empresa *</label>
                                            <input type="text" class="form-control" id="new-company-name" required>
                                        </div>
                                        <div class="col-md-6 mb-3">
                                            <label class="form-label">CNPJ *</label>
                                            <input type="text" class="form-control" id="new-company-cnpj" 
                                                   placeholder="00.000.000/0000-00" required>
                                        </div>
                                    </div>
                                    <div class="row">
                                        <div class="col-md-6 mb-3">
                                            <label class="form-label">E-mail *</label>
                                            <input type="email" class="form-control" id="new-company-email" required>
                                        </div>
                                        <div class="col-md-6 mb-3">
                                            <label class="form-label">Senha Temporária *</label>
                                            <input type="text" class="form-control" id="new-company-password" 
                                                   value="temp123" readonly>
                                        </div>
                                    </div>
                                    <div class="d-flex justify-content-between">
                                        <button type="button" class="btn btn-secondary" onclick="showAdminSection('dashboard-content')">
                                            Cancelar
                                        </button>
                                        <button type="submit" class="btn btn-primary">
                                            Cadastrar Empresa
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    </div>

                    <!-- Seção de Administradores -->
                    <div id="admins-section" class="admin-section" style="display: none;">
                        <h3><i class="bi bi-people me-2"></i>Administradores</h3>
                        <button class="btn btn-success mb-3" onclick="showAddAdminForm()">
                            <i class="bi bi-plus-circle me-2"></i>Novo Admin
                        </button>
                        <div class="table-responsive">
                            <table class="table table-hover">
                                <thead>
                                    <tr>
                                        <th>Nome</th>
                                        <th>E-mail</th>
                                        <th>Nível</th>
                                        <th>Ações</th>
                                    </tr>
                                </thead>
                                <tbody id="admins-table">
                                    <tr><td colspan="4">Carregando...</td></tr>
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <!-- Formulário para novo admin (inicialmente oculto) -->
                    <div id="add-admin-form" class="admin-section" style="display: none;">
                        <h3><i class="bi bi-person-plus me-2"></i>Adicionar Administrador</h3>
                        <div class="card">
                            <div class="card-body">
                                <form id="new-admin-form">
                                    <div class="mb-3">
                                        <label class="form-label">Nome Completo *</label>
                                        <input type="text" class="form-control" id="new-admin-name" required>
                                    </div>
                                    <div class="mb-3">
                                        <label class="form-label">E-mail *</label>
                                        <input type="email" class="form-control" id="new-admin-email" required>
                                    </div>
                                    <div class="mb-3">
                                        <label class="form-label">Senha *</label>
                                        <input type="password" class="form-control" id="new-admin-password" required>
                                    </div>
                                    <div class="mb-3">
                                        <label class="form-label">Confirmar Senha *</label>
                                        <input type="password" class="form-control" id="new-admin-confirm-password" required>
                                    </div>
                                    <div class="mb-3">
                                        <label class="form-label">Nível de Acesso</label>
                                        <select class="form-select" id="new-admin-level">
                                            <option value="basic">Básico</option>
                                            <option value="super">Super Admin</option>
                                        </select>
                                    </div>
                                    <div class="d-flex justify-content-between">
                                        <button type="button" class="btn btn-secondary" onclick="showAdminSection('admins-section')">
                                            Cancelar
                                        </button>
                                        <button type="submit" class="btn btn-primary">
                                            Adicionar Admin
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Configurar eventos
    setupDashboardEvents();
    
    // Carregar dados
    loadDashboardData();
    loadCompaniesTable();
    loadAdminsTable();
    
    // Configurar formulários
    setupAdminForms();
}

function setupDashboardEvents() {
    // Formulário de cadastro de empresa
    document.getElementById('register-company-form')?.addEventListener('submit', function(e) {
        e.preventDefault();
        registerNewCompany();
    });
    
    // Formulário de novo admin
    document.getElementById('new-admin-form')?.addEventListener('submit', function(e) {
        e.preventDefault();
        addNewAdmin();
    });
    
    // Formatar CNPJ
    document.getElementById('new-company-cnpj')?.addEventListener('input', function(e) {
        formatCNPJ(e);
    });
}

function showAdminSection(sectionId) {
    // Esconder todas as seções
    document.querySelectorAll('.admin-section').forEach(section => {
        section.style.display = 'none';
    });
    
    // Mostrar seção solicitada
    const section = document.getElementById(sectionId);
    if (section) {
        section.style.display = 'block';
        
        // Atualizar menu ativo
        document.querySelectorAll('.list-group-item').forEach(item => {
            item.classList.remove('active');
        });
        
        // Encontrar botão correspondente
        const buttons = {
            'dashboard-content': 0,
            'companies-section': 1,
            'register-section': 2,
            'admins-section': 3,
            'reports-section': 4
        };
        
        if (buttons[sectionId] !== undefined) {
            const menuItems = document.querySelectorAll('.list-group-item');
            if (menuItems[buttons[sectionId]]) {
                menuItems[buttons[sectionId]].classList.add('active');
            }
        }
    }
}

function showAddAdminForm() {
    showAdminSection('add-admin-form');
}

// ============ FUNÇÕES DE DADOS ============
function loadDashboardData() {
    // Empresas
    const companies = JSON.parse(localStorage.getItem('companies') || '[]');
    document.getElementById('total-companies').textContent = companies.length;
    
    // Diagnósticos completos
    const completed = companies.filter(c => c.diagnosticCompleted).length;
    document.getElementById('total-diagnostics').textContent = completed;
    
    // Administradores
    const admins = JSON.parse(localStorage.getItem('admins') || '[]');
    document.getElementById('total-admins').textContent = admins.length;
}

function loadCompaniesTable() {
    const companies = JSON.parse(localStorage.getItem('companies') || '[]');
    const table = document.getElementById('companies-table');
    
    if (!table) return;
    
    if (companies.length === 0) {
        table.innerHTML = '<tr><td colspan="5">Nenhuma empresa cadastrada</td></tr>';
        return;
    }
    
    table.innerHTML = companies.map(company => `
        <tr>
            <td>${company.name || 'Não informado'}</td>
            <td>${formatCNPJString(company.cnpj)}</td>
            <td>${company.email || 'Não informado'}</td>
            <td>
                ${company.diagnosticCompleted ? 
                    '<span class="badge bg-success">Completo</span>' : 
                    '<span class="badge bg-warning">Pendente</span>'}
            </td>
            <td>
                <button class="btn btn-sm btn-outline-primary" onclick="viewCompany('${company.cnpj}')">
                    <i class="bi bi-eye"></i>
                </button>
                <button class="btn btn-sm btn-outline-danger" onclick="deleteCompany('${company.cnpj}')">
                    <i class="bi bi-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

function loadAdminsTable() {
    const admins = JSON.parse(localStorage.getItem('admins') || '[]');
    const table = document.getElementById('admins-table');
    
    if (!table) return;
    
    if (admins.length === 0) {
        table.innerHTML = '<tr><td colspan="4">Nenhum administrador cadastrado</td></tr>';
        return;
    }
    
    table.innerHTML = admins.map(admin => `
        <tr>
            <td>${admin.name}</td>
            <td>${admin.email}</td>
            <td>
                ${admin.level === 'super' ? 
                    '<span class="badge bg-danger">Super Admin</span>' : 
                    '<span class="badge bg-primary">Básico</span>'}
            </td>
            <td>
                ${admin.email !== 'admin@diagnostico.com' ? `
                    <button class="btn btn-sm btn-outline-danger" onclick="deleteAdmin('${admin.email}')">
                        <i class="bi bi-trash"></i>
                    </button>
                ` : '<span class="text-muted">Admin principal</span>'}
            </td>
        </tr>
    `).join('');
}

// ============ OPERAÇÕES ============
function registerNewCompany() {
    const name = document.getElementById('new-company-name').value.trim();
    const cnpj = document.getElementById('new-company-cnpj').value.replace(/\D/g, '');
    const email = document.getElementById('new-company-email').value.trim();
    const password = document.getElementById('new-company-password').value;
    
    // Validações
    if (!name || !cnpj || !email) {
        showAdminAlert('Preencha todos os campos obrigatórios', 'warning');
        return;
    }
    
    if (cnpj.length !== 14) {
        showAdminAlert('CNPJ inválido (deve ter 14 dígitos)', 'danger');
        return;
    }
    
    // Verificar se CNPJ já existe
    const companies = JSON.parse(localStorage.getItem('companies') || '[]');
    if (companies.some(c => c.cnpj === cnpj)) {
        showAdminAlert('CNPJ já cadastrado no sistema', 'warning');
        return;
    }
    
    // Criar nova empresa
    const newCompany = {
        cnpj: cnpj,
        name: name,
        email: email,
        password: password,
        firstAccess: true,
        passwordChanged: false,
        basicInfoCompleted: false,
        diagnosticCompleted: false,
        expires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        createdAt: new Date().toISOString(),
        createdBy: AdminState.currentAdmin.email
    };
    
    // Salvar empresa
    companies.push(newCompany);
    localStorage.setItem('companies', JSON.stringify(companies));
    
    // Salvar credenciais
    const credentials = JSON.parse(localStorage.getItem('credentials') || '{}');
    credentials[cnpj] = password;
    localStorage.setItem('credentials', JSON.stringify(credentials));
    
    // Sucesso
    showAdminAlert(`Empresa "${name}" cadastrada com sucesso!`, 'success');
    
    // Limpar formulário
    document.getElementById('register-company-form').reset();
    document.getElementById('new-company-password').value = 'temp123';
    
    // Atualizar dashboard
    loadDashboardData();
    loadCompaniesTable();
    
    // Mostrar credenciais
    setTimeout(() => {
        alert(`📋 Credenciais da empresa:\n\nCNPJ: ${formatCNPJString(cnpj)}\nSenha: ${password}\n\nA senha temporária deve ser alterada no primeiro acesso.`);
    }, 500);
}

function addNewAdmin() {
    const name = document.getElementById('new-admin-name').value.trim();
    const email = document.getElementById('new-admin-email').value.trim();
    const password = document.getElementById('new-admin-password').value;
    const confirmPassword = document.getElementById('new-admin-confirm-password').value;
    const level = document.getElementById('new-admin-level').value;
    
    // Validações
    if (!name || !email || !password) {
        showAdminAlert('Preencha todos os campos', 'warning');
        return;
    }
    
    if (password !== confirmPassword) {
        showAdminAlert('As senhas não coincidem', 'danger');
        return;
    }
    
    if (password.length < 8) {
        showAdminAlert('A senha deve ter no mínimo 8 caracteres', 'warning');
        return;
    }
    
    // Verificar se email já existe
    const admins = JSON.parse(localStorage.getItem('admins') || '[]');
    if (admins.some(a => a.email === email)) {
        showAdminAlert('Este e-mail já está cadastrado', 'warning');
        return;
    }
    
    // Criar novo admin
    const newAdmin = {
        id: 'admin-' + Date.now(),
        email: email,
        password: password,
        name: name,
        level: level,
        createdAt: new Date().toISOString(),
        createdBy: AdminState.currentAdmin.email
    };
    
    // Salvar
    admins.push(newAdmin);
    localStorage.setItem('admins', JSON.stringify(admins));
    
    // Sucesso
    showAdminAlert(`Administrador "${name}" adicionado com sucesso!`, 'success');
    
    // Limpar formulário
    document.getElementById('new-admin-form').reset();
    
    // Voltar para lista
    showAdminSection('admins-section');
    loadAdminsTable();
    loadDashboardData();
}

function deleteCompany(cnpj) {
    if (!confirm('Tem certeza que deseja excluir esta empresa? Esta ação não pode ser desfeita.')) {
        return;
    }
    
    // Remover empresa
    let companies = JSON.parse(localStorage.getItem('companies') || '[]');
    companies = companies.filter(c => c.cnpj !== cnpj);
    localStorage.setItem('companies', JSON.stringify(companies));
    
    // Remover credenciais
    let credentials = JSON.parse(localStorage.getItem('credentials') || '{}');
    delete credentials[cnpj];
    localStorage.setItem('credentials', JSON.stringify(credentials));
    
    // Remover diagnóstico
    localStorage.removeItem(`diagnostic_${cnpj}`);
    
    showAdminAlert('Empresa excluída com sucesso!', 'success');
    loadDashboardData();
    loadCompaniesTable();
}

function deleteAdmin(email) {
    if (email === 'admin@diagnostico.com') {
        showAdminAlert('Não é possível excluir o administrador principal', 'warning');
        return;
    }
    
    if (!confirm('Tem certeza que deseja excluir este administrador?')) {
        return;
    }
    
    let admins = JSON.parse(localStorage.getItem('admins') || '[]');
    admins = admins.filter(a => a.email !== email);
    localStorage.setItem('admins', JSON.stringify(admins));
    
    showAdminAlert('Administrador excluído com sucesso!', 'success');
    loadAdminsTable();
    loadDashboardData();
}

function viewCompany(cnpj) {
    const companies = JSON.parse(localStorage.getItem('companies') || '[]');
    const company = companies.find(c => c.cnpj === cnpj);
    
    if (company) {
        alert(`📋 Dados da Empresa:\n\n` +
              `Nome: ${company.name}\n` +
              `CNPJ: ${formatCNPJString(company.cnpj)}\n` +
              `E-mail: ${company.email}\n` +
              `Telefone: ${company.phone || 'Não informado'}\n` +
              `Status: ${company.diagnosticCompleted ? 'Diagnóstico completo' : 'Pendente'}\n` +
              `Validade: ${new Date(company.expires).toLocaleDateString('pt-BR')}`);
    }
}

// ============ UTILITÁRIOS ============
function showAdminLoading(message) {
    // Implementar se necessário
}

function hideAdminLoading() {
    // Implementar se necessário
}

function showAdminAlert(message, type) {
    alert(`[ADMIN - ${type.toUpperCase()}] ${message}`);
}

function formatCNPJString(cnpj) {
    cnpj = cnpj.replace(/\D/g, '');
    return cnpj.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5");
}

function saveAdminSession() {
    const session = {
        admin: AdminState.currentAdmin,
        isAuthenticated: AdminState.isAuthenticated,
        expires: new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString() // 8 horas
    };
    localStorage.setItem('admin_session', JSON.stringify(session));
}

function checkAdminSession() {
    const session = localStorage.getItem('admin_session');
    if (session) {
        try {
            const data = JSON.parse(session);
            if (new Date(data.expires) > new Date()) {
                AdminState.currentAdmin = data.admin;
                AdminState.isAuthenticated = data.isAuthenticated;
                showAdminScreen('admin-dashboard');
                loadAdminDashboard();
                return;
            }
        } catch (e) {
            // Sessão inválida
        }
    }
    
    // Mostrar login
    showAdminScreen('admin-login-screen');
}

function adminLogout() {
    if (confirm('Deseja realmente sair do painel administrativo?')) {
        localStorage.removeItem('admin_session');
        AdminState.currentAdmin = null;
        AdminState.isAuthenticated = false;
        showAdminScreen('admin-login-screen');
    }
}

// Exportar funções globais
window.showAdminScreen = showAdminScreen;
window.showAdminSection = showAdminSection;
window.showAddAdminForm = showAddAdminForm;
window.registerNewCompany = registerNewCompany;
window.addNewAdmin = addNewAdmin;
window.deleteCompany = deleteCompany;
window.deleteAdmin = deleteAdmin;
window.viewCompany = viewCompany;
window.adminLogout = adminLogout;