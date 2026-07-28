import { supabase } from '../config/supabase.js';
import { sendWhatsAppNotification } from './whatsapp.js';

export async function routeLegalCase(caseId) {
  const { data: legalCase, error: caseError } = await supabase
    .from('legal_cases')
    .select('*')
    .eq('id', caseId)
    .single();

  if (caseError || !legalCase) throw new Error('Caso no encontrado');

  // Buscar abogados elegibles (verificados, disponibles y coincidencia de especialidad/región)
  const { data: eligibleLawyers, error: lawyerError } = await supabase
    .from('lawyer_profiles')
    .select('id, user_id, jurisdiction_region, specialties, users(phone, email)')
    .eq('is_verified', true)
    .eq('is_available', true)
    .eq('jurisdiction_region', legalCase.region)
    .contains('specialties', [legalCase.category])
    .order('subscription_tier', { ascending: false })
    .order('last_lead_assigned_at', { ascending: true, nullsFirst: true });

  if (lawyerError || !eligibleLawyers || eligibleLawyers.length === 0) {
    await supabase.from('legal_cases').update({ status: 'unassigned' }).eq('id', caseId);
    return null;
  }

  const selectedLawyer = eligibleLawyers[0];

  // Crear asignación con 15 min de expiración
  const { data: assignment, error: assignError } = await supabase
    .from('case_assignments')
    .insert({
      case_id: legalCase.id,
      lawyer_id: selectedLawyer.id,
      status: 'notified',
      expires_at: new Date(Date.now() + 15 * 60 * 1000)
    })
    .select()
    .single();

  // Actualizar rotación del abogado
  await supabase
    .from('lawyer_profiles')
    .update({ last_lead_assigned_at: new Date() })
    .eq('id', selectedLawyer.id);

  // Enviar notificación al WhatsApp del abogado
  await sendWhatsAppNotification(selectedLawyer.users.phone, legalCase, assignment.id);

  return assignment;
}