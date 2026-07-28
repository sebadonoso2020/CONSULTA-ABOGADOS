import twilio from 'twilio';
import dotenv from 'dotenv';
dotenv.config();

const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);

export async function sendWhatsAppNotification(toPhone, legalCase, assignmentId) {
  try {
    const message = `⚖️ *NUEVO CASO LEGAL DISPONIBLE*\n\n` +
      `*Categoría:* ${legalCase.category.toUpperCase()}\n` +
      `*Urgencia:* ${legalCase.urgency_level.toUpperCase()}\n` +
      `*Resumen:* ${legalCase.summary_ai}\n\n` +
      `Tienes 15 minutos para responder:\n` +
      `Para ACEPTAR envía: ACCEPT:${assignmentId}\n` +
      `Para RECHAZAR envía: REJECT:${assignmentId}`;

    await client.messages.create({
      body: message,
      from: process.env.TWILIO_WHATSAPP_NUMBER,
      to: `whatsapp:${toPhone}`
    });
  } catch (error) {
    console.error("Error enviando WhatsApp de notificación:", error);
  }
}

export async function sendWhatsAppMessage(toPhone, textMessage) {
  try {
    await client.messages.create({
      body: textMessage,
      from: process.env.TWILIO_WHATSAPP_NUMBER,
      to: `whatsapp:${toPhone}`
    });
  } catch (error) {
    console.error("Error enviando mensaje directo de WhatsApp:", error);
  }
}