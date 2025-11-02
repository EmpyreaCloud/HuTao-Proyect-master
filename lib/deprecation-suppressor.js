/**
 * Supresor de Deprecation Warnings
 * Filtra warnings conocidos de dependencias legacy que no podemos cambiar directamente
 */

// Guarda el console.warn original
const originalWarn = console.warn;
const originalError = console.error;

// Lista de warnings que queremos suprimir
const suppressWarnings = [
  'form-data doesn\'t follow the spec',
  'Please use \'response.arrayBuffer()\' instead of \'response.buffer()\'',
  'DeprecationWarning: form-data',
  'node-fetch#buffer',
  'https://github.com/node-fetch/node-fetch/issues/1167'
];

// Función para verificar si un mensaje debe ser suprimido
function shouldSuppress(message) {
  return suppressWarnings.some(warning => 
    typeof message === 'string' && message.includes(warning)
  );
}

// Override console.warn para filtrar warnings
console.warn = function(...args) {
  const message = args.join(' ');
  if (!shouldSuppress(message)) {
    originalWarn.apply(console, args);
  }
};

// Override console.error para filtrar deprecation warnings
console.error = function(...args) {
  const message = args.join(' ');
  if (!shouldSuppress(message)) {
    originalError.apply(console, args);
  }
};

// También suprimir process warnings
const originalEmit = process.emit;
process.emit = function(name, data) {
  if (name === 'warning' && data.name === 'DeprecationWarning') {
    const message = data.message || '';
    if (shouldSuppress(message)) {
      return false; // Suprimir el warning
    }
  }
  return originalEmit.apply(process, arguments);
};

export { shouldSuppress };