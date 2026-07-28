import express from 'express';
import { supabase } from '../config/supabase.js';
import { processClientCase } from '../services/aiTriage.js';
import { routeLegalCase } from '../services/matchEngine.js';

const router = express.Router();

router.post('/create', async (req, res) => {
  try {
    const { full_name, email, phone, region, description } = req.body;

    // 1. Crear o recuperar cliente
    let { data: user } = await supabase.from('users').select('id').eq('email', email).single();
    if (!user) {
      const { data: newUser } = await supabase
        .from('users')
        .insert({ full_name, email, phone, role: 'client' })
        .select()
        .single();
      user = newUser;
    }

    // 2. Triage automático con IA
    const aiAnalysis = await processClientCase(description, region);

    if (!aiAnalysis.is_viable) {
      return res.status(400).json({ 
        message: 'El caso ingresado no cumple con los criterios mínimos para derivación legal directa.' 
      });
    }

    // 3. Insertar caso en BD
    const { data: newCase } = await supabase
      .from('legal_cases')
      .insert({
        client_id: user.id,
        category: aiAnalysis.category,
        subcategory: aiAnalysis.subcategory,
        urgency_level: aiAnalysis.urgency_level,
        region: aiAnalysis.detected_region || region,
        description_raw: description,
        summary_ai: aiAnalysis.summary_ai,
        is_viable: true
      })
      .select()
      .single();

    // 4. Iniciar motor de match en segundo plano
    routeLegalCase(newCase.id);

    return res.status(201).json({
      success: true,
      message: 'Caso recibido con éxito. Estamos asignando a un abogado especialista.',
      case_id: newCase.id
    });

  } catch (error) {
    console.error("Error en /cases/create:", error);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

export default router;