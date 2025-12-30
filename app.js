// ============================================
// SISTEMA CLIENTE - DIAGNÓSTICO ESTRATÉGICO
// ============================================

// Configurações
const CONFIG = {
    MODE: 'production',
    VERSION: '1.0.0'
};

// Estado da aplicação
const AppState = {
    currentScreen: 'login-screen',
    companyData: null,
    diagnosticAnswers: {},
    currentAreaIndex: 0,
    isAuthenticated: false
};

// Inicialização
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Sistema Cliente Inicializado');
    initializeApp();
});

function initializeApp() {
    setupEventListeners();
    checkSession();
    
    // Verificar se há dados de teste
    if (localStorage.getItem('system_initialized') !== 'true') {
        initializeTestData();
    }
}

function setupEventListeners() {
    // Login cliente
    document.getElementById('login-form')?.addEventListener('submit', function(e) {
        e.preventDefault();
        handleLogin();
    });
    
    // Login admin (no sistema cliente)
    document.getElementById('admin-login-form')?.addEventListener('submit', function(e) {
        e.preventDefault();
        handleAdminLogin();
    });
    
    // Formatar CNPJ
    document.getElementById('login-cnpj')?.addEventListener('input', formatCNPJ);
}

// ============ FUNÇÕES DE TELA ============
function showScreen(screenId) {
    // Esconder todas as telas
    document.querySelectorAll('.app-screen').forEach(screen => {
        screen.classList.remove('active');
    });
    
    // Mostrar tela solicitada
    const screen = document.getElementById(screenId);
    if (screen) {
        screen.classList.add('active');
        AppState.currentScreen = screenId;
    }
}

// ============ AUTENTICAÇÃO CLIENTE ============
async function handleLogin() {
    const cnpjInput = document.getElementById('login-cnpj');
    const passwordInput = document.getElementById('login-password');
    
    const cnpj = cnpjInput.value.replace(/\D/g, '');
    const password = passwordInput.value;
    
    // Validações
    if (cnpj.length !== 14) {
        showAlert('CNPJ deve ter 14 dígitos', 'warning');
        return;
    }
    
    if (!password) {
        showAlert('Senha obrigatória', 'warning');
        return;
    }
    
    showLoading('Verificando acesso...');
    
    try {
        // Buscar empresa
        const companies = JSON.parse(localStorage.getItem('companies') || '[]');
        const company = companies.find(c => c.cnpj === cnpj);
        
        if (!company) {
            throw new Error('Empresa não cadastrada');
        }
        
        // Verificar senha
        const credentials = JSON.parse(localStorage.getItem('credentials') || '{}');
        if (credentials[cnpj] !== password) {
            throw new Error('Senha incorreta');
        }
        
        // Verificar validade
        if (company.expires && new Date(company.expires) < new Date()) {
            throw new Error('Acesso expirado. Contate o administrador.');
        }
        
        // Configurar sessão
        AppState.companyData = company;
        AppState.isAuthenticated = true;
        
        // Carregar diagnóstico salvo
        const savedDiagnostic = localStorage.getItem(`diagnostic_${cnpj}`);
        if (savedDiagnostic) {
            AppState.diagnosticAnswers = JSON.parse(savedDiagnostic);
        }
        
        // Salvar sessão
        saveSession();
        
        showAlert('Login realizado com sucesso!', 'success');
        
        // Redirecionar
        if (company.firstAccess && !company.passwordChanged) {
            showScreen('change-password-screen');
        } else if (!company.basicInfoCompleted) {
            showScreen('company-data-screen');
        } else if (!company.diagnosticCompleted) {
            showScreen('diagnostic-screen');
            initializeDiagnostic();
        } else {
            showScreen('results-screen');
            calculateResults();
        }
        
    } catch (error) {
        showAlert(error.message, 'danger');
    } finally {
        hideLoading();
    }
}

// ============ AUTENTICAÇÃO ADMIN (NO SISTEMA CLIENTE) ============
async function handleAdminLogin() {
    const email = document.getElementById('admin-email').value;
    const password = document.getElementById('admin-password').value;
    
    if (!email || !password) {
        showAlert('Preencha todos os campos', 'warning');
        return;
    }
    
    showLoading('Verificando acesso administrativo...');
    
    try {
        // Buscar administradores
        const admins = JSON.parse(localStorage.getItem('admins') || '[]');
        const admin = admins.find(a => a.email === email && a.password === password);
        
        if (!admin) {
            throw new Error('Credenciais administrativas inválidas');
        }
        
        // Sucesso - redirecionar para admin.html
        showAlert('Acesso administrativo confirmado!', 'success');
        
        // Aguardar e redirecionar
        setTimeout(() => {
            window.location.href = 'admin.html?admin=true';
        }, 1500);
        
    } catch (error) {
        showAlert(error.message, 'danger');
    } finally {
        hideLoading();
    }
}

// ============ INICIALIZAÇÃO DE DADOS ============
function initializeTestData() {
    console.log('🔧 Inicializando dados de teste...');
    
    // 1. Criar admin padrão
    const defaultAdmin = {
        id: 'admin-001',
        email: 'admin@diagnostico.com',
        password: 'Admin123!',
        name: 'Administrador Principal',
        level: 'super',
        createdAt: new Date().toISOString()
    };
    
    let admins = JSON.parse(localStorage.getItem('admins') || '[]');
    if (!admins.some(a => a.email === defaultAdmin.email)) {
        admins.push(defaultAdmin);
        localStorage.setItem('admins', JSON.stringify(admins));
    }
    
    // 2. Criar empresa de teste
    const testCompany = {
        cnpj: '12345678000195',
        name: 'Empresa Teste Ltda',
        email: 'teste@empresa.com',
        phone: '(11) 99999-9999',
        password: 'temp123',
        firstAccess: true,
        passwordChanged: false,
        basicInfoCompleted: false,
        diagnosticCompleted: false,
        expires: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
        createdAt: new Date().toISOString()
    };
    
    let companies = JSON.parse(localStorage.getItem('companies') || '[]');
    if (!companies.some(c => c.cnpj === testCompany.cnpj)) {
        companies.push(testCompany);
        localStorage.setItem('companies', JSON.stringify(companies));
    }
    
    // 3. Criar credenciais
    let credentials = JSON.parse(localStorage.getItem('credentials') || '{}');
    credentials[testCompany.cnpj] = testCompany.password;
    localStorage.setItem('credentials', JSON.stringify(credentials));
    
    // 4. Marcar como inicializado
    localStorage.setItem('system_initialized', 'true');
    
    console.log('✅ Dados de teste criados!');
    console.log('📋 Credenciais:');
    console.log('   Cliente: CNPJ 12.345.678/0001-95 / Senha: temp123');
    console.log('   Admin: admin@diagnostico.com / Senha: Admin123!');
}

// ============ UTILITÁRIOS ============
function showLoading(message) {
    // Implementar se necessário
}

function hideLoading() {
    // Implementar se necessário
}

function showAlert(message, type) {
    alert(`[${type.toUpperCase()}] ${message}`);
}

function formatCNPJ(e) {
    let value = e.target.value.replace(/\D/g, '');
    
    if (value.length > 14) value = value.substring(0, 14);
    
    if (value.length > 12) {
        value = value.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2}).*/, '$1.$2.$3/$4-$5');
    } else if (value.length > 8) {
        value = value.replace(/^(\d{2})(\d{3})(\d{3})(\d{0,4}).*/, '$1.$2.$3/$4');
    } else if (value.length > 5) {
        value = value.replace(/^(\d{2})(\d{3})(\d{0,3}).*/, '$1.$2.$3');
    } else if (value.length > 2) {
        value = value.replace(/^(\d{2})(\d{0,3}).*/, '$1.$2');
    }
    
    e.target.value = value;
}

function saveSession() {
    const session = {
        companyData: AppState.companyData,
        diagnosticAnswers: AppState.diagnosticAnswers,
        isAuthenticated: AppState.isAuthenticated,
        expires: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() // 24 horas
    };
    localStorage.setItem('client_session', JSON.stringify(session));
}

function checkSession() {
    const session = localStorage.getItem('client_session');
    if (session) {
        try {
            const data = JSON.parse(session);
            if (new Date(data.expires) > new Date()) {
                AppState.companyData = data.companyData;
                AppState.diagnosticAnswers = data.diagnosticAnswers || {};
                AppState.isAuthenticated = data.isAuthenticated;
                
                // Redirecionar para tela apropriada
                if (data.companyData?.firstAccess && !data.companyData.passwordChanged) {
                    showScreen('change-password-screen');
                } else if (!data.companyData?.basicInfoCompleted) {
                    showScreen('company-data-screen');
                } else if (!data.companyData?.diagnosticCompleted) {
                    showScreen('diagnostic-screen');
                } else {
                    showScreen('results-screen');
                }
                return;
            }
        } catch (e) {
            // Sessão inválida
        }
    }
    
    // Mostrar login por padrão
    showScreen('login-screen');
}

// Exportar funções globais
window.showScreen = showScreen;
window.handleLogin = handleLogin;
window.handleAdminLogin = handleAdminLogin;