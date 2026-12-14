
'use strict';

/**
 * PORQUINHO — Gerenciador de módulos
 * Compatibilidade com a arquitetura ES Modules.
 *
 * Cada módulo deverá exportar:
 * {
 *   name: 'nome-do-modulo',
 *   dependencies: [],
 *   initialize(context) {}
 * }
 */

const moduleRegistry = new Map();
const initializedModules = new Set();
const initializationOrder = [];

let initializationPromise = null;

/**
 * Registra um módulo na aplicação.
 */
export function registerModule(moduleDefinition) {
  if (!moduleDefinition || typeof moduleDefinition !== 'object') {
    throw new TypeError('Definição de módulo inválida.');
  }

  const { name, initialize } = moduleDefinition;

  if (!name || typeof name !== 'string') {
    throw new Error('Todo módulo precisa possuir um nome.');
  }

  if (typeof initialize !== 'function') {
    throw new Error(`O módulo "${name}" precisa implementar initialize().`);
  }

  if (moduleRegistry.has(name)) {
    throw new Error(`O módulo "${name}" já foi registrado.`);
  }

  moduleRegistry.set(name, {
    name,
    dependencies: Array.isArray(moduleDefinition.dependencies)
      ? [...moduleDefinition.dependencies]
      : [],
    initialize
  });

  return moduleDefinition;
}

/**
 * Retorna os módulos registrados.
 */
export function getRegisteredModules() {
  return [...moduleRegistry.keys()];
}

/**
 * Verifica se um módulo já foi inicializado.
 */
export function isModuleInitialized(name) {
  return initializedModules.has(name);
}

/**
 * Inicializa um módulo e suas dependências.
 */
async function initializeSingleModule(name, context, visiting = new Set()) {
  if (initializedModules.has(name)) {
    return;
  }

  const moduleDefinition = moduleRegistry.get(name);

  if (!moduleDefinition) {
    throw new Error(`Módulo não encontrado: "${name}".`);
  }

  if (visiting.has(name)) {
    throw new Error(`Dependência circular detectada no módulo "${name}".`);
  }

  visiting.add(name);

  for (const dependency of moduleDefinition.dependencies) {
    await initializeSingleModule(dependency, context, visiting);
  }

  visiting.delete(name);

  await moduleDefinition.initialize(context);

  initializedModules.add(name);
  initializationOrder.push(name);
}

/**
 * Inicializa todos os módulos registrados.
 *
 * A inicialização acontece uma única vez.
 * Chamadas simultâneas compartilham a mesma Promise.
 */
export async function initializeModules(context = window.PORQUINHO || window) {
  if (initializationPromise) {
    return initializationPromise;
  }

  initializationPromise = (async () => {
    const names = getRegisteredModules();

    for (const name of names) {
      await initializeSingleModule(name, context);
    }

    return {
      initialized: true,
      modules: [...initializationOrder]
    };
  })();

  try {
    return await initializationPromise;
  } catch (error) {
    initializationPromise = null;
    throw error;
  }
}

/**
 * Executa uma função de um módulo já registrado.
 */
export async function executeModule(name, method, ...args) {
  const moduleDefinition = moduleRegistry.get(name);

  if (!moduleDefinition) {
    throw new Error(`Módulo não encontrado: "${name}".`);
  }

  if (!initializedModules.has(name)) {
    throw new Error(`O módulo "${name}" ainda não foi inicializado.`);
  }

  const target = moduleDefinition[method];

  if (typeof target !== 'function') {
    throw new Error(
      `O método "${method}" não existe no módulo "${name}".`
    );
  }

  return target(...args);
}

/**
 * Informações de diagnóstico.
 */
export function getModuleStatus() {
  return {
    registered: getRegisteredModules(),
    initialized: [...initializedModules],
    initializationOrder: [...initializationOrder],
    pending: getRegisteredModules().filter(
      name => !initializedModules.has(name)
    )
  };
}

