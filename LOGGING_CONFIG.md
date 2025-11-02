# 📝 Configuración de Logging - Karen Multi-Plataformas

## ✨ Nuevo Sistema de Logging Inteligente

Hemos implementado un sistema de logging optimizado para reducir el spam en la consola y mejorar la experiencia de desarrollo.

## ⚙️ Configuraciones Disponibles

### En `settings.js` - Configuraciones Globales

```javascript
// Configuración de Logging - Para controlar la cantidad de logs en la consola
global.debugMode = false        // Cambia a true si quieres logs detallados de debug
global.verboseLogging = false   // Logs extra de conexiones y operaciones internas
global.showBridgeMessages = true // Mostrar mensajes del puente Discord/WhatsApp
```

### ⚡ Tipos de Logging

1. **🔧 Debug Mode** (`debugMode`)
   - Muestra logs técnicos detallados
   - Comandos ejecutados
   - Información de desarrollo
   - **Recomendado**: `false` en producción, `true` para desarrollo

2. **📝 Verbose Logging** (`verboseLogging`)
   - Logs de conexiones internas
   - Cooldowns activos
   - Operaciones de sistema
   - **Recomendado**: `false` (solo para diagnósticos)

3. **🌉 Bridge Messages** (`showBridgeMessages`)
   - Mensajes entre Discord ↔ WhatsApp
   - Estado de puentes activos
   - **Recomendado**: `true` (para monitorear integración)

## 🧠 Sistema Smart Log

### Características:
- **Cache inteligente**: Previene mensajes duplicados por 30 segundos
- **Auto-limpieza**: Elimina cache viejo automáticamente
- **Límite de memoria**: Máximo 100 entradas en cache
- **Optimización TMP**: Limpieza de archivos cada 5 minutos máximo

### Funciones Disponibles:

```javascript
// En plugins o archivos que importen helper.js
import helper from './lib/helper.js'

helper.smartLog('Mensaje normal')           // Log con cache inteligente
helper.debugLog('Info de debug')            // Solo si debugMode = true
helper.verboseLog('Info detallada')         // Solo si verboseLogging = true
helper.bridgeLog('Mensaje de bridge')       // Solo si showBridgeMessages = true
```

## 📊 Beneficios

### Antes:
```
→ Limpieza TMP completada
→ Limpieza TMP completada
→ Limpieza TMP completada
✅ Discord -> WhatsApp: Usuario1
✅ Discord -> WhatsApp: Usuario1
⏰ Cooldown active for Usuario1
⏰ Cooldown active for Usuario1
```

### Después:
```
→ Limpieza TMP completada
✅ Discord -> WhatsApp: Usuario1
⏰ Cooldown active for Usuario1
```

## 🚀 Configuración Recomendada

### Para Desarrollo:
```javascript
global.debugMode = true          // Ver logs técnicos
global.verboseLogging = false    // Evitar spam
global.showBridgeMessages = true // Monitorear Discord
```

### Para Producción:
```javascript
global.debugMode = false         // Logs mínimos
global.verboseLogging = false    // Sin spam
global.showBridgeMessages = true // Solo mensajes importantes
```

### Para Diagnósticos:
```javascript
global.debugMode = true          // Debug completo
global.verboseLogging = true     // Información detallada
global.showBridgeMessages = true // Monitoreo completo
```

## 🔧 Aplicado en:

- ✅ **Discord Integration** - Logs de conexión y mensajes
- ✅ **TMP Cleanup** - Limpieza de archivos temporales
- ✅ **Welcome Messages** - Mensajes de bienvenida optimizados
- ✅ **Bridge System** - Comunicación WhatsApp ↔ Discord
- ✅ **Command Filtering** - Anti-spam de comandos

## 📝 Notas Importantes

1. Los cambios en `settings.js` requieren reiniciar el bot
2. El cache se limpia automáticamente cada 2 minutos
3. Los logs de error siempre se muestran independientemente de la configuración
4. El sistema es compatible con todos los plugins existentes

---
*Sistema implementado para reducir spam en consola y mejorar el rendimiento del bot* 🤖✨