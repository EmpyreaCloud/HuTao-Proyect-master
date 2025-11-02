// ===============================================
// 🤖 CONFIGURACIÓN DISCORD - EJEMPLO
// ===============================================
// Copia este contenido al final de tu archivo settings.js

// ===============================================
// 🔧 CONFIGURACIÓN DISCORD BOT
// ===============================================

// 1. Token del bot de Discord (Crear en: https://discord.com/developers/applications)
global.discordToken = 'TU_TOKEN_AQUI' // Ejemplo: 'MTIzNDU2Nzg5MDEyMzQ1Njc4OQ.GhIjKl.MnOpQrStUvWxYzAbCdEfGhIjKlMnOpQrStUvWx'

// 2. ID del canal principal donde se reenviarán los mensajes de WhatsApp
global.discordMainChannel = 'ID_CANAL_PRINCIPAL' // Ejemplo: '123456789012345678'

// 3. ID del canal de administración para notificaciones del sistema
global.discordAdminChannel = 'ID_CANAL_ADMIN' // Ejemplo: '987654321098765432'

// ===============================================
// 📋 CÓMO OBTENER LOS IDs DE DISCORD
// ===============================================

/*
PASO 1: Crear Bot de Discord
1. Ve a https://discord.com/developers/applications
2. Crea una nueva aplicación
3. Ve a la sección "Bot"
4. Copia el token del bot
5. Asegúrate de que tenga los permisos necesarios:
   - Send Messages
   - Read Message History
   - View Channels
   - Manage Messages (opcional, para borrar mensajes)

PASO 2: Invitar el bot a tu servidor
1. Ve a la sección "OAuth2" -> "URL Generator"
2. Selecciona "bot" en scopes
3. Selecciona los permisos mencionados arriba
4. Usa el URL generado para invitar el bot

PASO 3: Obtener IDs de canales
1. Habilita el modo desarrollador en Discord:
   Configuración de usuario -> Avanzado -> Modo desarrollador
2. Haz clic derecho en el canal que quieres
3. Selecciona "Copiar ID"
*/

// ===============================================
// 🎮 COMANDOS DISPONIBLES (solo para owner)
// ===============================================

/*
/dbridge <chat_whatsapp> <canal_discord>
- Conecta un chat de WhatsApp con un canal de Discord
- Ejemplo: /dbridge 123456789@s.whatsapp.net 123456789012345678

/dstatus
- Muestra el estado de la conexión Discord

/dnotify <mensaje>
- Envía una notificación al canal de administración
- Ejemplo: /dnotify El bot está funcionando correctamente
*/

// ===============================================
// 🚀 ACTIVACIÓN
// ===============================================

/*
1. Completa las variables de arriba con tus datos reales
2. Reinicia el bot completamente
3. El bot se conectará automáticamente a Discord
4. Usa los comandos para configurar los bridges
*/