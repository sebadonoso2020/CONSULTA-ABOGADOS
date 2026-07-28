import express from 'express';
import { supabase } from '../config/supabase.js';
import { routeLegalCase } from '../services/matchEngine.js';
import { sendWhatsAppMessage } from '../services/whatsapp.js';

const router = express.Router();

router.post('/whatsapp', async (req, res) => {
  res.status(200).send('EVENT_RECEIVED');

  try {
    const { Body: incomingText, From: lawyerPhoneWithPrefix } = req.body;
    const rawText = incomingText ? incomingText.trim() : '';

    if (!rawText.includes(':')) return;

    const [action, assignmentId] = rawText.split(':');
    const lawyerPhone = lawyerPhoneWithPrefix.replace('whatsapp:', '');

    const { data: assignment } = await supabase
      .from('case_assignments')
      .select('*, legal_cases(*, users(*))')
      .eq('id', assignmentId)
      .single();

    if (!assignment) return;

    if (assignment.status === 'expired') {
      await sendWhatsAppMessage(lawyerPhone, "Lo sentimos, el tiempo de respuesta expiró y el caso fue reasignado.");
      return;
    }

    if (action.toUpperCase() === 'ACCEPT') {
      await supabase.from('case_assignments').update({ status: 'accepted', responded_at: new Date() }).eq('id', assignmentId);
      await supabase.from('legal_cases').update({ status: 'assigned' }).eq('id', assignment.case_id);

      const client = assignment.legal_cases.users;
      const caseDetails = assignment.legal_cases;

      const msgLawyer = `✅ *Caso Asignado*\n\n` +
                        `*Cliente:* ${client.full_name}\n` +
                        `*Teléfono:* https://wa.me/${client.phone.replace('+', '')}\n` +
                        `*Email:* ${client.email}\n\n` +
                        `*Detalle:* "${caseDetails.description_raw}"`;

      await sendWhatsAppMessage(lawyerPhone, msgLawyer);

      const msgClient = `👋 Hola ${client.full_name}, hemos asignado tu consulta de ${caseDetails.category} a un especialista. Se pondrá en contacto contigo a la brevedad.`;
      await sendWhatsAppMessage(client.phone, msgClient);

    } else if (action.toUpperCase() === 'REJECT') {
      await supabase.from('case_assignments').update({ status: 'declined', responded_at: new Date() }).eq('id', assignmentId);
      await routeLegalCase(assignment.case_id);
    }

  } catch (err) {
    console.error("Error en Webhook WhatsApp:", err);
  }
});

export default router;