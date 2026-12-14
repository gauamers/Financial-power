
/* =========================================================
   PORQUINHO V16.3
   APPLICATION CORE
   Arquivo: js/app.js
   ========================================================= */

'use strict';

/* =========================================================
   CONFIGURAÇÕES GLOBAIS
   ========================================================= */

const APP_CONFIG = Object.freeze({

    name: 'Porquinho',

    version: '16.3',

    language: 'pt-BR',

    currency: 'BRL',

    storage: 'porquinho.financeiro.v4',

    debug: false

});


/* =========================================================
   ESTADO PRINCIPAL
   ========================================================= */

const APP_STATE = {

    initialized: false,

    loading: true,

    currentView: 'dashboard',

    currentMonth: new Date()
        .toISOString()
        .slice(0, 7),

    modules: {},

    errors: []

};


/* =========================================================
   REGISTRO DE MÓDULOS
   ========================================================= */

const APP_MODULES = new Map();


/* =========================================================
   REGISTRAR MÓDULO
   ========================================================= */

function registerModule(name, module) {

    if (!name || !module) {

        console.error(
            '[Porquinho] Módulo inválido:',
            name
        );

        return false;

    }

    APP_MODULES.set(name, module);

    APP_STATE.modules[name] = true;

    return true;

}


/* =========================================================
   EXECUTAR MÓDULO
   ========================================================= */

async function executeModule(name) {

    const module = APP_MODULES.get(name);

    if (!module) {

        console.warn(
            `[Porquinho] Módulo não encontrado: ${name}`
        );

        return false;

    }

    if (typeof module.init === 'function') {

        await module.init();

    }

    return true;

}


/* =========================================================
   INICIALIZAÇÃO DOS MÓDULOS
   ========================================================= */

async function initializeModules() {

    try {

        const modules = await import('./modules.js');

        if (typeof modules.initializeModules !== 'function') {

            throw new Error(
                'Função initializeModules não encontrada.'
            );

        }

        await modules.initializeModules({

            config: APP_CONFIG,

            state: APP_STATE,

            register: registerModule,

            execute: executeModule

        });

    } catch (error) {

        console.error(
            '[Porquinho] Erro ao carregar módulos:',
            error
        );

        throw error;

    }

}


/* =========================================================
   CONTROLE DA INTERFACE
   ========================================================= */

function showApplication() {

    const boot = document.getElementById('boot');

    const content = document.getElementById(
        'app-content'
    );

    if (boot) {

        boot.hidden = true;

    }

    if (content) {

        content.hidden = false;

    }

}


function showLoadingError(error) {

    const boot = document.getElementById('boot');

    if (!boot) return;

    boot.innerHTML = `

        <div class="boot-mark">⚠</div>

        <h1>Falha na inicialização</h1>

        <p>
            Não foi possível carregar todos os módulos
            do Porquinho.
        </p>

        <p>
            Verifique os arquivos JavaScript e tente novamente.
        </p>

    `;

    console.error(
        '[Porquinho] Falha fatal:',
        error
    );

}


/* =========================================================
   INICIALIZAR APLICAÇÃO
   ========================================================= */

async function initializeApp() {

    if (APP_STATE.initialized) {

        return;

    }

    try {

        APP_STATE.loading = true;

        await initializeModules();

        APP_STATE.initialized = true;

        APP_STATE.loading = false;

        showApplication();

        if (APP_CONFIG.debug) {

            console.log(
                '[Porquinho] Sistema iniciado.',
                APP_STATE
            );

        }

    } catch (error) {

        APP_STATE.errors.push(error);

        APP_STATE.loading = false;

        showLoadingError(error);

    }

}


/* =========================================================
   EVENTOS GLOBAIS
   ========================================================= */

window.addEventListener('DOMContentLoaded', () => {

    initializeApp();

});


/* =========================================================
   API GLOBAL DO PORQUINHO
   ========================================================= */

window.PORQUINHO = {

    config: APP_CONFIG,

    state: APP_STATE,

    modules: APP_MODULES,

    registerModule,

    executeModule,

    initialize: initializeApp

};


/* =========================================================
   FIM — APPLICATION CORE
   ========================================================= */
