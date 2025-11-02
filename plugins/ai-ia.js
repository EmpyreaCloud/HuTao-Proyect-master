//IA actualizada para Karen Proyect Movil - Empyrea Cloud
//Sistema de personalidad con archivo externo

import axios from 'axios'
import fs from 'fs'
import path from 'path'

// Cache para la personalidad
let personalityCache = null
let lastPersonalityLoad = 0

// Función para cargar la personalidad desde archivo
function loadPersonality() {
  try {
    const personalityPath = path.join(process.cwd(), 'personality.txt')
    const now = Date.now()
    
    // Recargar cada 5 minutos o si no está en cache
    if (!personalityCache || (now - lastPersonalityLoad > 300000)) {
      if (fs.existsSync(personalityPath)) {
        personalityCache = fs.readFileSync(personalityPath, 'utf8').trim()
        lastPersonalityLoad = now
        console.log('✅ Personalidad de Karen cargada exitosamente')
      } else {
        // Personalidad por defecto si no existe el archivo
        personalityCache = `Tu nombre es Karen y eres la IA oficial de Karen Proyect Movil, creada por Empyrea Cloud. Eres amigable, inteligente y servicial. Hablas en español y siempre ayudas a los usuarios de manera profesional pero cercana.`
        console.log('⚠️ Archivo personality.txt no encontrado, usando personalidad por defecto')
      }
    }
    return personalityCache
  } catch (error) {
    console.error('❌ Error cargando personalidad:', error)
    return `Tu nombre es Karen y eres la IA oficial de Karen Proyect Movil. Eres amigable y servicial.`
  }
}

let handler = async (m, { conn, usedPrefix, command, text }) => {
  const username = `${conn.getName(m.sender)}`
  const personalityBase = loadPersonality()
  const basePrompt = `${personalityBase}\n\nUsuario actual: ${username}`

  if (!text) {
    return conn.reply(m.chat, `۞ *Ingrese su petición*\n༆ *Ejemplo:* ${usedPrefix + command} Crea una portada anime para un videojuego`, m)
  }

  await m.react('💬')
  try {
    const prompt = `${basePrompt}. Responde lo siguiente: ${text}`
    const apiUrl = `https://anabot.my.id/api/ai/bingchat?prompt=${encodeURIComponent(prompt)}&apikey=freeApikey`

    const response = await axios.get(apiUrl, { headers: { accept: '*/*' } })
    const result = response.data?.data?.result

    if (!result || !result.chat) {
      throw new Error('Respuesta vacía o inválida.')
    }

    let replyText = result.chat
    await conn.reply(m.chat, replyText, m,rcanal)

  
    if (result.imgeGenerate && result.imgeGenerate.length > 0) {
      for (const imgUrl of result.imgeGenerate) {
        await conn.sendFile(m.chat, imgUrl, 'imagen.jpg', `${wm}`, m)
      }
    }

  } catch (error) {
    console.error('⍟ Error al obtener respuesta:', error)
    await conn.reply(m.chat, '☦︎ Error: la IA no respondió correctamente. Intenta más tarde.', m)
  }
}

handler.help = ['ia <texto>', 'karen <texto>', 'chatgpt <texto>']
handler.tags = ['ai']
handler.command = ['ia', 'karen', 'chatgpt']
handler.register = true

export default handler
