// ========================================
// SCRIPT DE DIAGNÓSTICO - TOKEN ADMIN
// Copie e cole no console (F12) do admin.html
// ========================================

console.clear();
console.log('%c=== DIAGNÓSTICO TOKEN ADMIN ===', 'color: #001F3F; font-size: 18px; font-weight: bold;');
console.log('');

// 1. Verificar tokens armazenados
console.log('%c1. TOKENS ARMAZENADOS', 'color: purple; font-weight: bold; font-size: 14px;');
const tokenLS = localStorage.getItem('auth_token');
const tokenSS = sessionStorage.getItem('auth_token');
console.log('localStorage[auth_token]:', tokenLS ? `${tokenLS.substring(0, 30)}...` : '❌ VAZIO');
console.log('sessionStorage[auth_token]:', tokenSS ? `${tokenSS.substring(0, 30)}...` : '❌ VAZIO');
console.log('');

// 2. Decodificar token
console.log('%c2. DECODIFICAÇÃO DO TOKEN', 'color: purple; font-weight: bold; font-size: 14px;');
const token = tokenLS || tokenSS;
if (token) {
    try {
        const decoded = atob(token);
        console.log('Token decodificado:', decoded);
        const parts = decoded.split(':');
        console.log('  - ID Admin:', parts[0]);
        console.log('  - Timestamp:', parts[1], '→', new Date(parseInt(parts[1])).toLocaleString());
        console.log('  - Random:', parts[2]);
    } catch (e) {
        console.log('❌ Não é base64 válido ou formato inesperado');
    }
} else {
    console.log('❌ Nenhum token encontrado para decodificar');
}
console.log('');

// 3. Verificar sessão admin
console.log('%c3. SESSÃO ADMIN', 'color: purple; font-weight: bold; font-size: 14px;');
const sessionKey = 'diagnostico_admin_v4_admin_session';
const session = localStorage.getItem(sessionKey);
if (session) {
    try {
        const parsed = JSON.parse(session);
        console.log('Sessão encontrada:');
        console.log('  - User ID:', parsed.user?.id);
        console.log('  - Name:', parsed.user?.name);
        console.log('  - Email:', parsed.user?.email);
        console.log('  - Role:', parsed.user?.role);
        console.log('  - Timestamp:', parsed.timestamp);
        console.log('  - Idade:', Math.round((Date.now() - new Date(parsed.timestamp).getTime()) / 1000 / 60), 'minutos');
    } catch (e) {
        console.log('❌ Erro ao parsear sessão:', e);
    }
} else {
    console.log('❌ Nenhuma sessão admin encontrada');
}
console.log('');

// 4. Testar API com token atual
console.log('%c4. TESTE DE API', 'color: purple; font-weight: bold; font-size: 14px;');
console.log('Testando autenticação com API...');

if (typeof API !== 'undefined' && token) {
    console.log('API disponível. Testando com token...');
    
    // Teste 1: Listar admins
    API.request('admin/list-raw', {})
        .then(result => {
            console.log('%c✅ ADMIN/LIST-RAW SUCESSO', 'color: green; font-weight: bold;');
            console.log('Total de admins:', result.admins?.length || 0);
            if (result.admins && result.admins.length > 0) {
                console.log('Admins encontrados:');
                result.admins.forEach((admin, i) => {
                    console.log(`  ${i + 1}. ${admin.id} - ${admin.email}`);
                    console.log(`     Token: ${admin.token ? admin.token.substring(0, 30) + '...' : '❌ VAZIO'}`);
                    
                    // Verificar se é o mesmo token
                    if (admin.token === token) {
                        console.log('%c     ✅ ESTE É O SEU TOKEN!', 'color: green; font-weight: bold;');
                    }
                });
            }
        })
        .catch(err => {
            console.log('%c❌ ADMIN/LIST-RAW FALHOU', 'color: red; font-weight: bold;');
            console.log('Erro:', err.message);
        });
    
    // Teste 2: Verificar autenticação
    setTimeout(() => {
        API.request('admin/admins', {})
            .then(result => {
                console.log('%c✅ ADMIN/ADMINS SUCESSO', 'color: green; font-weight: bold;');
                console.log('Você está autenticado como admin!');
            })
            .catch(err => {
                console.log('%c❌ ADMIN/ADMINS FALHOU', 'color: red; font-weight: bold;');
                console.log('Erro:', err.message);
                console.log('');
                console.log('%c🔍 POSSÍVEIS CAUSAS:', 'color: orange; font-weight: bold;');
                console.log('1. Token não está salvo na planilha Administradores');
                console.log('2. Token expirou ou foi invalidado');
                console.log('3. Admin não existe ou está inativo');
                console.log('');
                console.log('%c🛠️ SOLUÇÕES:', 'color: blue; font-weight: bold;');
                console.log('1. Limpar cache e fazer novo login:');
                console.log('   localStorage.clear(); sessionStorage.clear(); location.href = "index.html";');
                console.log('2. Verificar planilha manualmente');
                console.log('3. Criar admin de teste: await API.request("admin/create-test", {})');
            });
    }, 1000);
    
} else if (!token) {
    console.log('❌ Nenhum token disponível para testar');
    console.log('');
    console.log('%c🛠️ SOLUÇÃO:', 'color: blue; font-weight: bold;');
    console.log('Fazer login em index.html');
} else {
    console.log('❌ API não está disponível');
}

console.log('');
console.log('%c=== FIM DO DIAGNÓSTICO ===', 'color: #001F3F; font-size: 18px; font-weight: bold;');
console.log('Aguarde os resultados dos testes de API acima...');
