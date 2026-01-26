// admin-functions.js - Funções administrativas completas

class AdminFunctions {
    constructor() {
        this.currentCompanies = [];
        this.currentAdmins = [];
    }

    get isSuperadmin() {
        return (window.auth && auth.user && (auth.user.level === 'superadmin' || auth.user.NIVEL === 'superadmin'));
    }

    // ========== GESTÃO DE ADMINISTRADORES ==========

    async loadAdmins() {
        try {
            console.log('📥 loadAdmins: Iniciando carregamento de administradores...');
            
            if (!window.api) {
                console.error('❌ loadAdmins: window.api não está disponível!');
                this.showError('API não disponível');
                return;
            }
            
            console.log('🔄 loadAdmins: Chamando api.getAdmins()...');
            const response = await window.api.getAdmins();
            console.log('📦 loadAdmins: Resposta recebida:', response);
            
            if (response && response.success) {
                console.log(`✅ loadAdmins: Sucesso! ${response.count || response.admins?.length || 0} administradores carregados`);
                this.currentAdmins = response.admins || [];
                this.renderAdminsTable();
                const badge = document.getElementById('superadminBadge');
                if (badge && this.isSuperadmin) badge.style.display = 'inline-flex';
            } else {
                console.warn('⚠️ loadAdmins: Resposta com erro:', response?.message);
                this.showError('Erro ao carregar administradores: ' + (response?.message || 'Resposta inválida'));
            }
        } catch (error) {
            console.error('❌ loadAdmins: Erro na exceção:', error);
            this.showError('Erro ao carregar administradores');
        }
    }

    renderAdminsTable() {
        const tbody = document.getElementById('adminsTable');
        if (!tbody) return;

        if (!this.currentAdmins.length) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" class="text-center py-4">
                        <i class="bi bi-people text-muted" style="font-size: 48px;"></i>
                        <p class="text-muted mt-3">Nenhum administrador cadastrado</p>
                        ${this.isSuperadmin ? '<button class="btn btn-primary btn-sm" onclick="adminFunctions.showNewAdminModal()"><i class="bi bi-person-plus"></i> Criar primeiro admin</button>' : ''}
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = this.currentAdmins.map(adm => {
            const isSuper = String(adm.level).toLowerCase() === 'superadmin';
            const levelBadge = isSuper ? 'bg-warning text-dark' : 'bg-info';
            const statusBadge = adm.status === 'active' ? 'bg-success' : 'bg-secondary';
            const canPromote = this.isSuperadmin && !isSuper;
            const canDemote = this.isSuperadmin && isSuper;

            return `
                <tr>
                    <td><strong>${adm.name || '-'}</strong></td>
                    <td>${adm.email}</td>
                    <td><span class="badge ${levelBadge}">${adm.level || 'admin'}</span></td>
                    <td><span class="badge ${statusBadge}">${adm.status || 'active'}</span></td>
                    <td><small>${adm.lastLogin ? adminFunctions.formatDate(adm.lastLogin) : 'Nunca'}</small></td>
                    <td>
                        <div class="btn-group btn-group-sm">
                            ${canPromote ? `<button class="btn btn-outline-warning" onclick="adminFunctions.promoteAdmin('${adm.id}')" title="Promover para superadmin"><i class="bi bi-arrow-up"></i></button>` : ''}
                            ${canDemote ? `<button class="btn btn-outline-secondary" onclick="adminFunctions.demoteAdmin('${adm.id}')" title="Rebaixar para admin"><i class="bi bi-arrow-down"></i></button>` : ''}
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }

    showNewAdminModal() {
        const modalHTML = `
            <div class="modal fade" id="newAdminModal" tabindex="-1">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title"><i class="bi bi-person-plus me-2"></i>Novo Administrador</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <form id="newAdminForm">
                                <div class="mb-3">
                                    <label class="form-label">Nome</label>
                                    <input type="text" class="form-control" id="adminName" required>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Email</label>
                                    <input type="email" class="form-control" id="adminEmail" required>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Senha</label>
                                    <input type="password" class="form-control" id="adminPassword" required>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Nível</label>
                                    <select class="form-select" id="adminLevel" required>
                                        <option value="admin">Admin</option>
                                        <option value="superadmin">Superadmin</option>
                                        <option value="auditor">Auditor</option>
                                    </select>
                                </div>
                            </form>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button>
                            <button type="button" class="btn btn-primary" onclick="adminFunctions.submitNewAdmin()">
                                <i class="bi bi-check-circle"></i> Criar
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        const old = document.getElementById('newAdminModal');
        if (old) old.remove();
        document.body.insertAdjacentHTML('beforeend', modalHTML);
        new bootstrap.Modal(document.getElementById('newAdminModal')).show();
    }

    async submitNewAdmin() {
        const form = document.getElementById('newAdminForm');
        if (!form || !form.checkValidity()) {
            form?.reportValidity();
            return;
        }

        const name = document.getElementById('adminName').value;
        const email = document.getElementById('adminEmail').value;
        const password = document.getElementById('adminPassword').value;
        const level = document.getElementById('adminLevel').value;

        const data = {
            name: name,
            email: email,
            password: password,
            level: level
        };

        try {
            this.showLoading('Criando administrador...');
            const response = await window.api.createAdmin(data);
            console.log('📦 Resposta de criação de admin:', response);
            
            if (response.success) {
                this.showSuccess('Administrador criado com sucesso!');
                const modal = bootstrap.Modal.getInstance(document.getElementById('newAdminModal'));
                if (modal) modal.hide();
                
                // Exibir credenciais do admin criado (usar dados da resposta se disponível)
                const adminName = response.name || name;
                const adminEmail = response.email || email;
                const adminPassword = response.password || password;
                const adminLevel = response.level || level;
                
                console.log('📝 Exibindo credenciais:', { adminName, adminEmail, adminPassword, adminLevel });
                this.showAdminCredentialsModal(adminName, adminEmail, adminPassword, adminLevel);
                
                // Carregar admins após um pequeno delay
                setTimeout(() => {
                    this.loadAdmins();
                }, 500);
            } else {
                this.showError('Erro ao criar administrador: ' + response.message);
            }
        } catch (error) {
            console.error('Erro ao criar admin:', error);
            this.showError('Erro ao criar administrador: ' + error.message);
        }
    }

    showAdminCredentialsModal(name, email, password, level) {
        const levelLabel = level === 'superadmin' ? 'Superadministrador' : level === 'auditor' ? 'Auditor' : 'Administrador';
        
        console.log('🔐 showAdminCredentialsModal chamado com:', { name, email, password, level, levelLabel });
        
        const modalHTML = `
            <div class="modal fade" id="adminCredentialsModal" tabindex="-1">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header bg-success text-white">
                            <h5 class="modal-title">
                                <i class="bi bi-check-circle me-2"></i>
                                Administrador Criado com Sucesso!
                            </h5>
                            <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <div class="alert alert-warning">
                                <i class="bi bi-exclamation-triangle me-2"></i>
                                <strong>Importante!</strong> Anote ou envie essas credenciais agora. A senha não será exibida novamente.
                            </div>
                            
                            <div class="credentials-box p-3 bg-light rounded">
                                <div class="mb-3">
                                    <label class="form-label fw-bold">Nome:</label>
                                    <div class="input-group">
                                        <input type="text" class="form-control" value="${name}" readonly id="adminCredName">
                                        <button class="btn btn-outline-secondary" onclick="adminFunctions.copyToClipboard('adminCredName')" title="Copiar">
                                            <i class="bi bi-clipboard"></i>
                                        </button>
                                    </div>
                                </div>

                                <div class="mb-3">
                                    <label class="form-label fw-bold">Email de Acesso:</label>
                                    <div class="input-group">
                                        <input type="text" class="form-control" value="${email}" readonly id="adminCredEmail">
                                        <button class="btn btn-outline-secondary" onclick="adminFunctions.copyToClipboard('adminCredEmail')" title="Copiar">
                                            <i class="bi bi-clipboard"></i>
                                        </button>
                                    </div>
                                </div>

                                <div class="mb-3">
                                    <label class="form-label fw-bold">Nível de Acesso:</label>
                                    <input type="text" class="form-control" value="${levelLabel}" readonly>
                                </div>
                                
                                <div class="mb-0">
                                    <label class="form-label fw-bold">Senha Temporária:</label>
                                    <div class="input-group">
                                        <input type="password" class="form-control font-monospace" value="${password}" readonly id="adminCredPassword">
                                        <button class="btn btn-outline-secondary" onclick="adminFunctions.copyToClipboard('adminCredPassword')" title="Copiar">
                                            <i class="bi bi-clipboard"></i>
                                        </button>
                                        <button class="btn btn-outline-secondary" onclick="adminFunctions.togglePasswordVisibility('adminCredPassword')" title="Mostrar/Ocultar">
                                            <i class="bi bi-eye"></i>
                                        </button>
                                    </div>
                                    <small class="text-muted d-block mt-2">
                                        <i class="bi bi-info-circle"></i> 
                                        O administrador deverá alterar essa senha no primeiro acesso
                                    </small>
                                </div>
                            </div>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-success" onclick="adminFunctions.sendAdminCredentialsEmail('${email}', '${name}', '${password}')">
                                <i class="bi bi-envelope"></i> Enviar por Email
                            </button>
                            <button type="button" class="btn btn-primary" data-bs-dismiss="modal">Fechar</button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        const oldModal = document.getElementById('adminCredentialsModal');
        if (oldModal) {
            console.log('🗑️ Removendo modal anterior');
            oldModal.remove();
        }

        console.log('📍 Adicionando novo modal ao DOM');
        document.body.insertAdjacentHTML('beforeend', modalHTML);
        
        try {
            const modalElement = document.getElementById('adminCredentialsModal');
            console.log('✅ Modal encontrado:', modalElement);
            
            if (!modalElement) {
                console.error('❌ Modal não foi criado!');
                this.showError('Erro ao exibir modal de credenciais');
                return;
            }
            
            const modal = new bootstrap.Modal(modalElement);
            console.log('🎬 Abrindo modal...');
            modal.show();
            console.log('✅ Modal aberto com sucesso!');
        } catch (error) {
            console.error('❌ Erro ao exibir modal:', error);
            this.showError('Erro ao exibir credenciais: ' + error.message);
        }
    }

    async sendAdminCredentialsEmail(email, name, password, level = 'admin') {
        try {
            this.showLoading('Enviando credenciais por email...');
            
            const response = await window.api.sendAdminCredentials({
                email: email,
                name: name,
                password: password,
                level: level,
                sendEmail: true
            });
            
            if (response.success) {
                this.showSuccess('Email com as credenciais foi enviado com sucesso para ' + email);
            } else {
                this.showError('Erro ao enviar email: ' + response.message);
            }
        } catch (error) {
            console.error('Erro ao enviar email:', error);
            this.showError('Erro ao enviar email. Verifique se o email está correto.');
        }
    }

    async promoteAdmin(adminId) {
        if (!this.isSuperadmin) return this.showError('Apenas superadmin pode promover');
        try {
            const resp = await window.api.promoteAdmin(adminId);
            if (resp.success) {
                this.showSuccess('Promovido para superadmin');
                this.loadAdmins();
            } else {
                this.showError(resp.message || 'Erro ao promover');
            }
        } catch (err) {
            console.error(err);
            this.showError('Erro ao promover');
        }
    }

    async demoteAdmin(adminId) {
        if (!this.isSuperadmin) return this.showError('Apenas superadmin pode rebaixar');
        try {
            const resp = await window.api.demoteAdmin(adminId);
            if (resp.success) {
                this.showSuccess('Rebaixado para admin');
                this.loadAdmins();
            } else {
                this.showError(resp.message || 'Erro ao rebaixar');
            }
        } catch (err) {
            console.error(err);
            this.showError('Erro ao rebaixar');
        }
    }

    // ========== GESTÃO DE EMPRESAS ==========

    async loadCompanies() {
        try {
            console.log('📥 loadCompanies: Iniciando carregamento de empresas...');
            
            if (!window.api) {
                console.error('❌ loadCompanies: window.api não está disponível!');
                this.showError('API não disponível');
                return;
            }
            
            console.log('🔄 loadCompanies: Chamando api.getCompanies()...');
            const response = await window.api.getCompanies();
            console.log('📦 loadCompanies: Resposta recebida:', response);
            
            if (response && response.success) {
                console.log(`✅ loadCompanies: Sucesso! ${response.count || response.companies?.length || 0} empresas carregadas`);
                this.currentCompanies = response.companies || [];
                this.renderCompaniesTable();
            } else {
                console.warn('⚠️ loadCompanies: Resposta com erro:', response?.message);
                this.showError('Erro ao carregar empresas: ' + (response?.message || 'Resposta inválida'));
            }
        } catch (error) {
            console.error('❌ loadCompanies: Erro na exceção:', error);
            this.showError('Erro ao carregar empresas');
        }
    }

    renderCompaniesTable() {
        const tbody = document.getElementById('companiesTable');
        if (!tbody) return;

        if (this.currentCompanies.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center py-4">
                        <i class="bi bi-inbox text-muted" style="font-size: 48px;"></i>
                        <p class="text-muted mt-3">Nenhuma empresa cadastrada</p>
                        <button class="btn btn-primary btn-sm" onclick="adminFunctions.showNewCompanyModal()">
                            <i class="bi bi-plus"></i> Cadastrar primeira empresa
                        </button>
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = this.currentCompanies.map(company => `
            <tr>
                <td>
                    <div class="d-flex align-items-center">
                        <div class="company-avatar me-2">
                            ${company.name.substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                            <strong>${company.name}</strong>
                            <br>
                            <small class="text-muted">${company.id}</small>
                        </div>
                    </div>
                </td>
                <td>
                    <div>${company.documentType || 'N/A'}</div>
                    <small class="text-muted">${company.documentNumber || ''}</small>
                </td>
                <td>
                    <div>${company.email || 'N/A'}</div>
                    <small class="text-muted">${company.phone || ''}</small>
                </td>
                <td class="text-center">
                    <span class="badge bg-info">${company.diagnosticsCount || 0}</span>
                </td>
                <td>
                    <span class="badge ${company.status === 'active' ? 'bg-success' : 'bg-secondary'}">
                        ${company.status === 'active' ? 'Ativa' : 'Inativa'}
                    </span>
                </td>
                <td>
                    <small>${company.lastAccess ? this.formatDate(company.lastAccess) : 'Nunca'}</small>
                </td>
                <td>
                    <div class="btn-group btn-group-sm">
                        <button class="btn btn-outline-primary" onclick="adminFunctions.viewCompany('${company.id}')" title="Ver detalhes">
                            <i class="bi bi-eye"></i>
                        </button>
                        <button class="btn btn-outline-success" onclick="adminFunctions.sendCredentials('${company.id}')" title="Enviar credenciais">
                            <i class="bi bi-envelope"></i>
                        </button>
                        <button class="btn btn-outline-secondary" onclick="adminFunctions.editCompany('${company.id}')" title="Editar">
                            <i class="bi bi-pencil"></i>
                        </button>
                        <button class="btn btn-outline-danger" onclick="adminFunctions.deleteCompany('${company.id}')" title="Excluir">
                            <i class="bi bi-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');

        // Atualiza contador
        const countElement = document.getElementById('companiesCount');
        if (countElement) {
            countElement.textContent = this.currentCompanies.length;
        }
    }

    showNewCompanyModal() {
        const modalHTML = `
            <div class="modal fade" id="newCompanyModal" tabindex="-1">
                <div class="modal-dialog modal-lg">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">
                                <i class="bi bi-building me-2"></i>
                                Nova Empresa
                            </h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <form id="newCompanyForm">
                                <div class="row mb-3">
                                    <div class="col-md-8">
                                        <label for="companyName" class="form-label">Nome da Empresa *</label>
                                        <input type="text" class="form-control" id="companyName" required>
                                    </div>
                                    <div class="col-md-4">
                                        <label for="companyStatus" class="form-label">Status</label>
                                        <select class="form-select" id="companyStatus">
                                            <option value="active">Ativa</option>
                                            <option value="inactive">Inativa</option>
                                        </select>
                                    </div>
                                </div>

                                <div class="row mb-3">
                                    <div class="col-md-4">
                                        <label for="documentType" class="form-label">Tipo de Documento *</label>
                                        <select class="form-select" id="documentType" required>
                                            <option value="">Selecione...</option>
                                            <option value="CNPJ">CNPJ</option>
                                            <option value="CPF">CPF</option>
                                            <option value="NIF">NIF</option>
                                            <option value="Other">Outro</option>
                                        </select>
                                    </div>
                                    <div class="col-md-8">
                                        <label for="documentNumber" class="form-label">Número do Documento *</label>
                                        <input type="text" class="form-control" id="documentNumber" required>
                                    </div>
                                </div>

                                <div class="row mb-3">
                                    <div class="col-md-6">
                                        <label for="companyEmail" class="form-label">Email *</label>
                                        <input type="email" class="form-control" id="companyEmail" required>
                                    </div>
                                    <div class="col-md-6">
                                        <label for="companyPhone" class="form-label">Telefone</label>
                                        <input type="text" class="form-control" id="companyPhone">
                                    </div>
                                </div>

                                <div class="row mb-3">
                                    <div class="col-md-6">
                                        <label for="companySector" class="form-label">Setor</label>
                                        <input type="text" class="form-control" id="companySector" placeholder="Ex: Tecnologia, Varejo...">
                                    </div>
                                    <div class="col-md-6">
                                        <label for="companyEmployees" class="form-label">Número de Funcionários</label>
                                        <input type="number" class="form-control" id="companyEmployees" placeholder="Ex: 50">
                                    </div>
                                </div>

                                <div class="mb-3">
                                    <label for="companyAddress" class="form-label">Endereço</label>
                                    <input type="text" class="form-control" id="companyAddress">
                                </div>

                                <div class="row mb-3">
                                    <div class="col-md-6">
                                        <label for="contactName" class="form-label">Nome do Contato</label>
                                        <input type="text" class="form-control" id="contactName">
                                    </div>
                                    <div class="col-md-6">
                                        <label for="contactRole" class="form-label">Cargo do Contato</label>
                                        <input type="text" class="form-control" id="contactRole">
                                    </div>
                                </div>

                                <div class="form-check mb-3">
                                    <input class="form-check-input" type="checkbox" id="sendCredentialsNow" checked>
                                    <label class="form-check-label" for="sendCredentialsNow">
                                        Enviar credenciais de acesso por email após criar
                                    </label>
                                </div>

                                <div class="alert alert-info">
                                    <i class="bi bi-info-circle me-2"></i>
                                    Uma senha temporária será gerada automaticamente e enviada para o email da empresa.
                                </div>
                            </form>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button>
                            <button type="button" class="btn btn-primary" onclick="adminFunctions.submitNewCompany()">
                                <i class="bi bi-check-circle"></i> Criar Empresa
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Remove modal anterior se existir
        const oldModal = document.getElementById('newCompanyModal');
        if (oldModal) oldModal.remove();

        // Adiciona novo modal
        document.body.insertAdjacentHTML('beforeend', modalHTML);

        // Mostra modal
        const modal = new bootstrap.Modal(document.getElementById('newCompanyModal'));
        modal.show();
    }

    async submitNewCompany() {
        const form = document.getElementById('newCompanyForm');
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        const data = {
            name: document.getElementById('companyName').value,
            documentType: document.getElementById('documentType').value,
            documentNumber: document.getElementById('documentNumber').value,
            email: document.getElementById('companyEmail').value,
            phone: document.getElementById('companyPhone').value,
            address: document.getElementById('companyAddress').value,
            sector: document.getElementById('companySector').value,
            employees: document.getElementById('companyEmployees').value,
            contactName: document.getElementById('contactName').value,
            contactRole: document.getElementById('contactRole').value,
            status: document.getElementById('companyStatus').value
        };

        const sendNow = document.getElementById('sendCredentialsNow').checked;

        try {
            this.showLoading('Criando empresa...');
            const response = await window.api.createCompany(data);
            
            if (response.success) {
                this.showSuccess('Empresa criada com sucesso!');
                
                // Fecha modal
                bootstrap.Modal.getInstance(document.getElementById('newCompanyModal')).hide();
                
                // Se marcou para enviar credenciais
                if (sendNow) {
                    await this.sendCredentials(response.companyId);
                } else {
                    // Mostra as credenciais
                    this.showCredentialsModal(response.companyId, response.tempPassword);
                }
                
                // Recarrega lista
                this.loadCompanies();
            } else {
                this.showError('Erro ao criar empresa: ' + response.message);
            }
        } catch (error) {
            console.error('Erro ao criar empresa:', error);
            this.showError('Erro ao criar empresa');
        }
    }

    showCredentialsModal(companyId, password) {
        const email = document.getElementById('companyEmail')?.value || ''; // Capturar email se estiver preenchido
        
        const modalHTML = `
            <div class="modal fade" id="credentialsModal" tabindex="-1">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header bg-success text-white">
                            <h5 class="modal-title">
                                <i class="bi bi-check-circle me-2"></i>
                                Empresa Criada com Sucesso!
                            </h5>
                            <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <div class="alert alert-warning">
                                <i class="bi bi-exclamation-triangle me-2"></i>
                                <strong>Atenção!</strong> Anote ou envie estas credenciais agora. A senha não será exibida novamente.
                            </div>
                            
                            <div class="credentials-box p-3 bg-light rounded">
                                <div class="mb-3">
                                    <label class="form-label fw-bold">ID da Empresa:</label>
                                    <div class="input-group">
                                        <input type="text" class="form-control" value="${companyId}" readonly id="credCompanyId">
                                        <button class="btn btn-outline-secondary" onclick="adminFunctions.copyToClipboard('credCompanyId')" title="Copiar">
                                            <i class="bi bi-clipboard"></i>
                                        </button>
                                    </div>
                                </div>
                                
                                ${email ? `<div class="mb-3">
                                    <label class="form-label fw-bold">Email de Acesso:</label>
                                    <div class="input-group">
                                        <input type="text" class="form-control" value="${email}" readonly id="credEmail">
                                        <button class="btn btn-outline-secondary" onclick="adminFunctions.copyToClipboard('credEmail')" title="Copiar">
                                            <i class="bi bi-clipboard"></i>
                                        </button>
                                    </div>
                                </div>` : ''}
                                
                                <div class="mb-0">
                                    <label class="form-label fw-bold">Senha Temporária:</label>
                                    <div class="input-group">
                                        <input type="text" class="form-control font-monospace" value="${password}" readonly id="credPassword">
                                        <button class="btn btn-outline-secondary" onclick="adminFunctions.copyToClipboard('credPassword')" title="Copiar">
                                            <i class="bi bi-clipboard"></i>
                                        </button>
                                        <button class="btn btn-outline-secondary" onclick="adminFunctions.togglePasswordVisibility('credPassword')" title="Mostrar/Ocultar">
                                            <i class="bi bi-eye"></i>
                                        </button>
                                    </div>
                                    <small class="text-muted d-block mt-2">
                                        <i class="bi bi-info-circle"></i> 
                                        A empresa deverá alterar essa senha no primeiro acesso
                                    </small>
                                </div>
                            </div>
                        </div>
                        <div class="modal-footer">
                            ${email ? `<button type="button" class="btn btn-success" onclick="adminFunctions.sendCredentialsFromModal('${companyId}', '${email}', '${password}')">
                                <i class="bi bi-envelope"></i> Enviar por Email
                            </button>` : ''}
                            <button type="button" class="btn btn-primary" data-bs-dismiss="modal">Fechar</button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', modalHTML);
        const modal = new bootstrap.Modal(document.getElementById('credentialsModal'));
        modal.show();
    }

    async sendCredentials(companyId) {
        try {
            this.showLoading('Enviando credenciais...');
            
            // Capturar dados da empresa se disponível
            const companyName = document.getElementById('companyName')?.value || '';
            const companyEmail = document.getElementById('companyEmail')?.value || '';
            const contactName = document.getElementById('contactName')?.value || '';
            
            const response = await window.api.sendCompanyCredentials({
                companyId: companyId,
                companyName: companyName,
                email: companyEmail,
                contactName: contactName
            });
            
            if (response.success) {
                this.showSuccess('Credenciais enviadas com sucesso para ' + companyEmail + '! Um email com as instruções de acesso e mensagem de boas-vindas foi enviado.');
            } else {
                this.showError('Erro ao enviar credenciais: ' + response.message);
            }
        } catch (error) {
            console.error('Erro ao enviar credenciais:', error);
            this.showError('Erro ao enviar credenciais');
        }
    }

    async sendCredentialsFromModal(companyId, email, password) {
        try {
            this.showLoading('Enviando credenciais por email...');
            
            const response = await window.api.sendCompanyCredentials({
                companyId: companyId,
                email: email,
                password: password,
                sendEmail: true
            });
            
            if (response.success) {
                this.showSuccess('Email com as credenciais e mensagem de boas-vindas foi enviado para ' + email);
            } else {
                this.showError('Erro ao enviar email: ' + response.message);
            }
        } catch (error) {
            console.error('Erro ao enviar email:', error);
            this.showError('Erro ao enviar email. Verifique se o email está correto.');
        }
    }

    copyToClipboard(elementId) {
        const element = document.getElementById(elementId);
        if (element) {
            element.select();
            document.execCommand('copy');
            this.showSuccess('Copiado para a área de transferência!');
        }
    }

    togglePasswordVisibility(elementId) {
        const element = document.getElementById(elementId);
        if (element) {
            if (element.type === 'password') {
                element.type = 'text';
            } else {
                element.type = 'password';
            }
        }
    }

    async viewCompany(companyId) {
        // Implementar visualização detalhada
        alert('Visualizar empresa: ' + companyId);
    }

    async editCompany(companyId) {
        // Implementar edição
        alert('Editar empresa: ' + companyId);
    }

    async deleteCompany(companyId) {
        if (!confirm('Tem certeza que deseja excluir esta empresa? Esta ação não pode ser desfeita.')) {
            return;
        }

        try {
            this.showLoading('Excluindo empresa...');
            const response = await window.api.deleteCompany(companyId);
            
            if (response.success) {
                this.showSuccess('Empresa excluída com sucesso!');
                this.loadCompanies();
            } else {
                this.showError('Erro ao excluir empresa: ' + response.message);
            }
        } catch (error) {
            console.error('Erro ao excluir empresa:', error);
            this.showError('Erro ao excluir empresa');
        }
    }

    // ========== UTILITÁRIOS ==========

    formatDate(dateString) {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        return date.toLocaleDateString('pt-BR') + ' ' + date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    }

    showLoading(message) {
        // Implementar loading toast ou similar
        console.log('Loading:', message);
    }

    showSuccess(message) {
        alert(message);
    }

    showError(message) {
        alert(message);
    }
}

// Cria instância global
const adminFunctions = new AdminFunctions();
window.adminFunctions = adminFunctions;
