// @ts-check
import yargs from 'yargs'
import os from 'os'
import path from 'path'
import { fileURLToPath, pathToFileURL } from 'url'
import { createRequire } from 'module'
import fs from 'fs'
import Stream, { Readable } from 'stream'

/** 
 * @param {ImportMeta | string} pathURL 
 * @param {boolean?} rmPrefix if value is `'true'`, it will remove `'file://'` prefix, if windows it will automatically false
 */
const __filename = function filename(pathURL = import.meta, rmPrefix = os.platform() !== 'win32') {
    const path = /** @type {ImportMeta} */ (pathURL).url || /** @type {String} */ (pathURL)
    return rmPrefix ?
        /file:\/\/\//.test(path) ?
            fileURLToPath(path) :
            path : /file:\/\/\//.test(path) ?
            path : pathToFileURL(path).href
}

/** @param {ImportMeta | string} pathURL */
const __dirname = function dirname(pathURL) {
    const dir = __filename(pathURL, true)
    const regex = /\/$/
    return regex.test(dir) ?
        dir : fs.existsSync(dir) &&
            fs.statSync(dir).isDirectory() ?
            dir.replace(regex, '') :
            path.dirname(dir)
}

/** @param {ImportMeta | string} dir */
const __require = function require(dir = import.meta) {
    const path = /** @type {ImportMeta} */ (dir).url || /** @type {String} */ (dir)
    return createRequire(path)
}
/** @param {string} file */
const checkFileExists = (file) => fs.promises.access(file, fs.constants.F_OK).then(() => true).catch(() => false)

/** @type {(name: string, path: string, query: { [Key: string]: any }, apikeyqueryname: string) => string} */
const API = (name, path = '/', query = {}, apikeyqueryname) => (name in globalThis.APIs ? globalThis.APIs[name] : name) + path + (query || apikeyqueryname ? '?' + new URLSearchParams(Object.entries({ ...query, ...(apikeyqueryname ? { [apikeyqueryname]: globalThis.APIKeys[name in globalThis.APIs ? globalThis.APIs[name] : name] } : {}) })) : '')
/** @type {ReturnType<yargs.Argv['parse']>} */
const opts = new Object(yargs(process.argv.slice(2)).exitProcess(false).parse())
const prefix = new RegExp('^[' + (opts['prefix'] || '‎xzXZ/i!#$%+£¢€¥^°=¶∆×÷π√✓©®:;?&.\\-').replace(/[|\\{}()[\]^$+*?.\-\^]/g, '\\$&') + ']')


/**
 * @param {Readable} stream 
 * @param {string} file 
 * @returns {Promise<void>}
 */
const saveStreamToFile = (stream, file) => new Promise((resolve, reject) => {
    const writable = stream.pipe(fs.createWriteStream(file))
    writable.once('finish', () => {
        resolve()
        writable.destroy()
    })
    writable.once('error', () => {
        reject()
        writable.destroy()
    })
})


const kDestroyed = Symbol('kDestroyed');
const kIsReadable = Symbol('kIsReadable');
const isReadableNodeStream = (obj, strict = false) => {
    return !!(
        obj &&
        typeof obj.pipe === 'function' &&
        typeof obj.on === 'function' &&
        (
            !strict ||
            (typeof obj.pause === 'function' && typeof obj.resume === 'function')
        ) &&
        (!obj._writableState || obj._readableState?.readable !== false) && // Duplex
        (!obj._writableState || obj._readableState) // Writable has .pipe.
    );
}
const isNodeStream = (obj) => {
    return (
        obj &&
        (
            obj._readableState ||
            obj._writableState ||
            (typeof obj.write === 'function' && typeof obj.on === 'function') ||
            (typeof obj.pipe === 'function' && typeof obj.on === 'function')
        )
    );
}
const isDestroyed = (stream) => {
    if (!isNodeStream(stream)) return null;
    const wState = stream._writableState;
    const rState = stream._readableState;
    const state = wState || rState;
    return !!(stream.destroyed || stream[kDestroyed] || state?.destroyed);
}
const isReadableFinished = (stream, strict) => {
    if (!isReadableNodeStream(stream)) return null;
    const rState = stream._readableState;
    if (rState?.errored) return false;
    if (typeof rState?.endEmitted !== 'boolean') return null;
    return !!(
        rState.endEmitted ||
        (strict === false && rState.ended === true && rState.length === 0)
    );
}
const isReadableStream = (stream) => {
    if (typeof Stream.isReadable === 'function') return Stream.isReadable(stream)
    if (stream && stream[kIsReadable] != null) return stream[kIsReadable];
    if (typeof stream?.readable !== 'boolean') return null;
    if (isDestroyed(stream)) return false;
    return (
        isReadableNodeStream(stream) &&
        !!stream.readable &&
        !isReadableFinished(stream)
    ) || stream instanceof fs.ReadStream || stream instanceof Readable;
}

/**
 * Función para manejar imágenes de forma segura evitando errores de codificación
 * @param {string} imageVariable - Nombre de la variable global de imagen (ej: 'logo5')
 * @param {string} fallbackUrl - URL de respaldo en caso de error
 * @returns {string} URL de la imagen válida
 */
const getSafeImage = (imageVariable, fallbackUrl = 'https://telegra.ph/file/f8324d9798fa2ed2317bc.png') => {
    try {
        // @ts-ignore - Acceso dinámico a globalThis
        const globalImage = globalThis[imageVariable];
        return (globalImage && typeof globalImage === 'string' && globalImage.startsWith('http')) 
            ? globalImage 
            : fallbackUrl;
    } catch (error) {
        console.warn(`Error accessing ${imageVariable}:`, error);
        return fallbackUrl;
    }
}

/**
 * Sistema de logging inteligente para evitar spam en consola
 */
const logCache = new Map();
const smartLog = (message, type = 'info', cacheTime = 30000) => {
    const key = `${type}:${message}`;
    const now = Date.now();
    
    // Si el mensaje ya fue loggeado recientemente, ignorarlo
    if (logCache.has(key) && (now - logCache.get(key)) < cacheTime) {
        return;
    }
    
    // Actualizar cache
    logCache.set(key, now);
    
    // Limpiar cache viejo cada cierto tiempo
    if (logCache.size > 100) {
        const oldEntries = Array.from(logCache.entries()).filter(([, time]) => (now - time) > cacheTime * 2);
        oldEntries.forEach(([key]) => logCache.delete(key));
    }
    
    // Log según el tipo
    switch (type) {
        case 'error':
            console.error(`❌ ${message}`);
            break;
        case 'warn':
            console.warn(`⚠️ ${message}`);
            break;
        case 'success':
            console.log(`✅ ${message}`);
            break;
        default:
            console.log(`ℹ️ ${message}`);
    }
}

/**
 * Log de debug que solo se muestra si debugMode está activo
 * @param {string} message - Mensaje de debug
 */
const debugLog = (message) => {
  // @ts-ignore - Configuración global
  if (globalThis.debugMode) {
    smartLog(`🔧 DEBUG: ${message}`, 'info');
  }
}

/**
 * Log de información detallada que solo se muestra si verboseLogging está activo
 * @param {string} message - Mensaje verbose
 */
const verboseLog = (message) => {
  // @ts-ignore - Configuración global
  if (globalThis.verboseLogging) {
    smartLog(`📝 VERBOSE: ${message}`, 'info');
  }
}

/**
 * Log de bridge que se muestra según la configuración showBridgeMessages
 * @param {string} message - Mensaje del bridge
 */
const bridgeLog = (message) => {
  // @ts-ignore - Configuración global
  if (globalThis.showBridgeMessages !== false) {
    smartLog(`🌉 BRIDGE: ${message}`, 'success');
  }
}

export default {
    __filename,
    __dirname,
    __require,
    checkFileExists,
    API,

    saveStreamToFile,
    isReadableStream,

    // Función para manejar imágenes de forma segura
    getSafeImage,
    
    // Sistema de logging inteligente
    smartLog,
    debugLog,
    verboseLog,
    bridgeLog,

    opts,
    prefix,
}