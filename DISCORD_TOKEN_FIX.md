# 🔧 Solución para el Error de Token de Discord

## ❌ Error Actual:
```
❌ Failed to connect to Discord: An invalid token was provided.
```

## 🛠️ Pasos para Solucionarlo:

### 1. **Obtener un Nuevo Token**

1. Ve a [Discord Developer Portal](https://discord.com/developers/applications)
2. Selecciona tu aplicación (o crea una nueva)
3. Ve a la sección **"Bot"** en el menú lateral
4. En la sección **"Token"**, haz clic en **"Reset Token"**
5. Copia el nuevo token generado

### 2. **Actualizar el Token en settings.js**

Abre el archivo `settings.js` y reemplaza la línea:

```javascript
// ❌ Token actual (posiblemente corrupto)
global.discordToken = 'MTM4TV4VzMzEwMTg1MDY4NQ.Gj5gZL.PwfEQTPDM9iVhHYpqzGWWy0bJJaYFrjc04Xju0'

// ✅ Reemplazar con tu nuevo token
global.discordToken = 'TU_NUEVO_TOKEN_AQUI'
```

### 3. **Formato Correcto del Token**

Un token válido tiene el formato:
```
BOT_ID.TIMESTAMP.SIGNATURE
```

Ejemplo:
```
MTM4TVfGVfGVzMzEwMTg1MDY4NQ.GjAbCD.EfGhIjKlMnOpQrStUvWxYz1234567890
```

### 4. **Permisos Necesarios**

Asegúrate de que el bot tenga estos permisos:
- ✅ Send Messages
- ✅ Read Message History  
- ✅ Use Slash Commands
- ✅ Embed Links
- ✅ Attach Files
- ✅ Manage Messages (para eliminar spam)

### 5. **Invitar el Bot al Servidor**

Genera un enlace de invitación con los permisos necesarios:
```
https://discord.com/api/oauth2/authorize?client_id=TU_BOT_ID&permissions=8&scope=bot
```

## 🚀 Reiniciar el Bot

Después de actualizar el token:

```bash
npm start
```

## 🔍 Verificación

Si todo está correcto, deberías ver:
```
🤖 Discord bot connected as TuBot#1234
```

En lugar de:
```
❌ Failed to connect to Discord: An invalid token was provided.
```

---

**💡 Tip**: Nunca compartas tu token de Discord públicamente. Manténlo seguro como una contraseña.