// ============================================
// FUNÇÃO UTILITÁRIA: Buscar nome do sistema na aba Configuracoes
// ============================================
function getSystemName() {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('Configuracoes');
    if (!sheet) return 'RAIO-X ESTRATÉGICO EMPRESARIAL APEX';
    const values = sheet.getDataRange().getValues();
    for (let i = 1; i < values.length; i++) {
      if (values[i][0] === 'NOME_SISTEMA') {
        return values[i][1] || 'RAIO-X ESTRATÉGICO EMPRESARIAL APEX';
      }
    }
    return 'RAIO-X ESTRATÉGICO EMPRESARIAL APEX';
  } catch (e) {
    return 'RAIO-X ESTRATÉGICO EMPRESARIAL APEX';
  }
}



// ============================================
// SISTEMA DE DIAGNÓSTICO EMPRESARIAL - BACKEND
// ============================================
// Google Apps Script Backend - VERSÃO COMPLETA CORRIGIDA
// Autor: Sistema de Diagnóstico
// Data: 2024
// ============================================

const SPREADSHEET_ID = '1YKjTRp92vyx_FvoZpcsRjSHuYnUCfXVpk5gFFUoJ-rY';

// ============================================
// CONFIGURAÇÕES DO SISTEMA
// ============================================

// Nomes das abas (CASE SENSITIVE - usar exatamente como estão na planilha)
const SHEETS = {
  ADMINS: 'Administradores',
  USERS: 'Usuarios',
  COMPANIES: 'EMPRESAS',
  STRATEGIC_DIAGNOSTICS: 'DiagnosticosEstrategicos',
  MANAGEMENT_DIAGNOSTICS: 'DiagnosticosGestao',
  STRATEGIC_QUESTIONS: 'PerguntasEstrategicas',
  MANAGEMENT_QUESTIONS: 'PerguntasGestao',
  IGREJA_DIAGNOSTICS: 'DiagnosticosIgrejas',
  IGREJA_QUESTIONS: 'PerguntasIgrejas',
  LOGS: 'Logs',
  CONFIG: 'Configuracoes',
  STATISTICS: 'Estatisticas',
  EMAIL_TEMPLATES: 'EmailsTemplates',
  REPORT_TEMPLATES: 'ModelosRelatorios'
};

// Mapeamento de colunas por aba
const COLUMN_MAPPING = {
  EMPRESAS: {
    ID: 0, NOME: 1, DOC_TIPO: 2, DOC_NUMERO: 3, EMAIL: 4, SETOR: 5,
    FUNCIONARIOS: 6, CONTATO_NOME: 7, CONTATO_CARGO: 8, STATUS: 9,
    DATA_CRIACAO: 10, ULTIMO_ACESSO: 11, SENHA_HASH: 12, SENHA_TEMP: 13, 
    MUST_CHANGE_PASSWORD: 14, ENVIO_CREDENCIAIS: 15, TOKEN: 16, DIAGNOSTICOS_PERMITIDOS: 17
  },
  USUARIOS: {
    ID: 0, EMAIL: 1, SENHA_HASH: 2, NOME: 3, EMPRESA_ID: 4, ROLE: 5,
    ULTIMO_LOGIN: 6, DATA_CRIACAO: 7, STATUS: 8, TOKEN: 9
  },
  ADMINS: {
    ID: 0, EMAIL: 1, SENHA_HASH: 2, NOME: 3, NIVEL: 4, STATUS: 5,
    ULTIMO_LOGIN: 6, CRIADO_EM: 7, TOKEN: 8, PERMISSOES: 9
  },
  PERGUNTASESTRATEGICAS: {
    ID: 0, NUMERO: 1, AREA: 2, TEXTO: 3, DESCRICAO: 4
  },
  PERGUNTASGESTAO: {
    ID: 0, CATEGORIA: 1, TITULO: 2, DESCRICAO: 3, PRATICA: 4, OPCOES_JSON: 5,
    PESO: 6, ORDEM: 7, DICA_VERDE: 8, DICA_AMARELO: 9, DICA_VERMELHO: 10, ATIVO: 11
  },
  DIAGNOSTICOSESTRATEGICOS: {
    ID: 0, COMPANY_ID: 1, DATA: 2, SCORE: 3, LEVEL: 4, DESCRIPTION: 5,
    RESPONSES: 6, STATUS: 7, TEMPO_RESPOSTA: 8, AREAS: 9, RECOMMENDATIONS: 10, CREATED_AT: 11
  },
  DIAGNOSTICOSGESTAO: {
    ID: 0, COMPANY_ID: 1, DATA: 2, RESPONSES: 3, ANALYSIS: 4, LEVEL: 5,
    COLOR: 6, DISTRIBUTION: 7, ACTION_PLAN: 8, CREATED_AT: 9, STATUS: 10, SCORE: 11
  },
  // Igreja
  PERGUNTASIGREJAS: {
    ID: 0, NUMERO: 1, AREA: 2, TEXTO: 3, DESCRICAO: 4
  },
  DIAGNOSTICOSIGREJAS: {
    ID: 0, COMPANY_ID: 1, DATA: 2, SCORE: 3, LEVEL: 4, DESCRIPTION: 5,
    RESPONSES: 6, STATUS: 7, TEMPO_RESPOSTA: 8, AREAS: 9, RECOMMENDATIONS: 10, CREATED_AT: 11
  }
};

// ============================================
// FUNÇÕES PRINCIPAIS - VERSÃO CORRIGIDA
// ============================================

/**
 * Handler para requisições GET com CORS
 */
function doGet(e) {
  const EMERGENCY_RESPONSE = { success: false, message: 'Erro: resposta vazia do servidor' };
  let callback = null;
  
  try {
    const request = e || { parameter: {} };
    callback = request.parameter ? request.parameter['callback'] : null;
    
    console.log('📥 doGet: Chamada recebida', { 
      endpoint: request.parameter?.endpoint, 
      callback: callback ? 'SIM' : 'NÃO' 
    });
    
    let result;
    try {
      result = handleRequest(request);
    } catch (handleError) {
      console.error('❌ doGet: handleRequest lançou exceção:', handleError);
      result = {
        success: false,
        message: 'Erro ao processar requisição',
        error: handleError.toString()
      };
    }
    
    // VALIDAÇÃO CRÍTICA: Garantir que result é um objeto válido
    if (!result || typeof result !== 'object') {
      console.error('❌ doGet: handleRequest retornou algo inválido:', result);
      result = {
        success: false,
        message: 'Resposta inválida do servidor',
        originalResult: String(result)
      };
    }
    
    // Garantir que result tem pelo menos success e message
    if (!result.hasOwnProperty('success')) {
      console.warn('⚠️ doGet: result sem propriedade success, adicionando...');
      result.success = false;
    }
    if (!result.hasOwnProperty('message')) {
      console.warn('⚠️ doGet: result sem propriedade message, adicionando...');
      result.message = result.success ? 'OK' : 'Erro desconhecido';
    }

    // Suporte JSONP, se solicitado
    if (callback) {
      const jsonpResponse = callback + '(' + JSON.stringify(result) + ')';
      console.log('📤 doGet: Retornando JSONP (primeiros 150 chars):', jsonpResponse.substring(0, 150));
      console.log('📤 doGet: Comprimento total da resposta:', jsonpResponse.length);
      return ContentService.createTextOutput(jsonpResponse)
        .setMimeType(ContentService.MimeType.JAVASCRIPT);
    }

    // Retorna JSON puro
    console.log('📤 doGet: Retornando JSON:', result.success ? 'SUCESSO' : 'ERRO');
    return ContentService
      .createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);
      
  } catch (error) {
    console.error('❌ ERRO CRÍTICO DOGET:', error);
    console.error('   Stack:', error.stack);
    console.error('   Callback:', callback);
    
    const fallback = {
      success: false,
      message: 'Erro crítico no servidor (doGet)',
      error: error.toString(),
      stack: error.stack
    };

    // GARANTIR que retornamos ALGO válido
    try {
      if (callback) {
        const emergencyJsonp = callback + '(' + JSON.stringify(fallback) + ')';
        console.error('🚨 doGet: Retornando fallback JSONP');
        return ContentService.createTextOutput(emergencyJsonp)
          .setMimeType(ContentService.MimeType.JAVASCRIPT);
      }

      console.error('🚨 doGet: Retornando fallback JSON');
      return ContentService
        .createTextOutput(JSON.stringify(fallback))
        .setMimeType(ContentService.MimeType.JSON);
    } catch (finalError) {
      // Último recurso: retornar JSONP hardcoded
      console.error('💀 doGet: ERRO FINAL, usando hardcoded response');
      const hardcoded = callback 
        ? callback + '(' + JSON.stringify(EMERGENCY_RESPONSE) + ')'
        : JSON.stringify(EMERGENCY_RESPONSE);
      return ContentService.createTextOutput(hardcoded)
        .setMimeType(callback ? ContentService.MimeType.JAVASCRIPT : ContentService.MimeType.JSON);
    }
  }
}

/**
 * Handler para requisições POST com CORS  
 */
function doPost(e) {
  try {
    // Extrair dados do POST
    let postData = {};
    console.log('📨 doPost INICIADO - verificando postData...');
    
    if (e.postData && e.postData.contents) {
      console.log('✅ postData.contents encontrado, tentando parse JSON...');
      try {
        const contents = e.postData.contents;
        console.log('   Primeiros 300 chars:', contents.substring(0, 300));
        postData = JSON.parse(contents);
        console.log('✅ JSON parseado com sucesso');
      } catch (parseError) {
        console.warn('⚠️ Erro ao fazer parse de POST data:', parseError);
        console.log('   Conteúdo que não foi parseado:', e.postData.contents);
        postData = {};
      }
    } else {
      console.warn('⚠️ postData ou postData.contents não encontrado');
    }
    
    // Mesclar com parâmetros da URL (para suportar ambos)
    const request = {
      parameter: Object.assign({}, e.parameter || {}, postData)
    };
    
    console.log('📨 doPost recebeu:', {
      method: 'POST',
      endpoint: request.parameter.endpoint,
      hasPostData: !!e.postData,
      parsedDataKeys: Object.keys(postData)
    });
    
    console.log('📦 Estrutura da requisição:', {
      endpoint: request.parameter.endpoint,
      token: request.parameter.token ? '***' : 'MISSING',
      responses: request.parameter.responses ? 'SIM' : 'NÃO',
      score: request.parameter.score
    });
    
    const result = handleRequest(request);

    // Suporte JSONP, se solicitado
    if (request.parameter && request.parameter['callback']) {
      return ContentService.createTextOutput(
        request.parameter['callback'] + '(' + JSON.stringify(result) + ')'
      ).setMimeType(ContentService.MimeType.JAVASCRIPT);
    }

    // Retorna com headers CORS
    const output = ContentService
      .createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);
    
    // Nota: Google Apps Script não suporta headers CORS customizados diretamente
    // É necessário publicar como "Acessível a qualquer pessoa" para permitir CORS
    return output;
  } catch (error) {
    console.error('❌ ERRO DOPOST:', error);
      const fallback = { success: false, message: 'Erro interno do servidor', error: error.toString() };

      if (postData && postData.callback) {
        return ContentService
          .createTextOutput(`${postData.callback}(${JSON.stringify(fallback)})`)
          .setMimeType(ContentService.MimeType.JAVASCRIPT);
      }

      return ContentService
        .createTextOutput(JSON.stringify(fallback))
        .setMimeType(ContentService.MimeType.JSON);
  }
}

// Nota: buildCORSResponse removida - handleRequest já retorna ContentService corretamente

/**
 * Handler para requisições OPTIONS (preflight CORS)
 */
function doOptions() {
  return ContentService
    .createTextOutput('')
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Processa todas as requisições
 */
function handleRequest(e) {
  let result;
  
  try {
    console.log('=== NOVA REQUISIÇÃO ===');
    
    // CORREÇÃO: Lidar com casos onde e pode ser undefined
    const request = e || { parameter: {}, headers: {} };
    
    console.log('Tipo de requisição:', request.postData ? 'POST' : 'GET');
    
    let route, data, token, method;
    let tokenFromParams = request?.parameter?.token;
    
    // Determinar método
    if (request.postData) {
      method = 'POST';
      
      // TENTAR parsear dados POST de diferentes formas
      try {
        const postContent = request.postData.getDataAsString();
        console.log('Conteúdo POST (primeiros 200 chars):', postContent.substring(0, 200));
        
        // Se for FormData (x-www-form-urlencoded)
        if (request.postData.type === 'application/x-www-form-urlencoded') {
          const params = new URLSearchParams(postContent);
          tokenFromParams = params.get('token') || tokenFromParams;
          route = params.get('endpoint') || request.parameter?.endpoint || 'test';
          
          const dataStr = params.get('data');
          if (dataStr) {
            data = JSON.parse(dataStr);
          } else {
            // Tentar extrair todos os parâmetros
            data = {};
            for (const [key, value] of params.entries()) {
              if (key !== 'endpoint') {
                data[key] = value;
              }
            }
          }
        } 
        // Se for JSON direto
        else if (request.postData.type === 'application/json') {
          data = JSON.parse(postContent);
          route = data.endpoint || request.parameter?.endpoint || 'test';
          tokenFromParams = data.token || tokenFromParams;
        }
        // Fallback
        else {
          // Tentar parse como JSON primeiro
          try {
            data = JSON.parse(postContent);
            route = data.endpoint || request.parameter?.endpoint || 'test';
            tokenFromParams = data.token || tokenFromParams;
          } catch {
            // Se não for JSON, usar como string
            route = request.parameter?.endpoint || 'test';
            data = { raw: postContent };
          }
        }
      } catch (parseError) {
        console.error('Erro ao parsear POST:', parseError);
        // Fallback para parameters
        route = request.parameter?.endpoint || 'test';
        data = request.parameter || {};
      }
      
    } else {
      // Requisição GET - usar parameters da URL
      method = 'GET';
      route = request.parameter?.endpoint || 'test';
      data = request.parameter || {};
      tokenFromParams = tokenFromParams || request.parameter?.token;

      // Se vier data como JSON string, parsear
      if (data.data && typeof data.data === 'string') {
        try {
          data = JSON.parse(data.data);
          tokenFromParams = tokenFromParams || data.token;
        } catch (parseErr) {
          console.error('Erro ao parsear data em GET:', parseErr);
        }
      }

      // Robustez extra: se 'responses' vier como string JSON, tentar parsear
      try {
        if (data && typeof data.responses === 'string') {
          const trimmed = (data.responses || '').trim();
          if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
            data.responses = JSON.parse(trimmed);
          }
        }
        if (data && typeof data.interpretation === 'string') {
          const t = (data.interpretation || '').trim();
          if ((t.startsWith('{') && t.endsWith('}')) || (t.startsWith('[') && t.endsWith(']'))) {
            data.interpretation = JSON.parse(t);
          }
        }
      } catch (coerceErr) {
        console.warn('Aviso: não foi possível converter strings JSON em objetos para GET:', coerceErr);
      }
    }
    
    console.log(`📊 Rota: ${route}, Método: ${method}`);
    console.log('📦 Dados recebidos:', JSON.stringify(data).substring(0, 500));
    
    // Autenticação
    const authHeader = request?.headers?.Authorization || '';
    token = authHeader.replace('Bearer ', '') || tokenFromParams || (data && data.token);
    
    // Roteamento de endpoints
    switch(route) {
                // ========== ENDPOINTS DE CORREÇÃO ADMIN ========== 
                // Case para DELETAR DIAGNÓSTICO
                case 'deleteDiagnostico':
                case 'deletarRelatorio':
                  result = handleDeleteDiagnostico(data);
                  break;

                // Case para EDITAR DIAGNÓSTICO
                case 'editDiagnostico':
                case 'editarRelatorio':
                  result = handleEditDiagnostico(data);
                  break;

                // Case para VISUALIZAR DIAGNÓSTICO
                case 'getDiagnostico':
                case 'visualizarRelatorio':
                  result = handleGetDiagnostico(data);
                  break;

                // Case para ENVIAR EMAIL
                case 'sendEmail':
                case 'enviarEmailRelatorio':
                  result = handleSendEmailRelatorio(data);
                  break;
            // ========== FUNÇÕES DE CORREÇÃO ADMIN ========== 
            function handleDeleteDiagnostico(data) {
              try {
                const { id, tipo } = data;
                if (!id) return { success: false, message: 'ID do diagnóstico não fornecido' };
                const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(SHEETS[tipo.toUpperCase()]);
                if (!sheet) return { success: false, message: 'Tipo de diagnóstico inválido' };
                const values = sheet.getDataRange().getValues();
                for (let i = values.length - 1; i >= 0; i--) {
                  if (values[i][0] == id) {
                    sheet.deleteRow(i + 1);
                    return { success: true, message: 'Diagnóstico deletado com sucesso' };
                  }
                }
                return { success: false, message: 'Diagnóstico não encontrado' };
              } catch (e) {
                return { success: false, message: 'Erro ao deletar: ' + e.toString() };
              }
            }

            function handleEditDiagnostico(data) {
              try {
                const { id, tipo, updates } = data;
                if (!id || !updates) return { success: false, message: 'Dados incompletos' };
                const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(SHEETS[tipo.toUpperCase()]);
                const values = sheet.getDataRange().getValues();
                for (let i = 0; i < values.length; i++) {
                  if (values[i][0] == id) {
                    const headers = values[0];
                    for (const [key, value] of Object.entries(updates)) {
                      const col = headers.indexOf(key);
                      if (col >= 0) sheet.getRange(i + 1, col + 1).setValue(value);
                    }
                    return { success: true, message: 'Diagnóstico atualizado com sucesso' };
                  }
                }
                return { success: false, message: 'Diagnóstico não encontrado' };
              } catch (e) {
                return { success: false, message: 'Erro ao editar: ' + e.toString() };
              }
            }

            function handleGetDiagnostico(data) {
              try {
                const { id, tipo } = data;
                if (!id) return { success: false, message: 'ID não fornecido' };
                const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(SHEETS[tipo.toUpperCase()]);
                const values = sheet.getDataRange().getValues();
                const headers = values[0];
                for (let i = 1; i < values.length; i++) {
                  if (values[i][0] == id) {
                    const record = {};
                    for (let j = 0; j < headers.length; j++) {
                      record[headers[j]] = values[i][j];
                    }
                    return { success: true, data: record };
                  }
                }
                return { success: false, message: 'Diagnóstico não encontrado' };
              } catch (e) {
                return { success: false, message: 'Erro ao recuperar: ' + e.toString() };
              }
            }

            function handleSendEmailRelatorio(data) {
              try {
                const { id, tipo, email } = data;
                if (!id || !email) return { success: false, message: 'Dados incompletos' };
                const diag = handleGetDiagnostico(data);
                if (!diag.success) return diag;
                const subject = `Relatório ${tipo} - ID: ${id}`;
                const body = `Segue em anexo seu relatório.\n\nDados: ${JSON.stringify(diag.data)}`;
                MailApp.sendEmail(email, subject, body);
                return { success: true, message: 'Email enviado com sucesso' };
              } catch (e) {
                return { success: false, message: 'Erro ao enviar email: ' + e.toString() };
              }
            }
            // ========== CONFIGURAÇÕES DO SISTEMA ==========
            case 'get-config':
              result = handleGetConfig();
              break;
            case 'set-config':
              result = handleSetConfig(token, data);
              break;
      // ========== CONFIGURAÇÕES DO SISTEMA ==========
      function handleGetConfig() {
        try {
          const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
          const sheet = ss.getSheetByName(SHEETS.CONFIG);
          if (!sheet) return { success: false, message: 'Aba Configuracoes não encontrada' };
          const values = sheet.getDataRange().getValues();
          const config = {};
          for (let i = 1; i < values.length; i++) {
            const key = values[i][0];
            const value = values[i][1];
            config[key] = value;
          }
          return { success: true, config };
        } catch (e) {
          return { success: false, message: 'Erro ao ler configurações', error: e.toString() };
        }
      }

      function handleSetConfig(token, data) {
        // Apenas administradores podem alterar configurações
        const auth = requireAdmin(token, 'admin');
        if (!auth.authorized) {
          return { success: false, message: auth.message };
        }
        try {
          const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
          const sheet = ss.getSheetByName(SHEETS.CONFIG);
          if (!sheet) return { success: false, message: 'Aba Configuracoes não encontrada' };
          if (!data || !data.key) return { success: false, message: 'Chave de configuração ausente' };
          const values = sheet.getDataRange().getValues();
          let found = false;
          for (let i = 1; i < values.length; i++) {
            if (values[i][0] === data.key) {
              sheet.getRange(i+1, 2).setValue(data.value);
              found = true;
              break;
            }
          }
          if (!found) {
            // Adiciona nova configuração
            sheet.appendRow([data.key, data.value, data.description || '']);
          }
          return { success: true, message: 'Configuração salva com sucesso' };
        } catch (e) {
          return { success: false, message: 'Erro ao salvar configuração', error: e.toString() };
        }
      }
      // ========== ENDPOINTS PÚBLICOS ==========
      case 'test':
      case 'ping':
        result = handleTest();
        break;
        
      case 'health':
        result = { success: true, message: '✅ Sistema operacional', timestamp: new Date().toISOString() };
        break;
      
      case 'setup-initial-admin':
        result = setupInitialAdmin();
        break;

      // ========== RAIO X EMPRESARIAL ==========
      case 'strategic-questions':
        result = handleGetStrategicQuestions();
        break;

      case 'save-strategic':
        result = handleSaveStrategic(token, data);
        break;

      case 'get-strategic-history':
        result = handleGetStrategicHistory(token);
        break;

      // ========== RAIO X DE GESTÃO ==========
      case 'management-questions':
        result = handleGetManagementQuestions();
        break;

      case 'save-management':
        result = handleSaveManagement(token, data);
        break;

      case 'submit-management':
        result = handleSubmitManagement(token, data);
        break;

      case 'get-management-history':
        result = handleGetManagementHistory(token);
        break;

      case 'submit-strategic':
        result = handleSubmitStrategic(token, data);
        break;

      // ========== DIAGNÓSTICO IGREJA ==========
      case 'save-igreja':
        result = handleSaveIgreja(token, data);
        break;
      case 'submit-igreja':
        result = handleSubmitIgreja(token, data);
        break;
      case 'get-igreja-history':
        result = handleGetIgrejaHistory(token);
        break;

      // ========== USUÁRIO ==========
      case 'login':
        result = handleLogin(data.email, data.password, data.role || null);
        break;

      case 'debug/verify-token':
        // Endpoint para debug de token
        console.log('🔍 DEBUG: Verificando token:', token.substring(0, 30) + '...');
        const adminDebug = isAdmin(token);
        if (adminDebug) {
          result = {
            success: true,
            message: 'Token válido',
            admin: {
              id: adminDebug.id,
              email: adminDebug.email,
              name: adminDebug.name,
              level: adminDebug.level
            }
          };
        } else {
          result = {
            success: false,
            message: 'Token inválido ou expirado'
          };
        }
        break;

      case 'register':
        result = handleRegister(data);
        break;

      case 'dashboard-stats':
        result = handleDashboardStats(token);
        break;

      case 'profile':
        result = handleGetProfile(token);
        break;

      case 'update-profile':
        result = handleUpdateProfile(token, data);
        break;

      case 'change-password':
        result = handleChangePassword(token, data);
        break;

      // ========== ADMIN ==========
      case 'admin/companies':
        result = getCompanies(token);
        break;
        
      case 'admin/create-company':
        result = createCompany(token, data);
        break;

      case 'admin/update-company':
        result = updateCompany(token, data);
        break;

      case 'admin/delete-company':
        result = deleteCompany(token, data.companyId);
        break;
        
      case 'admin/send-credentials':
        result = sendCredentials(token, data.companyId);
        break;
        
      case 'admin/all-diagnostics':
        result = getAllDiagnostics(token);
        break;

      // ========== ADMINISTRADORES ==========
      case 'admin/login':
        console.log('🔐 Tentativa de login admin:', { email: data.email, hasPassword: !!data.password });
        result = handleAdminLogin(data.email, data.password);
        break;
      
      case 'admin/check-exists':
        result = checkAdminExists(data.email);
        break;
      
      case 'admin/create-test':
        result = createTestAdmin();
        break;
      
      case 'admin/list-raw':
        result = listAdminsRaw();
        break;

      case 'admin/admins':
        result = handleGetAllAdmins(token);
        break;

      case 'admin/create-admin':
        result = handleCreateAdmin(token, data);
        break;

      // ========== NOVOS ENDPOINTS PARA ADMIN PAINEL ==========
      case 'getEmpresas':
        result = {
          success: true,
          data: getAllCompanies(data.spreadsheetId)
        };
        break;

      case 'getDiagnosticos':
        result = {
          success: true,
          data: getAllDiagnosticsForAdmin(data.spreadsheetId)
        };
        break;

      case 'getAdministradores':
        result = {
          success: true,
          data: getAllAdministrators(data.spreadsheetId)
        };
        break;

      case 'addEmpresa':
        result = {
          success: true,
          data: addCompanyAdmin(data.spreadsheetId, data.empresa)
        };
        break;

      case 'updateEmpresa':
        result = {
          success: true,
          data: updateCompanyAdmin(data.spreadsheetId, data.id, data.empresa)
        };
        break;

      case 'deleteEmpresa':
        result = {
          success: true,
          data: deleteCompanyAdmin(data.spreadsheetId, data.id)
        };
        break;

      case 'deleteDiagnostico':
        result = {
          success: true,
          data: deleteDiagnosticoAdmin(data.spreadsheetId, data.id, data.tipo)
        };
        break;

      case 'addAdministrador':
        result = {
          success: true,
          data: addAdministratorAdmin(data.spreadsheetId, data.admin)
        };
        break;case 'admin/update-admin':
        result = handleUpdateAdmin(token, data);
        break;

      case 'admin/delete-admin':
        result = handleDeleteAdmin(token, data.adminId);
        break;

      case 'admin/promote-admin':
        result = handlePromoteAdmin(token, data.adminId);
        break;

      case 'admin/demote-admin':
        result = handleDemoteAdmin(token, data.adminId);
        break;

      case 'admin/reset-admin-password':
        result = handleResetAdminPassword(token, data.adminId);
        break;

      case 'admin/send-admin-credentials':
        result = handleSendAdminCredentials(token, data);
        break;
      
      // ========== ESTATÍSTICAS E ANALYTICS ==========
      case 'admin/statistics':
        result = getAdminStatistics(token);
        break;
      
      case 'admin/activity-logs':
        result = getActivityLogs(token, data);
        break;
      
      case 'admin/dashboard-data':
        result = getAdminDashboardData(token);
        break;
      
      // ========== SETUP INICIAL ==========
      case 'setup-initial-admin':
        result = setupInitialAdmin();
        break;
        
      // ========== EXPORTAÇÃO ==========
      case 'export-strategic':
        result = exportStrategicReport(token, data.id, data.format);
        break;
        
      case 'export-management':
        result = exportManagementReport(token, data.id, data.format);
        break;
        
      case 'admin/list-users':
        result = listUsersRaw(token);
        break;

      case 'admin/list-companies':
        result = listCompaniesRaw(token);
        break;
        
      case 'debug/list-companies':
        result = listCompaniesDebug();
        break;
        
      case 'debug/list-admins':
        result = listAdminsDebug();
        break;
        
      case 'debug/show-company':
        // Mostrar TODOS os dados de uma empresa específica
        result = debugShowCompany(data.email);
        break;
        
      case 'debug/verify-token':
        // Endpoint para verificar se token é válido
        const adminCheck = isAdmin(token);
        result = {
          success: true,
          message: 'Debug de token',
          token: token ? `${token.substring(0, 30)}...` : 'VAZIO',
          isValid: !!adminCheck,
          admin: adminCheck ? {
            id: adminCheck.id,
            email: adminCheck.email,
            level: adminCheck.level
          } : null
        };
        break;
        
      default:
        console.error('❌ Endpoint não encontrado:', endpoint);
        result = {
          success: false,
          message: `Endpoint não encontrado: ${endpoint}`,
          availableEndpoints: [
            'test', 'health', 'init',
            'strategic-questions', 'management-questions',
            'login', 'register',
            'save-strategic', 'save-management',
            'dashboard-stats', 'profile',
            'admin/delete-admin', 'admin/delete-company'
          ]
        };
    }
    
    console.log('✅ handleRequest finalizado. Resultado:', result.success ? 'SUCESSO' : 'ERRO');
    if (!result.success) {
      console.log('   Mensagem de erro:', result.message);
    }
    
  } catch (error) {
    console.error('❌ ERRO NO SERVIDOR:', error);
    result = {
      success: false,
      message: 'Erro interno do servidor',
      error: error.toString(),
      stack: error.stack
    };
  }
  
  // Garantir que sempre retornamos um objeto válido
  if (!result || typeof result !== 'object') {
    console.warn('⚠️ handleRequest: result não é um objeto válido, criando resposta de erro');
    result = {
      success: false,
      message: 'Resposta inválida do servidor',
      originalResult: result
    };
  }
  
  // Retorna o objeto de resultado; doGet/doPost cuidam da serialização
  return result;
}

// ============================================
// FUNÇÕES DE INICIALIZAÇÃO DO SISTEMA
// ============================================

/**
 * Inicializa todas as abas do sistema
 */
function initSheets() {
  console.log('🚀 INICIALIZANDO SISTEMA...');
  
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    
    if (!ss) {
      throw new Error('Não foi possível acessar a planilha com o ID fornecido');
    }
    
    // Obter abas existentes
    const existingSheets = ss.getSheets();
    const existingNames = existingSheets.map(sheet => sheet.getName());
    
    console.log(`📋 ${existingNames.length} abas existentes:`);
    existingNames.forEach(name => console.log(`   - ${name}`));
    
    const requiredSheets = Object.values(SHEETS);
    const createdSheets = [];
    const errors = [];
    
    // Criar abas faltantes
    requiredSheets.forEach(sheetName => {
      try {
        if (!existingNames.includes(sheetName)) {
          console.log(`   Criando aba: ${sheetName}`);
          const newSheet = ss.insertSheet(sheetName);
          setupSheetHeaders(newSheet, sheetName);
          createdSheets.push(sheetName);
        }
      } catch (error) {
        errors.push(`${sheetName}: ${error.message}`);
        console.error(`   ❌ Erro ao criar ${sheetName}:`, error.message);
      }
    });
    
    // Carregar dados iniciais
    loadInitialData();
    
    // Criar administrador padrão
    createDefaultAdmin();
    
    console.log(`✅ SISTEMA INICIALIZADO: ${createdSheets.length} abas criadas`);
    
    return {
      success: true,
      message: 'Sistema inicializado com sucesso',
      createdSheets: createdSheets,
      totalSheets: ss.getSheets().length,
      errors: errors.length > 0 ? errors : null,
      timestamp: new Date().toISOString()
    };
    
  } catch (error) {
    console.error('❌ ERRO NA INICIALIZAÇÃO:', error);
    return {
      success: false,
      message: 'Erro na inicialização do sistema',
      error: error.toString()
    };
  }
}

/**
 * Configura cabeçalhos de uma aba
 */
function setupSheetHeaders(sheet, sheetName) {
  try {
    let headers = [];
    
    // Definir cabeçalhos baseados no nome da aba
    switch(sheetName) {
      case 'EMPRESAS':
        headers = ['ID', 'Nome', 'DocTipo', 'DocNumero', 'Email', 'Telefone', 'Endereco', 'Setor', 'Funcionarios', 'ContatoNome', 'ContatoCargo', 'Status', 'DataCriacao', 'UltimoAcesso', 'SenhaHash', 'SenhaTemp', 'MustChangePassword', 'EnvioCredenciais', 'Token', 'DiagnosticosPermitidos_JSON'];
        break;
      case 'Usuarios':
        headers = ['ID', 'Email', 'Senha_Hash', 'Nome', 'EmpresaID', 'Role', 'UltimoLogin', 'DataCriacao', 'Status', 'Token'];
        break;
      case 'Administradores':
        headers = ['ID', 'Email', 'Senha_Hash', 'Nome', 'Nivel', 'Status', 'UltimoLogin', 'DataCriacao', 'Token', 'Permissoes_JSON'];
        break;
      case 'PerguntasEstrategicas':
        headers = ['ID', 'Numero', 'Area', 'Texto', 'Descricao'];
        break;
      case 'PerguntasGestao':
        headers = ['ID', 'Categoria', 'Titulo', 'Descricao', 'Pratica', 'Opcoes_JSON', 'Peso', 'Ordem', 'Dica_Verde', 'Dica_Amarelo', 'Dica_Vermelho', 'Ativo'];
        break;
      case 'PerguntasIgrejas':
        headers = ['ID', 'Numero', 'Area', 'Texto', 'Descricao'];
        break;
      case 'DiagnosticosEstrategicos':
        headers = ['ID', 'Empresa_ID', 'Data', 'PontuacaoTotal', 'Respostas', 'Status', 'TempoResposta', 'Areas_JSON', 'Recomendacoes_JSON', 'DataCriacao'];
        break;
      case 'DiagnosticosGestao':
        headers = ['ID', 'Empresa_ID', 'Data', 'Respostas_JSON', 'Analise_JSON', 'Nivel_Geral', 'Cor_Geral', 'Distribuicao_JSON', 'Plano_Acao_JSON', 'DataCriacao', 'Status', 'Score_Porcentagem'];
        break;
      case 'DiagnosticosIgrejas':
        headers = ['ID', 'Empresa_ID', 'Data', 'PontuacaoTotal', 'Nivel', 'Devolutiva', 'Respostas_JSON', 'Status', 'TempoResposta', 'Areas_JSON', 'Recomendacoes_JSON', 'DataCriacao'];
        break;
      case 'Logs':
        headers = ['ID', 'Tipo', 'UsuarioID', 'EmpresaID', 'Descricao', 'Data', 'IP', 'Navegador', 'Status'];
        break;
      case 'Configuracoes':
        headers = ['Chave', 'Valor', 'Descricao'];
        break;
      case 'Estatisticas':
        headers = ['ID', 'EmpresaID', 'Mes', 'DiagnosticosEstrategicos', 'DiagnosticosGestao', 'MediaEstrategica', 'MediaGestao', 'UsuariosAtivos', 'TaxaConclusao', 'DataAtualizacao'];
        break;
      case 'EmailsTemplates':
        headers = ['ID', 'Tipo', 'Assunto', 'Corpo_HTML', 'Variaveis_JSON', 'Ativo', 'DataCriacao'];
        break;
      case 'ModelosRelatorios':
        headers = ['ID', 'Tipo', 'Nome', 'Template_HTML', 'CSS_JSON', 'Ativo', 'DataCriacao'];
        break;
    }
    
    if (headers.length > 0) {
      sheet.clear();
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      
      // Formatar cabeçalho
      const headerRange = sheet.getRange(1, 1, 1, headers.length);
      headerRange.setBackground('#2c3e50')
        .setFontColor('white')
        .setFontWeight('bold');
      
      sheet.setFrozenRows(1);
      sheet.autoResizeColumns(1, headers.length);
      
      console.log(`   ✅ Cabeçalhos configurados: ${sheetName} (${headers.length} colunas)`);
    }
    
  } catch (error) {
    console.error(`   ❌ Erro ao configurar ${sheetName}:`, error);
  }
}

/**
 * Carrega dados iniciais do sistema
 */
function loadInitialData() {
  console.log('📝 CARREGANDO DADOS INICIAIS...');
  
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    
    // 1. CONFIGURAÇÕES
    const configSheet = ss.getSheetByName('Configuracoes');
    if (configSheet && configSheet.getLastRow() <= 1) {
      const configs = [
        ['NOME_SISTEMA', 'RAIO-X ESTRATÉGICO EMPRESARIAL APEX', 'Nome do sistema'],
        ['VERSAO', '1.0.0', 'Versão atual do sistema'],
        ['DATA_INSTALACAO', new Date().toISOString(), 'Data de instalação do sistema'],
        ['EMAIL_ADMIN', 'admin@empresa.com', 'Email do administrador'],
        ['URL_SISTEMA', 'https://script.google.com/macros/s/AKfycbyNwxfsTZNsOpX44wG-P_2dRt2hmVA0_Ok-mcRcOjwuPXv4E6NzZxFYUM19dsKH2m0Nww/exec', 'URL do sistema'],
        ['STATUS', 'ATIVO', 'Status do sistema (ATIVO/INATIVO)'],
        ['TEMPO_SESSAO', '7200', 'Tempo de sessão em segundos (2 horas)'],
        ['IDIOMA_PADRAO', 'pt-BR', 'Idioma padrão do sistema']
      ];
      configSheet.getRange(2, 1, configs.length, 3).setValues(configs);
      console.log(`   ✅ ${configs.length} configurações adicionadas`);
    }

    // ADMINISTRADORES
    const adminSheet = ss.getSheetByName('Administradores');
    if (adminSheet && adminSheet.getLastRow() <= 1) {
      const admins = [
        ['ADM-001', 'admin@empresa.com', hashPassword('admin123'), 'Administrador Principal', 'superadmin', 'active', new Date().toISOString(), new Date().toISOString(), generateToken('ADM-001'), '{"tudo": true}'],
        ['ADM-002', 'suporte@empresa.com', hashPassword('suporte123'), 'Suporte Técnico', 'admin', 'active', new Date().toISOString(), new Date().toISOString(), generateToken('ADM-002'), '{"empresas": true, "diagnosticos": true, "relatorios": true}']
      ];
      adminSheet.getRange(2, 1, admins.length, 10).setValues(admins);
      console.log(`   ✅ ${admins.length} administradores criados`);
    }
    
    // 2. PERGUNTAS ESTRATÉGICAS (62 perguntas)
    const strategicSheet = ss.getSheetByName('PerguntasEstrategicas');
    if (strategicSheet && strategicSheet.getLastRow() <= 1) {
      const questions = generateStrategicQuestions();
      strategicSheet.getRange(2, 1, questions.length, 5).setValues(questions);
      console.log(`   ✅ ${questions.length} perguntas estratégicas adicionadas`);
    }
    
    // 3. PERGUNTAS DE GESTÃO (11 categorias)
    const managementSheet = ss.getSheetByName('PerguntasGestao');
    if (managementSheet && managementSheet.getLastRow() <= 1) {
      const questions = generateManagementQuestions();
      managementSheet.getRange(2, 1, questions.length, 12).setValues(questions);
      console.log(`   ✅ ${questions.length} perguntas de gestão adicionadas`);
    }
    
    // 4. TEMPLATES DE EMAIL
    const emailSheet = ss.getSheetByName('EmailsTemplates');
    if (emailSheet && emailSheet.getLastRow() <= 1) {
      const templates = generateEmailTemplates();
      emailSheet.getRange(2, 1, templates.length, 7).setValues(templates);
      console.log(`   ✅ ${templates.length} templates de email adicionados`);
    }
    
    // 5. TEMPLATES DE RELATÓRIO
    const reportSheet = ss.getSheetByName('ModelosRelatorios');
    if (reportSheet && reportSheet.getLastRow() <= 1) {
      const templates = generateReportTemplates();
      reportSheet.getRange(2, 1, templates.length, 7).setValues(templates);
      console.log(`   ✅ ${templates.length} templates de relatório adicionados`);
    }
    
    console.log('✅ DADOS INICIAIS CARREGADOS COM SUCESSO');
    
  } catch (error) {
    console.error('❌ ERRO AO CARREGAR DADOS INICIAIS:', error);
  }
}

/**
 * Cria administrador padrão (aba Administradores)
 */
function createDefaultAdmin() {
  console.log('👑 VERIFICANDO ADMINISTRADORES...');
  
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const adminSheet = ss.getSheetByName('Administradores');
    
    if (!adminSheet) {
      console.log('   ⚠️ Aba Administradores não encontrada');
      return;
    }
    
    // Verificar se já existe admin
    if (adminSheet.getLastRow() <= 1) {
      const adminData = [
        'ADM-001',
        'admin@empresa.com',
        hashPassword('admin123'),
        'Administrador do Sistema',
        'superadmin',
        'active',
        new Date().toISOString(),
        new Date().toISOString(),
        generateToken('ADM-001'),
        '{"tudo": true}'
      ];
      
      adminSheet.appendRow(adminData);
      console.log('   ✅ Administrador padrão criado na aba Administradores');
      console.log('      📧 Email: admin@empresa.com');
      console.log('      🔑 Senha: admin123');
    } else {
      console.log('   ✅ Administradores já existem');
    }
    
  } catch (error) {
    console.error('   ❌ ERRO AO CRIAR ADMIN:', error);
  }
}

// ============================================
// FUNÇÕES DE ADMINISTRADORES - BACKEND
// ============================================

// Encontrar administrador por email
function findAdminByEmail(email) {
  try {
    console.log('🔍 Buscando admin por email:', email);
    
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('Administradores');
    
    if (!sheet) {
      console.log('❌ Aba Administradores não encontrada');
      return null;
    }
    
    const data = sheet.getDataRange().getValues();
    console.log(`📊 Total de linhas na planilha: ${data.length}`);
    
    // Normalizar email de busca
    const searchEmail = String(email).trim().toLowerCase();
    console.log('📧 Email normalizado para busca:', searchEmail);
    
    for (let i = 1; i < data.length; i++) {
      const rowEmail = String(data[i][1]).trim().toLowerCase();
      console.log(`  Linha ${i}: Email="${data[i][1]}" → normalizado="${rowEmail}", Match=${rowEmail === searchEmail}`);
      if (rowEmail === searchEmail) {
        console.log(`✅ Admin encontrado na linha ${i}`);
        let permissions = {};
        try {
          if (data[i][9]) permissions = JSON.parse(data[i][9]);
        } catch (e) {
          permissions = {};
        }
        return {
          ID: data[i][0],
          EMAIL: data[i][1],
          SENHA_HASH: data[i][2],
          NOME: data[i][3],
          NIVEL: data[i][4],
          STATUS: data[i][5],
          TOKEN: data[i][8],
          PERMISSOES: permissions
        };
      }
    }
    
    console.log('❌ Admin não encontrado');
    return null;
    
  } catch (error) {
    console.error('❌ ERRO findAdminByEmail:', error);
    return null;
  }
}

/**
 * Verifica se o token pertence a um administrador válido
 * @param {string} token - Token de autenticação
 * @returns {Object|null} - Dados do admin se válido, null caso contrário
 */
function isAdmin(token) {
  if (!token) {
    console.log('⚠️ isAdmin: Token vazio');
    return null;
  }

  // Remover espaços em branco
  const cleanToken = token.trim();
  console.log('🔍 isAdmin: Procurando token (limpo):', cleanToken.substring(0, 30) + '...');
  console.log('🔍 isAdmin: Comprimento do token:', cleanToken.length);

  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName(SHEETS.ADMINS);
    
    if (!sheet) {
      console.error('❌ isAdmin: Aba de administradores não encontrada');
      return null;
    }

    const data = sheet.getDataRange().getValues();
    const COL = COLUMN_MAPPING.ADMINS;
    
    console.log(`📊 isAdmin: ${data.length - 1} admins na planilha, coluna TOKEN: ${COL.TOKEN}`);
    
    // Buscar admin pelo token
    for (let i = 1; i < data.length; i++) {
      const sheetToken = data[i][COL.TOKEN] ? data[i][COL.TOKEN].toString().trim() : '';
      const adminId = data[i][COL.ID];
      
      console.log(`   Linha ${i}: ID=${adminId}`);
      console.log(`            Token armazenado: ${sheetToken ? sheetToken.substring(0, 30) + '... (len: ' + sheetToken.length + ')' : 'VAZIO'}`);
      
      if (sheetToken === cleanToken) {
        const admin = {
          id: data[i][COL.ID],
          email: data[i][COL.EMAIL],
          passwordHash: data[i][COL.SENHA_HASH],
          name: data[i][COL.NOME],
          level: data[i][COL.NIVEL] || 'admin',
          status: data[i][COL.STATUS] || 'active',
          lastLogin: data[i][COL.ULTIMO_LOGIN],
          createdAt: data[i][COL.CRIADO_EM],
          token: data[i][COL.TOKEN]
        };
        
        console.log('✅ isAdmin: MATCH ENCONTRADO!', admin.id, admin.email, admin.level);
        return admin;
      }
    }
    
    console.log('⚠️ isAdmin: Token não encontrado na base');
    return null;
    
  } catch (error) {
    console.error('❌ isAdmin: Erro ao verificar token:', error);
    return null;
  }
}

function requireAdmin(token, minLevel = 'admin') {
  console.log('🔐 requireAdmin: Verificando permissões');
  console.log('   minLevel esperado:', minLevel);
  console.log('   token:', token ? token.substring(0, 30) + '... (len:' + token.length + ')' : 'VAZIO');
  
  const admin = isAdmin(token);
  console.log('📋 requireAdmin: isAdmin retornou:', admin ? { id: admin.id, level: admin.level, status: admin.status } : 'FALSE');
  
  if (!admin) {
    // Fallback: tentar decodificar o token para obter o adminId e autorizar provisoriamente
    try {
      console.warn('⚠️ requireAdmin: Token não encontrado, tentando fallback por ID dentro do token');
      const adminFromToken = fallbackAdminFromToken(token);
      if (adminFromToken) {
        console.warn('⚠️ requireAdmin: Fallback bem-sucedido. Regravando token na planilha...');
        updateAdminToken(adminFromToken.id, token.trim());
        return {
          authorized: true,
          admin: adminFromToken
        };
      }
    } catch (fallbackErr) {
      console.error('❌ requireAdmin: Erro no fallback de token:', fallbackErr);
    }

    console.log('❌ requireAdmin: Acesso negado - não é admin');
    return {
      authorized: false,
      message: 'Acesso restrito a administradores'
    };
  }
  
  // Verificar status
  if (admin.status !== 'active') {
    console.log(`❌ requireAdmin: Status inativo (${admin.status})`);
    return {
      authorized: false,
      message: 'Conta de administrador inativa'
    };
  }
  
  // Verificar nível mínimo necessário
  // Corrigir para aceitar tanto 'admin' quanto 'super_admin' como nível válido para admin
  const levels = { 'auditor': 1, 'admin': 2, 'superadmin': 3, 'super_admin': 3 };
  // Normalizar nível do admin para minúsculo e sem underline
  let adminLevel = (admin.level || '').toString().toLowerCase().replace('_', '');
  if (adminLevel === 'superadmin' || adminLevel === 'super admin') adminLevel = 'superadmin';
  if (adminLevel === 'admin') adminLevel = 'admin';
  const userLevel = levels[adminLevel] || 0;
  const requiredLevel = levels[minLevel] || 0;
  console.log(`   Nível comparativo: ${adminLevel}(${userLevel}) >= ${minLevel}(${requiredLevel})?`);
  if (userLevel < requiredLevel) {
    console.log(`❌ requireAdmin: Nível insuficiente (${adminLevel}(${userLevel}) < ${minLevel}(${requiredLevel}))`);
    return {
      authorized: false,
      message: `Nível de acesso insuficiente. Necessário: ${minLevel}`
    };
  }
  
  console.log(`✅ requireAdmin: Autorizado! Nível=${admin.level}`);
  return {
    authorized: true,
    admin: admin
  };
}

// Fallback para extrair ID do token base64 e buscar admin por ID
function fallbackAdminFromToken(token) {
  if (!token) return null;
  try {
    const padded = token + '='.repeat((4 - (token.length % 4)) % 4);
    const decoded = Utilities.newBlob(Utilities.base64Decode(padded)).getDataAsString();
    // Formato: userId:timestamp:random
    const parts = decoded.split(':');
    const adminId = parts[0];
    console.warn('⚠️ fallbackAdminFromToken: Token decodificado →', decoded);
    if (!adminId) return null;

    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName(SHEETS.ADMINS);
    if (!sheet) return null;
    const data = sheet.getDataRange().getValues();
    const COL = COLUMN_MAPPING.ADMINS;

    for (let i = 1; i < data.length; i++) {
      if (data[i][COL.ID] === adminId) {
        return {
          id: data[i][COL.ID],
          email: data[i][COL.EMAIL],
          level: data[i][COL.NIVEL] || 'admin',
          status: data[i][COL.STATUS] || 'active'
        };
      }
    }
    return null;
  } catch (err) {
    console.error('❌ fallbackAdminFromToken: erro ao decodificar token', err);
    return null;
  }
}

// Login específico para administradores (aceita email ou objeto admin)
function handleAdminLogin(adminOrEmail, password) {
  try {
    const admin = typeof adminOrEmail === 'string' ? findAdminByEmail(adminOrEmail) : adminOrEmail;

    if (!admin) {
      return {
        success: false,
        message: 'Administrador não encontrado'
      };
    }

    // Verificar senha
    if (admin.SENHA_HASH !== hashPassword(password)) {
      return {
        success: false,
        message: 'Senha incorreta'
      };
    }
    
    // Verificar status
    if (admin.STATUS !== 'active') {
      return {
        success: false,
        message: 'Conta de administrador inativa'
      };
    }
    
    // Gerar novo token
    const newToken = generateToken(admin.ID);
    console.log('🔑 handleAdminLogin: Token gerado:', newToken.substring(0, 30) + '...');
    
    // Atualizar token e último login
    const tokenSaved = updateAdminToken(admin.ID, newToken);
    if (!tokenSaved) {
      console.error('❌ handleAdminLogin: FALHA ao salvar token na planilha!');
      return {
        success: false,
        message: 'Erro ao salvar credenciais de autenticação. Tente novamente.'
      };
    }
    
    updateAdminLastLogin(admin.ID);
    
    // Log da atividade
    logActivity('admin_login', admin.ID, 'Login administrativo realizado');
    
    const response = {
      success: true,
      token: newToken,
      user: {
        id: admin.ID,
        email: admin.EMAIL,
        name: admin.NOME,
        role: 'admin',
        level: admin.NIVEL,
        permissions: admin.PERMISSOES,
        companyId: '',
        companyName: 'Sistema',
        systemName: getSystemName()
      },
      systemName: getSystemName()
    };
    
    console.log(`✅ LOGIN ADMIN BEM-SUCEDIDO: ${admin.EMAIL}`);
    console.log('📤 Resposta retornada:', JSON.stringify(response).substring(0, 200));
    console.log('🔐 Token salvo na planilha e retornado ao cliente');
    
    return response;
    
  } catch (error) {
    console.error('❌ ERRO NO LOGIN ADMIN:', error);
    return {
      success: false,
      message: 'Erro no processo de login administrativo'
    };
  }
}

// Atualizar token do administrador
function updateAdminToken(adminId, token) {
  try {
    console.log('🔄 updateAdminToken: Iniciando atualização de token');
    console.log('  - Admin ID:', adminId);
    console.log('  - Token:', token ? token.substring(0, 30) + '...' : 'VAZIO');
    console.log('  - Comprimento do token:', token ? token.length : 0);
    
    if (!adminId) {
      console.error('❌ updateAdminToken: Admin ID vazio!');
      return false;
    }
    
    if (!token) {
      console.error('❌ updateAdminToken: Token vazio!');
      return false;
    }
    
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('Administradores');
    
    if (!sheet) {
      console.error('❌ updateAdminToken: Aba Administradores não encontrada!');
      return false;
    }
    
    const data = sheet.getDataRange().getValues();
    const COL = COLUMN_MAPPING.ADMINS;
    console.log('📊 updateAdminToken: Total de admins na planilha:', data.length - 1);
    
    let adminFound = false;
    for (let i = 1; i < data.length; i++) {
      if (data[i][COL.ID] === adminId) {
        console.log(`✅ updateAdminToken: Admin encontrado na linha ${i + 1}`);
        
        // Atualizar token (coluna TOKEN + 1 porque getRange é 1-indexed)
        const cleanToken = token.trim();
        sheet.getRange(i + 1, COL.TOKEN + 1).setValue(cleanToken);
        
        // Forçar flush para garantir que salvou
        SpreadsheetApp.flush();
        
        // Verificar se salvou corretamente
        const savedTokenRaw = sheet.getRange(i + 1, COL.TOKEN + 1).getValue();
        const savedToken = savedTokenRaw ? savedTokenRaw.toString().trim() : '';
        
        console.log('   Comparação de tokens após salvar:');
        console.log('   - Esperado (limpo):', cleanToken.substring(0, 30) + '... (len: ' + cleanToken.length + ')');
        console.log('   - Salvo:', savedToken ? savedToken.substring(0, 30) + '... (len: ' + savedToken.length + ')' : 'VAZIO');
        console.log('   - Iguais?', savedToken === cleanToken);
        
        if (savedToken === cleanToken) {
          console.log('✅ updateAdminToken: Token salvo com SUCESSO na planilha!');
          adminFound = true;
        } else {
          console.error('❌ updateAdminToken: FALHA ao salvar token!');
          console.error('  - Bytes esperado:', Array.from(cleanToken).map(c => c.charCodeAt(0)));
          console.error('  - Bytes salvo:', Array.from(savedToken).map(c => c.charCodeAt(0)));
          return false;
        }
        break;
      }
    }
    
    if (!adminFound) {
      const COL = COLUMN_MAPPING.ADMINS;
      console.error('❌ updateAdminToken: Admin não encontrado na planilha!');
      console.error('  - ID procurado:', adminId);
      console.error('  - IDs disponíveis:', data.slice(1).map(row => row[COL.ID]).join(', '));
      return false;
    }
    
    return true;
    
  } catch (error) {
    console.error('❌ updateAdminToken: ERRO ao atualizar token:', error);
    console.error('  - Stack:', error.stack);
    return false;
  }
}

// Atualizar último login do administrador
function updateAdminLastLogin(adminId) {
  try {
    console.log('🕒 updateAdminLastLogin: Atualizando último login do admin:', adminId);
    
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('Administradores');
    
    if (!sheet) {
      console.error('❌ updateAdminLastLogin: Aba Administradores não encontrada');
      return false;
    }
    
    const data = sheet.getDataRange().getValues();
    const COL = COLUMN_MAPPING.ADMINS;
    const now = new Date().toISOString();
    
    for (let i = 1; i < data.length; i++) {
      if (data[i][COL.ID] === adminId) {
        sheet.getRange(i + 1, COL.ULTIMO_LOGIN + 1).setValue(now);
        SpreadsheetApp.flush();
        console.log('✅ updateAdminLastLogin: Último login atualizado:', now);
        return true;
      }
    }
    
    console.error('❌ updateAdminLastLogin: Admin não encontrado:', adminId);
    return false;
    
  } catch (error) {
    console.error('❌ updateAdminLastLogin: Erro ao atualizar:', error);
    return false;
  }
}

// Função de debug para listar todos os usuários
function listUsersRaw(token) {
  console.log('🔍 listUsersRaw: Iniciando listagem de todos os usuários');
  
  try {
    // Verificar se é admin
    const auth = requireAdmin(token, 'admin');
    if (!auth.authorized) {
      console.log('❌ Acesso negado:', auth.message);
      return {
        success: false,
        message: auth.message
      };
    }
    
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('Usuarios');
    
    if (!sheet) {
      console.log('❌ Aba Usuarios não encontrada');
      return {
        success: false,
        message: 'Aba Usuarios não encontrada'
      };
    }
    
    const data = sheet.getDataRange().getValues();
    console.log('📊 Total de linhas (incluindo header):', data.length);
    
    const headers = data[0];
    const users = [];
    
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      
      // Ignorar linhas completamente vazias
      if (!row[0] && !row[1] && !row[2]) continue;
      
      users.push({
        _rowNumber: i + 1,
        ID: row[0],
        EMAIL: row[1],
        SENHA_HASH: row[2] ? (row[2].substring(0, 20) + '...') : '',
        NOME: row[3],
        EMPRESA_ID: row[4],
        ROLE: row[5],
        ULTIMO_LOGIN: row[6],
        DATA_CRIACAO: row[7],
        STATUS: row[8],
        TOKEN: row[9] ? (row[9].substring(0, 20) + '...') : ''
      });
    }
    
    console.log('✅ Usuários encontrados:', users.length);
    
    return {
      success: true,
      totalRows: data.length - 1,
      headers: headers,
      users: users
    };
    
  } catch (error) {
    console.error('❌ Erro em listUsersRaw:', error);
    return {
      success: false,
      message: 'Erro ao listar usuários: ' + error.toString()
    };
  }
}

// Função de debug para listar empresas (credenciais)
function listCompaniesRaw(token) {
  console.log('🔍 listCompaniesRaw: Iniciando listagem de empresas');
  try {
    const auth = requireAdmin(token, 'admin');
    if (!auth.authorized) {
      console.log('❌ Acesso negado:', auth.message);
      return { success: false, message: auth.message };
    }

    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('EMPRESAS');
    if (!sheet) {
      console.log('❌ Aba EMPRESAS não encontrada');
      return { success: false, message: 'Aba EMPRESAS não encontrada' };
    }

    const data = sheet.getDataRange().getValues();
    console.log('📊 Total de linhas (incluindo header):', data.length);

    const headers = data[0];
    const COL = COLUMN_MAPPING.EMPRESAS;
    const companies = [];
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      if (!row[COL.ID] && !row[COL.NOME] && !row[COL.EMAIL]) continue; // ignora linhas vazias
      companies.push({
        _rowNumber: i + 1,
        ID: row[COL.ID],
        NOME: row[COL.NOME],
        EMAIL: row[COL.EMAIL],
        STATUS: row[COL.STATUS],
        TEMP_PASSWORD: row[COL.SENHA_TEMP],
        TOKEN: row[COL.TOKEN] ? (row[COL.TOKEN].substring(0, 20) + '...') : '',
        ULTIMO_ACESSO: row[COL.ULTIMO_ACESSO]
      });
    }

    console.log('✅ Empresas retornadas:', companies.length);
    return { success: true, totalRows: data.length - 1, headers, companies };
  } catch (error) {
    console.error('❌ Erro em listCompaniesRaw:', error);
    return { success: false, message: 'Erro ao listar empresas: ' + error.toString() };
  }
}

// Função debug pública para listar empresas (sem autenticação)
function listCompaniesDebug() {
  console.log('🔍 listCompaniesDebug: Iniciando listagem público de empresas');
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('EMPRESAS');
    if (!sheet) {
      console.log('❌ Aba EMPRESAS não encontrada');
      return { success: false, message: 'Aba EMPRESAS não encontrada' };
    }

    const data = sheet.getDataRange().getValues();
    console.log('📊 Total de linhas (incluindo header):', data.length);
    console.log('📊 Headers:', JSON.stringify(data[0]));

    const COL = COLUMN_MAPPING.EMPRESAS;
    const companies = [];
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      // Incluir todas as colunas para debug completo (NOVA ESTRUTURA SEM TELEFONE/ENDERECO)
      companies.push({
        _rowNumber: i + 1,
        col0_ID: row[0],
        col1_NOME: row[1],
        col2_DOC_TIPO: row[2],
        col3_DOC_NUM: row[3],
        col4_EMAIL: row[4],
        col5_SETOR: row[5],
        col6_FUNCIONARIOS: row[6],
        col7_CONTATO_NOME: row[7],
        col8_CONTATO_CARGO: row[8],
        col9_STATUS: row[9],
        col10_CREATED_AT: row[10],
        col11_ULTIMO_ACESSO: row[11],
        col12_TEMP_PASSWORD: row[12] || '',
        col13_ENVIO_CRED: row[13] || '',
        col14_TOKEN: row[14] ? (row[14].substring(0, 20) + '...') : ''
      });
    }

    console.log('✅ Empresas retornadas:', companies.length);
    return { success: true, totalRows: data.length - 1, companies };
  } catch (error) {
    console.error('❌ Erro em listCompaniesDebug:', error);
    return { success: false, message: 'Erro ao listar empresas: ' + error.toString() };
  }
}

function listAdminsDebug() {
  console.log('🔍 listAdminsDebug: Iniciando listagem pública de administradores');
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('Administradores');
    if (!sheet) {
      console.log('❌ Aba Administradores não encontrada');
      return { success: false, message: 'Aba Administradores não encontrada' };
    }

    const data = sheet.getDataRange().getValues();
    console.log('📊 Total de linhas (incluindo header):', data.length);
    console.log('📊 Headers:', JSON.stringify(data[0]));

    const admins = [];
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      // Incluir todas as colunas para debug completo
      admins.push({
        _rowNumber: i + 1,
        col0_ID: row[0],
        col1_EMAIL: row[1],
        col2_SENHA_HASH: row[2] ? (row[2].substring(0, 20) + '...') : '',
        col3_NOME: row[3],
        col4_NIVEL: row[4],
        col5_STATUS: row[5],
        col6_ULTIMO_LOGIN: row[6],
        col7_CRIADO_EM: row[7],
        col8_TOKEN: row[8] ? (row[8].substring(0, 30) + '...') : 'VAZIO',
        col9_PERMISSOES: row[9]
      });
    }

    console.log('✅ Administradores retornados:', admins.length);
    return { success: true, totalRows: data.length - 1, admins };
  } catch (error) {
    console.error('❌ Erro em listAdminsDebug:', error);
    return { success: false, message: 'Erro ao listar administradores: ' + error.toString() };
  }
}

// ========== FUNÇÕES DE DEBUG ==========

function debugShowCompany(email) {
  console.log('🔍 debugShowCompany: Buscando empresa:', email);
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('EMPRESAS');
    if (!sheet) {
      return { success: false, message: 'Aba EMPRESAS não encontrada' };
    }

    const data = sheet.getDataRange().getValues();
    const headers = data[0];
    
    const searchEmail = String(email).trim().toLowerCase();
    
    for (let i = 1; i < data.length; i++) {
      const rowEmail = String(data[i][4]).trim().toLowerCase(); // Coluna E (4)
      if (rowEmail === searchEmail) {
        const companyData = {
          _linha: i + 1,
          _totalColunas: data[i].length,
          headers: headers,
          valores: {}
        };
        
        // Mapear cada coluna
        for (let j = 0; j < data[i].length; j++) {
          const colName = headers[j] || `Coluna_${j}`;
          const value = data[i][j];
          companyData.valores[`[${j}] ${colName}`] = value;
        }
        
        // Adicionar info específica
        companyData.mapeamento = {
          'COL.SENHA_TEMP': `índice ${COLUMN_MAPPING.EMPRESAS.SENHA_TEMP}`,
          'Valor_SENHA_TEMP': data[i][COLUMN_MAPPING.EMPRESAS.SENHA_TEMP],
          'COL.EMAIL': `índice ${COLUMN_MAPPING.EMPRESAS.EMAIL}`,
          'Valor_EMAIL': data[i][COLUMN_MAPPING.EMPRESAS.EMAIL]
        };
        
        console.log('✅ Empresa encontrada na linha', i + 1);
        console.log('📊 Total de colunas:', data[i].length);
        console.log('📊 Senha está em índice:', COLUMN_MAPPING.EMPRESAS.SENHA_TEMP);
        console.log('📊 Valor da senha:', data[i][COLUMN_MAPPING.EMPRESAS.SENHA_TEMP] ? '***' : 'VAZIO');
        
        return {
          success: true,
          data: companyData
        };
      }
    }
    
    return {
      success: false,
      message: 'Email não encontrado',
      searchEmail: searchEmail
    };
    
  } catch (error) {
    console.error('❌ debugShowCompany erro:', error);
    return {
      success: false,
      message: error.toString()
    };
  }
}

function checkAdminExists(email) {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('Administradores');
    
    if (!sheet) {
      return {
        success: false,
        message: 'Aba Administradores não existe',
        sheetExists: false
      };
    }
    
    const data = sheet.getDataRange().getValues();
    
    // Coletar TODOS os dados dos admins para debug
    const allAdmins = [];
    for (let i = 1; i < data.length; i++) {
      allAdmins.push({
        linha: i + 1,
        id: data[i][0],
        email: data[i][1],
        emailLength: data[i][1] ? data[i][1].length : 0,
        emailBytes: data[i][1] ? JSON.stringify([...data[i][1]].map(c => c.charCodeAt(0))) : '[]',
        nome: data[i][3],
        status: data[i][5]
      });
    }
    
    const admin = findAdminByEmail(email);
    
    return {
      success: true,
      exists: !!admin,
      emailBuscado: email,
      emailBuscadoLength: email.length,
      emailBuscadoBytes: JSON.stringify([...email].map(c => c.charCodeAt(0))),
      allAdmins: allAdmins,
      totalAdmins: data.length - 1,
      admin: admin ? {
        id: admin.ID,
        email: admin.EMAIL,
        nome: admin.NOME,
        nivel: admin.NIVEL,
        status: admin.STATUS,
        hasHash: !!admin.SENHA_HASH,
        hashLength: admin.SENHA_HASH ? admin.SENHA_HASH.length : 0
      } : null
    };
  } catch (error) {
    return {
      success: false,
      message: error.toString()
    };
  }
}

function createTestAdmin() {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('Administradores');
    
    if (!sheet) {
      return {
        success: false,
        message: 'Aba Administradores não existe'
      };
    }
    
    // Dados do admin de teste
    const adminId = 'ADM-002';
    const adminEmail = 'suporte@empresa.com';
    const adminPassword = '13579';
    const adminNome = 'Suporte Técnico';
    const nivel = 'superadmin';
    const status = 'active';
    const token = generateToken(adminId);
    const permissoes = JSON.stringify({
      companies: { create: true, read: true, update: true, delete: true },
      users: { create: true, read: true, update: true, delete: true },
      diagnostics: { create: true, read: true, update: true, delete: true },
      admins: { create: true, read: true, update: true, delete: true },
      reports: { create: true, read: true, update: true, delete: true }
    });
    
    // Verificar se já existe
    const existing = findAdminByEmail(adminEmail);
    if (existing) {
      return {
        success: false,
        message: 'Admin já existe',
        admin: existing
      };
    }
    
    // Hash da senha
    const passwordHash = hashPassword(adminPassword);
    
    // Adicionar à planilha
    sheet.appendRow([
      adminId,
      adminEmail,
      passwordHash,
      adminNome,
      nivel,
      status,
      '',
      new Date().toISOString(),
      token,
      permissoes
    ]);
    
    // FORÇAR FLUSH para garantir que foi salvo
    SpreadsheetApp.flush();
    
    // Aguardar um pouco e verificar se foi salvo
    Utilities.sleep(500);
    
    // Verificar se foi realmente salvo
    const verification = findAdminByEmail(adminEmail);
    
    console.log('✅ ADMIN DE TESTE CRIADO');
    console.log('ID:', adminId);
    console.log('Email:', adminEmail);
    console.log('Senha:', adminPassword);
    console.log('Hash:', passwordHash);
    console.log('Verificação após criar:', verification ? 'ENCONTRADO' : 'NÃO ENCONTRADO');
    
    return {
      success: true,
      message: 'Admin de teste criado com sucesso',
      credentials: {
        id: adminId,
        email: adminEmail,
        password: adminPassword,
        passwordHash: passwordHash
      },
      verification: verification ? {
        found: true,
        email: verification.EMAIL
      } : {
        found: false,
        message: 'Admin criado mas não encontrado - possível problema de cache'
      }
    };
    
  } catch (error) {
    console.error('Erro ao criar admin de teste:', error);
    return {
      success: false,
      message: error.toString()
    };
  }
}

// Listar todos os admins RAW (sem filtros)
function listAdminsRaw() {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('Administradores');
    
    if (!sheet) {
      return {
        success: false,
        message: 'Aba Administradores não existe'
      };
    }
    
    const data = sheet.getDataRange().getValues();
    const headers = data[0];
    
    const admins = [];
    for (let i = 1; i < data.length; i++) {
      const row = {};
      for (let j = 0; j < headers.length; j++) {
        const value = data[i][j];
        row[headers[j]] = value;
        row[headers[j] + '_type'] = typeof value;
        row[headers[j] + '_length'] = value ? String(value).length : 0;
      }
      row._rowNumber = i + 1;
      admins.push(row);
    }
    
    return {
      success: true,
      totalRows: data.length - 1,
      headers: headers,
      admins: admins
    };
    
  } catch (error) {
    return {
      success: false,
      message: error.toString()
    };
  }
}

// Atualizar último login do administrador
function updateAdminLastLogin(adminId) {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('Administradores');
    
    if (!sheet) return;
    
    const data = sheet.getDataRange().getValues();
    
    for (let i = 1; i < data.length; i++) {
      if (data[i][0] === adminId) {
        sheet.getRange(i + 1, 7).setValue(new Date().toISOString()); // Coluna Ultimo Login
        break;
      }
    }
    
  } catch (error) {
    console.error('Erro ao atualizar último login do admin:', error);
  }
}

// Obter todos os administradores (apenas para superadmin)
function handleGetAllAdmins(token) {
  try {
    // Verificar se é admin válido
    const admin = isAdmin(token);
    if (!admin) {
      return {
        success: false,
        message: 'Token inválido ou não autorizado'
      };
    }
    
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('Administradores');
    
    if (!sheet) {
      return {
        success: false,
        message: 'Aba de administradores não encontrada'
      };
    }
    
    const data = sheet.getDataRange().getValues();
    const COL = COLUMN_MAPPING.ADMINS;
    const admins = [];
    
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      
      // Ignorar linhas vazias
      if (!row[COL.ID] && !row[COL.EMAIL]) continue;
      
      // Parse das permissões JSON
      let permissions = {};
      try {
        if (row[COL.PERMISSOES] && row[COL.PERMISSOES].trim() !== '') {
          permissions = JSON.parse(row[COL.PERMISSOES]);
        }
      } catch (e) {
        permissions = {};
      }
      
      admins.push({
        id: row[COL.ID],
        email: row[COL.EMAIL],
        name: row[COL.NOME],
        level: row[COL.NIVEL],
        status: row[COL.STATUS],
        lastLogin: row[COL.ULTIMO_LOGIN],
        createdAt: row[COL.CRIADO_EM],
        permissions: permissions
      });
    }
    
    return {
      success: true,
      count: admins.length,
      admins: admins
    };
    
  } catch (error) {
    console.error('❌ ERRO AO OBTER ADMINISTRADORES:', error);
    return {
      success: false,
      message: 'Erro ao carregar administradores',
      error: error.toString()
    };
  }
}

// Criar novo administrador (apenas superadmin)
function handleCreateAdmin(token, data) {
  try {
    // Verificar se é admin (qualquer tipo de admin pode criar outros admins)
    const auth = requireAdmin(token, 'admin');
    if (!auth.authorized) {
      console.log('❌ handleCreateAdmin: Não autorizado para criar admin');
      return {
        success: false,
        message: auth.message
      };
    }
    
    console.log('✅ handleCreateAdmin: Admin autorizado, nível:', auth.admin.level);
    
    // Validação dos dados
    if (!data.email || !data.password) {
      console.log('❌ handleCreateAdmin: Email ou senha vazios');
      return {
        success: false,
        message: 'Email e senha são obrigatórios'
      };
    }
    
    // Verificar se email já existe
    if (findAdminByEmail(data.email)) {
      return {
        success: false,
        message: 'Email já cadastrado como administrador'
      };
    }
    
    // Criar ID único
    const adminId = 'ADM-' + generateId().substring(0, 8).toUpperCase();
    
    // Preparar permissões
    const permissions = data.permissions || {};
    if (data.level === 'superadmin') {
      permissions.tudo = true;
    }
    
    // Dados do novo admin
    const adminData = [
      adminId,
      data.email,
      hashPassword(data.password),
      data.name || '',
      data.level || 'admin',
      'active',
      new Date().toISOString(),
      new Date().toISOString(),
      generateToken(adminId),
      JSON.stringify(permissions)
    ];
    
    // Salvar na planilha
    console.log('💾 handleCreateAdmin: Salvando novo admin na planilha...');
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('Administradores');
    if (!sheet) {
      console.error('❌ handleCreateAdmin: Aba Administradores não encontrada');
      return { success: false, message: 'Aba Administradores não encontrada' };
    }
    
    sheet.appendRow(adminData);
    console.log('✅ handleCreateAdmin: Admin salvo na linha', sheet.getLastRow());
    
    // Tentar enviar email de boas-vindas (não falha se email falhar)
    try {
      const adminDataForEmail = {
        email: data.email,
        name: data.name || 'Administrador',
        level: data.level || 'admin'
      };
      console.log('📧 handleCreateAdmin: Tentando enviar email...');
      const emailSent = sendAdminWelcomeEmail(adminDataForEmail, data.password);
      console.log('📤 handleCreateAdmin: Email enviado?', emailSent);
    } catch (emailError) {
      console.error('⚠️ handleCreateAdmin: Aviso - Email não pôde ser enviado:', emailError);
    }
    
    // Log da atividade
    logActivity('admin_created', auth.admin.id, `Novo administrador criado: ${data.email}`);
    
    const response = {
      success: true,
      adminId: adminId,
      name: data.name || 'Administrador',
      email: data.email,
      password: data.password,
      level: data.level || 'admin',
      message: 'Administrador criado com sucesso'
    };
    
    console.log('🎉 handleCreateAdmin: Sucesso! Retornando:', response);
    return response;
    
  } catch (error) {
    console.error('❌ ERRO AO CRIAR ADMINISTRADOR:', error);
    console.error('   Stack:', error.stack);
    return {
      success: false,
      message: 'Erro ao criar administrador',
      error: error.toString()
    };
  }
}

// Atualizar administrador (apenas superadmin)
function handleUpdateAdmin(token, data) {
  try {
    // Qualquer admin pode editar
    const auth = requireAdmin(token, 'admin');
    if (!auth.authorized) {
      console.log('❌ handleUpdateAdmin: Não autorizado');
      return { success: false, message: auth.message };
    }
    console.log('✅ handleUpdateAdmin: Admin autorizado, nível:', auth.admin.level);

    if (!data.adminId) {
      return { success: false, message: 'adminId é obrigatório' };
    }

    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('Administradores');
    if (!sheet) {
      return { success: false, message: 'Aba de administradores não encontrada' };
    }

    const dataRange = sheet.getDataRange().getValues();
    let updated = false;

    for (let i = 1; i < dataRange.length; i++) {
      if (dataRange[i][0] === data.adminId) {
        // Atualizações opcionais
        if (data.email) sheet.getRange(i + 1, 2).setValue(data.email);
        if (data.password) sheet.getRange(i + 1, 3).setValue(hashPassword(data.password));
        if (data.name) sheet.getRange(i + 1, 4).setValue(data.name);
        if (data.level) sheet.getRange(i + 1, 5).setValue(data.level);
        if (data.status) sheet.getRange(i + 1, 6).setValue(data.status);
        if (data.permissions) sheet.getRange(i + 1, 10).setValue(JSON.stringify(data.permissions));
        updated = true;
        break;
      }
    }

    if (!updated) {
      return { success: false, message: 'Administrador não encontrado' };
    }

    logActivity('admin_updated', auth.admin.id, `Admin atualizado: ${data.adminId}`);

    return { success: true, message: 'Administrador atualizado com sucesso' };
  } catch (error) {
    console.error('❌ ERRO AO ATUALIZAR ADMINISTRADOR:', error);
    return { success: false, message: 'Erro ao atualizar administrador', error: error.toString() };
  }
}

// Deletar administrador (apenas admin)
function handleDeleteAdmin(token, adminId) {
  try {
    console.log('🗑️ ========== handleDeleteAdmin INICIADO ==========');
    console.log('   AdminId recebido:', adminId);
    console.log('   Token recebido:', token ? token.substring(0, 30) + '...' : 'VAZIO');
    // Qualquer admin pode deletar
    const auth = requireAdmin(token, 'admin');
    console.log('   Resultado requireAdmin:', auth);
    if (!auth.authorized) {
      const errorResponse = { success: false, message: auth.message || 'Não autorizado' };
      console.log('   Retornando:', errorResponse);
      return errorResponse;
    }
    if (!adminId) {
      return { success: false, message: 'adminId é obrigatório' };
    }
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('Administradores');
    if (!sheet) {
      return { success: false, message: 'Aba de administradores não encontrada' };
    }
    const dataRange = sheet.getDataRange().getValues();
    let deleted = false;
    for (let i = 1; i < dataRange.length; i++) {
      if (dataRange[i][0] === adminId) {
        sheet.deleteRow(i + 1);
        deleted = true;
        break;
      }
    }
    if (!deleted) {
      return { success: false, message: 'Administrador não encontrado' };
    }
    logActivity('admin_deleted', auth.admin.id, `Admin removido: ${adminId}`);
    return { success: true, message: 'Administrador removido com sucesso' };
  } catch (error) {
    return { success: false, message: 'Erro ao deletar administrador', error: error && error.toString ? error.toString() : String(error) };
  }
}

// Redefinir senha de administrador (apenas superadmin)
function handleResetAdminPassword(token, adminId) {
  try {
    const auth = requireAdmin(token, 'superadmin');
    if (!auth.authorized) {
      return { success: false, message: auth.message };
    }

    if (!adminId) {
      return { success: false, message: 'adminId é obrigatório' };
    }

    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('Administradores');
    if (!sheet) {
      return { success: false, message: 'Aba de administradores não encontrada' };
    }

    const dataRange = sheet.getDataRange().getValues();
    let updated = false;
    let tempPassword = generateTempPassword();

    for (let i = 1; i < dataRange.length; i++) {
      if (dataRange[i][0] === adminId) {
        sheet.getRange(i + 1, 3).setValue(hashPassword(tempPassword)); // Senha_Hash
        sheet.getRange(i + 1, 9).setValue(generateToken(adminId)); // Token
        sheet.getRange(i + 1, 7).setValue(new Date().toISOString()); // UltimoLogin (atualiza carimbo)
        updated = true;
        break;
      }
    }

    if (!updated) {
      return { success: false, message: 'Administrador não encontrado' };
    }

    logActivity('admin_password_reset', auth.admin.id, `Senha redefinida para admin: ${adminId}`);

    return {
      success: true,
      message: 'Senha redefinida com sucesso',
      tempPassword: tempPassword
    };
  } catch (error) {
    console.error('❌ ERRO AO REDEFINIR SENHA DO ADMINISTRADOR:', error);
    return { success: false, message: 'Erro ao redefinir senha', error: error.toString() };
  }
}

// Reenviar credenciais do administrador por email
function handleSendAdminCredentials(token, data) {
  try {
    console.log('📬 handleSendAdminCredentials: Solicitação recebida');
    console.log('   - Email:', data?.email);
    console.log('   - Nome:', data?.name);
    
    const auth = requireAdmin(token, 'superadmin');
    if (!auth.authorized) {
      console.error('❌ Não autorizado para enviar credenciais');
      return { success: false, message: auth.message };
    }

    if (!data || !data.email || !data.password) {
      console.error('❌ Dados incompletos para envio de credenciais');
      return { success: false, message: 'Email e senha são obrigatórios' };
    }

    const adminData = {
      name: data.name || 'Administrador',
      email: data.email,
      level: data.level || 'admin'
    };

    console.log('📧 handleSendAdminCredentials: Chamando sendAdminWelcomeEmail...');
    const emailSent = sendAdminWelcomeEmail(adminData, data.password);
    console.log('   Resultado do envio:', emailSent);

    const response = {
      success: true,
      emailSent: !!emailSent,
      message: emailSent ? 'Credenciais enviadas com sucesso' : 'Credenciais preparadas, mas email não pôde ser enviado'
    };
    
    console.log('✅ handleSendAdminCredentials: Resposta pronta', response);
    return response;
  } catch (error) {
    console.error('❌ ERRO AO ENVIAR CREDENCIAIS DO ADMIN:', error);
    return { success: false, message: 'Erro ao enviar credenciais', error: error.toString() };
  }
}

// Promover administrador para superadmin (apenas superadmin)
function handlePromoteAdmin(token, adminId) {
  try {
    const auth = requireAdmin(token, 'superadmin');
    if (!auth.authorized) return { success: false, message: auth.message };

    if (!adminId) return { success: false, message: 'adminId é obrigatório' };

    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('Administradores');
    if (!sheet) return { success: false, message: 'Aba de administradores não encontrada' };

    const data = sheet.getDataRange().getValues();
    let updated = false;

    for (let i = 1; i < data.length; i++) {
      if (data[i][0] === adminId) {
        sheet.getRange(i + 1, 5).setValue('superadmin'); // NIVEL
        // Opcional: marcar permissões amplas
        sheet.getRange(i + 1, 10).setValue(JSON.stringify({ tudo: true }));
        updated = true;
        break;
      }
    }

    if (!updated) {
      return { success: false, message: 'Administrador não encontrado' };
    }

    logActivity('admin_promoted', auth.admin.id, `Admin promovido para superadmin: ${adminId}`);

    return { success: true, message: 'Administrador promovido para superadmin' };
  } catch (error) {
    console.error('❌ ERRO AO PROMOVER ADMINISTRADOR:', error);
    return { success: false, message: 'Erro ao promover administrador', error: error.toString() };
  }
}

// Rebaixar superadmin para admin (apenas superadmin)
function handleDemoteAdmin(token, adminId) {
  try {
    const auth = requireAdmin(token, 'superadmin');
    if (!auth.authorized) return { success: false, message: auth.message };

    if (!adminId) return { success: false, message: 'adminId é obrigatório' };

    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('Administradores');
    if (!sheet) return { success: false, message: 'Aba de administradores não encontrada' };

    const data = sheet.getDataRange().getValues();
    let updated = false;
    let superadminCount = 0;

    // Conta superadmins
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][4]).toLowerCase() === 'superadmin') {
        superadminCount++;
      }
    }

    for (let i = 1; i < data.length; i++) {
      if (data[i][0] === adminId) {
        const currentLevel = String(data[i][4]).toLowerCase();
        if (currentLevel === 'superadmin' && superadminCount <= 1) {
          return { success: false, message: 'Não é possível rebaixar o último superadmin' };
        }
        sheet.getRange(i + 1, 5).setValue('admin'); // NIVEL
        sheet.getRange(i + 1, 10).setValue(JSON.stringify({}));
        updated = true;
        break;
      }
    }

    if (!updated) {
      return { success: false, message: 'Administrador não encontrado' };
    }

    logActivity('admin_demoted', auth.admin.id, `Admin rebaixado para admin: ${adminId}`);

    return { success: true, message: 'Administrador rebaixado para admin' };
  } catch (error) {
    console.error('❌ ERRO AO REBAIXAR ADMINISTRADOR:', error);
    return { success: false, message: 'Erro ao rebaixar administrador', error: error.toString() };
  }
}

// ============================================
// FUNÇÃO DE INICIALIZAÇÃO DO SISTEMA
// ============================================

/**
 * Verifica se existem administradores e cria um padrão se necessário
 * IMPORTANTE: Execute esta função manualmente no Google Apps Script Editor
 * ou acesse o endpoint 'setup-initial-admin' para criar o primeiro admin
 */
function setupInitialAdmin() {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('Administradores');
    
    if (!sheet) {
      // Criar aba se não existir
      const newSheet = ss.insertSheet('Administradores');
      newSheet.appendRow(['ID', 'EMAIL', 'SENHA_HASH', 'NOME', 'NIVEL', 'STATUS', 'ULTIMO_LOGIN', 'CRIADO_EM', 'TOKEN', 'PERMISSOES']);
      
      // Criar primeiro admin
      const adminId = 'ADM' + Date.now();
      const adminEmail = 'admin@sistema.com';
      const adminPassword = 'Admin@123'; // SENHA PADRÃO - ALTERAR APÓS PRIMEIRO LOGIN!
      const adminNome = 'Administrador do Sistema';
      const nivel = 'superadmin';
      const status = 'active';
      const token = generateToken(adminId);
      const permissoes = JSON.stringify({
        companies: { create: true, read: true, update: true, delete: true },
        users: { create: true, read: true, update: true, delete: true },
        diagnostics: { create: true, read: true, update: true, delete: true },
        admins: { create: true, read: true, update: true, delete: true },
        reports: { create: true, read: true, update: true, delete: true }
      });
      
      newSheet.appendRow([
        adminId,
        adminEmail,
        hashPassword(adminPassword),
        adminNome,
        nivel,
        status,
        '',
        new Date().toISOString(),
        token,
        permissoes
      ]);
      
      console.log('✅ ADMINISTRADOR PADRÃO CRIADO COM SUCESSO');
      console.log('📧 Email: admin@sistema.com');
      console.log('🔑 Senha: Admin@123');
      console.log('⚠️ ALTERE A SENHA APÓS O PRIMEIRO LOGIN!');
      
      return {
        success: true,
        message: 'Administrador padrão criado com sucesso',
        credentials: {
          email: adminEmail,
          password: adminPassword,
          warning: 'ALTERE A SENHA APÓS O PRIMEIRO LOGIN!'
        }
      };
    }
    
    // Verificar se já existem admins
    const data = sheet.getDataRange().getValues();
    const adminCount = data.length - 1; // Subtrair cabeçalho
    
    if (adminCount === 0) {
      // Criar primeiro admin
      const adminId = 'ADM' + Date.now();
      const adminEmail = 'admin@sistema.com';
      const adminPassword = 'Admin@123';
      const adminNome = 'Administrador do Sistema';
      const nivel = 'superadmin';
      const status = 'active';
      const token = generateToken(adminId);
      const permissoes = JSON.stringify({
        companies: { create: true, read: true, update: true, delete: true },
        users: { create: true, read: true, update: true, delete: true },
        diagnostics: { create: true, read: true, update: true, delete: true },
        admins: { create: true, read: true, update: true, delete: true },
        reports: { create: true, read: true, update: true, delete: true }
      });
      
      sheet.appendRow([
        adminId,
        adminEmail,
        hashPassword(adminPassword),
        adminNome,
        nivel,
        status,
        '',
        new Date().toISOString(),
        token,
        permissoes
      ]);
      
      console.log('✅ ADMINISTRADOR PADRÃO CRIADO COM SUCESSO');
      console.log('📧 Email: admin@sistema.com');
      console.log('🔑 Senha: Admin@123');
      console.log('⚠️ ALTERE A SENHA APÓS O PRIMEIRO LOGIN!');
      
      return {
        success: true,
        message: 'Administrador padrão criado com sucesso',
        credentials: {
          email: adminEmail,
          password: adminPassword,
          warning: 'ALTERE A SENHA APÓS O PRIMEIRO LOGIN!'
        }
      };
    }
    
    return {
      success: true,
      message: `Sistema já possui ${adminCount} administrador(es) cadastrado(s)`,
      adminCount: adminCount
    };
    
  } catch (error) {
    console.error('❌ ERRO AO CONFIGURAR ADMIN INICIAL:', error);
    return {
      success: false,
      message: 'Erro ao configurar administrador inicial',
      error: error.toString()
    };
  }
}

// ============================================
// FUNÇÕES DE AUTENTICAÇÃO
// ============================================

function handleLogin(email, password, role = null) {
  console.log(`🔐 handleLogin: ========== INICIO LOGIN =========`);
  console.log(`   Email: ${email}`);
  console.log(`   Password length: ${password?.length || 0}`);
  console.log(`   Role: ${role || 'não especificado'}`);
  
  try {
    // Validação
    if (!email || !password) {
      console.log('❌ handleLogin: Email ou senha vazios');
      return {
        success: false,
        message: 'Email e senha são obrigatórios'
      };
    }
    
    // 1. Primeiro tentar login de ADMIN se role indicar ou se nenhum role for especificado
    if (!role || role === 'admin') {
      console.log('🔄 handleLogin: Tentando login como ADMIN...');
      const admin = findAdminByEmail(email);
      
      if (admin) {
        console.log(`📋 handleLogin: Admin encontrado:`, { ID: admin.ID, EMAIL: admin.EMAIL, NIVEL: admin.NIVEL, STATUS: admin.STATUS });
        console.log(`   Token na planilha (primeiros 30): ${admin.TOKEN ? admin.TOKEN.substring(0, 30) + '...' : 'VAZIO'}`);
        
        // Verificar senha do admin
        const hashedPassword = hashPassword(password);
        const storedHash = admin.SENHA_HASH || '';
        
        console.log(`🔑 handleLogin: Verificando senha de admin...`);
        console.log(`   Hash enviado: ${hashedPassword.substring(0, 20)}...`);
        console.log(`   Hash armazenado: ${storedHash.substring(0, 20)}...`);
        
        const passwordOk = (storedHash && storedHash === hashedPassword) || storedHash === password;
        if (!passwordOk) {
          console.log('❌ handleLogin: Senha de admin INCORRETA');
          console.log('❌ handleLogin: Senha de admin incorreta');
          if (!role) {
            // Se não especificou role, tentar como empresa
            console.log('⚠️ handleLogin: Senha incorreta para admin, tentando como empresa...');
          } else {
            return {
              success: false,
              message: 'Senha incorreta'
            };
          }
        } else {
          // Admin autenticado com sucesso
          console.log(`✅ handleLogin: LOGIN ADMIN BEM-SUCEDIDO: ${email}`);
          console.log(`   NÍVEL: ${admin.NIVEL}`);
          
          const newToken = generateToken(admin.ID);
          console.log(`🔑 handleLogin: Novo token gerado: ${newToken.substring(0, 30)}... (len: ${newToken.length})`);
          
          const tokenUpdated = updateAdminToken(admin.ID, newToken);
          console.log(`💾 handleLogin: Token atualizado na planilha? ${tokenUpdated}`);
          
          updateAdminLastLogin(admin.ID);
          
          logActivity('login', admin.ID, 'Admin autenticado', admin.ID);
          
          const systemName = getSystemName();
          const response = {
            success: true,
            token: newToken,
            user: {
              id: admin.ID,
              email: admin.EMAIL,
              name: admin.NOME || '',
              role: 'admin',
              level: admin.NIVEL || 'admin',
              adminId: admin.ID,
              systemName: systemName
            },
            systemName: systemName
          };
          
          console.log(`📤 handleLogin: Retornando resposta com token:`, response.token.substring(0, 30) + '...');
          console.log(`✅ handleLogin: ========== FIM LOGIN (SUCESSO) =========`);
          return response;
        }
      }
    }
    
    // 2. Se não achou admin ou role !== 'admin', tentar login como EMPRESA
    console.log('🔄 handleLogin: Tentando login como EMPRESA...');
    const company = findCompanyLoginByEmail(email);
    
    if (!company) {
      console.log('❌ handleLogin: Usuário não encontrado (nem admin, nem empresa)');
      return {
        success: false,
        message: 'Usuário não encontrado'
      };
    }
    
    console.log(`📋 handleLogin: Empresa encontrada:`, { ID: company.ID, EMAIL: company.EMAIL, STATUS: company.STATUS });
    
    // Verificar senha (aceita senha temporária em texto ou hash)
    const hashedPassword = hashPassword(password);
    const storedHash = company.SENHA_HASH || '';
    // Usar campo correto da planilha para senha temporária
    const tempPlain = company.SENHA_TEMP || '';
    const tempHash = tempPlain ? hashPassword(tempPlain) : '';
    
    console.log(`🔑 handleLogin: Verificando senha de empresa...`);
    console.log(`   - Senha digitada (hash): ${hashedPassword.substring(0, 30)}...`);
    console.log(`   - Senha armazenada (hash): ${storedHash ? storedHash.substring(0, 30) + '...' : 'VAZIO'}`);
    console.log(`   - Senha temp (plain): ${tempPlain ? '***' : 'VAZIO'}`);
    console.log(`   - Senha temp (hash): ${tempHash ? tempHash.substring(0, 30) + '...' : 'VAZIO'}`);
    
    const passwordOk = (storedHash && storedHash === hashedPassword) || (tempHash && tempHash === hashedPassword) || (tempPlain && tempPlain === password);
    
    console.log(`   - Hash match? ${storedHash === hashedPassword}`);
    console.log(`   - Temp hash match? ${tempHash === hashedPassword}`);
    console.log(`   - Temp plain match? ${tempPlain === password}`);
    console.log(`   - Final result: ${passwordOk ? '✅ SENHA OK' : '❌ SENHA INCORRETA'}`);
    
    if (!passwordOk) {
      console.log('❌ handleLogin: Senha incorreta');
      return {
        success: false,
        message: 'Senha incorreta'
      };
    }
    
    // Verificar status
    if (company.STATUS && company.STATUS !== 'active') {
      console.log(`❌ handleLogin: Empresa inativa (status=${company.STATUS})`);
      return {
        success: false,
        message: 'Conta inativa. Entre em contato com o administrador.'
      };
    }
    
    // Atualizar token e último login na aba EMPRESAS
    const newToken = generateToken(company.ID);
    console.log(`🔑 handleLogin: Token gerado`, { tokenLength: newToken.length, token: newToken.substring(0, 30) + '...' });
    
    updateCompanyToken(company.ID, newToken);
    updateCompanyLastLogin(company.ID);
    
    logActivity('login', company.ID, 'Empresa autenticada', company.ID);
    
    console.log(`✅ handleLogin: LOGIN EMPRESA BEM-SUCEDIDO: ${email}`);
    
    // Parse dos diagnósticos permitidos
    let diagnosticosPermitidos = ['estrategico', 'gestao', 'igreja']; // padrão: todos
    try {
      if (company.DIAGNOSTICOS_PERMITIDOS) {
        diagnosticosPermitidos = JSON.parse(company.DIAGNOSTICOS_PERMITIDOS);
      }
    } catch (e) {
      console.warn('⚠️ Erro ao parsear diagnósticos permitidos, usando padrão');
    }
    
    const systemName = getSystemName();
    return {
      success: true,
      token: newToken,
      mustChangePassword: company.MUST_CHANGE_PASSWORD === true || company.MUST_CHANGE_PASSWORD === 'true',
      user: {
        id: company.ID,
        email: company.EMAIL,
        name: company.NOME || company.CONTACT_NAME || '',
        role: 'company',
        companyId: company.ID,
        diagnosticosPermitidos: diagnosticosPermitidos,
        company: {
          id: company.ID,
          name: company.NOME,
          email: company.EMAIL
        },
        systemName: systemName
      },
      systemName: systemName
    };
    
  } catch (error) {
    console.error('❌ ERRO NO LOGIN:', error);
    return {
      success: false,
      message: 'Erro no processo de login',
      error: error.toString()
    };
  }
}

function handleRegister(data) {
  console.log('📝 PROCESSANDO REGISTRO');
  
  try {
    // Validação
    if (!data.email || !data.password) {
      return {
        success: false,
        message: 'Email e senha são obrigatórios'
      };
    }
    
    // Verificar se email já existe
    if (findUserByEmail(data.email)) {
      return {
        success: false,
        message: 'Email já cadastrado'
      };
    }
    
    // Criar usuário
    const userId = generateId();
    const userData = [
      userId,
      data.email,
      hashPassword(data.password),
      data.name || '',
      data.companyId || '',
      'user', // Role padrão
      new Date().toISOString(), // Último login
      new Date().toISOString(), // Data criação
      'active', // Status
      generateToken(userId) // Token
    ];
    
    // Salvar na planilha
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('Usuarios');
    sheet.appendRow(userData);
    
    // Log da atividade
    logActivity('register', userId, 'Novo usuário registrado');
    
    console.log(`✅ USUÁRIO REGISTRADO: ${data.email}`);
    
    return {
      success: true,
      userId: userId,
      message: 'Usuário registrado com sucesso'
    };
    
  } catch (error) {
    console.error('❌ ERRO NO REGISTRO:', error);
    return {
      success: false,
      message: 'Erro no registro',
      error: error.toString()
    };
  }
}

// ============================================
// FUNÇÕES DE RAIO X EMPRESARIAL
// ============================================

function getStrategicQuestions() {
  console.log('📋 OBTENDO PERGUNTAS ESTRATÉGICAS');
  
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('PerguntasEstrategicas');
    
    if (!sheet) {
      console.log('❌ Aba PerguntasEstrategicas não encontrada');
      // Listar abas disponíveis para debug
      const allSheets = ss.getSheets();
      const sheetNames = allSheets.map(s => s.getName());
      console.log('📋 Abas disponíveis:', sheetNames);
      return {
        success: false,
        message: 'Aba de perguntas não encontrada',
        availableSheets: sheetNames
      };
    }
    
    const data = sheet.getDataRange().getValues();
    console.log(`📊 Total de linhas na aba: ${data.length}`);
    
    if (data.length < 2) {
      console.log('❌ Aba vazia ou sem headers');
      return {
        success: false,
        message: 'Aba sem dados',
        totalRows: data.length
      };
    }
    
    console.log('📝 Headers:', JSON.stringify(data[0]));
    
    // Mapa para converter nomes de áreas de underscore para espaços
    const areaMap = {
      'IDENTIDADE_CULTURA': 'IDENTIDADE E CULTURA',
      'ESTRATEGIA': 'ESTRATÉGIA',
      'PROCESSOS': 'PROCESSOS',
      'PESSOAS': 'PESSOAS',
      'COMERCIAL': 'COMERCIAL E MARKETING',
      'RESULTADOS': 'RESULTADOS'
    };
    
    const questions = [];
    
    // Processar linhas (pular cabeçalho)
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      
      // Ignorar linhas vazias (se colunas principais vazias)
      if (!row[0] && !row[2]) {
        console.log(`  Linha ${i}: vazia, pulando`);
        continue;
      }
      
      // Converte nome da área
      const areaName = areaMap[row[2]] || row[2];
      
      questions.push({
        id: row[0],
        number: row[1],
        area: areaName,
        question: row[3],
        description: row[4]
      });
      console.log(`  ✅ Linha ${i}: Pergunta "${row[3]}" - Área: ${areaName}`);
    }
    
    console.log(`✅ ${questions.length} perguntas carregadas`);
    
    return {
      success: true,
      count: questions.length,
      questions: questions
    };
    
  } catch (error) {
    console.error('❌ ERRO AO OBTER PERGUNTAS:', error);
    return {
      success: false,
      message: 'Erro ao carregar perguntas: ' + error.toString(),
      error: error.toString()
    };
  }
}

function saveStrategicDiagnostic(token, responses, companyId, scoreFromClient, interpretationFromClient) {
  console.log('💾 SALVANDO RAIO X EMPRESARIAL');
  console.log('📊 Score recebido do cliente:', scoreFromClient);
  console.log('📋 Interpretação recebida:', interpretationFromClient);
  
  try {
    // Validar token
    let user = validateToken(token);
    // Fallback: se token falhar mas companyId vier na requisição, permite continuar para não bloquear salvamento
    if (!user && companyId) {
      console.warn('⚠️ Token inválido, usando fallback com companyId fornecido');
      user = { EMPRESA_ID: companyId, IS_COMPANY: true };
    }
    if (!user) {
      return {
        success: false,
        message: 'Token inválido ou expirado'
      };
    }
    
    // Validar respostas
    if (!responses || typeof responses !== 'object') {
      return {
        success: false,
        message: 'Respostas inválidas'
      };
    }
    
    // Usar pontuação do cliente se fornecida, caso contrário calcular
    let score = scoreFromClient || 0;
    if (!scoreFromClient) {
      // Calcular pontuação (contar "nao" como pontos negativos)
      Object.values(responses).forEach(response => {
        if (response === 'nao' || response === 'não' || response === 'n' || response === 'N') {
          score++;
        }
      });
    }
    
    const totalQuestions = Object.keys(responses).length;
    const percentage = Math.round((score / totalQuestions) * 100);
    
    // Usar interpretação do cliente se fornecida, caso contrário determinar nível
    let level, color, devolutiva;
    if (interpretationFromClient && interpretationFromClient.label) {
      level = interpretationFromClient.label;
      color = interpretationFromClient.color || interpretationFromClient.badgeColor || 'primary';
      devolutiva = interpretationFromClient.description || '';
      console.log('✅ Usando interpretação do cliente:', level);
    } else {
      // Calcular interpretação baseado no score (inverso: menos pontos = melhor)
      if (score <= 14) {
        level = 'EXCELENTE';
        color = 'success';
        devolutiva = 'Parabéns! Sua empresa apresenta uma maturidade estratégica excelente. Continue assim e busque a excelência operacional.';
      } else if (score <= 28) {
        level = 'ATENÇÃO';
        color = 'warning';
        devolutiva = 'Sua empresa está no caminho certo, mas precisa de atenção em algumas áreas. Foque nas melhorias identificadas.';
      } else {
        level = 'URGENTE';
        color = 'danger';
        devolutiva = 'É necessário atenção urgente. Recomendamos começar pelas áreas mais críticas identificadas.';
      }
      console.log('⚙️ Interpretação calculada:', level);
    }
    
    // Analisar áreas
    const areas = analyzeStrategicAreas(responses);
    
    // Gerar recomendações
    const recommendations = generateStrategicRecommendations(score, areas);
    
    // Salvar diagnóstico
    const diagnosticId = generateId();
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('DiagnosticosEstrategicos');
    
    console.log('📋 Tentando acessar aba DiagnosticosEstrategicos...');
    if (!sheet) {
      console.error('❌ ABA NÃO ENCONTRADA: DiagnosticosEstrategicos');
      return {
        success: false,
        message: 'Aba DiagnosticosEstrategicos não existe na planilha'
      };
    }
    console.log('✅ Aba DiagnosticosEstrategicos acessada');
    
    const nowSP = Utilities.formatDate(new Date(), 'America/Sao_Paulo', "yyyy-MM-dd'T'HH:mm:ssXXX");

    const COL = COLUMN_MAPPING.DIAGNOSTICOSESTRATEGICOS;
    const diagnosticData = [];
    diagnosticData[COL.ID] = diagnosticId;
    diagnosticData[COL.COMPANY_ID] = companyId || user.EMPRESA_ID || '';
    diagnosticData[COL.DATA] = nowSP;
    diagnosticData[COL.SCORE] = score;
    diagnosticData[COL.LEVEL] = level;
    diagnosticData[COL.DESCRIPTION] = devolutiva;
    diagnosticData[COL.RESPONSES] = JSON.stringify(responses);
    diagnosticData[COL.STATUS] = 'completed';
    diagnosticData[COL.TEMPO_RESPOSTA] = '00:00:00';
    diagnosticData[COL.AREAS] = JSON.stringify(areas);
    diagnosticData[COL.RECOMMENDATIONS] = JSON.stringify(recommendations);
    diagnosticData[COL.CREATED_AT] = nowSP;
    
    console.log('📝 Preparando dados para append (estratégico)...');
    console.log('   - Diagnóstico ID:', diagnosticId);
    console.log('   - Empresa ID:', companyId || user.EMPRESA_ID);
    console.log('   - Score:', score);
    console.log('   - Level:', level);
    
    try {
      sheet.appendRow(diagnosticData);
      console.log('✅ Raio X Empresarial gravado na planilha com sucesso');
    } catch (appendError) {
      console.error('❌ ERRO AO GRAVAR RAIO X EMPRESARIAL:', appendError);
      return {
        success: false,
        message: 'Erro ao gravar diagnóstico na planilha: ' + appendError.toString()
      };
    }
    
    // Atualizar estatísticas
    updateStatistics(companyId || user.EMPRESA_ID);
    
    // Log da atividade
    logActivity('diagnostico_estrategico', user.ID, `Diagnóstico salvo - Score: ${score}/${totalQuestions}`);
    
    console.log(`✅ DIAGNÓSTICO SALVO: ${score}/${totalQuestions} pontos`);
    
    return {
      success: true,
      diagnosticId: diagnosticId,
      report: {
        score: score,
        total: totalQuestions,
        percentage: percentage,
        level: level,
        color: color,
        devolutiva: devolutiva,
        areas: areas,
        recommendations: recommendations,
        generatedAt: new Date().toISOString()
      }
    };
    
  } catch (error) {
    console.error('❌ ERRO AO SALVAR DIAGNÓSTICO:', error);
    return {
      success: false,
      message: 'Erro ao salvar diagnóstico',
      error: error.toString()
    };
  }
}

// ============================================
// SALVAR DIAGNÓSTICO IGREJA
// ============================================

function saveIgrejaDiagnostic(token, responses, companyId, scoreFromClient, interpretationFromClient) {
  console.log('💾 SALVANDO DIAGNÓSTICO IGREJA');
  console.log('📊 Score recebido do cliente:', scoreFromClient);
  try {
    // Validar token (fallback para companyId)
    let user = validateToken(token);
    if (!user && companyId) {
      console.warn('⚠️ Token inválido, usando fallback com companyId fornecido');
      user = { EMPRESA_ID: companyId, IS_COMPANY: true };
    }
    if (!user) {
      return { success: false, message: 'Token inválido ou expirado' };
    }
    if (!responses || typeof responses !== 'object') {
      return { success: false, message: 'Respostas inválidas' };
    }

    // Pontuação: usar informada ou calcular (contar "nao")
    let score = typeof scoreFromClient === 'number' ? scoreFromClient : 0;
    if (scoreFromClient === undefined || scoreFromClient === null) {
      Object.values(responses).forEach(r => {
        if (String(r).toLowerCase() === 'nao' || String(r).toLowerCase() === 'não') score++;
      });
    }
    const totalQuestions = Object.keys(responses).length || 62;
    const percentage = Math.round((score / totalQuestions) * 100);

    // Interpretação: usar cliente ou derivar do score
    let level, color, devolutiva;
    if (interpretationFromClient && interpretationFromClient.label) {
      level = interpretationFromClient.label;
      color = interpretationFromClient.color || interpretationFromClient.badgeColor || 'primary';
      devolutiva = interpretationFromClient.description || '';
    } else {
      if (score <= 14) { level = 'EXCELENTE'; color = 'success'; devolutiva = 'Excelente saúde organizacional.'; }
      else if (score <= 28) { level = 'ATENÇÃO'; color = 'warning'; devolutiva = 'Atenção a áreas com fragilidades.'; }
      else { level = 'URGENTE'; color = 'danger'; devolutiva = 'Ações urgentes são necessárias.'; }
    }

    // Análise por áreas com base na planilha PerguntasIgrejas (se existir)
    const areas = analyzeIgrejaAreas(responses);
    const recommendations = generateStrategicRecommendations(score, areas); // reaproveita lógica básica

    // Persistir em DiagnosticosIgrejas
    const diagnosticId = generateId();
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName(SHEETS.IGREJA_DIAGNOSTICS);
    if (!sheet) {
      console.error('❌ ABA NÃO ENCONTRADA: DiagnosticosIgrejas');
      return { success: false, message: 'Aba DiagnosticosIgrejas não existe na planilha' };
    }

    const nowSP = Utilities.formatDate(new Date(), 'America/Sao_Paulo', "yyyy-MM-dd'T'HH:mm:ssXXX");
    const COL = COLUMN_MAPPING.DIAGNOSTICOSIGREJAS;
    const row = [];
    row[COL.ID] = diagnosticId;
    row[COL.COMPANY_ID] = companyId || user.EMPRESA_ID || '';
    row[COL.DATA] = nowSP;
    row[COL.SCORE] = score;
    row[COL.LEVEL] = level;
    row[COL.DESCRIPTION] = devolutiva;
    row[COL.RESPONSES] = JSON.stringify(responses);
    row[COL.STATUS] = 'completed';
    row[COL.TEMPO_RESPOSTA] = '00:00:00';
    row[COL.AREAS] = JSON.stringify(areas || []);
    row[COL.RECOMMENDATIONS] = JSON.stringify(recommendations || []);
    row[COL.CREATED_AT] = nowSP;

    sheet.appendRow(row);
    updateStatistics(companyId || user.EMPRESA_ID);
    logActivity('diagnostico_igreja', user.ID, `Diagnóstico IGREJA salvo - Score: ${score}/${totalQuestions}`);

    return {
      success: true,
      diagnosticId,
      report: { score, total: totalQuestions, percentage, level, color, devolutiva, areas, recommendations, generatedAt: new Date().toISOString() }
    };
  } catch (error) {
    console.error('❌ ERRO AO SALVAR DIAGNÓSTICO IGREJA:', error);
    return { success: false, message: 'Erro ao salvar diagnóstico', error: error.toString() };
  }
}

function analyzeIgrejaAreas(responses) {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName(SHEETS.IGREJA_QUESTIONS);
    if (!sheet) {
      // Se não houver aba de perguntas, retorna vazio
      return [];
    }
    const data = sheet.getDataRange().getValues();
    const idToArea = {};
    for (let i = 1; i < data.length; i++) {
      const id = String(data[i][0]).trim();
      const area = String(data[i][2]).trim();
      if (id) idToArea[id] = area;
    }
    const areasAgg = {};
    Object.keys(responses).forEach(qid => {
      const area = idToArea[String(qid)] || 'OUTROS';
      if (!areasAgg[area]) areasAgg[area] = { name: area, total: 0, naos: 0 };
      areasAgg[area].total++;
      const v = String(responses[qid]).toLowerCase();
      if (v === 'nao' || v === 'não') areasAgg[area].naos++;
    });
    return Object.keys(areasAgg).map(k => {
      const a = areasAgg[k];
      const percent = a.total > 0 ? Math.round((a.naos / a.total) * 100) : 0;
      return { name: a.name, score: a.naos, max: a.total, percentage: percent, level: percent <= 30 ? 'Excelente' : percent <= 60 ? 'Atenção' : 'Crítico' };
    });
  } catch (e) {
    console.warn('⚠️ analyzeIgrejaAreas: falhou em ler PerguntasIgrejas, retornando vazio');
    return [];
  }
}

function analyzeStrategicAreas(responses) {
  // Esta função analisa as respostas por área
  // Implementação básica - pode ser expandida
  
  const areaMapping = {
    'IC': 'IDENTIDADE E CULTURA',
    'ES': 'ESTRATÉGIA', 
    'PR': 'PROCESSOS',
    'PE': 'PESSOAS',
    'CM': 'COMERCIAL E MARKETING',
    'RE': 'RESULTADOS'
  };
  
  const areas = {};
  
  // Contar respostas por área
  Object.keys(responses).forEach(qId => {
    const areaCode = qId.substring(0, 2);
    const areaName = areaMapping[areaCode] || 'OUTROS';
    
    if (!areas[areaName]) {
      areas[areaName] = { total: 0, yes: 0 };
    }
    
    areas[areaName].total++;
    if (responses[qId] === 'S' || responses[qId] === 's') {
      areas[areaName].yes++;
    }
  });
  
  // Calcular porcentagens
  const result = [];
  Object.keys(areas).forEach(areaName => {
    const area = areas[areaName];
    const percentage = Math.round((area.yes / area.total) * 100);
    
    result.push({
      name: areaName,
      score: area.yes,
      max: area.total,
      percentage: percentage,
      level: percentage >= 70 ? 'Excelente' : percentage >= 40 ? 'Atenção' : 'Crítico'
    });
  });
  
  return result;
}

// ============================================
// FUNÇÕES DE RAIO X DE GESTÃO
// ============================================

function getManagementQuestions() {
  console.log('🎨 OBTENDO PERGUNTAS DE GESTÃO');
  
  try {
    // Usa as perguntas corrigidas diretamente do código
    const data = generateManagementQuestions();
    console.log(`📊 Total de perguntas: ${data.length}`);
    
    const questions = [];
    
    for (let i = 0; i < data.length; i++) {
      const row = data[i];
      
      // Parse das opções JSON
      let options = [];
      try {
        if (row[5] && row[5].trim() !== '') {
          options = JSON.parse(row[5]);
        }
      } catch (e) {
        console.warn(`⚠️ Erro ao parsear opções da linha ${i}:`, e.message);
        options = [];
      }
      
      questions.push({
        id: row[0],
        category: row[1],
        title: row[2],
        description: row[3],
        practice: row[4],
        options: options,
        weight: Number(row[6]) || 1,
        order: Number(row[7]) || (i + 1),
        tipGreen: row[8],
        tipYellow: row[9],
        tipRed: row[10],
        active: (row[11] || 'SIM') === 'SIM'
      });
      console.log(`  ✅ Pergunta ${i + 1}: "${row[2]}"`);
    }
    
    console.log(`✅ ${questions.length} perguntas de gestão carregadas`);
    
    return {
      success: true,
      count: questions.length,
      questions: questions
    };
    
  } catch (error) {
    console.error('❌ ERRO AO OBTER PERGUNTAS DE GESTÃO:', error);
    return {
      success: false,
      message: 'Erro ao carregar perguntas de gestão',
      error: error.toString()
    };
  }
}

function saveManagementDiagnostic(token, responses, companyId) {
  console.log('💾 SALVANDO RAIO X DE GESTÃO');
  
  try {
    // Validar token
    let user = validateToken(token);
    // Fallback: se token falhar mas companyId vier, permite salvar para não bloquear usuário
    if (!user && companyId) {
      console.warn('⚠️ Token inválido, usando fallback com companyId fornecido');
      user = { EMPRESA_ID: companyId, IS_COMPANY: true };
    }
    if (!user) {
      return {
        success: false,
        message: 'Token inválido ou expirado'
      };
    }
    
    // Validar respostas
    if (!responses || typeof responses !== 'object') {
      return {
        success: false,
        message: 'Respostas inválidas'
      };
    }
    
    // Gerar análise completa
    const analysis = generateManagementAnalysis(responses);
    
    // Salvar diagnóstico
    const diagnosticId = generateId();
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('DiagnosticosGestao');
    
    console.log('📋 Tentando acessar aba DiagnosticosGestao...');
    if (!sheet) {
      console.error('❌ ABA NÃO ENCONTRADA: DiagnosticosGestao');
      return {
        success: false,
        message: 'Aba DiagnosticosGestao não existe na planilha'
      };
    }
    console.log('✅ Aba DiagnosticosGestao acessada');
    
    const COL = COLUMN_MAPPING.DIAGNOSTICOSGESTAO;
    const diagnosticData = [];
    diagnosticData[COL.ID] = diagnosticId;
    diagnosticData[COL.COMPANY_ID] = companyId || user.EMPRESA_ID || '';
    diagnosticData[COL.DATA] = new Date().toISOString();
    diagnosticData[COL.RESPONSES] = JSON.stringify(responses);
    diagnosticData[COL.ANALYSIS] = JSON.stringify(analysis.analysis);
    diagnosticData[COL.LEVEL] = analysis.analysis.overall.level;
    diagnosticData[COL.COLOR] = analysis.analysis.overall.color;
    diagnosticData[COL.DISTRIBUTION] = JSON.stringify(analysis.analysis.distribution);
    diagnosticData[COL.ACTION_PLAN] = JSON.stringify(analysis.actionPlan);
    diagnosticData[COL.CREATED_AT] = new Date().toISOString();
    diagnosticData[COL.STATUS] = 'completed';
    diagnosticData[COL.SCORE] = analysis.analysis.overall.percentage;
    
    console.log('📝 Preparando dados para append (gestão)...');
    console.log('   - Diagnóstico ID:', diagnosticId);
    console.log('   - Empresa ID:', companyId || user.EMPRESA_ID);
    console.log('   - Level:', analysis.analysis.overall.level);
    console.log('   - Score:', analysis.analysis.overall.percentage);
    
    try {
      sheet.appendRow(diagnosticData);
      console.log('✅ Raio X de Gestão gravado na planilha com sucesso');
    } catch (appendError) {
      console.error('❌ ERRO AO GRAVAR DIAGNÓSTICO GESTÃO:', appendError);
      return {
        success: false,
        message: 'Erro ao gravar diagnóstico na planilha: ' + appendError.toString()
      };
    }
    
    // Atualizar estatísticas
    updateStatistics(companyId || user.EMPRESA_ID);
    
    // Log da atividade
    logActivity('diagnostico_gestao', user.ID, `Raio X de Gestão salvo - Nível: ${analysis.analysis.overall.level}`);
    
    console.log(`✅ RAIO X DE GESTÃO SALVO: ${analysis.analysis.overall.level}`);
    
    return {
      success: true,
      diagnosticId: diagnosticId,
      report: analysis
    };
    
  } catch (error) {
    console.error('❌ ERRO AO SALVAR RAIO X DE GESTÃO:', error);
    return {
      success: false,
      message: 'Erro ao salvar Raio X de Gestão',
      error: error.toString()
    };
  }
}

function generateManagementAnalysis(responses) {
  // Análise de Gestão (11 categorias)
  
  const categories = [
    { id: "G1", name: "Planejamento Estratégico", weight: 3 },
    { id: "G2", name: "Estrutura Organizacional", weight: 2 },
    { id: "G3", name: "Comunicação Interna", weight: 2 },
    { id: "G4", name: "Gestão de Metas", weight: 3 },
    { id: "G5", name: "Gestão de Reuniões", weight: 1 },
    { id: "G6", name: "Processos e Procedimentos", weight: 3 },
    { id: "G7", name: "Indicadores de Desempenho", weight: 3 },
    { id: "G8", name: "Desenvolvimento de Pessoas", weight: 2 },
    { id: "G9", name: "Avaliação de Desempenho", weight: 2 },
    { id: "G10", name: "Documentação e Registro", weight: 2 },
    { id: "G11", name: "Controle e Conformidade", weight: 2 }
  ];
  
  const colorScores = { "vermelho": 0, "amarelo": 1, "verde": 2 };
  
  let totalScore = 0;
  let maxScore = 0;
  const categoryDetails = [];
  let redCount = 0, yellowCount = 0, greenCount = 0;
  
  categories.forEach(category => {
    // Procurar resposta pela categoria (valor 0, 1 ou 2)
    const response = responses[category.id];
    let score = 0;
    let color = "vermelho";
    
    if (response === 0 || response === "0") {
      score = 0;
      color = "vermelho";
    } else if (response === 1 || response === "1") {
      score = 1;
      color = "amarelo";
    } else if (response === 2 || response === "2") {
      score = 2;
      color = "verde";
    }
    
    const weightedScore = score * category.weight;
    
    totalScore += weightedScore;
    maxScore += 2 * category.weight;
    
    // Contar cores
    if (color === "verde") greenCount++;
    else if (color === "amarelo") yellowCount++;
    else redCount++;
    
    categoryDetails.push({
      id: category.id,
      name: category.name,
      response: color,
      score: score,
      weightedScore: weightedScore,
      weight: category.weight,
      priority: color === "vermelho" ? "ALTA" : color === "amarelo" ? "MÉDIA" : "BAIXA"
    });
  });
  
  const overallPercentage = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0;
  
  // Determinar nível geral
  let overallLevel, overallColor, overallLabel, devolutiva, acaoImediata;
  
  if (overallPercentage >= 80) {
    overallLevel = "GESTÃO CONSOLIDADA";
    overallColor = "success";
    overallLabel = "SINAL VERDE";
    devolutiva = "Sua organização possui processos bem estruturados e uma gestão madura. Os indicadores estão em linha, a comunicação flui, e há clareza nas responsabilidades. O desafio agora é escalar e otimizar continuamente para manter competitividade.";
    acaoImediata = "Mantenha a excelência atual. Foque em otimizar as categorias amarelas. Documente as melhores práticas para replicar em toda a empresa.";
  } else if (overallPercentage >= 50) {
    overallLevel = "GESTÃO EM TRANSIÇÃO";
    overallColor = "warning";
    overallLabel = "SINAL AMARELO";
    devolutiva = "Existem boas iniciativas, mas faltam consistência e padronização. Alguns processos estão definidos, mas nem todos são seguidos rigorosamente. Há comunicação, mas pode ser mais clara e fluida. O feedback é ocasional, não rotina. Indicadores existem, mas precisam de maior rigor.";
    acaoImediata = "Priorize implementar os 3 pontos críticos nos próximos 30 dias. Defina responsáveis claros. Estabeleça acompanhamento mensal.";
  } else {
    overallLevel = "GESTÃO DESORGANIZADA";
    overallColor = "danger";
    overallLabel = "SINAL VERMELHO";
    devolutiva = "A organização opera de forma pouco estruturada. Processos não são padronizados. Responsabilidades são difusas. Faltam indicadores e métricas. Comunicação é ineficiente. Há risco significativo de inconsistências, erros e perda de oportunidades. Uma intervenção estruturada é urgente.";
    acaoImediata = "Crie um plano de ação de 90 dias. Comece pelos 3 processos-chave mais críticos. Designe um responsável pela transformação. Estabeleça check-ins semanais.";
  }
  
  // Categorizar resultados
  const criticalCategories = categoryDetails.filter(cat => cat.response === "vermelho").sort((a, b) => b.weight - a.weight);
  const attentionCategories = categoryDetails.filter(cat => cat.response === "amarelo").sort((a, b) => b.weight - a.weight);
  const strongCategories = categoryDetails.filter(cat => cat.response === "verde").sort((a, b) => b.weight - a.weight);
  
  // Gerar plano de ação
  const actionPlan = [];
  
  // Ações para categorias críticas (vermelhas) - máximo 2
  criticalCategories.slice(0, 2).forEach((cat, idx) => {
    actionPlan.push({
      priority: idx === 0 ? 1 : 2,
      category: cat.name,
      urgency: "URGENTE",
      timeline: idx === 0 ? "2 semanas" : "1 mês",
      actions: [
        `Diagnosticar raiz do problema em "${cat.name}"`,
        `Definir processo padrão documentado`,
        `Treinar equipe e estabelecer responsáveis`,
        `Monitorar com métricas semanais`
      ],
      success_criteria: `Implementação completa e primeiro ciclo de melhoria em andamento`
    });
  });
  
  // Ações para categorias de atenção (amarelas) - máximo 1
  if (attentionCategories.length > 0) {
    const cat = attentionCategories[0];
    actionPlan.push({
      priority: 3,
      category: cat.name,
      urgency: "MELHORIA",
      timeline: "6 semanas",
      actions: [
        `Revisar processos atuais em "${cat.name}"`,
        `Implementar melhorias incrementais`,
        `Validar com usuários finais`,
        `Documentar e comunicar mudanças`
      ],
      success_criteria: `Melhoria visível e uso consistente da nova abordagem`
    });
  }
  
  // Pontos de força - aproveitar como exemplo
  if (strongCategories.length > 0) {
    const cat = strongCategories[0];
    actionPlan.push({
      priority: 4,
      category: cat.name,
      urgency: "REPLICAÇÃO",
      timeline: "3 meses",
      actions: [
        `Documentar em detalhes o sucesso em "${cat.name}"`,
        `Compartilhar como case de sucesso`,
        `Adaptar práticas para outras áreas`,
        `Treinar líderes com este modelo`
      ],
      success_criteria: `Modelo replicado em pelo menos mais 2 categorias`
    });
  }
  
  return {
    analysis: {
      overall: {
        score: totalScore,
        maxScore: maxScore,
        percentage: overallPercentage,
        level: overallLevel,
        color: overallColor,
        label: overallLabel,
        devolutiva: devolutiva,
        acaoImediata: acaoImediata
      },
      categories: {
        critical: criticalCategories,
        attention: attentionCategories,
        strong: strongCategories,
        all: categoryDetails
      },
      distribution: {
        verde: greenCount,
        amarelo: yellowCount,
        vermelho: redCount,
        total: categories.length
      }
    },
    recommendations: {
      critical: criticalCategories.map(cat => ({
        category: cat.name,
        priority: "CRÍTICA",
        color: "#dc3545",
        suggestions: [
          `1. Entender o contexto: Por que "${cat.name}" está em vermelho?`,
          `2. Criar plano específico com responsável designado`,
          `3. Estabelecer métricas de sucesso mensuráveis`,
          `4. Implementar com monitoramento semanal`,
          `5. Comunicar progresso para toda a organização`
        ]
      })),
      attention: attentionCategories.map(cat => ({
        category: cat.name,
        priority: "MÉDIA",
        color: "#ffc107",
        suggestions: [
          `1. Mapear o gap entre o estado atual e desejado`,
          `2. Buscar benchmark com empresas referência`,
          `3. Implementar melhorias graduais com calendário`,
          `4. Capacitar equipe progressivamente`,
          `5. Validar adoção com feedback regular`
        ]
      })),
      strong: strongCategories.map(cat => ({
        category: cat.name,
        priority: "MANUTENÇÃO",
        color: "#28a745",
        suggestions: [
          `1. Manter padrão de excelência atual`,
          `2. Documentar para compartilhar com organização`,
          `3. Usar como modelo para outras áreas`,
          `4. Continuar inovando incrementalmente`,
          `5. Celebrar e reconhecer o time`
        ]
      }))
    },
    actionPlan: actionPlan,
    next_review: calculateNextReview(overallPercentage),
    generatedAt: new Date().toISOString()
  };
}

function calculateNextReview(percentage) {
  if (percentage < 50) return "Dentro de 2 semanas";
  if (percentage < 70) return "Dentro de 1 mês";
  return "Dentro de 3 meses";
}

// ============================================
// FUNÇÕES DE DASHBOARD E RELATÓRIOS
// ============================================

function getDashboardStats(token) {
  console.log('📊 GERANDO ESTATÍSTICAS DO DASHBOARD');
  
  try {
    // Validar token
    const user = validateToken(token);
    if (!user) {
      return {
        success: false,
        message: 'Token inválido ou expirado'
      };
    }
    
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    
    // Contar diagnósticos estratégicos
    const strategicSheet = ss.getSheetByName('DiagnosticosEstrategicos');
    const strategicCount = strategicSheet ? Math.max(0, strategicSheet.getLastRow() - 1) : 0;
    
    // Contar diagnósticos de gestão
    const managementSheet = ss.getSheetByName('DiagnosticosGestao');
    const managementCount = managementSheet ? Math.max(0, managementSheet.getLastRow() - 1) : 0;
    
    // Buscar dados da empresa se houver
    let companyName = '';
    if (user.EMPRESA_ID) {
      const company = findCompanyById(user.EMPRESA_ID);
      companyName = company?.NOME || '';
    }
    
    // Calcular média (exemplo)
    const avgStrategic = strategicCount > 0 ? 65 : 0;
    const managementLevel = managementCount > 0 ? 'EM DESENVOLVIMENTO' : 'NÃO INICIADO';
    
    return {
      success: true,
      data: {
        strategicCount: strategicCount,
        managementCount: managementCount,
        avgStrategic: avgStrategic,
        managementLevel: managementLevel,
        companyName: companyName,
        lastLogin: user.ULTIMO_LOGIN || new Date().toISOString()
      }
    };
    
  } catch (error) {
    console.error('❌ ERRO AO OBTER ESTATÍSTICAS:', error);
    return {
      success: false,
      message: 'Erro ao carregar estatísticas',
      error: error.toString()
    };
  }
}

// ============================================
// FUNÇÕES ADMINISTRATIVAS
// ============================================

function getCompanies(token) {
  console.log('🏢 OBTENDO LISTA DE EMPRESAS');
  
  try {
    // Validar token e permissão de admin
    const admin = isAdmin(token);
    if (!admin) {
      return {
        success: false,
        message: 'Token inválido ou não autorizado'
      };
    }
    
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('EMPRESAS');
    
    if (!sheet) {
      return {
        success: false,
        message: 'Aba de empresas não encontrada'
      };
    }
    
    const data = sheet.getDataRange().getValues();
    const companies = [];
    const COL = COLUMN_MAPPING.EMPRESAS;
    
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      
      // Ignorar linhas vazias
      if (!row[COL.ID] && !row[COL.NOME]) continue;
      
      companies.push({
        id: row[COL.ID],
        name: row[COL.NOME],
        documentType: row[COL.DOC_TIPO],
        documentNumber: row[COL.DOC_NUMERO],
        email: row[COL.EMAIL],
        setor: row[COL.SETOR],
        funcionarios: row[COL.FUNCIONARIOS],
        status: row[COL.STATUS] || 'active',
        createdAt: row[COL.DATA_CRIACAO] || new Date().toISOString(),
        lastAccess: row[COL.ULTIMO_ACESSO] || '',
        contactName: row[COL.CONTATO_NOME] || '',
        contactRole: row[COL.CONTATO_CARGO] || ''
      });
    }
    
    console.log(`✅ ${companies.length} empresas carregadas`);
    
    return {
      success: true,
      count: companies.length,
      companies: companies
    };
    
  } catch (error) {
    console.error('❌ ERRO AO OBTER EMPRESAS:', error);
    return {
      success: false,
      message: 'Erro ao carregar empresas',
      error: error.toString()
    };
  }
}

// ============================================
// FUNÇÕES DE UTILIDADE
// ============================================

function generateId() {
  return Utilities.getUuid();
}

function generateToken(userId) {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2);
  return Utilities.base64Encode(`${userId}:${timestamp}:${random}`).replace(/=/g, '');
}

function generateTempPassword(length = 10) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz0123456789@#$%';
  let pwd = '';
  for (let i = 0; i < length; i++) {
    pwd += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return pwd;
}

function hashPassword(password) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, password)
    .map(b => ('0' + (b & 0xFF).toString(16)).slice(-2))
    .join('');
}

function validateToken(token) {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);

    // 1) Tenta validar token como Usuário
    const userSheet = ss.getSheetByName('Usuarios');
    if (userSheet) {
      const data = userSheet.getDataRange().getValues();
      for (let i = 1; i < data.length; i++) {
        if (data[i][9] === token) { // Coluna Token
          return {
            ID: data[i][0],
            EMAIL: data[i][1],
            NOME: data[i][3],
            EMPRESA_ID: data[i][4],
            ROLE: data[i][5],
            ULTIMO_LOGIN: data[i][6],
            STATUS: data[i][8],
            TOKEN: token
          };
        }
      }
    }

    // 2) Tenta validar token como Empresa
    const companySheet = ss.getSheetByName('EMPRESAS');
    if (companySheet) {
      const companyData = companySheet.getDataRange().getValues();
      const COL_EMPRESA = COLUMN_MAPPING.EMPRESAS;
      for (let i = 1; i < companyData.length; i++) {
        // Estrutura: [ID, NOME, DOC_TIPO, DOC_NUMERO, EMAIL, SETOR, FUNCIONARIOS, CONTATO_NOME, CONTATO_CARGO, STATUS, DATA_CRIACAO, ULTIMO_ACESSO, SENHA_TEMP, ENVIO_CRED, TOKEN]
        if (companyData[i][COL_EMPRESA.TOKEN] === token) {
          return {
            ID: companyData[i][COL_EMPRESA.ID],
            EMAIL: companyData[i][COL_EMPRESA.EMAIL],
            NOME: companyData[i][COL_EMPRESA.NOME],
            ROLE: 'company',
            STATUS: companyData[i][COL_EMPRESA.STATUS],
            TOKEN: token,
            COMPANY_ID: companyData[i][COL_EMPRESA.ID],
            EMPRESA_ID: companyData[i][COL_EMPRESA.ID], // Garantir compatibilidade com handlers
            IS_COMPANY: true
          };
        }
      }
    }

    // 3) Tenta validar token como Administrador
    const adminSheet = ss.getSheetByName('Administradores');
    if (adminSheet) {
      const adminData = adminSheet.getDataRange().getValues();
      for (let i = 1; i < adminData.length; i++) {
        // Estrutura: [ID, EMAIL, SENHA_HASH, NOME, NIVEL, STATUS, CREATED_AT, UPDATED_AT, TOKEN, PERMISSOES]
        if (adminData[i][8] === token) { // Coluna TOKEN
          return {
            ID: adminData[i][0],
            EMAIL: adminData[i][1],
            NOME: adminData[i][3],
            ROLE: 'admin',
            NIVEL: adminData[i][4],
            STATUS: adminData[i][5],
            TOKEN: token,
            IS_ADMIN: true
          };
        }
      }
    }
    
    return null;
    
  } catch (error) {
    console.error('Erro ao validar token:', error);
    return null;
  }
}

// Resolve colunas da aba EMPRESAS em tempo de execução para lidar com layouts antigos
function getCompanyColumnMapping(headersRow) {
  const normalizedHeaders = (headersRow || []).map(h => String(h || '').trim().toUpperCase());
  const base = { ...COLUMN_MAPPING.EMPRESAS };

  const findHeader = (...names) => {
    for (const name of names) {
      const idx = normalizedHeaders.indexOf(String(name || '').toUpperCase());
      if (idx >= 0) return idx;
    }
    return -1;
  };

  const resolved = { ...base };
  resolved.SENHA_HASH = findHeader('SENHA_HASH');
  resolved.SENHA_TEMP = findHeader('SENHA_TEMP');
  resolved.MUST_CHANGE_PASSWORD = findHeader('MUST_CHANGE_PASSWORD', 'MUST_CHANGE');
  resolved.ENVIO_CREDENCIAIS = findHeader('ENVIO_CREDENCIAIS', 'ENVIO_CRED');
  resolved.TOKEN = findHeader('TOKEN');
  resolved.DIAGNOSTICOS_PERMITIDOS = findHeader('DIAGNOSTICOS_PERMITIDOS');

  const isOldLayout = normalizedHeaders.length <= 15 || resolved.SENHA_HASH === -1;

  if (isOldLayout) {
    resolved.SENHA_HASH = resolved.SENHA_HASH >= 0 ? resolved.SENHA_HASH : -1; // layout antigo não tinha hash
    resolved.SENHA_TEMP = resolved.SENHA_TEMP >= 0 ? resolved.SENHA_TEMP : 12;
    resolved.MUST_CHANGE_PASSWORD = resolved.MUST_CHANGE_PASSWORD >= 0 ? resolved.MUST_CHANGE_PASSWORD : -1;
    resolved.ENVIO_CREDENCIAIS = resolved.ENVIO_CREDENCIAIS >= 0 ? resolved.ENVIO_CREDENCIAIS : 13;
    resolved.TOKEN = resolved.TOKEN >= 0 ? resolved.TOKEN : 14;
    resolved.DIAGNOSTICOS_PERMITIDOS = resolved.DIAGNOSTICOS_PERMITIDOS >= 0 ? resolved.DIAGNOSTICOS_PERMITIDOS : -1;
  } else {
    resolved.SENHA_HASH = resolved.SENHA_HASH >= 0 ? resolved.SENHA_HASH : base.SENHA_HASH;
    resolved.SENHA_TEMP = resolved.SENHA_TEMP >= 0 ? resolved.SENHA_TEMP : base.SENHA_TEMP;
    resolved.MUST_CHANGE_PASSWORD = resolved.MUST_CHANGE_PASSWORD >= 0 ? resolved.MUST_CHANGE_PASSWORD : base.MUST_CHANGE_PASSWORD;
    resolved.ENVIO_CREDENCIAIS = resolved.ENVIO_CREDENCIAIS >= 0 ? resolved.ENVIO_CREDENCIAIS : base.ENVIO_CREDENCIAIS;
    resolved.TOKEN = resolved.TOKEN >= 0 ? resolved.TOKEN : base.TOKEN;
    resolved.DIAGNOSTICOS_PERMITIDOS = resolved.DIAGNOSTICOS_PERMITIDOS >= 0 ? resolved.DIAGNOSTICOS_PERMITIDOS : base.DIAGNOSTICOS_PERMITIDOS;
  }

  return resolved;
}

function findCompanyLoginByEmail(email) {
  try {
    console.log('🔍 findCompanyLoginByEmail: Buscando empresa por email:', email);
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('EMPRESAS');
    if (!sheet) {
      console.log('❌ findCompanyLoginByEmail: Aba EMPRESAS não encontrada');
      return null;
    }

    const data = sheet.getDataRange().getValues();
    console.log(`📊 findCompanyLoginByEmail: Total de empresas: ${data.length - 1}`);
    console.log(`📊 findCompanyLoginByEmail: Headers: ${JSON.stringify(data[0])}`);

    const COL = getCompanyColumnMapping(data[0]);
    console.log('📌 findCompanyLoginByEmail: Mapeamento de colunas resolvido:', COL);

    const searchEmail = String(email).trim().toLowerCase();
    console.log(`🔍 findCompanyLoginByEmail: Email normalizado para busca: "${searchEmail}"`);
    const getValue = (row, idx) => (idx >= 0 ? row[idx] : '');

    for (let i = 1; i < data.length; i++) {
      const rowEmail = String(getValue(data[i], COL.EMAIL)).trim().toLowerCase();
      console.log(`  Linha ${i}: Email bruto="${getValue(data[i], COL.EMAIL)}" → normalizado="${rowEmail}", Match=${rowEmail === searchEmail}`);
      if (rowEmail === searchEmail) {
        console.log(`✅ findCompanyLoginByEmail: Empresa encontrada na linha ${i}`);
        console.log(`📊 VALORES DA LINHA ${i}:`);
        console.log(`   [${COL.ID}] ID: ${getValue(data[i], COL.ID)}`);
        console.log(`   [${COL.NOME}] NOME: ${getValue(data[i], COL.NOME)}`);
        console.log(`   [${COL.DOC_TIPO}] DOC_TIPO: ${getValue(data[i], COL.DOC_TIPO)}`);
        console.log(`   [${COL.DOC_NUMERO}] DOC_NUMERO: ${getValue(data[i], COL.DOC_NUMERO)}`);
        console.log(`   [${COL.EMAIL}] EMAIL: ${getValue(data[i], COL.EMAIL)}`);
        console.log(`   [${COL.SETOR}] SETOR: ${getValue(data[i], COL.SETOR)}`);
        console.log(`   [${COL.FUNCIONARIOS}] FUNCIONARIOS: ${getValue(data[i], COL.FUNCIONARIOS)}`);
        console.log(`   [${COL.CONTATO_NOME}] CONTATO_NOME: ${getValue(data[i], COL.CONTATO_NOME)}`);
        console.log(`   [${COL.CONTATO_CARGO}] CONTATO_CARGO: ${getValue(data[i], COL.CONTATO_CARGO)}`);
        console.log(`   [${COL.STATUS}] STATUS: ${getValue(data[i], COL.STATUS)}`);
        console.log(`   [${COL.SENHA_HASH}] SENHA_HASH: ${getValue(data[i], COL.SENHA_HASH) ? '***' : 'VAZIO'}`);
        console.log(`   [${COL.DATA_CRIACAO}] DATA_CRIACAO: ${getValue(data[i], COL.DATA_CRIACAO)}`);
        console.log(`   [${COL.MUST_CHANGE_PASSWORD}] MUST_CHANGE_PASSWORD: ${getValue(data[i], COL.MUST_CHANGE_PASSWORD)}`);
        console.log(`   [${COL.ULTIMO_ACESSO}] ULTIMO_ACESSO: ${getValue(data[i], COL.ULTIMO_ACESSO)}`);
        console.log(`   [${COL.ENVIO_CREDENCIAIS}] ENVIO_CREDENCIAIS: ${getValue(data[i], COL.ENVIO_CREDENCIAIS)}`);
        console.log(`   [${COL.DIAGNOSTICOS_PERMITIDOS}] DIAGNOSTICOS_PERMITIDOS: ${getValue(data[i], COL.DIAGNOSTICOS_PERMITIDOS)}`);
        console.log(`   [${COL.TOKEN}] TOKEN: ${getValue(data[i], COL.TOKEN) ? String(getValue(data[i], COL.TOKEN)).substring(0, 20) + '...' : 'VAZIO'}`);
        
        // Buscar senha hash (coluna 12) ou temporária (campo antigo)
        const senhaHash = getValue(data[i], COL.SENHA_HASH) || '';
        const mustChangePassword = getValue(data[i], COL.MUST_CHANGE_PASSWORD) === true || getValue(data[i], COL.MUST_CHANGE_PASSWORD) === 'true';
        const diagnosticosPermitidos = getValue(data[i], COL.DIAGNOSTICOS_PERMITIDOS) || '["estrategico","gestao","igreja"]';
        const senhaTemp = getValue(data[i], COL.SENHA_TEMP) || '';
        
        console.log(`🔐 findCompanyLoginByEmail: SENHA_HASH encontrado: ${senhaHash ? 'SIM' : 'NÃO'}`);
        console.log(`🔐 findCompanyLoginByEmail: SENHA_TEMP presente: ${senhaTemp ? 'SIM' : 'NÃO'}`);
        console.log(`🔐 findCompanyLoginByEmail: MUST_CHANGE_PASSWORD: ${mustChangePassword}`);
        console.log(`🔐 findCompanyLoginByEmail: DIAGNOSTICOS_PERMITIDOS: ${diagnosticosPermitidos}`);
        
        return {
          ID: getValue(data[i], COL.ID),
          NOME: getValue(data[i], COL.NOME),
          DOC_TIPO: getValue(data[i], COL.DOC_TIPO),
          DOC_NUMERO: getValue(data[i], COL.DOC_NUMERO),
          EMAIL: getValue(data[i], COL.EMAIL),
          SETOR: getValue(data[i], COL.SETOR),
          FUNCIONARIOS: getValue(data[i], COL.FUNCIONARIOS),
          STATUS: getValue(data[i], COL.STATUS),
          SENHA_HASH: senhaHash,
          SENHA_TEMP: senhaTemp,
          MUST_CHANGE_PASSWORD: mustChangePassword,
          DIAGNOSTICOS_PERMITIDOS: diagnosticosPermitidos,
          CONTACT_NAME: getValue(data[i], COL.CONTATO_NOME),
          CONTACT_CARGO: getValue(data[i], COL.CONTATO_CARGO)
        };
      }
    }

    console.log('❌ findCompanyLoginByEmail: Empresa não encontrada');
    return null;

  } catch (error) {
    console.error('❌ findCompanyLoginByEmail: Erro:', error);
    return null;
  }
}

function updateCompanyLastLogin(companyId) {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('EMPRESAS');
    if (!sheet) return;
    
    const data = sheet.getDataRange().getValues();
    const COL = getCompanyColumnMapping(data[0]);
    for (let i = 1; i < data.length; i++) {
      if (data[i][COL.ID] === companyId) {
        sheet.getRange(i + 1, COL.ULTIMO_ACESSO + 1).setValue(new Date().toISOString());
        console.log(`✅ Último acesso atualizado para empresa ${companyId}`);
        break;
      }
    }
  } catch (error) {
    console.error('Erro ao atualizar último acesso da empresa:', error);
  }
}

function updateCompanyToken(companyId, token) {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('EMPRESAS');
    if (!sheet) return;
    
    const data = sheet.getDataRange().getValues();
    const COL = getCompanyColumnMapping(data[0]);
    for (let i = 1; i < data.length; i++) {
      if (data[i][COL.ID] === companyId) {
        sheet.getRange(i + 1, COL.TOKEN + 1).setValue(token);
        console.log(`✅ Token atualizado para empresa ${companyId}`);
        break;
      }
    }
  } catch (error) {
    console.error('Erro ao atualizar token da empresa:', error);
  }
}

function findUserByEmail(email) {
  try {
    console.log('🔍 findUserByEmail: Buscando usuário por email:', email);
    
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('Usuarios');
    
    if (!sheet) {
      console.log('❌ findUserByEmail: Aba não encontrada');
      return null;
    }
    
    const data = sheet.getDataRange().getValues();
    console.log(`📊 findUserByEmail: Total de usuários: ${data.length - 1}`);
    
    const searchEmail = String(email).trim().toLowerCase();
    
    for (let i = 1; i < data.length; i++) {
      const rowEmail = String(data[i][1]).trim().toLowerCase();
      console.log(`  Linha ${i}: Email="${data[i][1]}" → normalizado="${rowEmail}", Match=${rowEmail === searchEmail}`);
      
      if (rowEmail === searchEmail) { // Coluna Email
        console.log(`✅ findUserByEmail: Usuário encontrado na linha ${i}`);
        return {
          ID: data[i][0],
          EMAIL: data[i][1],
          SENHA_HASH: data[i][2],
          NOME: data[i][3],
          EMPRESA_ID: data[i][4],
          ROLE: data[i][5],
          STATUS: data[i][8]
        };
      }
    }
    
    console.log('❌ findUserByEmail: Usuário não encontrado');
    return null;
    
  } catch (error) {
    console.error('❌ findUserByEmail: Erro:', error);
    return null;
  }
}

function findCompanyById(companyId) {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('EMPRESAS');
    
    if (!sheet) return null;
    
    const data = sheet.getDataRange().getValues();
    const COL = COLUMN_MAPPING.EMPRESAS;
    
    for (let i = 1; i < data.length; i++) {
      if (data[i][COL.ID] === companyId) {
        return {
          ID: data[i][COL.ID],
          NOME: data[i][COL.NOME],
          DOC_TIPO: data[i][COL.DOC_TIPO],
          DOC_NUMERO: data[i][COL.DOC_NUMERO],
          EMAIL: data[i][COL.EMAIL],
          STATUS: data[i][COL.STATUS]
        };
      }
    }
    
    return null;
    
  } catch (error) {
    console.error('Erro ao buscar empresa:', error);
    return null;
  }
}

function updateUserLastLogin(userId) {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('Usuarios');
    
    if (!sheet) return;
    
    const data = sheet.getDataRange().getValues();
    
    for (let i = 1; i < data.length; i++) {
      if (data[i][0] === userId) {
        sheet.getRange(i + 1, 7).setValue(new Date().toISOString()); // Último login
        break;
      }
    }
    
  } catch (error) {
    console.error('Erro ao atualizar último login:', error);
  }
}

function updateUserToken(userId, token) {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('Usuarios');
    
    if (!sheet) return;
    
    const data = sheet.getDataRange().getValues();
    
    for (let i = 1; i < data.length; i++) {
      if (data[i][0] === userId) {
        sheet.getRange(i + 1, 10).setValue(token); // Token
        break;
      }
    }
    
  } catch (error) {
    console.error('Erro ao atualizar token:', error);
  }
}

function logActivity(type, userId, description, companyId = '') {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('Logs');
    
    if (!sheet) return;
    
    const logData = [
      generateId(),
      type,
      userId,
      companyId,
      description,
      new Date().toISOString(),
      '', // IP (pode ser obtido se necessário)
      '', // Navegador
      'success'
    ];
    
    sheet.appendRow(logData);
    
  } catch (error) {
    console.error('Erro ao registrar log:', error);
  }
}

// ============================================
// FUNÇÕES DE GERAÇÃO DE DADOS DE EXEMPLO
// ============================================
function generateManagementQuestions() {
  return [
    ['QG1', 'VISÃO E PLANEJAMENTO', 'Visão Estratégica e Clareza no Planejamento', 'Ser capaz de transformar metas organizacionais em planos de ação concretos, alinhando-os com a missão, visão e valores da empresa.', 'Utilizar frameworks como OKRs (Objectives and Key Results) e Balanced Scorecard para estruturar objetivos e prioridades.', JSON.stringify([{value:'verde',label:'Alta Performance',description:'Uso frameworks como OKRs de forma consistente, com planos de ação claros e alinhados à estratégia'},{value:'amarelo',label:'Em Desenvolvimento',description:'Tenho planejamento, mas poderia ser mais estruturado e alinhado com frameworks consolidados'},{value:'vermelho',label:'Disfuncional',description:'Planejamento é básico ou inexistente, opero mais no improviso do que com planos estruturados'}]), 3, 1, 'Mantenha sua excelência com disciplina. Agora é hora de escalar.', 'Torne o feedback um hábito e estruture melhor seu planejamento.', 'Implemente um sistema básico de planejamento com metas claras.', 'SIM'],
    ['QG2', 'COMPETÊNCIA ANALÍTICA', 'Análise de Dados para Decisão', 'Interpretar dados de forma crítica, identificando padrões, tendências e anomalias para tomadas de decisão embasadas.', 'Dominar ferramentas de análise como Power BI, Tableau ou Google Data Studio para visualização e interpretação de dados.', JSON.stringify([{value:'verde',label:'Alta Performance',description:'Uso ferramentas avançadas de análise, identifico tendências claramente e tomo decisões baseadas em dados consistentes'},{value:'amarelo',label:'Em Desenvolvimento',description:'Analiso dados básicos, mas poderia usar ferramentas mais avançadas e análises mais profundas'},{value:'vermelho',label:'Disfuncional',description:'Tomada de decisão é mais baseada em intuição do que em análise de dados estruturada'}]), 2, 2, 'Compartilhe insights analíticos com toda a equipe para decisões coletivas.', 'Avance para ferramentas como Power BI para análises mais profundas.', 'Inicie com análise básica no Excel e estabeleça métricas simples.', 'SIM'],
    ['QG3', 'INDICADORES E METAS', 'Definição e Monitoramento de KPIs', 'Identificar os KPIs mais relevantes para cada área ou processo, estabelecendo metas claras e acionáveis.', 'Estabelecer KPIs SMART (Específicos, Mensuráveis, Alcançáveis, Relevantes, com Prazo determinado) e acompanhá-los regularmente.', JSON.stringify([{value:'verde',label:'Alta Performance',description:'Defino KPIs relevantes e os monitoro consistentemente, ajustando estratégias conforme necessário'},{value:'amarelo',label:'Em Desenvolvimento',description:'Tenho alguns indicadores, mas poderia melhorar sua relevância e frequência de acompanhamento'},{value:'vermelho',label:'Disfuncional',description:'Não tenho indicadores claros ou não os acompanho regularmente'}]), 3, 3, 'Otimize seus KPIs para maior impacto nos resultados.', 'Implemente um sistema regular de acompanhamento de indicadores.', 'Comece definindo 3-5 KPIs essenciais para seu negócio.', 'SIM'],
    ['QG4', 'DOMÍNIO TECNOLÓGICO', 'Uso de Ferramentas e Automação', 'Ser proficiente em ferramentas que automatizam processos e centralizam dados, como CRMs, ERPs e sistemas de gestão.', 'Implantar dashboards para acompanhamento de indicadores em tempo real e automatizar processos repetitivos.', JSON.stringify([{value:'verde',label:'Alta Performance',description:'Uso ferramentas avançadas de forma eficiente, automatizo processos e centralizo dados'},{value:'amarelo',label:'Em Desenvolvimento',description:'Uso ferramentas básicas, mas poderia aproveitar melhor a automação e integração'},{value:'vermelho',label:'Disfuncional',description:'Opero de forma manual, sem automação ou uso eficiente de tecnologia'}]), 2, 4, 'Explore novas tecnologias para ganho de eficiência.', 'Automatize pelo menos um processo manual importante.', 'Identifique uma ferramenta básica que pode melhorar seu trabalho.', 'SIM'],
    ['QG5', 'PROCESSOS E MELHORIA CONTÍNUA', 'Otimização de Fluxos de Trabalho', 'Mapear, analisar e otimizar processos para reduzir desperdícios e aumentar a eficiência operacional.', 'Aplicar metodologias como Lean, Six Sigma e Kaizen para aperfeiçoar fluxos de trabalho.', JSON.stringify([{value:'verde',label:'Alta Performance',description:'Tenho processos bem documentados e em constante melhoria, com redução contínua de desperdícios'},{value:'amarelo',label:'Em Desenvolvimento',description:'Tenho alguns processos definidos, mas poderia melhorar sua eficiência e documentação'},{value:'vermelho',label:'Disfuncional',description:'Processos são informais, inconsistentes ou inexistentes'}]), 3, 5, 'Padronize e escale seus melhores processos.', 'Documente e otimize seus principais fluxos de trabalho.', 'Mapeie um processo crítico e identifique pontos de melhoria.', 'SIM'],
    ['QG6', 'EXECUÇÃO DISCIPLINADA', 'Implementação de Planos e Metas', 'Transformar estratégias em ações práticas, garantindo o cumprimento rigoroso de cronogramas e metas estabelecidas.', 'Utilizar a metodologia 4DX (As 4 disciplinas da execução) para alinhar foco e compromissos da equipe.', JSON.stringify([{value:'verde',label:'Alta Performance',description:'Executo planos com disciplina, cumpro prazos e alcanço consistentemente as metas estabelecidas'},{value:'amarelo',label:'Em Desenvolvimento',description:'Tenho dificuldade em manter o foco na execução ou cumprir todos os prazos estabelecidos'},{value:'vermelho',label:'Disfuncional',description:'Falta disciplina na execução, muitos planos não saem do papel ou são abandonados'}]), 3, 6, 'Mantenha o ritmo de execução e escalabilidade.', 'Estabeleça checkpoints regulares para acompanhamento.', 'Defina metas semanais realistas e acompanhe seu cumprimento.', 'SIM'],
    ['QG7', 'FEEDBACK E CORREÇÃO RÁPIDA', 'Aprendizado e Ajustes Contínuos', 'Dar feedbacks claros e construtivos, agindo prontamente para corrigir desvios no desempenho ou nos processos.', 'Realizar ciclos curtos de avaliação e correção, como sprints semanais ou quinzenais.', JSON.stringify([{value:'verde',label:'Alta Performance',description:'Forneço feedback constante e construtivo, ajustando rapidamente o curso quando necessário'},{value:'amarelo',label:'Em Desenvolvimento',description:'Dou feedback ocasionalmente, mas poderia ser mais regular e estruturado'},{value:'vermelho',label:'Disfuncional',description:'Feedback é raro, reativo ou não é seguido de ações corretivas'}]), 2, 7, 'Institutionalize a cultura de feedback como vantagem competitiva.', 'Estabeleça uma rotina semanal de feedback com a equipe.', 'Comece dando feedback específico após cada projeto importante.', 'SIM'],
    ['QG8', 'MENTALIDADE DATA-DRIVEN', 'Decisões Baseadas em Evidências', 'Tomar decisões baseadas em dados e evidências, evitando achismos e subjetividades nos processos decisórios.', 'Estruturar reuniões baseadas em relatórios de desempenho e insights extraídos dos indicadores.', JSON.stringify([{value:'verde',label:'Alta Performance',description:'Todas as decisões importantes são tomadas com base em dados e análises consistentes'},{value:'amarelo',label:'Em Desenvolvimento',description:'Uso dados em algumas decisões, mas ainda confio em intuição em muitas situações'},{value:'vermelho',label:'Disfuncional',description:'Decisões são majoritariamente baseadas em intuição ou opiniões pessoais'}]), 2, 8, 'Avance para análise preditiva e machine learning aplicado.', 'Solicite dados antes de tomar decisões importantes.', 'Comece coletando dados básicos sobre suas principais atividades.', 'SIM'],
    ['QG9', 'COMUNICAÇÃO ASSERTIVA', 'Clareza e Transparência na Comunicação', 'Garantir que todos na equipe compreendam os objetivos, os indicadores e os ajustes necessários para atingir as metas.', 'Conduzir reuniões curtas e objetivas, complementadas por comunicados claros e dashboards acessíveis.', JSON.stringify([{value:'verde',label:'Alta Performance',description:'Comunico com clareza e transparência, garantindo alinhamento total da equipe'},{value:'amarelo',label:'Em Desenvolvimento',description:'Comunico regularmente, mas poderia melhorar a clareza e o alinhamento estratégico'},{value:'vermelho',label:'Disfuncional',description:'Comunicação é inconsistente, confusa ou insuficiente para o alinhamento da equipe'}]), 2, 9, 'Desenvolva narrativas estratégicas que inspirem e alinhem.', 'Melhore a estrutura e o foco das suas reuniões.', 'Estabeleça um canal regular de comunicação com a equipe.', 'SIM'],
    ['QG10', 'ORIENTAÇÃO AO CLIENTE', 'Foco no Cliente e Resultados', 'Enxergar o cliente como o centro das decisões, conectando processos e métricas às necessidades e expectativas dele.', 'Medir indicadores de satisfação do cliente, como NPS (Net Promoter Score), e garantir que as metas internas reflitam impactos diretos na experiência do cliente.', JSON.stringify([{value:'verde',label:'Alta Performance',description:'Todas as decisões são tomadas considerando o impacto no cliente e na experiência oferecida'},{value:'amarelo',label:'Em Desenvolvimento',description:'Considero o cliente, mas poderia integrar mais sua perspectiva nos processos e métricas'},{value:'vermelho',label:'Disfuncional',description:'Foco principalmente em processos internos, com pouca consideração pela experiência do cliente'}]), 3, 10, 'Transforme a voz do cliente em inovação contínua.', 'Implemente pesquisas regulares de satisfação do cliente.', 'Converse diretamente com clientes para entender suas necessidades.', 'SIM'],
    ['QG11', 'PRIORIZAÇÃO E FOCO', 'Gestão de Prioridades e Recursos', 'Focar no que realmente importa, priorizando ações de alto impacto para evitar desperdício de recursos e energia.', 'Aplicar a Matriz de Eisenhower ou a Análise de Pareto (80/20) para determinar as tarefas ou indicadores mais críticos.', JSON.stringify([{value:'verde',label:'Alta Performance',description:'Priorizo eficientemente, focando sempre nas atividades de maior impacto e valor'},{value:'amarelo',label:'Em Desenvolvimento',description:'Tenho dificuldade em priorizar ou frequentemente me distraio com tarefas de baixo impacto'},{value:'vermelho',label:'Disfuncional',description:'Falta foco e priorização, muitos esforços dispersos em atividades pouco relevantes'}]), 2, 11, 'Domine a arte de dizer "não" para focar no essencial.', 'Use a matriz de Eisenhower para classificar suas tarefas diárias.', 'Identifique as 3 tarefas mais importantes de cada dia.', 'SIM']
  ];
}

function generateEmailTemplates() {
  return [
    ['E001', 'CREDENCIAIS', 'Bem-vindo ao RAIO-X ESTRATÉGICO EMPRESARIAL APEX', '<h2>Bem-vindo ao RAIO-X ESTRATÉGICO EMPRESARIAL APEX</h2><p>Olá {NOME},</p><p>Sua empresa foi cadastrada com sucesso em nosso sistema de diagnóstico empresarial.</p><p><strong>Suas credenciais de acesso:</strong></p><ul><li>Email: {EMAIL}</li><li>Senha temporária: <strong>{SENHA}</strong></li></ul><p><strong>Importante:</strong> Recomendamos que altere sua senha no primeiro acesso.</p><p>Acesse o sistema: <a href="{URL}">{URL}</a></p><p>Atenciosamente,<br>Equipe do Sistema de Diagnóstico</p>', JSON.stringify(['NOME', 'EMAIL', 'SENHA', 'URL']), 'SIM', new Date().toISOString()],
    ['E002', 'RECUPERACAO_SENHA', 'Recuperação de Senha - Sistema de Diagnóstico', '<h2>Recuperação de Senha</h2><p>Olá {NOME},</p><p>Recebemos uma solicitação para redefinir sua senha no RAIO-X ESTRATÉGICO EMPRESARIAL APEX.</p><p>Clique no link abaixo para criar uma nova senha:</p><p><a href="{LINK_RECUPERACAO}">{LINK_RECUPERACAO}</a></p><p>Este link é válido por 24 horas.</p><p>Se não foi você que solicitou esta alteração, ignore este email.</p><p>Atenciosamente,<br>Equipe do Sistema de Diagnóstico</p>', JSON.stringify(['NOME', 'LINK_RECUPERACAO']), 'SIM', new Date().toISOString()],
    ['E003', 'NOVO_DIAGNOSTICO', 'Seu Diagnóstico está Pronto!', '<h2>Diagnóstico Concluído</h2><p>Olá {NOME},</p><p>Seu diagnóstico de {TIPO_DIAGNOSTICO} foi processado com sucesso!</p><p><strong>Resultado:</strong> {RESULTADO}</p><p><strong>Pontuação:</strong> {PONTUACAO}</p><p>Para visualizar o relatório completo com análises e recomendações personalizadas, acesse:</p><p><a href="{LINK_RELATORIO}">{LINK_RELATORIO}</a></p><p>Atenciosamente,<br>Equipe do Sistema de Diagnóstico</p>', JSON.stringify(['NOME', 'TIPO_DIAGNOSTICO', 'RESULTADO', 'PONTUACAO', 'LINK_RELATORIO']), 'SIM', new Date().toISOString()]
  ];
}

function generateReportTemplates() {
  return [
    ['T001', 'ESTRATEGICO', 'Relatório de Maturidade Estratégica', '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Relatório de Maturidade Estratégica - {EMPRESA}</title><style>body{font-family:Arial,sans-serif;margin:40px;color:#333;}h1{color:#2c3e50;}h2{color:#3498db;border-bottom:2px solid #eee;padding-bottom:10px;}.score{font-size:48px;font-weight:bold;color:#27ae60;}.area{margin:20px 0;padding:15px;background:#f8f9fa;border-radius:5px;}.recommendation{padding:10px;margin:10px 0;background:#e8f4fc;border-left:4px solid #3498db;}</style></head><body><h1>Relatório de Maturidade Estratégica</h1><h2>{EMPRESA}</h2><p>Data: {DATA}</p><div class="score">{PONTUACAO}/62</div><p>Nível: <strong>{NIVEL}</strong></p><div>{DEVOLUTIVA}</div><h2>Análise por Área</h2>{AREAS}<h2>Recomendações</h2>{RECOMENDACOES}<footer><p>Relatório gerado automaticamente pelo RAIO-X ESTRATÉGICO EMPRESARIAL APEX</p></footer></body></html>', JSON.stringify({'cor_primaria':'#2c3e50','cor_secundaria':'#3498db','cor_sucesso':'#27ae60','cor_alerta':'#f39c12','cor_perigo':'#e74c3c'}), 'SIM', new Date().toISOString()],
    ['T002', 'GESTAO', 'Relatório de Nível de Gestão', '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Relatório de Nível de Gestão - {EMPRESA}</title><style>body{font-family:Arial,sans-serif;margin:40px;color:#333;}h1{color:#2c3e50;}.nivel{font-size:36px;font-weight:bold;padding:20px;text-align:center;border-radius:8px;margin:20px 0;}.verde{background:#d5f4e6;color:#27ae60;}.amarelo{background:#fef9e7;color:#f39c12;}.vermelho{background:#fadbd8;color:#e74c3c;}.categoria{margin:15px 0;padding:10px;border-left:4px solid #ccc;}.acao{margin:10px 0;padding:8px;background:#f8f9fa;border-radius:4px;}</style></head><body><h1>Relatório de Nível de Gestão</h1><h2>{EMPRESA}</h2><p>Data: {DATA}</p><div class="nivel {COR}">{NIVEL_GERAL}</div><p>Score: {SCORE}%</p><div>{DEVOLUTIVA}</div><h2>Distribuição</h2><p>Verde: {VERDE} | Amarelo: {AMARELO} | Vermelho: {VERMELHO}</p><h2>Plano de Ação</h2>{PLANO_ACAO}<footer><p>Relatório gerado automaticamente pelo RAIO-X ESTRATÉGICO EMPRESARIAL APEX</p></footer></body></html>', JSON.stringify({'verde':'#27ae60','amarelo':'#f39c12','vermelho':'#e74c3c'}), 'SIM', new Date().toISOString()]
  ];
}

// ============================================
// FUNÇÕES DE TESTE E DEBUG
// ============================================

function handleTest() {
  return {
    success: true,
    message: '✅ RAIO-X ESTRATÉGICO EMPRESARIAL APEX - API Online',
    timestamp: new Date().toISOString(),
    version: '2.0.0',
    endpoints: {
      public: ['test', 'health', 'strategic-questions', 'management-questions', 'login', 'register'],
      authenticated: ['dashboard-stats', 'save-strategic', 'save-management', 'profile'],
      admin: ['admin/companies', 'admin/create-company', 'admin/update-company', 'admin/delete-company', 'admin/all-diagnostics', 'admin/create-admin', 'admin/update-admin', 'admin/delete-admin']
    },
    system: {
      spreadsheetId: SPREADSHEET_ID,
      sheets: Object.values(SHEETS),
      status: 'operational'
    }
  };
}

function runFullTest() {
  console.log('🧪 EXECUTANDO TESTE COMPLETO DO SISTEMA');
  
  const tests = [
    { name: 'Teste Básico', endpoint: 'test' },
    { name: 'Health Check', endpoint: 'health' },
    { name: 'Perguntas Estratégicas', endpoint: 'strategic-questions' },
    { name: 'Perguntas Gestão', endpoint: 'management-questions' }
  ];
  
  const results = [];
  
  tests.forEach(test => {
    try {
      const e = { parameter: { endpoint: test.endpoint } };
      const result = handleRequest(e);
      const content = JSON.parse(result.getContent());
      
      results.push({
        test: test.name,
        endpoint: test.endpoint,
        success: content.success,
        message: content.message || 'OK',
        data: content.count ? `${content.count} itens` : 'N/A'
      });
      
      console.log(`${content.success ? '✅' : '❌'} ${test.name}: ${content.message || 'OK'}`);
      
    } catch (error) {
      results.push({
        test: test.name,
        endpoint: test.endpoint,
        success: false,
        message: error.message,
        data: 'ERRO'
      });
      console.log(`❌ ${test.name}: ${error.message}`);
    }
  });
  
  console.log('\n📊 RESULTADO DO TESTE COMPLETO:');
  results.forEach(r => {
    console.log(`${r.success ? '✅' : '❌'} ${r.test}: ${r.message}`);
  });
  
  return {
    success: results.every(r => r.success),
    totalTests: tests.length,
    passedTests: results.filter(r => r.success).length,
    failedTests: results.filter(r => !r.success).length,
    results: results
  };
}

// ============================================
// FUNÇÕES ADICIONAIS (simplificadas para brevidade)
// ============================================

function handleForgotPassword(email) {
  return { success: false, message: 'Funcionalidade em desenvolvimento' };
}

function getStrategicHistory(token) {
  return { success: false, message: 'Funcionalidade em desenvolvimento' };
}

function getManagementHistory(token) {
  return { success: false, message: 'Funcionalidade em desenvolvimento' };
}

function getStrategicReport(token, id) {
  return { success: false, message: 'Funcionalidade em desenvolvimento' };
}

function getManagementReport(token, id) {
  return { success: false, message: 'Funcionalidade em desenvolvimento' };
}

function getRecentActivity(token) {
  return { success: false, message: 'Funcionalidade em desenvolvimento' };
}

function getComparativeAnalysis(token) {
  return { success: false, message: 'Funcionalidade em desenvolvimento' };
}

function getProfile(token) {
  return { success: false, message: 'Funcionalidade em desenvolvimento' };
}

function updateProfile(token, data) {
  return { success: false, message: 'Funcionalidade em desenvolvimento' };
}

function changePassword(token, currentPassword, newPassword) {
  return { success: false, message: 'Funcionalidade em desenvolvimento' };
}

function createCompany(token, data) {
  try {
    console.log('🏢 createCompany: Iniciando criação de empresa');
    console.log('📝 Dados recebidos:', JSON.stringify(data));
    
    const auth = requireAdmin(token, 'admin');
    if (!auth.authorized) {
      console.log('❌ Autenticação falhou');
      return { success: false, message: auth.message };
    }

    if (!data.name || !data.documentType || !data.documentNumber || !data.email) {
      console.log('❌ Campos obrigatórios faltando');
      return { success: false, message: 'Nome, email e documento são obrigatórios' };
    }

    console.log('📂 Abrindo planilha ID:', SPREADSHEET_ID);
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    
    console.log('📋 Buscando aba EMPRESAS...');
    const sheet = ss.getSheetByName('EMPRESAS');
    if (!sheet) {
      console.log('❌ Aba EMPRESAS não encontrada. Abas disponíveis:', ss.getSheets().map(s => s.getName()));
      return { success: false, message: 'Aba EMPRESAS não encontrada na planilha' };
    }
    
    console.log('✅ Aba EMPRESAS encontrada');

    // Gerar dados
    const companyId = 'EMP-' + generateId().substring(0, 8).toUpperCase();
    const tempPassword = generateTempPassword();
    const createdAt = new Date().toISOString();

    const row = [
      companyId,              // 0 - ID
      data.name,              // 1 - NOME
      data.documentType,      // 2 - DOC_TIPO
      data.documentNumber,    // 3 - DOC_NUMERO
      data.email,             // 4 - EMAIL
      data.sector || '',      // 5 - SETOR (sem TELEFONE/ENDERECO)
      data.employees || '',   // 6 - FUNCIONARIOS
      data.contactName || '', // 7 - CONTATO_NOME
      data.contactRole || '', // 8 - CONTATO_CARGO
      data.status || 'active',// 9 - STATUS
      createdAt,              // 10 - DATA_CRIACAO
      '',                     // 11 - ULTIMO_ACESSO
      tempPassword,           // 12 - SENHA_TEMP
      '',                     // 13 - ENVIO_CREDENCIAIS
      ''                      // 14 - TOKEN
    ];

    console.log('💾 Salvando linha na planilha...');
    console.log('📊 Dados da linha:', JSON.stringify(row));
    sheet.appendRow(row);
    console.log('✅ Linha salva com sucesso!');

    // Enviar email de boas-vindas já na criação
    const COL = COLUMN_MAPPING.EMPRESAS;
    const lastRow = sheet.getLastRow();
    const companyData = {
      id: companyId,
      name: data.name,
      email: data.email,
      contactName: data.contactName || data.name
    };

    console.log('📧 ========== createCompany: ENVIANDO EMAIL DE BOAS-VINDAS ==========');
    console.log('   Dados da empresa para email:', JSON.stringify(companyData));
    console.log('   Senha temporária:', tempPassword);
    
    try {
      const emailSent = sendWelcomeEmail(companyData, tempPassword);
      console.log('📤 createCompany: RESULTADO DO EMAIL:', emailSent);

      // Registrar data de envio quando o email foi enviado
      if (emailSent) {
        const dataEnvio = new Date().toISOString();
        sheet.getRange(lastRow, COL.ENVIO_CREDENCIAIS + 1).setValue(dataEnvio);
        console.log('✅ createCompany: Data de envio registrada:', dataEnvio);
      } else {
        console.error('❌ createCompany: Email NÃO foi enviado (sendWelcomeEmail retornou false)');
      }
    } catch (emailErr) {
      console.error('❌ createCompany: EXCEÇÃO ao enviar email de boas-vindas:', emailErr);
      console.error('   Stack trace:', emailErr.stack);
    }
    
    console.log('========== FIM ENVIO EMAIL ==========');

    logActivity('company_created', auth.admin?.id || 'admin', `Empresa criada: ${data.name}`);

    console.log('🎉 Empresa criada com sucesso:', companyId);
    return {
      success: true,
      companyId: companyId,
      email: data.email,
      name: data.name,
      tempPassword: tempPassword,
      contactName: data.contactName || data.name,
      message: 'Empresa criada com sucesso'
    };
  } catch (error) {
    console.error('❌ ERRO AO CRIAR EMPRESA:', error);
    console.error('Stack trace:', error.stack);
    return { success: false, message: 'Erro ao criar empresa: ' + error.toString(), error: error.toString() };
  }
}

function sendCredentials(token, companyId) {
  try {
    const auth = requireAdmin(token, 'admin');
    if (!auth.authorized) {
      return { success: false, message: auth.message };
    }

    if (!companyId) {
      return { success: false, message: 'companyId é obrigatório' };
    }

    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('EMPRESAS');
    if (!sheet) return { success: false, message: 'Aba EMPRESAS não encontrada' };

    const data = sheet.getDataRange().getValues();
    let companyData = null;
    let tempPassword = '';
    let rowIndex = -1;

    const COL = COLUMN_MAPPING.EMPRESAS;
    for (let i = 1; i < data.length; i++) {
      if (data[i][COL.ID] === companyId) {
        tempPassword = data[i][COL.SENHA_TEMP] || generateTempPassword();
        companyData = {
          id: data[i][COL.ID],
          name: data[i][COL.NOME],
          email: data[i][COL.EMAIL],
          contactName: data[i][COL.CONTATO_NOME] || data[i][COL.NOME]
        };
        rowIndex = i + 1;
        sheet.getRange(rowIndex, COL.SENHA_TEMP + 1).setValue(tempPassword);
        sheet.getRange(rowIndex, COL.ENVIO_CREDENCIAIS + 1).setValue(new Date().toISOString());
        break;
      }
    }

    if (!companyData) return { success: false, message: 'Empresa não encontrada' };

    // ENVIA EMAIL
    try {
      const emailSent = sendWelcomeEmail(companyData, tempPassword);
      if (!emailSent) {
        return { 
          success: true, 
          message: 'Credenciais salvas, mas email não pôde ser enviado',
          tempPassword: tempPassword 
        };
      }
    } catch (emailError) {
      console.error('Erro ao enviar email:', emailError);
      return { 
        success: true, 
        message: 'Credenciais salvas, mas houve erro no envio do email: ' + emailError.toString(),
        tempPassword: tempPassword 
      };
    }

    logActivity('company_credentials_sent', auth.admin?.id || 'admin', `Credenciais enviadas para empresa ${companyId}`);
    return { 
      success: true, 
      message: 'Credenciais enviadas com sucesso para ' + companyData.email, 
      tempPassword: tempPassword 
    };
  } catch (error) {
    console.error('❌ ERRO AO ENVIAR CREDENCIAIS:', error);
    return { success: false, message: 'Erro ao enviar credenciais', error: error.toString() };
  }
}

// ============================================
// FUNÇÕES DE EMAIL
// ============================================

function sendWelcomeEmail(companyData, tempPassword) {
  console.log('📧 ========== sendWelcomeEmail INICIADO ==========');
  console.log('   Email destino:', companyData.email);
  console.log('   Nome empresa:', companyData.name);
  console.log('   Nome contato:', companyData.contactName);
  console.log('   ID empresa:', companyData.id);
  console.log('   Senha temp:', tempPassword);
  
  try {
    const recipient = companyData.email;
    
    if (!recipient || recipient.trim() === '') {
      console.error('❌ sendWelcomeEmail: Email destinatário vazio ou inválido');
      return false;
    }
    
    const subject = '🎯 Bem-vindo ao RAIO-X ESTRATÉGICO EMPRESARIAL APEX';
    
    const htmlBody = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px; }
          .credentials-box { background: white; border-left: 4px solid #667eea; padding: 20px; margin: 20px 0; border-radius: 5px; }
          .credential-item { margin: 15px 0; }
          .credential-label { font-weight: bold; color: #667eea; display: block; margin-bottom: 5px; }
          .credential-value { background: #e9ecef; padding: 10px; border-radius: 5px; font-family: monospace; font-size: 16px; }
          .button { background: #96c0f7; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; margin-top: 20px; }
          .footer { text-align: center; margin-top: 30px; color: #000306; font-size: 14px; }
          .warning { background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; border-radius: 5px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🎯 RAIO-X ESTRATÉGICO EMPRESARIAL APEX</h1>
            <p>RAIO-X ESTRATÉGICO EMPRESARIAL APEX</p>
          </div>
          
          <div class="content">
            <h2>Olá, ${companyData.contactName}!</h2>
            
            <p>É com grande satisfação que damos as boas-vindas à <strong>${companyData.name}</strong> ao <strong>RAIO-X ESTRATÉGICO EMPRESARIAL APEX</strong>.</p>

            <p>Você não está entrando em um simples diagnóstico.<br>
            Você está acessando uma plataforma estratégica exclusiva, criada para empresários que desejam clareza absoluta, decisões assertivas e crescimento sustentável.</p>

            <p>O Raio-X APEX foi desenvolvido para revelar, com precisão cirúrgica, o que realmente sustenta — e o que limita — o desempenho da sua empresa. Ele vai expor gargalos invisíveis, alinhar visão, estrutura e execução, e entregar um mapa claro para levar sua organização ao próximo nível.</p>

            <p>Empresas não param de crescer por falta de esforço.<br>
            Elas param por falta de diagnóstico, direção e prioridade.</p>

            <p>A APEX existe para resolver exatamente isso.</p>

            <p>A partir de agora, você terá acesso a uma leitura estratégica profunda da sua empresa, baseada em método, experiência e visão de longo prazo — o mesmo tipo de abordagem utilizada por organizações que constroem resultados consistentes e duradouros.</p>

            <p>Este é o primeiro passo para tirar sua empresa do modo reativo e conduzi-la ao ápice de performance, clareza e governança.</p>

            <p><strong>Seja bem-vindo à APEX.<br>
            Seja bem-vindo ao nível onde decisões certas constroem futuros sólidos.</strong></p>
            
            <div class="credentials-box">
              <h3>🔐 Suas Credenciais de Acesso</h3>
              
              <div class="credential-item">
                <span class="credential-label">Login (Email):</span>
                <div class="credential-value">${companyData.email}</div>
              </div>
              
              <div class="credential-item">
                <span class="credential-label">Senha Temporária:</span>
                <div class="credential-value">${tempPassword}</div>
              </div>
            </div>
            
            <div class="warning">
              <strong>⚠️ Importante:</strong> Por segurança, altere sua senha no primeiro acesso através do menu "Meu Perfil".
            </div>
            
            <h3>📊 O que você pode fazer:</h3>
            <ul>
              <li><strong>Raio X Empresarial:</strong> Avalie a maturidade estratégica com 62 perguntas</li>
              <li><strong>Questionário de Gestão:</strong> Analise 11 categorias de gestão por cores</li>
              <li><strong>Relatórios Detalhados:</strong> Visualize e exporte análises completas</li>
              <li><strong>Histórico:</strong> Acompanhe a evolução da sua empresa ao longo do tempo</li>
            </ul>
            
            <div style="text-align: center;">
              <a href="https://diagnisticomaturidadeestrategica.vercel.app" class="button">
                🚀 Acessar o Sistema
              </a>
            </div>
            
            <div class="footer">
              <p>Se você tiver alguma dúvida, entre em contato conosco.</p>
              <p>© 2026 RAIO-X ESTRATÉGICO EMPRESARIAL APEX. Todos os direitos reservados.</p>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;
    
    const plainBody = `
Olá, ${companyData.contactName}!

Bem-vindo ao RAIO-X ESTRATÉGICO EMPRESARIAL APEX!

Sua empresa ${companyData.name} foi cadastrada com sucesso.

CREDENCIAIS DE ACESSO:
- ID da Empresa: ${companyData.id}
- Senha Temporária: ${tempPassword}

⚠️ IMPORTANTE: Altere sua senha no primeiro acesso.

Acesse: https://diagnisticomaturidadeestrategica.vercel.app

Atenciosamente,
Equipe de RAIO-X ESTRATÉGICO EMPRESARIAL APEX
    `;
    
    console.log('📤 sendWelcomeEmail: Tentando enviar email HTML para', recipient);
    
    // Tenta enviar com HTML, se falhar envia texto simples
    try {
      MailApp.sendEmail({
        to: recipient,
        subject: subject,
        htmlBody: htmlBody,
        body: plainBody
      });
      console.log('✅ ========== sendWelcomeEmail: EMAIL HTML ENVIADO COM SUCESSO ==========');
      return true;
    } catch (e) {
      // Se falhar com HTML, tenta só texto
      console.error('⚠️ sendWelcomeEmail: Falha ao enviar HTML:', e);
      console.log('📤 sendWelcomeEmail: Tentando enviar apenas texto simples...');
      try {
        MailApp.sendEmail(recipient, subject, plainBody);
        console.log('✅ ========== sendWelcomeEmail: EMAIL TEXTO ENVIADO COM SUCESSO ==========');
        return true;
      } catch (fallbackError) {
        console.error('❌ sendWelcomeEmail: FALHA TOTAL ao enviar email (HTML e texto):', fallbackError);
        console.error('   Stack:', fallbackError.stack);
        return false;
      }
    }
  } catch (error) {
    console.error('❌ sendWelcomeEmail: ERRO GERAL:', error);
    console.error('   Stack:', error.stack);
    return false;
  }
}

function sendAdminWelcomeEmail(adminData, tempPassword) {
  try {
    console.log('📧 sendAdminWelcomeEmail: Iniciando envio de email');
    console.log('   - Destinatário:', adminData.email);
    console.log('   - Nome:', adminData.name);
    console.log('   - Nível:', adminData.level);
    
    const recipient = adminData.email;
    const levelLabel = adminData.level === 'superadmin' ? 'Superadministrador' : 'Administrador';
    const subject = '🔐 Bem-vindo ao Painel Administrativo - RAIO-X ESTRATÉGICO EMPRESARIAL APEX';
    
    const htmlBody = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #001F3F 0%, #081729 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px; }
          .credentials-box { background: white; border-left: 4px solid #001F3F; padding: 20px; margin: 20px 0; border-radius: 5px; font-family: monospace; }
          .credentials-label { font-weight: bold; color: #333; margin-top: 10px; }
          .credentials-value { background: #f0f0f0; padding: 10px; border-radius: 5px; margin-top: 5px; word-break: break-all; }
          .button { background: #001F3F; color: white; padding: 12px 30px; border-radius: 5px; text-decoration: none; display: inline-block; margin: 20px 0; }
          .button:hover { background: #081729; }
          .footer { text-align: center; font-size: 12px; color: #666; margin-top: 30px; border-top: 1px solid #ddd; padding-top: 20px; }
          .warning { background: #fff3cd; border: 1px solid #ffc107; padding: 15px; border-radius: 5px; margin: 20px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🔐 Painel Administrativo</h1>
            <p>RAIO-X ESTRATÉGICO EMPRESARIAL APEX</p>
          </div>
          
          <div class="content">
            <h2>Olá, ${adminData.name}!</h2>
            
            <p>Bem-vindo ao RAIO-X ESTRATÉGICO EMPRESARIAL APEX!</p>
            
            <p>Você foi cadastrado como <strong>${levelLabel}</strong> e agora tem acesso completo ao painel administrativo.</p>
            
            <div class="warning">
              <strong>⚠️ IMPORTANTE:</strong> Guarde essas credenciais em local seguro. A senha não será enviada novamente.
            </div>
            
            <div class="credentials-box">
              <div class="credentials-label">Email:</div>
              <div class="credentials-value">${adminData.email}</div>
              
              <div class="credentials-label">Senha Temporária:</div>
              <div class="credentials-value">${tempPassword}</div>
              
              <div class="credentials-label">Nível de Acesso:</div>
              <div class="credentials-value">${levelLabel}</div>
            </div>
            
            <p><strong>O que fazer agora:</strong></p>
            <ol>
              <li>Acesse o painel administrativo usando suas credenciais</li>
              <li>Altere sua senha para uma senha pessoal e segura</li>
              <li>Configure as preferências do seu perfil</li>
              <li>Comece a gerenciar empresas e diagnósticos</li>
            </ol>
            
            <div style="text-align: center;">
              <a href="https://diagnisticomaturidadeestrategica.vercel.app" class="button">
                🔓 Acessar Painel Administrativo
              </a>
            </div>
            
            <div class="footer">
              <p>Se você tiver alguma dúvida, entre em contato conosco.</p>
              <p>© 2026 RAIO-X ESTRATÉGICO EMPRESARIAL APEX. Todos os direitos reservados.</p>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;
    
    const plainBody = `
Olá, ${adminData.name}!

Bem-vindo ao RAIO-X ESTRATÉGICO EMPRESARIAL APEX!

Você foi cadastrado como ${levelLabel} e agora tem acesso ao painel administrativo.

CREDENCIAIS DE ACESSO:
- Email: ${adminData.email}
- Senha Temporária: ${tempPassword}
- Nível: ${levelLabel}

⚠️ IMPORTANTE: Altere sua senha no primeiro acesso.

Acesse: https://diagnosticomaturidadeestrategica.vercel.app

Atenciosamente,
Equipe de RAIO-X ESTRATÉGICO EMPRESARIAL APEX
    `;
    
    // Tenta enviar com HTML, se falhar envia texto simples
    try {
      console.log('📤 sendAdminWelcomeEmail: Tentando enviar com HTML...');
      MailApp.sendEmail({
        to: recipient,
        subject: subject,
        htmlBody: htmlBody,
        body: plainBody
      });
      console.log('✅ sendAdminWelcomeEmail: Email HTML enviado com sucesso para', recipient);
      return true;
    } catch (e) {
      console.error('⚠️ sendAdminWelcomeEmail: Falha ao enviar HTML, tentando texto simples...', e);
      try {
        MailApp.sendEmail(recipient, subject, plainBody);
        console.log('✅ sendAdminWelcomeEmail: Email de texto simples enviado com sucesso para', recipient);
        return true;
      } catch (fallbackError) {
        console.error('❌ sendAdminWelcomeEmail: Falha ao enviar ambas as versões:', fallbackError);
        return false;
      }
    }
  } catch (error) {
    console.error('❌ sendAdminWelcomeEmail: Erro geral:', error);
    return false;
  }
}

function updateCompany(token, data) {
  try {
    const auth = requireAdmin(token, 'admin');
    if (!auth.authorized) return { success: false, message: auth.message };
    if (!data.companyId) return { success: false, message: 'companyId é obrigatório' };
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('EMPRESAS');
    if (!sheet) return { success: false, message: 'Aba EMPRESAS não encontrada' };
    const dataRange = sheet.getDataRange().getValues();
    let updated = false;
    const COL = COLUMN_MAPPING.EMPRESAS;
    for (let i = 1; i < dataRange.length; i++) {
      if (dataRange[i][COL.ID] === data.companyId) {
        const rowIndex = i + 1;
        if (data.name !== undefined) sheet.getRange(rowIndex, COL.NOME + 1).setValue(data.name);
        if (data.documentType !== undefined) sheet.getRange(rowIndex, COL.DOC_TIPO + 1).setValue(data.documentType);
        if (data.documentNumber !== undefined) sheet.getRange(rowIndex, COL.DOC_NUMERO + 1).setValue(data.documentNumber);
        if (data.email !== undefined) sheet.getRange(rowIndex, COL.EMAIL + 1).setValue(data.email);
        if (data.sector !== undefined) sheet.getRange(rowIndex, COL.SETOR + 1).setValue(data.sector);
        if (data.employees !== undefined) sheet.getRange(rowIndex, COL.FUNCIONARIOS + 1).setValue(data.employees);
        if (data.contactName !== undefined) sheet.getRange(rowIndex, COL.CONTATO_NOME + 1).setValue(data.contactName);
        if (data.contactRole !== undefined) sheet.getRange(rowIndex, COL.CONTATO_CARGO + 1).setValue(data.contactRole);
        if (data.status !== undefined) sheet.getRange(rowIndex, COL.STATUS + 1).setValue(data.status);
        updated = true;
        break;
      }
    }
    if (!updated) return { success: false, message: 'Empresa não encontrada' };
    logActivity('company_updated', auth.admin?.id || 'admin', `Empresa atualizada: ${data.companyId}`);
    return { success: true, message: 'Empresa atualizada com sucesso' };
  } catch (error) {
    return { success: false, message: 'Erro ao atualizar empresa', error: error && error.toString ? error.toString() : String(error) };
  }
}

function deleteCompany(token, companyId) {
  try {
    const auth = requireAdmin(token, 'admin');
    if (!auth.authorized) return { success: false, message: auth.message };
    if (!companyId) return { success: false, message: 'companyId é obrigatório' };
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('EMPRESAS');
    if (!sheet) return { success: false, message: 'Aba EMPRESAS não encontrada' };
    const dataRange = sheet.getDataRange().getValues();
    const COL = COLUMN_MAPPING.EMPRESAS;
    let deleted = false;
    for (let i = 1; i < dataRange.length; i++) {
      if (dataRange[i][COL.ID] === companyId) {
        sheet.deleteRow(i + 1);
        deleted = true;
        break;
      }
    }
    if (!deleted) return { success: false, message: 'Empresa não encontrada' };
    logActivity('company_deleted', auth.admin?.id || 'admin', `Empresa removida: ${companyId}`);
    return { success: true, message: 'Empresa excluída com sucesso' };
  } catch (error) {
    return { success: false, message: 'Erro ao excluir empresa', error: error && error.toString ? error.toString() : String(error) };
  }
}

function getAllDiagnostics(token) {
  console.log('📊 OBTENDO TODOS OS DIAGNÓSTICOS');
  
  try {
    const auth = requireAdmin(token, 'admin');
    if (!auth.authorized) {
      console.log('❌ Token não autorizado');
      return { success: false, message: auth.message };
    }

    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const diagnostics = [];
    
    // Buscar diagnósticos estratégicos
    console.log('🔍 Buscando diagnósticos estratégicos...');
    const strategicSheet = ss.getSheetByName(SHEETS.STRATEGIC_DIAGNOSTICS);
    if (strategicSheet) {
      const strategicData = strategicSheet.getDataRange().getValues();
      const COL_STRAT = COLUMN_MAPPING.DIAGNOSTICOSESTRATEGICOS;
      
      for (let i = 1; i < strategicData.length; i++) {
        const row = strategicData[i];
        
        // Ignorar linhas vazias
        if (!row[COL_STRAT.ID] && !row[COL_STRAT.COMPANY_ID]) continue;
        
        // Parse de respostas JSON
        let responses = {};
        try {
          if (row[COL_STRAT.RESPONSES] && row[COL_STRAT.RESPONSES].trim() !== '') {
            responses = JSON.parse(row[COL_STRAT.RESPONSES]);
          }
        } catch (e) {
          console.warn(`⚠️ Erro ao parsear respostas da linha ${i}:`, e.message);
        }
        
        diagnostics.push({
          id: row[COL_STRAT.ID],
          companyId: row[COL_STRAT.COMPANY_ID],
          companyName: getCompanyNameById(row[COL_STRAT.COMPANY_ID]),
          type: 'estrategico',
          completedAt: row[COL_STRAT.DATA] || row[COL_STRAT.CREATED_AT],
          score: row[COL_STRAT.SCORE] || 0,
          level: row[COL_STRAT.LEVEL] || '',
          status: row[COL_STRAT.STATUS] || 'completo',
          answers: responses,
          createdAt: row[COL_STRAT.CREATED_AT]
        });
      }
      console.log(`✅ ${strategicData.length - 1} linhas processadas (estratégico)`);
    } else {
      console.warn(`⚠️ Aba "${SHEETS.STRATEGIC_DIAGNOSTICS}" não encontrada`);
    }
    
    // Buscar diagnósticos de gestão
    console.log('🔍 Buscando diagnósticos de gestão...');
    const managementSheet = ss.getSheetByName(SHEETS.MANAGEMENT_DIAGNOSTICS);
    if (managementSheet) {
      const managementData = managementSheet.getDataRange().getValues();
      const COL_MGMT = COLUMN_MAPPING.DIAGNOSTICOSGESTAO;
      
      for (let i = 1; i < managementData.length; i++) {
        const row = managementData[i];
        
        // Ignorar linhas vazias
        if (!row[COL_MGMT.ID] && !row[COL_MGMT.COMPANY_ID]) continue;
        
        // Parse de respostas JSON
        let responses = {};
        try {
          if (row[COL_MGMT.RESPONSES] && row[COL_MGMT.RESPONSES].trim() !== '') {
            responses = JSON.parse(row[COL_MGMT.RESPONSES]);
          }
        } catch (e) {
          console.warn(`⚠️ Erro ao parsear respostas da linha ${i}:`, e.message);
        }
        
        diagnostics.push({
          id: row[COL_MGMT.ID],
          companyId: row[COL_MGMT.COMPANY_ID],
          companyName: getCompanyNameById(row[COL_MGMT.COMPANY_ID]),
          type: 'gestao',
          completedAt: row[COL_MGMT.DATA] || row[COL_MGMT.CREATED_AT],
          score: row[COL_MGMT.SCORE] || 0,
          level: row[COL_MGMT.LEVEL] || '',
          status: row[COL_MGMT.STATUS] || 'completo',
          answers: responses,
          createdAt: row[COL_MGMT.CREATED_AT]
        });
      }
      console.log(`✅ ${managementData.length - 1} linhas processadas (gestão)`);
    } else {
      console.warn(`⚠️ Aba "${SHEETS.MANAGEMENT_DIAGNOSTICS}" não encontrada`);
    }
    
    console.log(`✅ Total de ${diagnostics.length} diagnósticos carregados`);
    
    // Garantir que diagnostics é sempre um array
    if (!Array.isArray(diagnostics)) {
      console.warn('⚠️ diagnostics não é um array, forçando array vazio');
      return { success: true, diagnostics: [], count: 0 };
    }
    // Log detalhado para debug frontend
    console.log('🔎 Diagnósticos retornados:', JSON.stringify(diagnostics, null, 2));
    return { 
      success: true, 
      diagnostics: diagnostics, 
      count: diagnostics.length 
    };
  } catch (error) {
    console.error('❌ ERRO AO LISTAR DIAGNÓSTICOS:', error);
    return { 
      success: false, 
      message: 'Erro ao listar diagnósticos', 
      error: error.toString() 
    };
  }
}

// Função auxiliar para obter nome da empresa por ID
function getCompanyNameById(companyId) {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('EMPRESAS');
    if (!sheet) return 'N/A';
    
    const data = sheet.getDataRange().getValues();
    const COL = COLUMN_MAPPING.EMPRESAS;
    
    for (let i = 1; i < data.length; i++) {
      if (data[i][COL.ID] === companyId) {
        return data[i][COL.NOME] || 'N/A';
      }
    }
    
    return 'N/A';
  } catch (error) {
    console.error('Erro ao buscar nome da empresa:', error);
    return 'N/A';
  }
}

function exportStrategicReport(token, id, format) {
  try {
    const user = validateToken(token);
    if (!user) {
      return { success: false, message: 'Token inválido ou expirado' };
    }

    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('DiagnosticosEstrategicos');
    if (!sheet) {
      return { success: false, message: 'Aba de diagnósticos não encontrada' };
    }

    // Busca o diagnóstico
    const data = sheet.getDataRange().getValues();
    let diagnostic = null;
    
    for (let i = 1; i < data.length; i++) {
      if (data[i][0] === id) {
        diagnostic = {
          id: data[i][0],
          companyId: data[i][1],
          date: data[i][2],
          score: data[i][3],
          responses: data[i][4],
          level: determineLevel(data[i][3]),
          percentage: Math.round((data[i][3] / 62) * 100)
        };
        break;
      }
    }

    if (!diagnostic) {
      return { success: false, message: 'Diagnóstico não encontrado' };
    }

    // Busca informações da empresa
    const empresasSheet = ss.getSheetByName('EMPRESAS');
    let companyName = 'Empresa';
    if (empresasSheet) {
      const empresasData = empresasSheet.getDataRange().getValues();
      for (let i = 1; i < empresasData.length; i++) {
        if (empresasData[i][0] === diagnostic.companyId) {
          companyName = empresasData[i][1];
          break;
        }
      }
    }

    // Gera o relatório em formato HTML
    const reportHTML = generateStrategicReportHTML(diagnostic, companyName);

    if (format === 'html') {
      return {
        success: true,
        format: 'html',
        content: reportHTML,
        fileName: `Relatorio_Estrategico_${id}_${new Date().toISOString().split('T')[0]}.html`
      };
    }

    // Para PDF, seria necessário usar Google Docs API ou serviço externo
    // Por enquanto retorna HTML que pode ser convertido
    return {
      success: true,
      format: 'html',
      content: reportHTML,
      fileName: `Relatorio_Estrategico_${id}_${new Date().toISOString().split('T')[0]}.html`,
      message: 'Relatório gerado em HTML. Para PDF, use a opção de impressão do navegador.'
    };

  } catch (error) {
    console.error('Erro ao exportar relatório:', error);
    return { success: false, message: 'Erro ao exportar relatório', error: error.toString() };
  }
}

function exportManagementReport(token, id, format) {
  try {
    const user = validateToken(token);
    if (!user) {
      return { success: false, message: 'Token inválido ou expirado' };
    }

    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('DiagnosticosGestao');
    if (!sheet) {
      return { success: false, message: 'Aba de diagnósticos de gestão não encontrada' };
    }

    // Busca o diagnóstico
    const data = sheet.getDataRange().getValues();
    let diagnostic = null;
    
    for (let i = 1; i < data.length; i++) {
      if (data[i][0] === id) {
        diagnostic = {
          id: data[i][0],
          companyId: data[i][1],
          date: data[i][2],
          score: data[i][3],
          responses: data[i][4]
        };
        break;
      }
    }

    if (!diagnostic) {
      return { success: false, message: 'Diagnóstico não encontrado' };
    }

    // Busca informações da empresa
    const empresasSheet = ss.getSheetByName('EMPRESAS');
    let companyName = 'Empresa';
    if (empresasSheet) {
      const empresasData = empresasSheet.getDataRange().getValues();
      const COL_EMP = COLUMN_MAPPING.EMPRESAS;
      for (let i = 1; i < empresasData.length; i++) {
        if (empresasData[i][COL_EMP.ID] === diagnostic.companyId) {
          companyName = empresasData[i][COL_EMP.NOME];
          break;
        }
      }
    }

    // Gera o relatório em formato HTML
    const reportHTML = generateManagementReportHTML(diagnostic, companyName);

    return {
      success: true,
      format: 'html',
      content: reportHTML,
      fileName: `Relatorio_Gestao_${id}_${new Date().toISOString().split('T')[0]}.html`,
      message: 'Relatório gerado em HTML. Para PDF, use a opção de impressão do navegador.'
    };

  } catch (error) {
    console.error('Erro ao exportar relatório:', error);
    return { success: false, message: 'Erro ao exportar relatório', error: error.toString() };
  }
}

function generateStrategicReportHTML(diagnostic, companyName) {
  const date = new Date(diagnostic.date).toLocaleDateString('pt-BR');
  
  return `
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
      <meta charset="UTF-8">
      <title>Relatório Raio X Empresarial - ${companyName}</title>
      <style>
        body { font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px; }
        .header { text-align: center; border-bottom: 3px solid #667eea; padding-bottom: 20px; margin-bottom: 30px; }
        .header h1 { color: #667eea; margin-bottom: 10px; }
        .info-box { background: #f8f9fa; padding: 20px; border-radius: 10px; margin-bottom: 30px; }
        .score-big { font-size: 48px; font-weight: bold; color: #667eea; text-align: center; margin: 20px 0; }
        .level { text-align: center; font-size: 24px; padding: 10px; border-radius: 5px; margin: 20px 0; }
        .level-excellent { background: #28a745; color: white; }
        .level-good { background: #ffc107; color: black; }
        .level-attention { background: #dc3545; color: white; }
        .recommendations { margin-top: 30px; }
        .recommendations li { margin-bottom: 10px; padding: 10px; background: #e9ecef; border-radius: 5px; }
        .footer { text-align: center; margin-top: 50px; padding-top: 20px; border-top: 1px solid #ddd; color: #6c757d; }
        @media print { body { margin: 0; } }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>📊 Relatório Raio X Empresarial</h1>
        <p><strong>${companyName}</strong></p>
        <p>Data: ${date}</p>
      </div>

      <div class="info-box">
        <h2>Resultado Geral</h2>
        <div class="score-big">${diagnostic.score}/62 pontos</div>
        <div class="score-big">${diagnostic.percentage}%</div>
        <div class="level level-${diagnostic.level.toLowerCase().replace(' ', '-')}">
          Nível: ${diagnostic.level}
        </div>
      </div>

      <div class="recommendations">
        <h2>💡 Recomendações</h2>
        <ul>
          ${generateRecommendationsList(diagnostic.score)}
        </ul>
      </div>

      <div class="footer">
        <p>Relatório gerado em ${new Date().toLocaleString('pt-BR')}</p>
        <p>© 2026 RAIO-X ESTRATÉGICO EMPRESARIAL APEX</p>
      </div>
    </body>
    </html>
  `;
}

function generateManagementReportHTML(diagnostic, companyName) {
  const date = new Date(diagnostic.date).toLocaleDateString('pt-BR');
  
  return `
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
      <meta charset="UTF-8">
      <title>Relatório Raio X de Gestão - ${companyName}</title>
      <style>
        body { font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px; }
        .header { text-align: center; border-bottom: 3px solid #28a745; padding-bottom: 20px; margin-bottom: 30px; }
        .header h1 { color: #28a745; margin-bottom: 10px; }
        .info-box { background: #f8f9fa; padding: 20px; border-radius: 10px; margin-bottom: 30px; }
        .score-big { font-size: 48px; font-weight: bold; color: #28a745; text-align: center; margin: 20px 0; }
        .footer { text-align: center; margin-top: 50px; padding-top: 20px; border-top: 1px solid #ddd; color: #6c757d; }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>📈 Relatório Raio X de Gestão</h1>
        <p><strong>${companyName}</strong></p>
        <p>Data: ${date}</p>
      </div>

      <div class="info-box">
        <h2>Resultado Geral</h2>
        <div class="score-big">${diagnostic.score} pontos</div>
      </div>

      <div class="footer">
        <p>Relatório gerado em ${new Date().toLocaleString('pt-BR')}</p>
        <p>© 2026 RAIO-X ESTRATÉGICO EMPRESARIAL APEX</p>
      </div>
    </body>
    </html>
  `;
}

function generateRecommendationsList(score) {
  const recommendations = generateStrategicRecommendations(score, []);
  return recommendations.map(rec => `<li>${rec}</li>`).join('');
}

function generateStrategicRecommendations(score, areas) {
  // Implementação básica
  const recommendations = [];
  
  if (score < 21) {
    recommendations.push(
      'Implemente um sistema básico de gestão estratégica',
      'Defina metas claras e mensuráveis para os próximos 90 dias',
      'Estabeleça processos de acompanhamento semanal',
      'Capacite a liderança em gestão básica',
      'Crie um plano de ação prioritário'
    );
  } else if (score < 41) {
    recommendations.push(
      'Otimize os processos existentes',
      'Implemente indicadores de desempenho (KPIs) chave',
      'Melhore a comunicação interna e alinhamento',
      'Desenvolva um plano de desenvolvimento de pessoas',
      'Fortaleça a cultura organizacional com valores claros'
    );
  } else {
    recommendations.push(
      'Implemente inovação contínua nos processos',
      'Desenvolva líderes de alta performance',
      'Otimize a experiência do cliente em todos os pontos',
      'Expanda para novos mercados ou segmentos',
      'Implemente práticas de sustentabilidade nos processos'
    );
  }
  
  return recommendations;
}


// ============================================
// HANDLERS PARA RAIO X EMPRESARIAL
// ============================================

function handleGetStrategicQuestions() {
  console.log('📋 HANDLER: Obtendo perguntas estratégicas');
  return getStrategicQuestions();
}

function handleSaveStrategic(token, data) {
  console.log('💾 HANDLER: Salvando Raio X Empresarial');
  
  if (!data.responses) {
    return {
      success: false,
      message: 'Respostas são obrigatórias'
    };
  }
  
  return saveStrategicDiagnostic(token, data.responses, data.companyId);
}

function handleGetStrategicHistory(token) {
  console.log('📊 HANDLER: Obtendo histórico de diagnósticos estratégicos');
  
  try {
    const user = validateToken(token);
    if (!user) {
      return {
        success: false,
        message: 'Token inválido ou expirado'
      };
    }
    
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('DiagnosticosEstrategicos');
    
    if (!sheet) {
      return {
        success: false,
        message: 'Aba de diagnósticos não encontrada'
      };
    }
    
    const data = sheet.getDataRange().getValues();
    const history = [];
    const companyId = user.EMPRESA_ID || '';
    
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      
      // Filtrar por empresa do usuário
      if (row[1] === companyId || !companyId) {
        history.push({
          id: row[0],
          companyId: row[1],
          date: row[2],
          score: row[3],
          percentage: Math.round((row[3] / 62) * 100),
          status: row[5] || 'completed',
          level: determineLevel(row[3])
        });
      }
    }
    
    // Ordenar por data (mais recente primeiro)
    history.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    return {
      success: true,
      count: history.length,
      history: history
    };
    
  } catch (error) {
    console.error('❌ ERRO AO OBTER HISTÓRICO:', error);
    return {
      success: false,
      message: 'Erro ao carregar histórico',
      error: error.toString()
    };
  }
}

// ============================================
// HANDLERS PARA DIAGNÓSTICO IGREJA
// ============================================

function handleSaveIgreja(token, data) {
  console.log('💾 HANDLER: Salvando diagnóstico IGREJA');
  if (!data.responses) {
    return { success: false, message: 'Respostas são obrigatórias' };
  }
  return saveIgrejaDiagnostic(token, data.responses, data.companyId);
}

function handleSubmitIgreja(token, data) {
  console.log('📝 HANDLER: Finalizando diagnóstico IGREJA completo');
  try {
    if (!data.responses) {
      return { success: false, message: 'Respostas são obrigatórias' };
    }
    const diagnosticId = saveIgrejaDiagnostic(
      token,
      data.responses,
      data.companyId,
      data.score,
      data.interpretation
    );
    if (!diagnosticId || !diagnosticId.success) {
      return { success: false, message: 'Erro ao salvar diagnóstico', error: diagnosticId ? diagnosticId.message : 'Erro desconhecido' };
    }
    console.log(`✅ Diagnóstico IGREJA finalizado: ${diagnosticId.diagnosticId}`);
    return {
      success: true,
      message: 'Diagnóstico Igreja salvo com sucesso',
      diagnosticId: diagnosticId.diagnosticId,
      score: data.score,
      interpretation: data.interpretation
    };
  } catch (error) {
    console.error('❌ ERRO AO FINALIZAR DIAGNÓSTICO IGREJA:', error);
    return { success: false, message: 'Erro ao finalizar diagnóstico', error: error.toString() };
  }
}

function handleGetIgrejaHistory(token) {
  console.log('📊 HANDLER: Obtendo histórico de diagnósticos IGREJA');
  try {
    const user = validateToken(token);
    if (!user) {
      return { success: false, message: 'Token inválido ou expirado' };
    }
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName(SHEETS.IGREJA_DIAGNOSTICS);
    if (!sheet) {
      return { success: false, message: 'Aba de diagnósticos IGREJA não encontrada' };
    }
    const data = sheet.getDataRange().getValues();
    const history = [];
    const companyId = user.EMPRESA_ID || '';
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      if (row[1] === companyId || !companyId) {
        const score = Number(row[3]) || 0;
        history.push({
          id: row[0],
          companyId: row[1],
          date: row[2],
          score: score,
          percentage: Math.round((score / 62) * 100),
          status: row[7] || 'completed',
          level: row[4] || ''
        });
      }
    }
    history.sort((a, b) => new Date(b.date) - new Date(a.date));
    return { success: true, count: history.length, history };
  } catch (error) {
    console.error('❌ ERRO AO OBTER HISTÓRICO IGREJA:', error);
    return { success: false, message: 'Erro ao carregar histórico', error: error.toString() };
  }
}

// ============================================
// HANDLERS PARA RAIO X DE GESTÃO
// ============================================

function handleGetManagementQuestions() {
  console.log('🎨 HANDLER: Obtendo perguntas de gestão');
  return getManagementQuestions();
}

function handleSaveManagement(token, data) {
  console.log('💾 HANDLER: Salvando Raio X de Gestão');
  
  if (!data.responses) {
    return {
      success: false,
      message: 'Respostas são obrigatórias'
    };
  }
  
  return saveManagementDiagnostic(token, data.responses, data.companyId);
}

function handleGetManagementHistory(token) {
  console.log('📊 HANDLER: Obtendo histórico de diagnósticos de gestão');
  
  try {
    const user = validateToken(token);
    if (!user) {
      return {
        success: false,
        message: 'Token inválido ou expirado'
      };
    }
    
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('DiagnosticosGestao');
    
    if (!sheet) {
      return {
        success: false,
        message: 'Aba de diagnósticos de gestão não encontrada'
      };
    }
    
    const data = sheet.getDataRange().getValues();
    const history = [];
    const companyId = user.EMPRESA_ID || '';
    
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      
      // Filtrar por empresa do usuário
      if (row[1] === companyId || !companyId) {
        history.push({
          id: row[0],
          companyId: row[1],
          date: row[2],
          score: Number(row[11]) || 0,               // percentage stored at col 12
          percentage: Number(row[11]) || 0,
          level: row[5] || '',                       // level at col 6
          color: row[6] || 'yellow',                 // color at col 7
          status: row[10] || 'completed'             // status at col 11
        });
      }
    }
    
    // Ordenar por data (mais recente primeiro)
    history.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    return {
      success: true,
      count: history.length,
      history: history
    };
    
  } catch (error) {
    console.error('❌ ERRO AO OBTER HISTÓRICO DE GESTÃO:', error);
    return {
      success: false,
      message: 'Erro ao carregar histórico',
      error: error.toString()
    };
  }
}

function handleSubmitManagement(token, data) {
  console.log('📝 HANDLER: Finalizando Raio X de Gestão completo');
  
  try {
    if (!data.responses) {
      return {
        success: false,
        message: 'Respostas são obrigatórias'
      };
    }
    
    // Salvar diagnóstico completo (saveManagementDiagnostic já faz fallback de token com companyId)
    const diagnosticId = saveManagementDiagnostic(token, data.responses, data.companyId);
    
    if (!diagnosticId || !diagnosticId.success) {
      return {
        success: false,
        message: 'Erro ao salvar diagnóstico',
        error: diagnosticId ? diagnosticId.message : 'Erro desconhecido'
      };
    }
    
    console.log(`✅ Raio X de Gestão finalizado: ${diagnosticId.diagnosticId}`);
    
    return {
      success: true,
      message: 'Raio X de Gestão salvo com sucesso',
      diagnosticId: diagnosticId.diagnosticId,
      score: data.score,
      interpretation: data.interpretation
    };
    
  } catch (error) {
    console.error('❌ ERRO AO FINALIZAR RAIO X DE GESTÃO:', error);
    return {
      success: false,
      message: 'Erro ao finalizar diagnóstico',
      error: error.toString()
    };
  }
}

function handleSubmitStrategic(token, data) {
  console.log('📝 HANDLER: Finalizando Raio X Empresarial completo');
  console.log('📊 Dados recebidos:', { 
    hasResponses: !!data.responses, 
    score: data.score,
    hasInterpretation: !!data.interpretation,
    companyId: data.companyId 
  });
  
  try {
    if (!data.responses) {
      return {
        success: false,
        message: 'Respostas são obrigatórias'
      };
    }
    
    // Salvar diagnóstico completo passando score e interpretation do cliente
    const diagnosticId = saveStrategicDiagnostic(
      token, 
      data.responses, 
      data.companyId,
      data.score,           // Passar score do cliente
      data.interpretation   // Passar interpretação do cliente
    );
    
    if (!diagnosticId || !diagnosticId.success) {
      return {
        success: false,
        message: 'Erro ao salvar diagnóstico',
        error: diagnosticId ? diagnosticId.message : 'Erro desconhecido'
      };
    }
    
    console.log(`✅ Raio X Empresarial finalizado: ${diagnosticId.diagnosticId}`);
    
    return {
      success: true,
      message: 'Raio X Empresarial salvo com sucesso',
      diagnosticId: diagnosticId.diagnosticId,
      score: data.score,
      interpretation: data.interpretation
    };
    
  } catch (error) {
    console.error('❌ ERRO AO FINALIZAR RAIO X EMPRESARIAL:', error);
    return {
      success: false,
      message: 'Erro ao finalizar diagnóstico',
      error: error.toString()
    };
  }
}

// ============================================
// HANDLERS PARA PERFIL DE USUÁRIO
// ============================================

function handleGetProfile(token) {
  console.log('👤 HANDLER: Obtendo perfil do usuário/empresa');
  
  try {
    const user = validateToken(token);
    if (!user) {
      console.log('❌ Token inválido ou expirado');
      return {
        success: false,
        message: 'Token inválido ou expirado'
      };
    }
    
    console.log('✅ Usuário validado:', { ID: user.ID, EMAIL: user.EMAIL, ROLE: user.ROLE });
    
    // Se for empresa, retorna dados da empresa
    const systemName = getSystemName();
    if (user.IS_COMPANY) {
      console.log('🏢 Retornando dados da empresa');
      return {
        success: true,
        user: {
          id: user.ID,
          email: user.EMAIL,
          name: user.NOME || '',
          role: 'company',
          companyId: user.ID,
          companyName: user.NOME || '',
          status: user.STATUS || 'active',
          isCompany: true,
          systemName: systemName
        },
        systemName: systemName
      };
    }
    
    // Se for usuário regular
    console.log('👤 Retornando dados do usuário');
    return {
      success: true,
      user: {
        id: user.ID,
        email: user.EMAIL,
        name: user.NOME || '',
        role: user.ROLE || 'user',
        companyId: user.EMPRESA_ID || '',
        lastLogin: user.ULTIMO_LOGIN || '',
        createdAt: user.DATA_CRIACAO || '',
        status: user.STATUS || 'active',
        systemName: systemName
      },
      systemName: systemName
    };
    
  } catch (error) {
    console.error('❌ ERRO AO OBTER PERFIL:', error);
    return {
      success: false,
      message: 'Erro ao carregar perfil: ' + error.toString(),
      error: error.toString()
    };
  }
}

function handleUpdateProfile(token, data) {
  console.log('✏️ HANDLER: Atualizando perfil do usuário');
  
  try {
    const user = validateToken(token);
    if (!user) {
      return {
        success: false,
        message: 'Token inválido ou expirado'
      };
    }
    
    // Validar dados
    if (!data.name && !data.email) {
      return {
        success: false,
        message: 'Pelo menos nome ou email é obrigatório'
      };
    }
    
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('Usuarios');
    
    if (!sheet) {
      return {
        success: false,
        message: 'Aba de usuários não encontrada'
      };
    }
    
    const dataRange = sheet.getDataRange().getValues();
    let updated = false;
    
    for (let i = 1; i < dataRange.length; i++) {
      if (dataRange[i][0] === user.ID) {
        if (data.name) sheet.getRange(i + 1, 4).setValue(data.name);
        if (data.email && !findUserByEmail(data.email)) {
          sheet.getRange(i + 1, 2).setValue(data.email);
        }
        updated = true;
        
        logActivity('update-profile', user.ID, `Perfil atualizado: ${data.name || 'name'}, ${data.email || 'email'}`);
        break;
      }
    }
    
    if (!updated) {
      return {
        success: false,
        message: 'Usuário não encontrado'
      };
    }
    
    return {
      success: true,
      message: 'Perfil atualizado com sucesso'
    };
    
  } catch (error) {
    console.error('❌ ERRO AO ATUALIZAR PERFIL:', error);
    return {
      success: false,
      message: 'Erro ao atualizar perfil',
      error: error.toString()
    };
  }
}

function handleChangePassword(token, data) {
  console.log('🔐 HANDLER: Alterando senha do usuário/empresa');
  
  try {
    const user = validateToken(token);
    if (!user) {
      return {
        success: false,
        message: 'Token inválido ou expirado'
      };
    }
    
    // Validar dados
    if (!data.currentPassword || !data.newPassword) {
      return {
        success: false,
        message: 'Senha atual e nova são obrigatórias'
      };
    }
    
    // Validar nova senha
    if (data.newPassword.length < 6) {
      return {
        success: false,
        message: 'Nova senha deve ter pelo menos 6 caracteres'
      };
    }
    
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    
    // Verificar se é empresa ou usuário
    if (user.ROLE === 'company') {
      console.log('🏢 Alterando senha de EMPRESA:', user.ID);
      const sheet = ss.getSheetByName('EMPRESAS');
      
      if (!sheet) {
        return {
          success: false,
          message: 'Aba de empresas não encontrada'
        };
      }
      
      const COL = COLUMN_MAPPING.EMPRESAS;
      const dataRange = sheet.getDataRange().getValues();
      let updated = false;
      
      for (let i = 1; i < dataRange.length; i++) {
        if (dataRange[i][COL.ID] === user.ID) {
          // Validar senha atual
          const senhaAtualHash = dataRange[i][COL.SENHA_HASH];
          if (senhaAtualHash !== hashPassword(data.currentPassword)) {
            return {
              success: false,
              message: 'Senha atual incorreta'
            };
          }
          
          // Atualizar nova senha e remover flag de troca obrigatória
          const newHash = hashPassword(data.newPassword);
          sheet.getRange(i + 1, COL.SENHA_HASH + 1).setValue(newHash);
          sheet.getRange(i + 1, COL.MUST_CHANGE_PASSWORD + 1).setValue(false);
          updated = true;
          
          logActivity('change-password', user.ID, 'Senha alterada (empresa)');
          break;
        }
      }
      
      if (!updated) {
        return {
          success: false,
          message: 'Empresa não encontrada'
        };
      }
      
      return {
        success: true,
        message: 'Senha alterada com sucesso'
      };
      
    } else {
      console.log('👤 Alterando senha de USUÁRIO:', user.ID);
      const sheet = ss.getSheetByName('Usuarios');
      
      if (!sheet) {
        return {
          success: false,
          message: 'Aba de usuários não encontrada'
        };
      }
      
      // Validar senha atual
      if (user.SENHA_HASH !== hashPassword(data.currentPassword)) {
        return {
          success: false,
          message: 'Senha atual incorreta'
        };
      }
      
      const dataRange = sheet.getDataRange().getValues();
      let updated = false;
      
      for (let i = 1; i < dataRange.length; i++) {
        if (dataRange[i][0] === user.ID) {
          const newHash = hashPassword(data.newPassword);
          sheet.getRange(i + 1, 3).setValue(newHash);
          updated = true;
          
          logActivity('change-password', user.ID, 'Senha alterada');
          break;
        }
      }
      
      if (!updated) {
        return {
          success: false,
          message: 'Usuário não encontrado'
        };
      }
      
      return {
        success: true,
        message: 'Senha alterada com sucesso'
      };
    }
    
  } catch (error) {
    console.error('❌ ERRO AO ALTERAR SENHA:', error);
    return {
      success: false,
      message: 'Erro ao alterar senha',
      error: error.toString()
    };
  }
}

// ============================================
// HANDLER PARA DASHBOARD
// ============================================

function handleDashboardStats(token) {
  console.log('📈 HANDLER: Obtendo estatísticas do dashboard');
  
  try {
    const user = validateToken(token);
    if (!user) {
      return {
        success: false,
        message: 'Token inválido ou expirado'
      };
    }
    
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const companyId = user.EMPRESA_ID || '';
    
    // Contar diagnósticos estratégicos
    let strategicCount = 0;
    let strategicAvgScore = 0;
    const strategicSheet = ss.getSheetByName('DiagnosticosEstrategicos');
    if (strategicSheet) {
      const data = strategicSheet.getDataRange().getValues();
      const companyDiagnostics = [];
      for (let i = 1; i < data.length; i++) {
        if (data[i][1] === companyId || !companyId) {
          strategicCount++;
          // Colunas: [0]=ID, [1]=companyId, [2]=date, [3]=score
          const score = Number(data[i][3]) || 0;
          companyDiagnostics.push(score);
        }
      }
      if (companyDiagnostics.length > 0) {
        strategicAvgScore = Math.round(companyDiagnostics.reduce((a, b) => a + b, 0) / companyDiagnostics.length);
      }
    }
    
    // Contar diagnósticos de gestão
    let managementCount = 0;
    let managementAvgScore = 0;
    const managementSheet = ss.getSheetByName('DiagnosticosGestao');
    if (managementSheet) {
      const data = managementSheet.getDataRange().getValues();
      const companyDiagnostics = [];
      for (let i = 1; i < data.length; i++) {
        if (data[i][1] === companyId || !companyId) {
          managementCount++;
          // Colunas gestão: [0]=ID, [1]=companyId, [2]=date, [11]=percentage
          const perc = Number(data[i][11]) || 0;
          companyDiagnostics.push(perc);
        }
      }
      if (companyDiagnostics.length > 0) {
        managementAvgScore = Math.round(companyDiagnostics.reduce((a, b) => a + b, 0) / companyDiagnostics.length);
      }
    }
    
    return {
      success: true,
      stats: {
        strategicDiagnostics: strategicCount,
        strategicAvgScore: strategicAvgScore,
        managementDiagnostics: managementCount,
        managementAvgScore: managementAvgScore,
        totalDiagnostics: strategicCount + managementCount,
        lastUpdate: new Date().toISOString()
      }
    };
    
  } catch (error) {
    console.error('❌ ERRO AO OBTER ESTATÍSTICAS:', error);
    return {
      success: false,
      message: 'Erro ao carregar estatísticas',
      error: error.toString()
    };
  }
}

// ============================================
// FUNÇÃO AUXILIAR
// ============================================

function determineLevel(score) {
  if (score >= 41) return 'Excelente';
  if (score >= 21) return 'Atenção';
  return 'Urgente';
}

function updateStatistics(companyId) {
  // Atualiza estatísticas da empresa
  // Implementação simplificada
}

// ============================================
// FUNÇÕES PARA PAINEL ADMINISTRATIVO
// ============================================

/**
 * Obter todas as empresas cadastradas
 */
function getAllCompanies(spreadsheetId) {
  try {
    const ss = SpreadsheetApp.openById(spreadsheetId);
    const sheet = ss.getSheetByName(SHEETS.COMPANIES);
    
    if (!sheet) {
      console.log('⚠️ Aba EMPRESAS não encontrada');
      return [];
    }
    
    const data = sheet.getDataRange().getValues();
    const COL = COLUMN_MAPPING.EMPRESAS;
    const companies = [];
    
    // Pular cabeçalho (linha 0)
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      if (row[COL.ID]) { // Se tem ID
        // Parse dos diagnósticos permitidos
        let diagnosticosPermitidos = ['estrategico', 'gestao', 'igreja']; // padrão
        try {
          if (row[COL.DIAGNOSTICOS_PERMITIDOS]) {
            diagnosticosPermitidos = JSON.parse(row[COL.DIAGNOSTICOS_PERMITIDOS]);
          }
        } catch (e) {
          console.warn(`⚠️ Erro ao parsear diagnósticos para empresa ${row[COL.ID]}, usando padrão`);
        }
        
        companies.push({
          id: row[COL.ID],
          nome: row[COL.NOME] || '',
          cnpj: row[COL.DOC_NUMERO] || '',
          email: row[COL.EMAIL] || '',
          telefone: row[COL.TELEFONE] || '',
          endereco: row[COL.ENDERECO] || '',
          setor: row[COL.SETOR] || '',
          funcionarios: row[COL.FUNCIONARIOS] || '',
          contato: row[COL.CONTATO_NOME] || '',
          status: row[COL.STATUS] || 'ativo',
          dataCriacao: row[COL.DATA_CRIACAO] || new Date().toISOString(),
          diagnosticosPermitidos: diagnosticosPermitidos,
          mustChangePassword: row[COL.MUST_CHANGE_PASSWORD] === true || row[COL.MUST_CHANGE_PASSWORD] === 'true'
        });
      }
    }
    
    console.log(`✅ ${companies.length} empresas recuperadas`);
    return companies;
    
  } catch (error) {
    console.error('❌ Erro ao obter empresas:', error);
    return [];
  }
}

/**
 * Obter todos os diagnósticos
 */
function getAllDiagnosticsForAdmin(spreadsheetId) {
  try {
    const ss = SpreadsheetApp.openById(spreadsheetId);
    
    // Tentar estratégicos primeiro
    let sheet = ss.getSheetByName(SHEETS.STRATEGIC_DIAGNOSTICS);
    let diagnostics = [];
    
    if (sheet) {
      const data = sheet.getDataRange().getValues();
      for (let i = 1; i < data.length; i++) {
        const row = data[i];
        if (row[0]) {
          diagnostics.push({
            id: row[0],
            empresa: row[1] || '',
            tipo: 'estrategico',
            data: row[2] || new Date().toISOString(),
            pontuacao: row[3] || 0
          });
        }
      }
    }
    
    // Tentar gestão
    sheet = ss.getSheetByName(SHEETS.MANAGEMENT_DIAGNOSTICS);
    if (sheet) {
      const data = sheet.getDataRange().getValues();
      for (let i = 1; i < data.length; i++) {
        const row = data[i];
        if (row[0]) {
          diagnostics.push({
            id: row[0],
            empresa: row[1] || '',
            tipo: 'gestao',
            data: row[2] || new Date().toISOString(),
            pontuacao: row[3] || 0
          });
        }
      }
    }
    
    console.log(`✅ ${diagnostics.length} diagnósticos recuperados`);
    return diagnostics;
    
  } catch (error) {
    console.error('❌ Erro ao obter diagnósticos:', error);
    return [];
  }
}

/**
 * Obter todos os administradores
 */
function getAllAdministrators(spreadsheetId) {
  try {
    const ss = SpreadsheetApp.openById(spreadsheetId);
    const sheet = ss.getSheetByName(SHEETS.ADMINS);
    
    if (!sheet) {
      console.log('⚠️ Aba ADMINISTRADORES não encontrada');
      return [];
    }
    
    const data = sheet.getDataRange().getValues();
    const admins = [];
    
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      if (row[0]) { // Se tem ID
        admins.push({
          id: row[0],
          email: row[1] || '',
          nome: row[3] || '',
          tipo: row[4] || 'admin',
          status: row[5] || 'ativo',
          dataCriacao: row[7] || new Date().toISOString()
        });
      }
    }
    
    console.log(`✅ ${admins.length} administradores recuperados`);
    return admins;
    
  } catch (error) {
    console.error('❌ Erro ao obter administradores:', error);
    return [];
  }
}

/**
 * Adicionar nova empresa
 */
function addCompanyAdmin(spreadsheetId, empresa) {
  try {
    const ss = SpreadsheetApp.openById(spreadsheetId);
    const sheet = ss.getSheetByName(SHEETS.COMPANIES);
    
    if (!sheet) {
      throw new Error('Aba EMPRESAS não encontrada');
    }
    
    const newId = empresa.id || 'EMP-' + Date.now();
    
    // Gerar senha temporária
    const senhaTemp = gerarSenhaTemporaria();
    const senhaHash = hashPassword(senhaTemp);
    
    // Criar token único
    const token = generateToken(newId);
    
    // Diagnósticos permitidos (padrão: todos se não especificado)
    const diagnosticosPermitidos = empresa.diagnosticosPermitidos || ['estrategico', 'gestao', 'igreja'];
    const diagnosticosJSON = JSON.stringify(diagnosticosPermitidos);
    
    const COL = COLUMN_MAPPING.EMPRESAS;
    const values = [];
    values[COL.ID] = newId;
    values[COL.NOME] = empresa.nome || '';
    values[COL.DOC_TIPO] = empresa.docTipo || 'CNPJ';
    values[COL.DOC_NUMERO] = empresa.docNumero || empresa.cnpj || '';
    values[COL.EMAIL] = empresa.email || '';
    values[COL.SETOR] = empresa.setor || '';
    values[COL.FUNCIONARIOS] = empresa.funcionarios || '';
    values[COL.CONTATO_NOME] = empresa.contato || empresa.contatoNome || '';
    values[COL.CONTATO_CARGO] = empresa.contatoCargo || '';
    values[COL.STATUS] = 'ativo';
    values[COL.DATA_CRIACAO] = new Date().toISOString();
    values[COL.ULTIMO_ACESSO] = '';
    values[COL.SENHA_HASH] = senhaHash;
    values[COL.SENHA_TEMP] = senhaTemp;
    values[COL.MUST_CHANGE_PASSWORD] = true;
    values[COL.ENVIO_CREDENCIAIS] = false;
    values[COL.TOKEN] = token;
    values[COL.DIAGNOSTICOS_PERMITIDOS] = diagnosticosJSON;
    
    sheet.appendRow(values);
    
    // Enviar email com credenciais
    try {
      enviarEmailCredenciaisEmpresa(empresa.email, empresa.nome, empresa.email, senhaTemp);
      
      // Marcar que credenciais foram enviadas
      const lastRow = sheet.getLastRow();
      sheet.getRange(lastRow, COL.ENVIO_CREDENCIAIS + 1).setValue(true);
      
      console.log(`✅ Empresa "${empresa.nome}" adicionada e email enviado`);
      return { success: true, id: newId, senha: senhaTemp, emailEnviado: true };
    } catch (emailError) {
      console.error('⚠️ Erro ao enviar email:', emailError);
      console.log(`✅ Empresa "${empresa.nome}" adicionada, mas email não enviado`);
      return { success: true, id: newId, senha: senhaTemp, emailEnviado: false, erroEmail: emailError.toString() };
    }
    
  } catch (error) {
    console.error('❌ Erro ao adicionar empresa:', error);
    throw error;
  }
}

/**
 * Atualizar empresa existente
 */
function updateCompanyAdmin(spreadsheetId, id, empresa) {
  try {
    const ss = SpreadsheetApp.openById(spreadsheetId);
    const sheet = ss.getSheetByName(SHEETS.COMPANIES);
    
    if (!sheet) {
      throw new Error('Aba EMPRESAS não encontrada');
    }
    
    const data = sheet.getDataRange().getValues();
    const COL = COLUMN_MAPPING.EMPRESAS;
    
    for (let i = 1; i < data.length; i++) {
      if (data[i][COL.ID] == id) {
        // Manter diagnósticos existentes se não fornecidos
        let diagnosticosJSON = data[i][COL.DIAGNOSTICOS_PERMITIDOS];
        if (empresa.diagnosticosPermitidos) {
          diagnosticosJSON = JSON.stringify(empresa.diagnosticosPermitidos);
        }
        
        // Atualizar campos
        sheet.getRange(i + 1, COL.NOME + 1).setValue(empresa.nome || data[i][COL.NOME]);
        sheet.getRange(i + 1, COL.DOC_TIPO + 1).setValue(empresa.docTipo || data[i][COL.DOC_TIPO]);
        sheet.getRange(i + 1, COL.DOC_NUMERO + 1).setValue(empresa.docNumero || empresa.cnpj || data[i][COL.DOC_NUMERO]);
        sheet.getRange(i + 1, COL.EMAIL + 1).setValue(empresa.email || data[i][COL.EMAIL]);
        sheet.getRange(i + 1, COL.SETOR + 1).setValue(empresa.setor || data[i][COL.SETOR]);
        sheet.getRange(i + 1, COL.FUNCIONARIOS + 1).setValue(empresa.funcionarios || data[i][COL.FUNCIONARIOS]);
        sheet.getRange(i + 1, COL.CONTATO_NOME + 1).setValue(empresa.contato || empresa.contatoNome || data[i][COL.CONTATO_NOME]);
        sheet.getRange(i + 1, COL.CONTATO_CARGO + 1).setValue(empresa.contatoCargo || data[i][COL.CONTATO_CARGO]);
        sheet.getRange(i + 1, COL.ULTIMO_ACESSO + 1).setValue(new Date().toISOString());
        sheet.getRange(i + 1, COL.DIAGNOSTICOS_PERMITIDOS + 1).setValue(diagnosticosJSON);
        
        console.log(`✅ Empresa ${id} atualizada`);
        return { success: true };
      }
    }
    
    throw new Error('Empresa não encontrada');
    
  } catch (error) {
    console.error('❌ Erro ao atualizar empresa:', error);
    throw error;
  }
}

/**
 * Deletar empresa
 */
function deleteCompanyAdmin(spreadsheetId, id) {
  try {
    const ss = SpreadsheetApp.openById(spreadsheetId);
    const sheet = ss.getSheetByName(SHEETS.COMPANIES);
    
    if (!sheet) {
      throw new Error('Aba EMPRESAS não encontrada');
    }
    
    const data = sheet.getDataRange().getValues();
    
    for (let i = 1; i < data.length; i++) {
      if (data[i][0] == id) {
        sheet.deleteRow(i + 1);
        console.log(`✅ Empresa ${id} deletada`);
        return { success: true };
      }
    }
    
    throw new Error('Empresa não encontrada');
    
  } catch (error) {
    console.error('❌ Erro ao deletar empresa:', error);
    throw error;
  }
}

/**
 * Deletar diagnóstico
 */
function deleteDiagnosticoAdmin(spreadsheetId, id, tipo) {
  try {
    const ss = SpreadsheetApp.openById(spreadsheetId);
    
    // Determinar qual aba deletar
    const sheetName = tipo === 'estrategico' ? SHEETS.STRATEGIC_DIAGNOSTICS : SHEETS.MANAGEMENT_DIAGNOSTICS;
    const sheet = ss.getSheetByName(sheetName);
    
    if (!sheet) {
      throw new Error(`Aba ${sheetName} não encontrada`);
    }
    
    const data = sheet.getDataRange().getValues();
    
    for (let i = 1; i < data.length; i++) {
      if (data[i][0] == id) {
        sheet.deleteRow(i + 1);
        console.log(`✅ Diagnóstico ${tipo} ${id} deletado`);
        return { success: true };
      }
    }
    
    throw new Error('Diagnóstico não encontrado');
    
  } catch (error) {
    console.error('❌ Erro ao deletar diagnóstico:', error);
    throw error;
  }
}

/**
 * Adicionar novo administrador
 */
function addAdministratorAdmin(spreadsheetId, admin) {
  try {
    const ss = SpreadsheetApp.openById(spreadsheetId);
    const sheet = ss.getSheetByName(SHEETS.ADMINS);
    
    if (!sheet) {
      throw new Error('Aba ADMINISTRADORES não encontrada');
    }
    
    const newId = admin.id || Date.now();
    const senhaTemp = admin.senha || gerarSenhaTemporaria();
    
    // Hash da senha
    const senhaHash = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, senhaTemp)
      .map(byte => (byte & 0xFF).toString(16).padStart(2, '0'))
      .join('');
    
    const values = [
      newId,
      admin.email || '',
      senhaHash,
      admin.nome || '',
      admin.tipo || 'admin',
      'ativo',
      new Date().toISOString(), // ultimo login
      new Date().toISOString(), // criado em
      '', // token
      'full' // permissões
    ];
    
    sheet.appendRow(values);
    
    // Enviar email com credenciais
    try {
      enviarEmailCredenciaisAdmin(admin.email, admin.nome, admin.email, senhaTemp);
      console.log(`✅ Administrador "${admin.nome}" adicionado e email enviado`);
    } catch (emailError) {
      console.error('⚠️ Erro ao enviar email:', emailError);
      console.log(`✅ Administrador "${admin.nome}" adicionado, mas email não enviado`);
    }
    
    return { success: true, id: newId, senha: senhaTemp };
    
  } catch (error) {
    console.error('❌ Erro ao adicionar admin:', error);
    throw error;
  }
}

// ============================================
// FUNÇÕES DE EMAIL
// ============================================

/**
 * Gerar senha temporária aleatória
 */
function gerarSenhaTemporaria() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let senha = '';
  for (let i = 0; i < 8; i++) {
    senha += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return senha;
}

/**
 * Enviar email com credenciais para empresa
 */
function enviarEmailCredenciaisEmpresa(email, nomeEmpresa, login, senha) {
  const assunto = 'Credenciais de Acesso - RAIO-X ESTRATÉGICO EMPRESARIAL APEX';
  
  const corpo = `
    <html>
      <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
        <div style="max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
          <div style="background-color: #2c3e50; color: white; padding: 20px; text-align: center;">
            <h1 style="margin: 0;">Bem-vindo ao Sistema de Diagnóstico</h1>
          </div>
          
          <div style="background-color: white; padding: 30px; margin-top: 20px;">
            <h2 style="color: #2c3e50;">Olá, ${nomeEmpresa}!</h2>
            
            <p>Suas credenciais de acesso ao sistema foram criadas com sucesso.</p>
            
            <div style="background-color: #f0f0f0; padding: 20px; margin: 20px 0; border-left: 4px solid #3498db;">
              <p style="margin: 0;"><strong>Login:</strong> ${login}</p>
              <p style="margin: 10px 0 0 0;"><strong>Senha temporária:</strong> ${senha}</p>
            </div>
            
            <p><strong>⚠️ Importante:</strong> Por segurança, você deverá alterar esta senha no primeiro acesso.</p>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="https://diagnosticomaturidadeestrategica.vercel.app" 
                 style="background-color: #3498db; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block;">
                Acessar Sistema
              </a>
            </div>
            
            <p style="color: #666; font-size: 0.9em;">
              Se você tiver alguma dúvida, entre em contato com o suporte.
            </p>
          </div>
          
          <div style="text-align: center; padding: 20px; color: #666; font-size: 0.8em;">
            <p>Este é um email automático, por favor não responda.</p>
          </div>
        </div>
      </body>
    </html>
  `;
  
  try {
    MailApp.sendEmail({
      to: email,
      subject: assunto,
      htmlBody: corpo
    });
    console.log(`✅ Email enviado para ${email}`);
  } catch (error) {
    console.error(`❌ Erro ao enviar email para ${email}:`, error);
    throw error;
  }
}

// ============================================
// ESTATÍSTICAS E ANALYTICS ADMINISTRATIVOS
// ============================================

/**
 * Obter estatísticas completas para o dashboard admin
 */
function getAdminStatistics(token) {
  console.log('📊 OBTENDO ESTATÍSTICAS ADMINISTRATIVAS');
  
  try {
    const admin = isAdmin(token);
    if (!admin) {
      return { success: false, message: 'Não autorizado' };
    }
    
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    
    // Contar empresas
    const empresasSheet = ss.getSheetByName('EMPRESAS');
    const totalEmpresas = empresasSheet ? Math.max(0, empresasSheet.getLastRow() - 1) : 0;
    let empresasAtivas = 0;
    
    if (empresasSheet && totalEmpresas > 0) {
      const data = empresasSheet.getDataRange().getValues();
      const COL = COLUMN_MAPPING.EMPRESAS;
      for (let i = 1; i < data.length; i++) {
        if (data[i][COL.STATUS] === 'active') empresasAtivas++;
      }
    }
    
    // Contar diagnósticos
    const strategicSheet = ss.getSheetByName('DiagnosticosEstrategicos');
    const managementSheet = ss.getSheetByName('DiagnosticosGestao');
    const igrejaSheet = ss.getSheetByName('DiagnosticosIgrejas');
    
    const totalDiagnosticosEstrategicos = strategicSheet ? Math.max(0, strategicSheet.getLastRow() - 1) : 0;
    const totalDiagnosticosGestao = managementSheet ? Math.max(0, managementSheet.getLastRow() - 1) : 0;
    const totalDiagnosticosIgreja = igrejaSheet ? Math.max(0, igrejaSheet.getLastRow() - 1) : 0;
    const totalDiagnosticos = totalDiagnosticosEstrategicos + totalDiagnosticosGestao + totalDiagnosticosIgreja;
    
    // Diagnósticos hoje e este mês
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const inicioMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
    
    let diagnosticosHoje = 0;
    let diagnosticosEsteMes = 0;
    let somaPontuacoes = 0;
    let countPontuacoes = 0;
    
    // Processar diagnósticos estratégicos
    if (strategicSheet && totalDiagnosticosEstrategicos > 0) {
      const data = strategicSheet.getDataRange().getValues();
      const COL = COLUMN_MAPPING.DIAGNOSTICOSESTRATEGICOS;
      for (let i = 1; i < data.length; i++) {
        const dataRow = data[i][COL.DATA] || data[i][COL.CREATED_AT];
        if (dataRow) {
          const dataDiag = new Date(dataRow);
          if (dataDiag >= hoje) diagnosticosHoje++;
          if (dataDiag >= inicioMes) diagnosticosEsteMes++;
        }
        const score = data[i][COL.SCORE];
        if (score && !isNaN(score)) {
          somaPontuacoes += Number(score);
          countPontuacoes++;
        }
      }
    }
    
    // Processar diagnósticos de gestão
    if (managementSheet && totalDiagnosticosGestao > 0) {
      const data = managementSheet.getDataRange().getValues();
      const COL = COLUMN_MAPPING.DIAGNOSTICOSGESTAO;
      for (let i = 1; i < data.length; i++) {
        const dataRow = data[i][COL.DATA] || data[i][COL.CREATED_AT];
        if (dataRow) {
          const dataDiag = new Date(dataRow);
          if (dataDiag >= hoje) diagnosticosHoje++;
          if (dataDiag >= inicioMes) diagnosticosEsteMes++;
        }
        const score = data[i][COL.SCORE];
        if (score && !isNaN(score)) {
          somaPontuacoes += Number(score);
          countPontuacoes++;
        }
      }
    }
    
    const mediaPontuacao = countPontuacoes > 0 ? (somaPontuacoes / countPontuacoes).toFixed(1) : '0.0';
    
    // Calcular empresas novas este mês
    let novasEmpresas = 0;
    if (empresasSheet && totalEmpresas > 0) {
      const data = empresasSheet.getDataRange().getValues();
      const COL = COLUMN_MAPPING.EMPRESAS;
      for (let i = 1; i < data.length; i++) {
        const dataCriacao = data[i][COL.DATA_CRIACAO];
        if (dataCriacao) {
          const dataCriacaoDate = new Date(dataCriacao);
          if (dataCriacaoDate >= inicioMes) novasEmpresas++;
        }
      }
    }
    
    const taxaResposta = totalEmpresas > 0 ? Math.round((totalDiagnosticos / totalEmpresas) * 100) : 0;
    
    console.log('✅ Estatísticas calculadas com sucesso');
    
    return {
      success: true,
      statistics: {
        totalEmpresas: totalEmpresas,
        empresasAtivas: empresasAtivas,
        totalDiagnosticos: totalDiagnosticos,
        diagnosticosHoje: diagnosticosHoje,
        diagnosticosEsteMes: diagnosticosEsteMes,
        novasEmpresas: novasEmpresas,
        mediaPontuacao: mediaPontuacao,
        taxaResposta: taxaResposta,
        breakdown: {
          estrategicos: totalDiagnosticosEstrategicos,
          gestao: totalDiagnosticosGestao,
          igreja: totalDiagnosticosIgreja
        }
      }
    };
    
  } catch (error) {
    console.error('❌ Erro ao obter estatísticas:', error);
    return {
      success: false,
      message: 'Erro ao calcular estatísticas',
      error: error.toString()
    };
  }
}

/**
 * Obter logs de atividade
 */
function getActivityLogs(token, data) {
  console.log('📋 OBTENDO LOGS DE ATIVIDADE');
  
  try {
    const admin = isAdmin(token);
    if (!admin) {
      return { success: false, message: 'Não autorizado' };
    }
    
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let logsSheet = ss.getSheetByName('Logs');
    
    // Criar aba de logs se não existir
    if (!logsSheet) {
      logsSheet = ss.insertSheet('Logs');
      logsSheet.appendRow(['Timestamp', 'Tipo', 'Usuário', 'Ação', 'Detalhes', 'IP']);
    }
    
    const logsData = logsSheet.getDataRange().getValues();
    const logs = [];
    
    const limit = data.limit || 50;
    const offset = data.offset || 0;
    
    // Pular cabeçalho e reverter para mostrar mais recentes primeiro
    for (let i = logsData.length - 1; i >= 1 && logs.length < limit + offset; i--) {
      const row = logsData[i];
      logs.push({
        timestamp: row[0],
        tipo: row[1],
        usuario: row[2],
        acao: row[3],
        detalhes: row[4],
        ip: row[5]
      });
    }
    
    return {
      success: true,
      logs: logs.slice(offset, offset + limit),
      total: logsData.length - 1
    };
    
  } catch (error) {
    console.error('❌ Erro ao obter logs:', error);
    return {
      success: false,
      message: 'Erro ao obter logs',
      error: error.toString()
    };
  }
}

/**
 * Obter dados completos do dashboard admin
 */
function getAdminDashboardData(token) {
  console.log('📊 OBTENDO DADOS COMPLETOS DO DASHBOARD ADMIN');
  
  try {
    const admin = isAdmin(token);
    if (!admin) {
      return { success: false, message: 'Não autorizado' };
    }
    
    // Obter estatísticas
    const statsResult = getAdminStatistics(token);
    
    // Obter últimas empresas
    const companiesResult = getCompanies(token);
    const recentCompanies = companiesResult.success ? 
      companiesResult.companies.slice(0, 5) : [];
    
    // Obter últimos diagnósticos
    const diagnosticsResult = getAllDiagnostics(token);
    const recentDiagnostics = diagnosticsResult.success ? 
      diagnosticsResult.diagnostics.slice(0, 10) : [];
    
    return {
      success: true,
      data: {
        statistics: statsResult.statistics,
        recentCompanies: recentCompanies,
        recentDiagnostics: recentDiagnostics,
        adminInfo: {
          name: admin.NOME || admin.nome,
          email: admin.EMAIL || admin.email,
          level: admin.NIVEL || admin.level
        }
      }
    };
    
  } catch (error) {
    console.error('❌ Erro ao obter dados do dashboard:', error);
    return {
      success: false,
      message: 'Erro ao obter dados do dashboard',
      error: error.toString()
    };
  }
}

/**
 * Registrar atividade no log
 */
function logActivity(tipo, usuario, acao, detalhes) {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let logsSheet = ss.getSheetByName('Logs');
    
    if (!logsSheet) {
      logsSheet = ss.insertSheet('Logs');
      logsSheet.appendRow(['Timestamp', 'Tipo', 'Usuário', 'Ação', 'Detalhes', 'IP']);
    }
    
    logsSheet.appendRow([
      new Date().toISOString(),
      tipo,
      usuario,
      acao,
      detalhes,
      '' // IP não disponível no Apps Script
    ]);
    
  } catch (error) {
    console.error('❌ Erro ao registrar log:', error);
  }
}

/**
 * Enviar email com credenciais para administrador
 */
function enviarEmailCredenciaisAdmin(email, nomeAdmin, login, senha) {
  const assunto = 'Credenciais de Administrador - Diagnóstico de Maturidade';
  
  const corpo = `
    <html>
      <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
        <div style="max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
          <div style="background-color: #c0392b; color: white; padding: 20px; text-align: center;">
            <h1 style="margin: 0;">🔐 Acesso de Administrador</h1>
          </div>
          
          <div style="background-color: white; padding: 30px; margin-top: 20px;">
            <h2 style="color: #2c3e50;">Olá, ${nomeAdmin}!</h2>
            
            <p>Você foi cadastrado como <strong>administrador</strong> do sistema.</p>
            
            <div style="background-color: #fff3cd; padding: 20px; margin: 20px 0; border-left: 4px solid #c0392b;">
              <p style="margin: 0;"><strong>Login:</strong> ${login}</p>
              <p style="margin: 10px 0 0 0;"><strong>Senha temporária:</strong> ${senha}</p>
            </div>
            
            <p><strong>⚠️ Importante:</strong> Altere esta senha no primeiro acesso.</p>
            
            <div style="background-color: #e8f5e9; padding: 15px; margin: 20px 0; border-radius: 5px;">
              <h3 style="margin-top: 0; color: #2c3e50;">Acesso ao Painel Admin:</h3>
              <ol style="margin: 10px 0;">
                <li>Acesse o sistema</li>
                <li>Faça login com as credenciais acima</li>
                <li>Selecione "Administrador" no tipo de login</li>
                <li>Você será redirecionado ao painel administrativo</li>
              </ol>
            </div>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="https://diagnosticomaturidadeestrategica.vercel.app" 
                 style="background-color: #c0392b; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block;">
                Acessar Sistema
              </a>
            </div>
          </div>
          
          <div style="text-align: center; padding: 20px; color: #666; font-size: 0.8em;">
            <p>Este é um email automático e confidencial.</p>
          </div>
        </div>
      </body>
    </html>
  `;
  
  try {
    MailApp.sendEmail({
      to: email,
      subject: assunto,
      htmlBody: corpo
    });
    console.log(`✅ Email admin enviado para ${email}`);
  } catch (error) {
    console.error(`❌ Erro ao enviar email admin para ${email}:`, error);
    throw error;
  }
}

// ============================================
// INSTRUÇÕES PARA USO
// ============================================

/**
 * INSTRUÇÕES:
 * 1. Copie e cole este código no Google Apps Script
 * 2. Execute a função initSheets() para inicializar o sistema
 * 3. Teste os endpoints:
 *    - /exec?endpoint=test
 *    - /exec?endpoint=strategic-questions  
 *    - /exec?endpoint=management-questions
 *    - /exec?endpoint=health
 * 4. Use o login padrão: admin@empresa.com / admin123
 */

// Exportar funções para uso no menu do Apps Script
function onOpen() {
  const ui = SpreadsheetApp.getUi();
  ui.createMenu('Sistema Diagnóstico')
    .addItem('Inicializar Sistema', 'initSheets')
    .addItem('Executar Testes', 'runFullTest')
    .addItem('Health Check', 'testHealthCheck')
    .addSeparator()
    .addItem('Listar Abas', 'listAllSheets')
    .addToUi();
}

function testHealthCheck() {
  const result = handleHealthCheck();
  console.log(JSON.stringify(result, null, 2));
  SpreadsheetApp.getUi().alert('Health Check: ' + (result.success ? '✅ OK' : '❌ ERRO'));
}

function listAllSheets() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  const sheets = ss.getSheets();
  const info = sheets.map(s => `${s.getName()} - ${s.getLastRow()} linhas, ${s.getLastColumn()} colunas`).join('\n');
  SpreadsheetApp.getUi().alert(`Abas da planilha:\n\n${info}`);
}

// ============================================
// TESTE DIRETO - Para descobrir o problema
// ============================================

function testDirectly() {
  const mockRequest = {
    parameter: {
      endpoint: 'test'
    }
  };
  
  const result = doGet(mockRequest);
  const content = result.getContent();
  
  Logger.log('========================================');
  Logger.log('RESULTADO DO TESTE:');
  Logger.log(content);
  Logger.log('========================================');
  
  return content;
}