// app.js - Lógica principal do sistema e navegação

class App {
    constructor() {
        this.currentPage = null;
        this.isMobile = this.checkMobile();
        this.selectedReport = null; // { id, type, data }
        this.init();
    }

    async ensureAuthReady() {
        try {
            if (window.auth) {
                await auth.init();
                if (auth.token && window.api && typeof api.setToken === 'function') {
                    api.setToken(auth.token);
                }
            }
        } catch (error) {
            console.error('Erro ao inicializar autenticação:', error);
        }
    }

    async init() {
        // Inicializa eventos
        this.initEvents();

        // Inicializa menu mobile
        this.initMobileMenu();

        // Inicializa tooltips do Bootstrap
        this.initTooltips();

        // Atualiza informações do usuário
        this.updateUserInfo();

        // Carrega configurações globais do sistema (nome/logo)
        await this.loadSystemConfig();

        // Carrega página inicial baseada na URL
        this.loadInitialPage();

        console.log('✅ Sistema inicializado');
    }

    async loadSystemConfig() {
        if (!window.api || typeof api.getConfig !== 'function') return;
        try {
            const res = await api.getConfig();
            if (res.success && res.config) {
                // Atualiza nome do sistema
                document.querySelectorAll('.company-name').forEach(el => {
                    el.textContent = res.config.NOME_SISTEMA || 'Sistema de Diagnóstico';
                });
                // Atualiza logo do sistema (se for URL)
                if (res.config.LOGO_SISTEMA) {
                    document.querySelectorAll('.logo-icon').forEach(el => {
                        // Se for URL, exibe imagem; senão, mantém ícone padrão
                        if (/^https?:\/\//.test(res.config.LOGO_SISTEMA)) {
                            el.innerHTML = `<img src="${res.config.LOGO_SISTEMA}" alt="Logo" style="max-width:40px;max-height:40px;">`;
                        }
                    });
                }
            }
        } catch (e) {
            console.error('Erro ao carregar config global:', e);
        }
    }

    checkMobile() {
        return window.innerWidth <= 992;
    }

    initEvents() {
        // Toggle do menu mobile
        document.addEventListener('click', (e) => {
            if (e.target.closest('[data-toggle="menu"]')) {
                this.toggleMenu();
            }
        });

        // Fecha menu ao clicar fora (mobile)
        document.addEventListener('click', (e) => {
            if (this.isMobile && 
                !e.target.closest('.sidebar') && 
                !e.target.closest('[data-toggle="menu"]') &&
                document.querySelector('.sidebar').classList.contains('active')) {
                this.toggleMenu(false);
            }
        });

        // Atualiza estado mobile ao redimensionar
        window.addEventListener('resize', () => {
            this.isMobile = this.checkMobile();
            if (!this.isMobile) {
                this.toggleMenu(true); // Sempre mostra em desktop
            }
        });

        // Navegação entre páginas
        document.addEventListener('click', (e) => {
            const link = e.target.closest('a[data-page]');
            if (link) {
                e.preventDefault();
                const page = link.getAttribute('data-page');
                this.navigateTo(page);
            }
        });

        // Logout
        document.addEventListener('click', (e) => {
            if (e.target.closest('[data-action="logout"]')) {
                e.preventDefault();
                if (window.auth) {
                    window.auth.logout();
                } else if (window.api) {
                    window.api.logout();
                }
            }
        });
    }

    initMobileMenu() {
        const menuToggle = document.querySelector('[data-toggle="menu"]');
        if (menuToggle) {
            menuToggle.style.display = this.isMobile ? 'block' : 'none';
        }
        
        // Em desktop, sempre mostra o menu
        if (!this.isMobile) {
            document.querySelector('.sidebar').classList.add('active');
        }
    }

    initTooltips() {
        // Inicializa tooltips do Bootstrap se disponível
        if (typeof bootstrap !== 'undefined' && bootstrap.Tooltip) {
            const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
            tooltipTriggerList.map(function (tooltipTriggerEl) {
                return new bootstrap.Tooltip(tooltipTriggerEl);
            });
        }
    }

    toggleMenu(show = null) {
        const sidebar = document.querySelector('.sidebar');
        const mainContent = document.querySelector('.main-content');
        
        if (show === null) {
            show = !sidebar.classList.contains('active');
        }
        
        if (show) {
            sidebar.classList.add('active');
            if (this.isMobile) {
                mainContent.style.marginLeft = '0';
                document.body.style.overflow = 'hidden';
            }
        } else {
            sidebar.classList.remove('active');
            if (this.isMobile) {
                document.body.style.overflow = '';
            }
        }
    }

    updateUserInfo() {
        // Usa auth.js para atualizar informações do usuário
        if (window.auth && typeof auth.updateUI === 'function') {
            auth.updateUI();
        } else {
            // Fallback: atualiza manualmente
            this.updateUserInfoFallback();
        }
    }

    updateUserInfoFallback() {
        const userData = JSON.parse(localStorage.getItem('user_data') || sessionStorage.getItem('user_data') || '{}');
        
        if (userData.name) {
            document.querySelectorAll('[data-user="name"]').forEach(el => {
                el.textContent = userData.name;
            });
            
            document.querySelectorAll('.user-avatar').forEach(el => {
                const initials = userData.name
                    .split(' ')
                    .map(n => n[0])
                    .join('')
                    .toUpperCase()
                    .substring(0, 2);
                el.textContent = initials;
            });
        }
        
        if (userData.email) {
            document.querySelectorAll('[data-user="email"]').forEach(el => {
                el.textContent = userData.email;
            });
        }
        
        if (userData.companyName) {
            document.querySelectorAll('[data-user="company"]').forEach(el => {
                el.textContent = userData.companyName;
            });
        }
    }

    loadInitialPage() {
        // Determina página inicial baseada na URL
        const path = window.location.pathname;
        const page = path.split('/').pop().replace('.html', '');
        
        // Se for uma página específica, carrega seu conteúdo
        if (page && page !== 'index' && page !== 'cliente' && page !== 'admin') {
            this.loadPageContent(page);
        } else {
            // Página principal (dashboard)
            this.loadDashboard();
        }
    }

    async navigateTo(page) {
        // Atualiza URL
        window.history.pushState({ page }, '', `${page}.html`);
        
        // Carrega conteúdo da página
        await this.loadPageContent(page);
        
        // Atualiza menu ativo
        this.updateActiveMenu(page);
        
        // Fecha menu mobile se aberto
        if (this.isMobile) {
            this.toggleMenu(false);
        }
    }

    async loadPageContent(page) {
        const contentArea = document.getElementById('page-content');
        if (!contentArea) return;
        
        // Mostra loading
        contentArea.innerHTML = `
            <div class="text-center py-5">
                <div class="spinner-border text-primary" role="status">
                    <span class="visually-hidden">Carregando...</span>
                </div>
                <p class="mt-3 text-muted">Carregando ${page}...</p>
            </div>
        `;
        
        try {
            // Carrega conteúdo da página
            let content = '';
            
            switch(page) {
                case 'dashboard':
                case 'cliente':
                    content = await this.loadDashboardContent();
                    break;
                case 'admin':
                    content = await this.loadAdminDashboardContent();
                    break;
                case 'diagnostico-estrategico':
                    content = await this.loadStrategicDiagnosticContent();
                    break;
                case 'diagnostico-gestao':
                    content = await this.loadManagementDiagnosticContent();
                    break;
                case 'diagnostico-igreja':
                    content = await this.loadIgrejaDiagnosticContent();
                    break;
                case 'relatorios':
                    content = await this.loadReportsContent();
                    break;
                case 'historico':
                    content = await this.loadHistoryContent();
                    break;
                case 'perfil':
                    content = await this.loadProfileContent();
                    break;
                case 'usuarios':
                    content = await this.loadAdminsContent();
                    break;
                case 'empresas':
                    content = await this.loadCompaniesContent();
                    break;
                case 'configuracoes':
                    content = await this.loadSettingsContent();
                    break;
                default:
                    content = await this.loadDashboardContent();
            }
            
            contentArea.innerHTML = content;
            this.currentPage = page;
            
            // Inicializa scripts específicos da página
            this.initPageScripts(page);
            
        } catch (error) {
            console.error(`Erro ao carregar página ${page}:`, error);
            contentArea.innerHTML = `
                <div class="alert alert-danger">
                    <div class="d-flex align-items-center">
                        <i class="bi bi-exclamation-triangle me-2"></i>
                        <div>
                            <strong>Erro ao carregar página:</strong> ${error.message}
                            <div class="mt-2">
                                <button class="btn btn-sm btn-outline-primary" onclick="app.loadPageContent('${page}')">
                                    <i class="bi bi-arrow-clockwise"></i> Tentar novamente
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }
    }

    updateActiveMenu(page) {
        // Remove active de todos os itens
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
        });
        
        // Adiciona active ao item correspondente
        const activeLink = document.querySelector(`.nav-link[data-page="${page}"]`);
        if (activeLink) {
            activeLink.classList.add('active');
        }
    }

    // ========== CARREGAMENTO DE CONTEÚDO DAS PÁGINAS ==========

    async loadDashboardContent() {
        return `
            <div class="dashboard-page">
                <div class="row mb-4">
                    <div class="col-md-4">
                        <div class="card stat-card">
                            <div class="card-body text-center">
                                <div class="stat-icon bg-primary">
                                    <i class="bi bi-clipboard-check"></i>
                                </div>
                                <h3 class="stat-value" id="strategicCount">0</h3>
                                <p class="stat-label">Diagnósticos Estratégicos</p>
                            </div>
                        </div>
                    </div>
                    <div class="col-md-4">
                        <div class="card stat-card">
                            <div class="card-body text-center">
                                <div class="stat-icon bg-success">
                                    <i class="bi bi-graph-up"></i>
                                </div>
                                <h3 class="stat-value" id="managementCount">0</h3>
                                <p class="stat-label">Diagnósticos de Gestão</p>
                            </div>
                        </div>
                    </div>
                    <div class="col-md-4">
                        <div class="card stat-card">
                            <div class="card-body text-center">
                                <div class="stat-icon bg-info">
                                    <i class="bi bi-building"></i>
                                </div>
                                <h3 class="stat-value" id="igrejaCount">0</h3>
                                <p class="stat-label">Diagnósticos Igreja</p>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="row mb-4">
                    <div class="col-12">
                        <div class="card">
                            <div class="card-header">
                                <h5 class="card-title mb-0">Ações Rápidas</h5>
                            </div>
                            <div class="card-body">
                                <div class="row">
                                    <div class="col-md-4 mb-3">
                                        <div class="quick-action bg-primary text-white">
                                            <i class="bi bi-clipboard-check action-icon"></i>
                                            <h4>Raio X Empresarial</h4>
                                            <p>Avalie a maturidade estratégica da sua empresa com 62 perguntas</p>
                                            <a href="#" data-page="diagnostico-estrategico" class="btn btn-light">
                                                Iniciar Diagnóstico
                                            </a>
                                        </div>
                                    </div>
                                    <div class="col-md-4 mb-3">
                                        <div class="quick-action bg-success text-white">
                                            <i class="bi bi-graph-up action-icon"></i>
                                            <h4>Questionário de Gestão</h4>
                                            <p>Avalie seu nível de gestão com 11 categorias por cores</p>
                                            <a href="#" data-page="diagnostico-gestao" class="btn btn-light">
                                                Iniciar Questionário
                                            </a>
                                        </div>
                                    </div>
                                    <div class="col-md-4 mb-3">
                                        <div class="quick-action bg-info text-white">
                                            <i class="bi bi-building action-icon"></i>
                                            <h4>Diagnóstico Igreja</h4>
                                            <p>Avalie a saúde organizacional da igreja</p>
                                            <a href="#" data-page="diagnostico-igreja" class="btn btn-light">
                                                Iniciar Diagnóstico
                                            </a>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="row">
                    <div class="col-md-6">
                        <div class="card">
                            <div class="card-header">
                                <h5 class="card-title mb-0">Últimos Diagnósticos</h5>
                            </div>
                            <div class="card-body">
                                <div id="recentDiagnostics">
                                    <div class="text-center py-3">
                                        <div class="spinner-border spinner-border-sm text-primary"></div>
                                        <p class="mt-2 text-muted">Carregando...</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="col-md-6">
                        <div class="card">
                            <div class="card-header">
                                <h5 class="card-title mb-0">Próximas Ações</h5>
                            </div>
                            <div class="card-body">
                                <div id="nextActions">
                                    <div class="text-center py-3">
                                        <p class="text-muted">Nenhuma ação pendente</p>
                                        <a href="#" data-page="diagnostico-estrategico" class="btn btn-primary btn-sm">
                                            <i class="bi bi-plus"></i> Iniciar novo diagnóstico
                                        </a>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <style>
                .stat-card {
                    border: none;
                    transition: transform 0.3s;
                }
                .stat-card:hover {
                    transform: translateY(-5px);
                }
                .stat-icon {
                    width: 60px;
                    height: 60px;
                    border-radius: 15px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    margin: 0 auto 15px;
                    font-size: 24px;
                }
                .stat-value {
                    font-size: 32px;
                    font-weight: 700;
                    margin-bottom: 5px;
                    color: var(--dark);
                }
                .stat-label {
                    color: var(--gray);
                    font-size: 14px;
                }
                .quick-action {
                    border-radius: var(--border-radius);
                    padding: 25px;
                    height: 100%;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    text-align: center;
                    transition: transform 0.3s;
                }
                .quick-action:hover {
                    transform: translateY(-5px);
                }
                .action-icon {
                    font-size: 48px;
                    margin-bottom: 20px;
                    opacity: 0.9;
                }
                .quick-action h4 {
                    font-size: 20px;
                    margin-bottom: 10px;
                }
                .quick-action p {
                    flex: 1;
                    margin-bottom: 20px;
                    opacity: 0.9;
                    font-size: 15px;
                }
            </style>
        `;
    }
    // Novo método para diagnóstico igreja
    async loadIgrejaDiagnosticContent() {
        return `
            <div class="igreja-diagnostic">
                <div class="card">
                    <div class="card-header">
                        <h5 class="card-title mb-0">
                            <i class="bi bi-building me-2"></i>
                            Raio X da Igreja
                        </h5>
                    </div>
                    <div class="card-body">
                        <div class="alert alert-info">
                            <div class="d-flex align-items-center">
                                <i class="bi bi-info-circle me-2"></i>
                                <div>
                                    <strong>Instruções:</strong> Responda todas as perguntas com "Sim" ou "Não". O sistema analisará a saúde organizacional da igreja.
                                </div>
                            </div>
                        </div>
                        <div id="igrejaDiagnosticContent">
                            <div class="text-center py-5">
                                <div class="spinner-border text-primary" role="status"></div>
                                <p class="mt-3 text-muted">Carregando diagnóstico...</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    async loadAdminDashboardContent() {
        return `
            <div class="admin-dashboard">
                <div class="row mb-4">
                    <div class="col-md-3">
                        <div class="card stat-card">
                            <div class="card-body text-center">
                                <div class="stat-icon bg-primary">
                                    <i class="bi bi-building"></i>
                                </div>
                                <h3 class="stat-value" id="totalCompanies">0</h3>
                                <p class="stat-label">Empresas</p>
                            </div>
                        </div>
                    </div>
                    
                    <div class="col-md-3">
                        <div class="card stat-card">
                            <div class="card-body text-center">
                                <div class="stat-icon bg-success">
                                    <i class="bi bi-clipboard-check"></i>
                                </div>
                                <h3 class="stat-value" id="totalDiagnostics">0</h3>
                                <p class="stat-label">Diagnósticos</p>
                            </div>
                        </div>
                    </div>
                    
                    <div class="col-md-3">
                        <div class="card stat-card">
                            <div class="card-body text-center">
                                <div class="stat-icon bg-warning">
                                    <i class="bi bi-people"></i>
                                </div>
                                <h3 class="stat-value" id="activeUsers">0</h3>
                                <p class="stat-label">Usuários Ativos</p>
                            </div>
                        </div>
                    </div>
                    
                    <div class="col-md-3">
                        <div class="card stat-card">
                            <div class="card-body text-center">
                                <div class="stat-icon bg-info">
                                    <i class="bi bi-shield-check"></i>
                                </div>
                                <h3 class="stat-value" id="totalAdmins">0</h3>
                                <p class="stat-label">Administradores</p>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="row mb-4">
                    <div class="col-md-8">
                        <div class="card">
                            <div class="card-header d-flex justify-content-between align-items-center">
                                <h5 class="card-title mb-0">Empresas Recentes</h5>
                                <a href="#" data-page="empresas" class="btn btn-sm btn-outline-primary">
                                    Ver Todas
                                </a>
                            </div>
                            <div class="card-body">
                                <div id="recentCompanies">
                                    <div class="text-center py-3">
                                        <div class="spinner-border spinner-border-sm text-primary"></div>
                                        <p class="mt-2 text-muted">Carregando empresas...</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <div class="col-md-4">
                        <div class="card">
                            <div class="card-header">
                                <h5 class="card-title mb-0">Ações Rápidas</h5>
                            </div>
                            <div class="card-body">
                                <div class="d-grid gap-2">
                                    <a href="#" data-page="empresas" class="btn btn-primary">
                                        <i class="bi bi-plus-circle"></i> Nova Empresa
                                    </a>
                                    <a href="#" data-page="configuracoes" class="btn btn-outline-primary">
                                        <i class="bi bi-gear"></i> Configurações
                                    </a>
                                    <button class="btn btn-outline-success" onclick="app.exportAllData()">
                                        <i class="bi bi-download"></i> Exportar Dados
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="row">
                    <div class="col-12">
                        <div class="card">
                            <div class="card-header">
                                <h5 class="card-title mb-0">Estatísticas do Sistema</h5>
                            </div>
                            <div class="card-body">
                                <div class="row">
                                    <div class="col-md-6">
                                        <canvas id="systemChart" height="250"></canvas>
                                    </div>
                                    <div class="col-md-6">
                                        <div class="system-stats" id="systemStats">
                                            <div class="text-center py-3">
                                                <div class="spinner-border spinner-border-sm text-primary"></div>
                                                <p class="mt-2 text-muted">Carregando estatísticas...</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            
            <style>
                .admin-dashboard .stat-card {
                    border: none;
                    transition: transform 0.3s;
                }
                
                .admin-dashboard .stat-card:hover {
                    transform: translateY(-5px);
                }
                
                .system-stats .stat-item {
                    margin-bottom: 15px;
                    padding-bottom: 15px;
                    border-bottom: 1px solid var(--gray-light);
                }
                
                .system-stats .stat-item:last-child {
                    border-bottom: none;
                    margin-bottom: 0;
                    padding-bottom: 0;
                }
            </style>
        `;
    }

    async loadStrategicDiagnosticContent() {
        return `
            <div class="strategic-diagnostic">
                <div class="card">
                    <div class="card-header">
                        <h5 class="card-title mb-0">
                            <i class="bi bi-clipboard-check me-2"></i>
                            RAIO-X ESTRATÉGICO EMPRESARIAL APEX
                        </h5>
                    </div>
                    <div class="card-body">
                        <div class="alert alert-info">
                            <div class="d-flex align-items-center">
                                <i class="bi bi-info-circle me-2"></i>
                                <div>
                                    <strong>Instruções:</strong> Responda todas as 62 perguntas com "Sim" ou "Não". 
                                    Cada resposta "Sim" vale 1 ponto. O sistema analisará a maturidade estratégica 
                                    da sua empresa em 6 áreas diferentes.
                                </div>
                            </div>
                        </div>
                        
                        <div id="diagnosticContent">
                            <div class="text-center py-5">
                                <div class="spinner-border text-primary" role="status"></div>
                                <p class="mt-3 text-muted">Carregando diagnóstico...</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    async loadManagementDiagnosticContent() {
        return `
            <div class="management-diagnostic">
                <div class="card">
                    <div class="card-header">
                        <h5 class="card-title mb-0">
                            <i class="bi bi-graph-up me-2"></i>
                            Questionário de Nível de Gestão
                        </h5>
                    </div>
                    <div class="card-body">
                        <div class="alert alert-info">
                            <div class="d-flex align-items-center">
                                <i class="bi bi-info-circle me-2"></i>
                                <div>
                                    <strong>Instruções:</strong> Avalie cada uma das 11 categorias de gestão selecionando 
                                    uma cor: <span class="badge bg-danger">Vermelho</span> (Disfuncional), 
                                    <span class="badge bg-warning">Amarelo</span> (Em Desenvolvimento), 
                                    <span class="badge bg-success">Verde</span> (Alta Performance).
                                </div>
                            </div>
                        </div>
                        
                        <div id="managementContent">
                            <div class="text-center py-5">
                                <div class="spinner-border text-primary" role="status"></div>
                                <p class="mt-3 text-muted">Carregando questionário...</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    async loadReportsContent() {
        return `
            <div class="reports-page">
                <div class="card">
                    <div class="card-header">
                        <h5 class="card-title mb-0">
                            <i class="bi bi-file-earmark-text me-2"></i>
                            Relatórios e Exportação
                        </h5>
                    </div>
                    <div class="card-body">
                        <div class="row mb-4">
                            <div class="col-md-8">
                                <div class="card">
                                    <div class="card-body">
                                        <h5 class="mb-3">Seus Relatórios</h5>
                                        <div id="reportsList">
                                            <div class="text-center py-3">
                                                <div class="spinner-border spinner-border-sm text-primary"></div>
                                                <p class="mt-2 text-muted">Carregando relatórios...</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <div class="col-md-4">
                                <div class="card">
                                    <div class="card-body">
                                        <h5 class="mb-3">Opções de Exportação</h5>
                                        <div class="d-grid gap-2">
                                            <button class="btn btn-outline-primary" onclick="app.exportReport('pdf')">
                                                <i class="bi bi-file-earmark-pdf"></i> Exportar como PDF
                                            </button>
                                            <button class="btn btn-outline-success" onclick="app.exportReport('csv')">
                                                <i class="bi bi-file-earmark-spreadsheet"></i> Exportar como CSV
                                            </button>
                                            <button class="btn btn-outline-secondary" onclick="app.exportReport('excel')">
                                                <i class="bi bi-file-earmark-excel"></i> Exportar como Excel
                                            </button>
                                            <button class="btn btn-outline-dark" onclick="window.print()">
                                                <i class="bi bi-printer"></i> Imprimir Relatório
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                        
                        <div class="card">
                            <div class="card-header">
                                <h5 class="card-title mb-0">Visualização do Relatório</h5>
                            </div>
                            <div class="card-body">
                                <div id="reportViewer">
                                    <div class="text-center py-5">
                                        <i class="bi bi-file-earmark-text text-muted" style="font-size: 48px;"></i>
                                        <p class="mt-3 text-muted">Selecione um relatório para visualizar</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    async loadHistoryContent() {
        return `
            <div class="history-page">
                <div class="card">
                    <div class="card-header d-flex justify-content-between align-items-center">
                        <h5 class="card-title mb-0">
                            <i class="bi bi-clock-history me-2"></i>
                            Histórico de Diagnósticos
                        </h5>
                        <div class="btn-group" role="group">
                            <button type="button" class="btn btn-outline-primary btn-sm active" data-filter="all">
                                Todos
                            </button>
                            <button type="button" class="btn btn-outline-primary btn-sm" data-filter="strategic">
                                Estratégicos
                            </button>
                            <button type="button" class="btn btn-outline-primary btn-sm" data-filter="management">
                                Gestão
                            </button>
                            <button type="button" class="btn btn-outline-primary btn-sm" data-filter="igreja">
                                Igreja
                            </button>
                        </div>
                    </div>
                    <div class="card-body">
                        <div class="table-responsive">
                            <table class="table table-hover">
                                <thead>
                                    <tr>
                                        <th>Data</th>
                                        <th>Tipo</th>
                                        <th>Pontuação</th>
                                        <th>Nível</th>
                                        <th>Status</th>
                                        <th>Ações</th>
                                    </tr>
                                </thead>
                                <tbody id="historyTable">
                                    <tr>
                                        <td colspan="6" class="text-center py-5">
                                            <div class="spinner-border text-primary" role="status"></div>
                                            <p class="mt-3 text-muted">Carregando histórico...</p>
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                        
                        <div class="d-flex justify-content-between align-items-center mt-3">
                            <div class="text-muted">
                                Mostrando <span id="historyCount">0</span> diagnósticos
                            </div>
                            <nav>
                                <ul class="pagination mb-0">
                                    <li class="page-item disabled">
                                        <a class="page-link" href="#">Anterior</a>
                                    </li>
                                    <li class="page-item active">
                                        <a class="page-link" href="#">1</a>
                                    </li>
                                    <li class="page-item">
                                        <a class="page-link" href="#">2</a>
                                    </li>
                                    <li class="page-item">
                                        <a class="page-link" href="#">3</a>
                                    </li>
                                    <li class="page-item">
                                        <a class="page-link" href="#">Próxima</a>
                                    </li>
                                </ul>
                            </nav>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    async loadProfileContent() {
        return `
            <div class="profile-page">
                <div class="row">
                    <div class="col-md-4">
                        <div class="card">
                            <div class="card-body text-center">
                                <div class="profile-avatar mb-3">
                                    <div class="user-avatar-large">
                                        <span id="avatarInitials">US</span>
                                    </div>
                                </div>
                                <h4 id="profileName">Usuário</h4>
                                <p class="text-muted mb-3" id="profileEmail">usuario@empresa.com</p>
                                <p class="text-muted mb-0" id="profileCompany">Minha Empresa</p>
                                
                                <div class="profile-stats mt-4">
                                    <div class="row">
                                        <div class="col-6">
                                            <div class="stat-number" id="totalDiagnosticsProfile">0</div>
                                            <div class="stat-label">Diagnósticos</div>
                                        </div>
                                        <div class="col-6">
                                            <div class="stat-number" id="avgScoreProfile">0%</div>
                                            <div class="stat-label">Média</div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <div class="col-md-8">
                        <div class="card">
                            <div class="card-header">
                                <h5 class="card-title mb-0">Informações do Perfil</h5>
                            </div>
                            <div class="card-body">
                                <form id="profileForm">
                                    <div class="row mb-3">
                                        <div class="col-md-6">
                                            <label for="profileNameInput" class="form-label">Nome Completo</label>
                                            <input type="text" class="form-control" id="profileNameInput" required>
                                        </div>
                                        <div class="col-md-6">
                                            <label for="profileEmailInput" class="form-label">Email</label>
                                            <input type="email" class="form-control" id="profileEmailInput" required>
                                        </div>
                                    </div>
                                    
                                    <div class="row mb-3">
                                        <div class="col-md-6">
                                            <label for="profilePhone" class="form-label">Telefone</label>
                                            <input type="text" class="form-control" id="profilePhone">
                                        </div>
                                        <div class="col-md-6">
                                            <label for="profileRole" class="form-label">Cargo</label>
                                            <input type="text" class="form-control" id="profileRole">
                                        </div>
                                    </div>
                                    
                                    <div class="mb-3">
                                        <label for="profileCompanyInput" class="form-label">Empresa</label>
                                        <input type="text" class="form-control" id="profileCompanyInput" readonly>
                                    </div>
                                    
                                    <div class="d-flex justify-content-end gap-2">
                                        <button type="button" class="btn btn-outline-secondary" onclick="app.cancelProfileEdit()">
                                            Cancelar
                                        </button>
                                        <button type="submit" class="btn btn-primary">
                                            <i class="bi bi-save"></i> Salvar Alterações
                                        </button>
                                    </div>
                                </form>
                                
                                <hr class="my-4">
                                
                                <h5 class="mb-3">Alterar Senha</h5>
                                <form id="passwordForm">
                                    <div class="row mb-3">
                                        <div class="col-md-4">
                                            <label for="currentPassword" class="form-label">Senha Atual</label>
                                            <input type="password" class="form-control" id="currentPassword" required>
                                        </div>
                                        <div class="col-md-4">
                                            <label for="newPassword" class="form-label">Nova Senha</label>
                                            <input type="password" class="form-control" id="newPassword" required>
                                        </div>
                                        <div class="col-md-4">
                                            <label for="confirmPassword" class="form-label">Confirmar Senha</label>
                                            <input type="password" class="form-control" id="confirmPassword" required>
                                        </div>
                                    </div>
                                    
                                    <div class="d-flex justify-content-end">
                                        <button type="submit" class="btn btn-primary">
                                            <i class="bi bi-key"></i> Alterar Senha
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            
            <style>
                .user-avatar-large {
                    width: 120px;
                    height: 120px;
                    border-radius: 50%;
                    background: linear-gradient(135deg, var(--primary), var(--secondary));
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    margin: 0 auto;
                    color: white;
                    font-size: 36px;
                    font-weight: 700;
                }
                
                .profile-stats .stat-number {
                    font-size: 24px;
                    font-weight: 700;
                    color: var(--primary);
                }
                
                .profile-stats .stat-label {
                    font-size: 12px;
                    color: var(--gray);
                    text-transform: uppercase;
                    letter-spacing: 1px;
                }
            </style>
        `;
    }

    async loadCompaniesContent() {
        return `
            <div class="companies-page">
                <div class="card">
                    <div class="card-header d-flex justify-content-between align-items-center">
                        <h5 class="card-title mb-0">
                            <i class="bi bi-building me-2"></i>
                            Gestão de Empresas
                        </h5>
                        <button class="btn btn-primary" onclick="app.showNewCompanyModal()">
                            <i class="bi bi-plus-circle"></i> Nova Empresa
                        </button>
                    </div>
                    <div class="card-body">
                        <div class="row mb-4">
                            <div class="col-md-6">
                                <div class="input-group">
                                    <span class="input-group-text">
                                        <i class="bi bi-search"></i>
                                    </span>
                                    <input type="text" class="form-control" id="companySearch" placeholder="Pesquisar empresas...">
                                </div>
                            </div>
                            <div class="col-md-6">
                                <div class="d-flex justify-content-end gap-2">
                                    <select class="form-select" id="companyFilter" style="max-width: 200px;">
                                        <option value="all">Todas as empresas</option>
                                        <option value="active">Ativas</option>
                                        <option value="inactive">Inativas</option>
                                        <option value="with-diagnostics">Com diagnósticos</option>
                                    </select>
                                    <button class="btn btn-outline-primary" onclick="app.refreshCompanies()">
                                        <i class="bi bi-arrow-clockwise"></i>
                                    </button>
                                </div>
                            </div>
                        </div>
                        
                        <div class="table-responsive">
                            <table class="table table-hover">
                                <thead>
                                    <tr>
                                        <th>Empresa</th>
                                        <th>Documento</th>
                                        <th>Contato</th>
                                        <th>Diagnósticos</th>
                                        <th>Status</th>
                                        <th>Último Acesso</th>
                                        <th>Ações</th>
                                    </tr>
                                </thead>
                                <tbody id="companiesTable">
                                    <tr>
                                        <td colspan="7" class="text-center py-5">
                                            <div class="spinner-border text-primary" role="status"></div>
                                            <p class="mt-3 text-muted">Carregando empresas...</p>
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                        
                        <div class="d-flex justify-content-between align-items-center mt-3">
                            <div class="text-muted">
                                Mostrando <span id="companiesCount">0</span> empresas
                            </div>
                            <nav>
                                <ul class="pagination mb-0">
                                    <li class="page-item disabled">
                                        <a class="page-link" href="#">Anterior</a>
                                    </li>
                                    <li class="page-item active">
                                        <a class="page-link" href="#">1</a>
                                    </li>
                                    <li class="page-item">
                                        <a class="page-link" href="#">2</a>
                                    </li>
                                    <li class="page-item">
                                        <a class="page-link" href="#">3</a>
                                    </li>
                                    <li class="page-item">
                                        <a class="page-link" href="#">Próxima</a>
                                    </li>
                                </ul>
                            </nav>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    async loadAdminsContent() {
        return `
            <div class="admins-page">
                <div class="card">
                    <div class="card-header d-flex justify-content-between align-items-center">
                        <h5 class="card-title mb-0">
                            <i class="bi bi-shield-lock me-2"></i>
                            Gestão de Administradores
                        </h5>
                        <div class="d-flex gap-2">
                            <span class="badge bg-warning text-dark" id="superadminBadge" style="display:none;">
                                <i class="bi bi-stars"></i> Superadmin
                            </span>
                            <button class="btn btn-primary" onclick="adminFunctions.showNewAdminModal()">
                                <i class="bi bi-person-plus"></i> Novo Administrador
                            </button>
                        </div>
                    </div>
                    <div class="card-body">
                        <div class="row mb-4">
                            <div class="col-md-6">
                                <div class="input-group">
                                    <span class="input-group-text">
                                        <i class="bi bi-search"></i>
                                    </span>
                                    <input type="text" class="form-control" id="adminSearch" placeholder="Pesquisar administradores...">
                                </div>
                            </div>
                            <div class="col-md-6 d-flex justify-content-end gap-2">
                                <select class="form-select" id="adminFilter" style="max-width: 200px;">
                                    <option value="all">Todos</option>
                                    <option value="superadmin">Superadmins</option>
                                    <option value="admin">Admins</option>
                                    <option value="auditor">Auditores</option>
                                    <option value="active">Ativos</option>
                                    <option value="inactive">Inativos</option>
                                </select>
                                <button class="btn btn-outline-primary" onclick="adminFunctions.loadAdmins()">
                                    <i class="bi bi-arrow-clockwise"></i>
                                </button>
                            </div>
                        </div>

                        <div class="table-responsive">
                            <table class="table table-hover">
                                <thead>
                                    <tr>
                                        <th>Nome</th>
                                        <th>Email</th>
                                        <th>Nível</th>
                                        <th>Status</th>
                                        <th>Último Login</th>
                                        <th>Ações</th>
                                    </tr>
                                </thead>
                                <tbody id="adminsTable">
                                    <tr>
                                        <td colspan="6" class="text-center py-4">
                                            <div class="spinner-border text-primary" role="status"></div>
                                            <p class="mt-3 text-muted">Carregando administradores...</p>
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    async loadSettingsContent() {
        return `
            <div class="settings-page">
                <div class="card">
                    <div class="card-header">
                        <h5 class="card-title mb-0">
                            <i class="bi bi-gear me-2"></i>
                            Configurações do Sistema
                        </h5>
                    </div>
                    <div class="card-body">
                        <div class="row">
                            <div class="col-md-3">
                                <div class="list-group" id="settingsMenu">
                                    <a href="#" class="list-group-item list-group-item-action active" data-settings="general">
                                        <i class="bi bi-sliders me-2"></i> Geral
                                    </a>
                                    <a href="#" class="list-group-item list-group-item-action" data-settings="email">
                                        <i class="bi bi-envelope me-2"></i> Email
                                    </a>
                                    <a href="#" class="list-group-item list-group-item-action" data-settings="diagnostic">
                                        <i class="bi bi-clipboard-check me-2"></i> Diagnósticos
                                    </a>
                                    <a href="#" class="list-group-item list-group-item-action" data-settings="security">
                                        <i class="bi bi-shield-check me-2"></i> Segurança
                                    </a>
                                    <a href="#" class="list-group-item list-group-item-action" data-settings="backup">
                                        <i class="bi bi-cloud-arrow-down me-2"></i> Backup
                                    </a>
                                </div>
                            </div>
                            
                            <div class="col-md-9">
                                <div id="settingsContent">
                                    <div class="settings-section" id="generalSettings">
                                        <h5 class="mb-4">Configurações Gerais</h5>
                                        <form id="generalForm">
                                            <div class="row mb-3">
                                                <div class="col-md-6">
                                                    <label for="systemName" class="form-label">Nome do Sistema</label>
                                                    <input type="text" class="form-control" id="systemName" value="RAIO-X ESTRATÉGICO EMPRESARIAL APEX">
                                                </div>
                                                <div class="col-md-6">
                                                    <label for="systemEmail" class="form-label">Email do Sistema</label>
                                                    <input type="email" class="form-control" id="systemEmail" value="rafaelprata@apexbusiness.pro">
                                                </div>
                                            </div>
                                            
                                            <div class="row mb-3">
                                                <div class="col-md-6">
                                                    <label for="timezone" class="form-label">Fuso Horário</label>
                                                    <select class="form-select" id="timezone">
                                                        <option value="America/Sao_Paulo" selected>Brasília (GMT-3)</option>
                                                        <option value="America/New_York">Nova York (GMT-5)</option>
                                                        <option value="Europe/London">Londres (GMT+0)</option>
                                                    </select>
                                                </div>
                                                <div class="col-md-6">
                                                    <label for="language" class="form-label">Idioma</label>
                                                    <select class="form-select" id="language">
                                                        <option value="pt-BR" selected>Português (Brasil)</option>
                                                        <option value="en-US">Inglês (EUA)</option>
                                                        <option value="es-ES">Espanhol</option>
                                                    </select>
                                                </div>
                                            </div>
                                            
                                            <div class="mb-3">
                                                <label for="systemLogo" class="form-label">Logo do Sistema</label>
                                                <input type="file" class="form-control" id="systemLogo" accept="image/*">
                                                <small class="text-muted">Formatos suportados: JPG, PNG, SVG. Tamanho máximo: 2MB</small>
                                            </div>
                                            
                                            <div class="d-flex justify-content-end">
                                                <button type="submit" class="btn btn-primary">
                                                    <i class="bi bi-save"></i> Salvar Configurações
                                                </button>
                                            </div>
                                        </form>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            
            <style>
                .settings-page .list-group-item {
                    border: none;
                    border-left: 4px solid transparent;
                    border-radius: 0;
                    padding: 12px 20px;
                }
                
                .settings-page .list-group-item.active {
                    background: #f8fafc;
                    border-left-color: var(--primary);
                    color: var(--primary);
                    font-weight: 600;
                }
                
                .settings-page .list-group-item:not(.active):hover {
                    background: #f1f5f9;
                }
                
                .settings-section {
                    display: none;
                }
                
                .settings-section.active {
                    display: block;
                }
            </style>
        `;
    }

    // ========== INICIALIZAÇÃO DE SCRIPTS ESPECÍFICOS ==========

    initPageScripts(page) {
        switch(page) {
            case 'dashboard':
            case 'cliente':
                this.initDashboardScripts();
                break;
            case 'admin':
                this.initAdminDashboardScripts();
                break;
            case 'diagnostico-estrategico':
                // Redireciona para a página completa (com scripts inline que carregam as perguntas)
                window.location.href = 'diagnostico-estrategico.html';
                break;
            case 'diagnostico-gestao':
                // Redireciona para a página completa (com scripts inline que carregam as perguntas)
                window.location.href = 'diagnostico-gestao.html';
                break;
            case 'relatorios':
                this.initReportsScripts();
                break;
            case 'historico':
                this.initHistoryScripts();
                break;
            case 'perfil':
                this.initProfileScripts();
                break;
            case 'empresas':
                this.initCompaniesScripts();
                break;
            case 'usuarios':
                this.initAdminsScripts();
                break;
            case 'configuracoes':
                this.initSettingsScripts();
                break;
        }
    }

    initDashboardScripts() {
        this.ensureAuthReady();
        // Carrega dados do dashboard
        this.loadDashboardData();
        
        // Adiciona eventos aos botões de ação rápida
        setTimeout(() => {
            const quickActions = document.querySelectorAll('.quick-action a');
            quickActions.forEach(action => {
                action.addEventListener('click', (e) => {
                    if (action.getAttribute('data-page')) {
                        e.preventDefault();
                        this.navigateTo(action.getAttribute('data-page'));
                    }
                });
            });
        }, 100);
    }

    async loadDashboardData() {
        await this.ensureAuthReady();
        if (!window.api) {
            console.error('API não disponível, aguardando inicialização...');
            setTimeout(() => this.loadDashboardData(), 500);
            return;
        }
        
        try {
            const companyId = auth.user?.companyId || null;
            const stats = await window.api.getDashboardStats(companyId);
            if (stats.success) {
                // Normaliza formato: backend retorna stats.stats.*
                const s = stats.stats || stats.data || {};

                // Mapeia campos possíveis
                const strategicCount = s.strategicCount ?? s.strategicDiagnostics ?? 0;
                const managementCount = s.managementCount ?? s.managementDiagnostics ?? 0;
                const avgStrategic = s.avgStrategic ?? s.strategicAvgScore ?? 0;
                const avgManagement = s.avgManagement ?? s.managementAvgScore ?? null;

                // Deriva nível de gestão se não vier do backend
                const managementLevel = s.managementLevel ?? (typeof avgManagement === 'number'
                    ? (avgManagement >= 41 ? 'Excelente' : avgManagement >= 21 ? 'Atenção' : 'Urgente')
                    : '-');

                document.getElementById('strategicCount').textContent = strategicCount;
                document.getElementById('managementCount').textContent = managementCount;
                document.getElementById('avgScore').textContent = `${avgStrategic || 0}%`;
                document.getElementById('managementLevel').textContent = managementLevel;
            }
            
            // Carrega últimos diagnósticos
            this.loadRecentDiagnostics();
            
        } catch (error) {
            console.error('Erro ao carregar dados do dashboard:', error);
        }
    }

    async loadRecentDiagnostics() {
        const container = document.getElementById('recentDiagnostics');
        if (container) {
            container.innerHTML = `
                <div class="text-center py-3">
                    <div class="spinner-border spinner-border-sm text-primary"></div>
                    <p class="mt-2 text-muted">Carregando últimos diagnósticos...</p>
                </div>
            `;

            // Aguarda API ficar disponível
            if (!window.api) {
                setTimeout(() => this.loadRecentDiagnostics(), 500);
                return;
            }

            try {
                const companyId = auth.user?.companyId || null;
                const [strategic, management] = await Promise.all([
                    api.getStrategicHistory(companyId),
                    api.getManagementHistory(companyId)
                ]);

                const diagnostics = [];

                if (strategic?.success && Array.isArray(strategic.history)) {
                    strategic.history.forEach(item => {
                        diagnostics.push({
                            type: 'Estratégico',
                            date: item.date,
                            score: item.score,
                            level: item.level,
                            percentage: item.percentage,
                            status: item.status || 'completed'
                        });
                    });
                }

                if (management?.success && Array.isArray(management.history)) {
                    management.history.forEach(item => {
                        diagnostics.push({
                            type: 'Gestão',
                            date: item.date,
                            score: item.score,
                            level: item.color?.toUpperCase?.() || item.color || 'AMARELO',
                            percentage: null,
                            status: item.status || 'completed'
                        });
                    });
                }

                if (diagnostics.length === 0) {
                    container.innerHTML = `
                        <div class="alert alert-info mb-0">
                            <div class="d-flex align-items-center">
                                <i class="bi bi-info-circle me-2"></i>
                                <div>Nenhum diagnóstico salvo ainda.</div>
                            </div>
                        </div>
                    `;
                    return;
                }

                diagnostics.sort((a, b) => new Date(b.date) - new Date(a.date));

                const formatDate = (date) => {
                    if (api && typeof api.formatDate === 'function') {
                        return api.formatDate(date, 'pt-BR');
                    }
                    return new Date(date).toLocaleDateString('pt-BR');
                };

                container.innerHTML = `
                    <div class="list-group list-group-flush">
                        ${diagnostics.slice(0, 5).map(diag => `
                            <div class="list-group-item">
                                <div class="d-flex justify-content-between align-items-center">
                                    <div>
                                        <div class="fw-bold">${diag.type}</div>
                                        <small class="text-muted">${formatDate(diag.date)}</small>
                                    </div>
                                    <div class="text-end">
                                        <span class="badge bg-${diag.type === 'Gestão' ? 'secondary' : 'primary'} me-2">${diag.type}</span>
                                        ${diag.percentage !== null && diag.percentage !== undefined
                                            ? `<span class="badge bg-success">${diag.percentage}%</span>`
                                            : `<span class="badge bg-${diag.level === 'VERDE' ? 'success' : diag.level === 'VERMELHO' ? 'danger' : 'warning'}">${diag.level}</span>`
                                        }
                                        <div class="small text-muted mt-1">Score: ${diag.score ?? '-'} ${diag.percentage ? '/ 62' : ''}</div>
                                    </div>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                `;

            } catch (error) {
                console.error('Erro ao carregar diagnósticos recentes:', error);
                container.innerHTML = `
                    <div class="alert alert-danger">
                        <div class="d-flex align-items-center">
                            <i class="bi bi-exclamation-triangle me-2"></i>
                            <div>Erro ao carregar diagnósticos: ${error.message}</div>
                        </div>
                    </div>
                `;
            }
        }
    }

    // Métodos stub para outras inicializações
    initAdminDashboardScripts() {
        console.log('Inicializando scripts do admin dashboard');

        (async () => {
            try {
                await this.ensureAuthReady();

                // Carrega empresas
                if (window.api && typeof api.getCompanies === 'function') {
                    const companies = await api.getCompanies();
                    if (companies && companies.success) {
                        const count = companies.count ?? (Array.isArray(companies.companies) ? companies.companies.length : 0);
                        const el = document.getElementById('totalCompanies');
                        if (el) el.textContent = count;

                        const container = document.getElementById('recentCompanies');
                        if (container) {
                            if (Array.isArray(companies.companies) && companies.companies.length > 0) {
                                let html = `
                                    <table class="table table-hover">
                                        <thead>
                                            <tr>
                                                <th>Empresa</th>
                                                <th>Documento</th>
                                                <th>Status</th>
                                                <th>Ações</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                `;

                                companies.companies.slice(0,5).forEach(company => {
                                    html += `
                                        <tr>
                                            <td>
                                                <div class="d-flex align-items-center">
                                                    <div class="company-icon bg-primary rounded-circle d-flex align-items-center justify-content-center me-2" style="width:32px;height:32px;">
                                                        <i class="bi bi-building text-white" style="font-size:14px"></i>
                                                    </div>
                                                    <div>
                                                        <strong>${company.name || company.Nome || company.nome || ''}</strong><br>
                                                        <small class="text-muted">${company.email || company.Email || ''}</small>
                                                    </div>
                                                </div>
                                            </td>
                                            <td>${company.documentType || company.DocTipo || ''} ${company.documentNumber || company.DocNumero || ''}</td>
                                            <td>
                                                <span class="badge bg-${company.status === 'active' || company.Status === 'active' ? 'success' : 'danger'}">
                                                    ${company.status === 'active' || company.Status === 'active' ? 'Ativo' : 'Inativo'}
                                                </span>
                                            </td>
                                            <td>
                                                <button class="btn btn-sm btn-outline-primary" onclick="alert('Visualizar empresa em breve')">
                                                    <i class="bi bi-eye"></i>
                                                </button>
                                            </td>
                                        </tr>
                                    `;
                                });

                                html += `
                                        </tbody>
                                    </table>
                                `;

                                container.innerHTML = html;
                            } else {
                                container.innerHTML = `<div class="text-muted small">Nenhuma empresa encontrada</div>`;
                            }
                        }
                    }
                }

                // Carrega diagnósticos (totais)
                if (window.api && typeof api.getAllDiagnostics === 'function') {
                    const diagnostics = await api.getAllDiagnostics();
                    if (diagnostics && diagnostics.success) {
                        const el = document.getElementById('totalDiagnostics');
                        if (el) el.textContent = diagnostics.count ?? (Array.isArray(diagnostics.diagnostics) ? diagnostics.diagnostics.length : 0);
                    }
                }

                // Carrega administradores
                if (window.api && typeof api.getAdmins === 'function') {
                    const admins = await api.getAdmins();
                    if (admins && admins.success) {
                        const el = document.getElementById('totalAdmins');
                        if (el) el.textContent = admins.count ?? (Array.isArray(admins.admins) ? admins.admins.length : 0);
                    }
                }

                // Carrega estatísticas do sistema (se disponível)
                if (window.api && typeof api.getDashboardStats === 'function') {
                    const stats = await api.getDashboardStats();
                    if (stats && stats.success) {
                        const s = stats.stats || stats.data || {};
                        const elUsers = document.getElementById('activeUsers');
                        if (elUsers) elUsers.textContent = s.usersActive ?? s.usuariosAtivos ?? s.usuarios ?? 0;

                        // Atualiza systemStats container
                        const systemStats = document.getElementById('systemStats');
                        if (systemStats) {
                            systemStats.innerHTML = `
                                <div class="stat-item"><strong>Diagnósticos Estratégicos:</strong> ${s.diagnosticStrategicCount ?? s.strategicDiagnostics ?? 0}</div>
                                <div class="stat-item"><strong>Diagnósticos de Gestão:</strong> ${s.diagnosticManagementCount ?? s.managementDiagnostics ?? 0}</div>
                                <div class="stat-item"><strong>Usuários Ativos:</strong> ${s.usersActive ?? s.usuariosAtivos ?? 0}</div>
                            `;
                        }
                    }
                }

            } catch (error) {
                console.error('Erro ao carregar admin dashboard:', error);
            }
        })();
    }
    
    initStrategicDiagnosticScripts() {
        console.log('Inicializando scripts do diagnóstico estratégico');
        // Implementar
    }
    
    initManagementDiagnosticScripts() {
        console.log('Inicializando scripts do diagnóstico de gestão');
        // Implementar
    }
    
    initReportsScripts() {
        console.log('Inicializando scripts de relatórios');
        this.loadReportsList();
    }

    async loadReportsList() {
        const list = document.getElementById('reportsList');
        if (!list) return;

        list.innerHTML = `
            <div class="text-center py-4">
                <div class="spinner-border spinner-border-sm text-primary"></div>
                <p class="mt-2 text-muted">Carregando relatórios...</p>
            </div>
        `;

        try {
            await this.ensureAuthReady();
            const companyId = auth.user?.companyId || null;
            const [strategic, management] = await Promise.all([
                api.getStrategicHistory(companyId),
                api.getManagementHistory(companyId)
            ]);

            let reports = [];

            if (strategic?.success && Array.isArray(strategic.history)) {
                strategic.history.forEach(item => {
                    reports.push({
                        id: item.id,
                        type: 'Estratégico',
                        date: item.date,
                        score: item.score,
                        title: `Raio X Empresarial - ${new Date(item.date).toLocaleDateString('pt-BR')}`
                    });
                });
            }

            if (management?.success && Array.isArray(management.history)) {
                management.history.forEach(item => {
                    reports.push({
                        id: item.id,
                        type: 'Gestão',
                        date: item.date,
                        score: item.percentage ? `${item.percentage}%` : (item.score ?? '-'),
                        title: `Raio X de Gestão - ${new Date(item.date).toLocaleDateString('pt-BR')}`
                    });
                });
            }

            reports.sort((a, b) => new Date(b.date) - new Date(a.date));

            if (!reports.length) {
                list.innerHTML = `
                    <div class="alert alert-info mb-0">
                        <i class="bi bi-info-circle me-2"></i>
                        Nenhum relatório disponível.
                    </div>
                `;
                return;
            }

            list.innerHTML = `
                <div class="list-group list-group-flush">
                    ${reports.map(r => `
                        <a href="#" class="list-group-item list-group-item-action" onclick="app.viewReport('${r.type}', '${r.id}'); return false;">
                            <div class="d-flex w-100 justify-content-between">
                                <h6 class="mb-1">${r.title}</h6>
                                <small class="text-muted">${new Date(r.date).toLocaleDateString('pt-BR')}</small>
                            </div>
                            <p class="mb-1">
                                <span class="badge bg-${r.type === 'Estratégico' ? 'primary' : 'secondary'}">${r.type}</span>
                                ${r.score ? `<span class=\"badge bg-info ms-2\">Score: ${r.score}</span>` : ''}
                            </p>
                        </a>
                    `).join('')}
                </div>
            `;

        } catch (error) {
            console.error('Erro ao carregar relatórios:', error);
            list.innerHTML = `
                <div class="alert alert-danger">
                    <i class="bi bi-exclamation-triangle me-2"></i>
                    Erro ao carregar relatórios: ${error.message}
                </div>
            `;
        }
    }

    viewReport(type, id) {
        const viewer = document.getElementById('reportViewer');
        if (!viewer) return;

        // Marca relatório selecionado para ações (export/print)
        this.selectedReport = { id, type };

        viewer.innerHTML = `
            <div class="text-center py-4">
                <div class="spinner-border text-primary" role="status"></div>
                <p class="mt-2 text-muted">Carregando relatório...</p>
            </div>
        `;

        (async () => {
            try {
                await this.ensureAuthReady();
                const companyId = auth.user?.companyId || null;

                // Busca histórico correspondente e encontra o item pelo id
                let data = null;
                let title = '';
                let date = '';
                let score = '-';
                let level = '-';
                let analysis = null;
                let areas = null;
                let recommendations = null;

                if (type === 'Estratégico' || type === 'strategic') {
                    const res = await api.getStrategicHistory(companyId);
                    if (res && res.success && Array.isArray(res.history)) {
                        data = res.history.find(it => String(it.id) === String(id));
                    }
                    title = data?.title || data?.Nome || 'Raio X Empresarial';
                    date = data?.date || data?.Data || data?.createdAt || '';
                    score = data?.score ?? data?.PontuacaoTotal ?? data?.Score_Porcentagem ?? data?.pontuacao ?? '-';
                    level = data?.level || data?.Nivel || data?.Nivel_Geral || '-';
                    analysis = data?.recommendations || data?.Recomendacoes_JSON || data?.Analise_JSON || data?.analise || data?.devolutiva || data?.Devolutiva || null;
                } else if (type === 'Gestão' || type === 'management') {
                    const res = await api.getManagementHistory(companyId);
                    if (res && res.success && Array.isArray(res.history)) {
                        data = res.history.find(it => String(it.id) === String(id));
                    }
                    title = data?.title || data?.Nome || 'Raio X de Gestão';
                    date = data?.date || data?.Data || data?.createdAt || '';
                    score = data?.percentage ? `${data.percentage}%` : (data?.score ?? '-');
                    level = data?.level || data?.color || data?.Nivel || data?.Nivel_Geral || '-';
                    analysis = data?.recommendations || data?.Recomendacoes_JSON || data?.Analise_JSON || data?.analise || data?.devolutiva || data?.Devolutiva || null;
                } else if (type === 'Igreja' || type === 'igreja') {
                    const res = await api.getIgrejaHistory(companyId);
                    if (res && res.success && Array.isArray(res.history)) {
                        data = res.history.find(it => String(it.id) === String(id));
                    }
                    title = 'Diagnóstico Igreja';
                    date = data?.date || data?.Data || data?.createdAt || '';
                    score = data?.score ?? data?.PontuacaoTotal ?? '-';
                    level = data?.level || data?.Nivel || '-';
                    analysis = data?.devolutiva || data?.Devolutiva || null;
                    areas = data?.areas || data?.Areas_JSON || null;
                    recommendations = data?.recommendations || data?.Recomendacoes_JSON || null;
                } else {
                    // Tenta buscar em todos
                    const [s, m, i] = await Promise.all([
                        api.getStrategicHistory(companyId),
                        api.getManagementHistory(companyId),
                        api.getIgrejaHistory(companyId)
                    ]);
                    if (s && s.success && Array.isArray(s.history)) data = s.history.find(it => String(it.id) === String(id)) || data;
                    if (!data && m && m.success && Array.isArray(m.history)) data = m.history.find(it => String(it.id) === String(id)) || data;
                    if (!data && i && i.success && Array.isArray(i.history)) data = i.history.find(it => String(it.id) === String(id)) || data;
                    // Detecta tipo
                    if (data && data.type === 'Igreja') {
                        title = 'Diagnóstico Igreja';
                        date = data?.date || data?.Data || data?.createdAt || '';
                        score = data?.score ?? data?.PontuacaoTotal ?? '-';
                        level = data?.level || data?.Nivel || '-';
                        analysis = data?.devolutiva || data?.Devolutiva || null;
                        areas = data?.areas || data?.Areas_JSON || null;
                        recommendations = data?.recommendations || data?.Recomendacoes_JSON || null;
                    } else if (data && data.type === 'Gestão') {
                        title = data?.title || data?.Nome || 'Raio X de Gestão';
                        date = data?.date || data?.Data || data?.createdAt || '';
                        score = data?.percentage ? `${data.percentage}%` : (data?.score ?? '-');
                        level = data?.level || data?.color || data?.Nivel || data?.Nivel_Geral || '-';
                        analysis = data?.recommendations || data?.Recomendacoes_JSON || data?.Analise_JSON || data?.analise || data?.devolutiva || data?.Devolutiva || null;
                    } else {
                        title = data?.title || data?.Nome || 'Raio X Empresarial';
                        date = data?.date || data?.Data || data?.createdAt || '';
                        score = data?.score ?? data?.PontuacaoTotal ?? data?.Score_Porcentagem ?? data?.pontuacao ?? '-';
                        level = data?.level || data?.Nivel || data?.Nivel_Geral || '-';
                        analysis = data?.recommendations || data?.Recomendacoes_JSON || data?.Analise_JSON || data?.analise || data?.devolutiva || data?.Devolutiva || null;
                    }
                }

                // Normaliza análise: se for JSON string, tenta parsear
                let analysisHtml = '';
                if (analysis) {
                    if (typeof analysis === 'string') {
                        try {
                            const parsed = JSON.parse(analysis);
                            analysisHtml = typeof parsed === 'string' ? parsed : JSON.stringify(parsed, null, 2);
                            analysisHtml = '<pre style="white-space:pre-wrap;">' + analysisHtml + '</pre>';
                        } catch (e) {
                            analysisHtml = '<div>' + analysis + '</div>';
                        }
                    } else if (typeof analysis === 'object') {
                        analysisHtml = '<pre style="white-space:pre-wrap;">' + JSON.stringify(analysis, null, 2) + '</pre>';
                    } else {
                        analysisHtml = '<div>' + String(analysis) + '</div>';
                    }
                } else {
                    analysisHtml = '<div class="text-muted">Nenhuma análise disponível.</div>';
                }

                // Áreas e recomendações para Igreja
                let areasHtml = '';
                if (areas) {
                    let parsedAreas = areas;
                    if (typeof areas === 'string') {
                        try { parsedAreas = JSON.parse(areas); } catch (e) {}
                    }
                    if (Array.isArray(parsedAreas) && parsedAreas.length) {
                        areasHtml = '<h6 class="mt-3">Áreas Críticas</h6><ul>' + parsedAreas.map(a => `<li>${a.name || a.area || '-'}: ${a.percentage || a.score || 0}% ${a.level ? '('+a.level+')' : ''}</li>`).join('') + '</ul>';
                    }
                }
                let recHtml = '';
                if (recommendations) {
                    let parsedRec = recommendations;
                    if (typeof recommendations === 'string') {
                        try { parsedRec = JSON.parse(recommendations); } catch (e) {}
                    }
                    if (Array.isArray(parsedRec) && parsedRec.length) {
                        recHtml = '<h6 class="mt-3">Recomendações</h6><ul>' + parsedRec.map(r => `<li>${r}</li>`).join('') + '</ul>';
                    }
                }

                // Insere conteúdo no viewer

                viewer.innerHTML = `
                    <div class="report-card">
                        <div class="d-flex justify-content-between align-items-start mb-3">
                            <div>
                                <h5 class="mb-1">${title}</h5>
                                <div class="text-muted small">${new Date(date).toLocaleString ? new Date(date).toLocaleString('pt-BR') : date}</div>
                            </div>
                            <div class="text-end">
                                <div><strong>Score:</strong> ${score}</div>
                                <div><strong>Nível:</strong> ${level}</div>
                            </div>
                        </div>

                        <div class="card mb-3 p-3">
                            <h6>Análise&nbsp;IA</h6>
                            <div>${analysisHtml}</div>
                            ${areasHtml}
                            ${recHtml}
                        </div>

                        <div class="d-flex gap-2">
                            <button class="btn btn-primary" onclick="app.exportReport('pdf')"><i class="bi bi-file-earmark-pdf"></i> Exportar PDF</button>
                            <button class="btn btn-success" onclick="app.exportReport('csv')"><i class="bi bi-file-earmark-spreadsheet"></i> Exportar CSV</button>
                            <button class="btn btn-secondary" onclick="app.exportReport('excel')"><i class="bi bi-file-earmark-excel"></i> Exportar Excel</button>
                            <button class="btn btn-outline-dark" onclick="window.print()"><i class="bi bi-printer"></i> Imprimir</button>
                            <button class="btn btn-info" onclick="app.sendReportByEmail()"><i class="bi bi-envelope"></i> Enviar por E-mail</button>
                        </div>
                    </div>
                `;


            } catch (error) {
                console.error('Erro ao renderizar relatório:', error);
                viewer.innerHTML = `<div class="alert alert-danger">Erro ao carregar relatório: ${error.message}</div>`;
            }
        })();
    }

    // Envia o relatório selecionado por e-mail (simulação)
    async sendReportByEmail() {
        const report = this.selectedReport;
        if (!report || !report.id) {
            if (window.api && api.showError) {
                api.showError(document.body, 'Selecione um relatório antes de enviar.');
            } else {
                alert('Selecione um relatório antes de enviar.');
            }
            return;
        }
        try {
            if (window.api && api.showSuccess) api.showSuccess('Enviando relatório por e-mail...');
            // Simulação de envio (substitua por chamada real à API se necessário)
            await new Promise(resolve => setTimeout(resolve, 1500));
            if (window.api && api.showSuccess) api.showSuccess('Relatório enviado para o e-mail cadastrado!');
            else alert('Relatório enviado para o e-mail cadastrado!');
        } catch (error) {
            if (window.api && api.showError) api.showError(document.body, 'Erro ao enviar relatório por e-mail');
            else alert('Erro ao enviar relatório por e-mail');
        }
    }
    
    initHistoryScripts() {
        console.log('Inicializando scripts de histórico');
        // Adiciona filtros
        const filterButtons = document.querySelectorAll('[data-filter]');
        filterButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                filterButtons.forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.loadHistoryTable(e.target.dataset.filter || 'all');
            });
        });
        // Carrega tabela inicial
        this.loadHistoryTable('all');
    }

    async loadHistoryTable(filter = 'all') {
        const tableBody = document.getElementById('historyTable');
        const countElement = document.getElementById('historyCount');
        if (!tableBody) return;

        tableBody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center py-3">
                    <div class="spinner-border spinner-border-sm text-primary"></div>
                    <p class="mt-2 text-muted">Carregando histórico...</p>
                </td>
            </tr>
        `;

        try {
            await this.ensureAuthReady();
            const companyId = auth.user?.companyId || null;
            const [strategic, management] = await Promise.all([
                api.getStrategicHistory(companyId),
                api.getManagementHistory(companyId)
            ]);

            let all = [];

            if (strategic?.success && Array.isArray(strategic.history)) {
                strategic.history.forEach(item => {
                    all.push({
                        id: item.id,
                        type: 'Estratégico',
                        date: item.date,
                        score: item.score,
                        level: item.level || '-',
                        status: item.status || 'concluído'
                    });
                });
            }

            if (management?.success && Array.isArray(management.history)) {
                management.history.forEach(item => {
                    all.push({
                        id: item.id,
                        type: 'Gestão',
                        date: item.date,
                        score: item.percentage ? `${item.percentage}%` : (item.score ?? '-'),
                        level: item.level || item.color || '-',
                        status: item.status || 'concluído'
                    });
                });
            }

            if (filter === 'strategic') all = all.filter(d => d.type === 'Estratégico');
            if (filter === 'management') all = all.filter(d => d.type === 'Gestão');

            all.sort((a, b) => new Date(b.date) - new Date(a.date));

            if (countElement) countElement.textContent = all.length;

            if (!all.length) {
                tableBody.innerHTML = `
                    <tr>
                        <td colspan="6" class="text-center py-4 text-muted">Nenhum diagnóstico encontrado</td>
                    </tr>
                `;
                return;
            }

            const formatDate = (date) => {
                try {
                    return new Date(date).toLocaleDateString('pt-BR', {
                        day: '2-digit', month: '2-digit', year: 'numeric',
                        hour: '2-digit', minute: '2-digit'
                    });
                } catch (e) {
                    return date || '-';
                }
            };

            tableBody.innerHTML = all.map(d => `
                <tr>
                    <td>${formatDate(d.date)}</td>
                    <td><span class="badge bg-${d.type === 'Estratégico' ? 'primary' : 'secondary'}">${d.type}</span></td>
                    <td><strong>${d.score ?? '-'}</strong></td>
                    <td>${d.level ?? '-'}</td>
                    <td>${d.status ?? '-'}</td>
                    <td>
                        <button class="btn btn-sm btn-outline-primary" onclick="alert('Visualização em breve');">Ver</button>
                    </td>
                </tr>
            `).join('');

        } catch (error) {
            console.error('Erro ao carregar histórico:', error);
            tableBody.innerHTML = `
                <tr>
                    <td colspan="6" class="text-center py-4 text-danger">Erro ao carregar histórico: ${error.message}</td>
                </tr>
            `;
        }
    }
    
    async initProfileScripts() {
        console.log('Inicializando scripts de perfil');
        await this.ensureAuthReady();
        
        // Aguarda DOM estar pronto
        setTimeout(async () => {
            try {
                // Carrega dados do perfil do localStorage
                const userData = JSON.parse(localStorage.getItem('user_data') || sessionStorage.getItem('user_data') || '{}');
                
                // Atualiza informações do usuário na interface
                if (userData.name) {
                    document.getElementById('profileName').textContent = userData.name;
                    document.getElementById('profileNameInput').value = userData.name;
                    const initials = userData.name
                        .split(' ')
                        .map(n => n[0])
                        .join('')
                        .toUpperCase()
                        .substring(0, 2);
                    document.getElementById('avatarInitials').textContent = initials;
                }
                
                if (userData.email) {
                    document.getElementById('profileEmail').textContent = userData.email;
                    document.getElementById('profileEmailInput').value = userData.email;
                }
                
                if (userData.companyName) {
                    document.getElementById('profileCompany').textContent = userData.companyName;
                    document.getElementById('profileCompanyInput').value = userData.companyName;
                }
                
                if (userData.phone) {
                    document.getElementById('profilePhone').value = userData.phone;
                }
                
                if (userData.role) {
                    document.getElementById('profileRole').value = userData.role;
                }
                
                // Se for admin, tenta carregar dados adicionais do perfil
                if (userData.NIVEL || userData.level) {
                    const levelDisplay = document.createElement('div');
                    levelDisplay.className = 'alert alert-info mt-3';
                    levelDisplay.innerHTML = `<strong>Nível de Admin:</strong> ${userData.NIVEL || userData.level}`;
                    const profileForm = document.getElementById('profileForm');
                    if (profileForm) {
                        profileForm.parentElement.insertBefore(levelDisplay, profileForm);
                    }
                }
                
                // Adiciona event listener ao formulário de perfil
                const profileForm = document.getElementById('profileForm');
                if (profileForm) {
                    profileForm.addEventListener('submit', (e) => this.handleProfileFormSubmit(e));
                }
                
                // Adiciona event listener ao formulário de senha
                const passwordForm = document.getElementById('passwordForm');
                if (passwordForm) {
                    passwordForm.addEventListener('submit', (e) => this.handlePasswordFormSubmit(e));
                }
                
            } catch (error) {
                console.error('Erro ao carregar dados de perfil:', error);
            }
        }, 100);
    }
    
    async handleProfileFormSubmit(e) {
        e.preventDefault();
        try {
            const formData = {
                name: document.getElementById('profileNameInput').value,
                email: document.getElementById('profileEmailInput').value,
                phone: document.getElementById('profilePhone').value,
                role: document.getElementById('profileRole').value
            };
            
            const result = await window.api.updateProfile(formData);
            
            if (result.success) {
                // Atualiza localStorage
                const userData = JSON.parse(localStorage.getItem('user_data') || sessionStorage.getItem('user_data') || '{}');
                Object.assign(userData, formData);
                const storage = localStorage.getItem('remember_me') === 'true' ? localStorage : sessionStorage;
                storage.setItem('user_data', JSON.stringify(userData));
                
                if (window.api && api.showSuccess) {
                    api.showSuccess('Perfil atualizado com sucesso!');
                }
            } else {
                if (window.api && api.showError) {
                    api.showError('Erro ao atualizar perfil: ' + result.message);
                }
            }
        } catch (error) {
            console.error('Erro ao enviar formulário:', error);
            if (window.api && api.showError) {
                api.showError('Erro: ' + error.message);
            }
        }
    }
    
    async handlePasswordFormSubmit(e) {
        e.preventDefault();
        try {
            const currentPassword = document.getElementById('currentPassword').value;
            const newPassword = document.getElementById('newPassword').value;
            const confirmPassword = document.getElementById('confirmPassword').value;
            
            if (newPassword !== confirmPassword) {
                if (window.api && api.showError) {
                    api.showError('As senhas não conferem!');
                }
                return;
            }
            
            const result = await window.api.changePassword(currentPassword, newPassword);
            
            if (result.success) {
                document.getElementById('passwordForm').reset();
                if (window.api && api.showSuccess) {
                    api.showSuccess('Senha alterada com sucesso!');
                }
            } else {
                if (window.api && api.showError) {
                    api.showError('Erro ao alterar senha: ' + result.message);
                }
            }
        } catch (error) {
            console.error('Erro ao alterar senha:', error);
            if (window.api && api.showError) {
                api.showError('Erro: ' + error.message);
            }
        }
    }
    
    initAdminsScripts() {
        console.log('Inicializando scripts de administradores');
        // Aguarda próximo ciclo de eventos para garantir que o DOM foi renderizado
        setTimeout(() => {
            if (window.adminFunctions) {
                adminFunctions.loadAdmins();
            } else {
                console.error('❌ adminFunctions não está disponível');
            }
        }, 100);
    }

    initCompaniesScripts() {
        console.log('Inicializando scripts de empresas');
        // Aguarda próximo ciclo de eventos para garantir que o DOM foi renderizado
        setTimeout(() => {
            if (window.adminFunctions) {
                adminFunctions.loadCompanies();
            } else {
                console.error('❌ adminFunctions não está disponível');
            }
        }, 100);
    }
    
    initSettingsScripts() {
        console.log('Inicializando scripts de configurações');
        // Implementar
    }

    // Métodos utilitários
    exportAllData() {
        if (window.api && api.showSuccess) {
            api.showSuccess('Exportação iniciada. Você receberá um email com os dados.');
        } else {
            alert('Exportação iniciada. Você receberá um email com os dados.');
        }
    }
    
    exportReport(format) {
        const report = this.selectedReport;
        if (!report || !report.id) {
            if (window.api && api.showError) {
                api.showError(document.body, 'Selecione um relatório antes de exportar.');
            } else {
                alert('Selecione um relatório antes de exportar.');
            }
            return;
        }

        (async () => {
            try {
                if (report.type === 'Estratégico' || report.type === 'strategic') {
                    const result = await api.exportStrategicReport(report.id, format);
                    if (result && result.success) {
                        if (result.url) {
                            window.open(result.url, '_blank');
                        } else if (result.fileBase64 || result.fileContent) {
                            // Baixa conteúdo base64 retornado pela API
                            const b64 = result.fileBase64 || result.fileContent;
                            const byteCharacters = atob(b64);
                            const byteNumbers = new Array(byteCharacters.length);
                            for (let i = 0; i < byteCharacters.length; i++) {
                                byteNumbers[i] = byteCharacters.charCodeAt(i);
                            }
                            const byteArray = new Uint8Array(byteNumbers);
                            const blob = new Blob([byteArray], { type: result.contentType || 'application/pdf' });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = result.fileName || `relatorio.${format === 'pdf' ? 'pdf' : format}`;
                            document.body.appendChild(a);
                            a.click();
                            a.remove();
                            URL.revokeObjectURL(url);
                        } else if (window.api && api.showSuccess) {
                            api.showSuccess('Relatório exportado com sucesso!');
                        }
                    } else {
                        const msg = result && result.message ? result.message : 'Erro ao exportar relatório';
                        if (window.api && api.showError) api.showError(document.body, msg);
                        else alert(msg);
                    }
                } else if (report.type === 'Gestão' || report.type === 'management') {
                    const result = await api.exportManagementReport(report.id, format);
                    if (result && result.success) {
                        if (result.url) {
                            window.open(result.url, '_blank');
                        } else if (result.fileBase64 || result.fileContent) {
                            const b64 = result.fileBase64 || result.fileContent;
                            const byteCharacters = atob(b64);
                            const byteNumbers = new Array(byteCharacters.length);
                            for (let i = 0; i < byteCharacters.length; i++) {
                                byteNumbers[i] = byteCharacters.charCodeAt(i);
                            }
                            const byteArray = new Uint8Array(byteNumbers);
                            const blob = new Blob([byteArray], { type: result.contentType || 'application/pdf' });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = result.fileName || `relatorio.${format === 'pdf' ? 'pdf' : format}`;
                            document.body.appendChild(a);
                            a.click();
                            a.remove();
                            URL.revokeObjectURL(url);
                        } else if (window.api && api.showSuccess) {
                            api.showSuccess('Relatório exportado com sucesso!');
                        }
                    } else {
                        const msg = result && result.message ? result.message : 'Erro ao exportar relatório';
                        if (window.api && api.showError) api.showError(document.body, msg);
                        else alert(msg);
                    }
                } else {
                    // Fallback: tentar export estratégico
                    const result = await api.exportStrategicReport(report.id, format);
                    if (result && result.success) {
                        if (result.url) {
                            window.open(result.url, '_blank');
                        } else if (result.fileBase64 || result.fileContent) {
                            const b64 = result.fileBase64 || result.fileContent;
                            const byteCharacters = atob(b64);
                            const byteNumbers = new Array(byteCharacters.length);
                            for (let i = 0; i < byteCharacters.length; i++) {
                                byteNumbers[i] = byteCharacters.charCodeAt(i);
                            }
                            const byteArray = new Uint8Array(byteNumbers);
                            const blob = new Blob([byteArray], { type: result.contentType || 'application/pdf' });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = result.fileName || `relatorio.${format === 'pdf' ? 'pdf' : format}`;
                            document.body.appendChild(a);
                            a.click();
                            a.remove();
                            URL.revokeObjectURL(url);
                        } else if (window.api && api.showSuccess) {
                            api.showSuccess('Relatório exportado com sucesso!');
                        }
                    } else {
                        const msg = result && result.message ? result.message : 'Erro ao exportar relatório';
                        if (window.api && api.showError) api.showError(document.body, msg);
                        else alert(msg);
                    }
                }
            } catch (error) {
                console.error('Erro exportando relatório:', error);
                if (window.api && api.showError) api.showError(document.body, 'Erro ao exportar relatório');
                else alert('Erro ao exportar relatório');
            }
        })();