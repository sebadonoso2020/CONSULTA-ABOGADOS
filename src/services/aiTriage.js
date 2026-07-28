import OpenAI from 'openai';
import dotenv from 'dotenv';
dotenv.config();

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const SYSTEM_PROMPT = `
Eres un asistente experto en triage legal y clasificación de casos para una plataforma de asesorías jurídicas.
Tu tarea es analizar el relato de un cliente y extraer la información clave estructurada estrictamente en formato JSON.

REGLAS DE CLASIFICACIÓN:
1. CATEGORÍA: Clasifica el caso en exactamente UNA de estas categorías:
   ["laboral", "familia", "civil", "penal", "mercantil_tributario", "inmobiliario_vecinal", "otro"]
2. SUBCATEGORÍA: Identifica el tema específico (ej. "despido_injustificado", "pension_alimentos", "divorcio", "arriendo", "estafa").
3. NIVEL DE URGENCIA:
   - "alta": Plazos legales inminentes, detenciones, medidas cautelares, desalojos próximos.
   - "media": Conflictos en desarrollo sin plazo crítico de 24-48 horas.
   - "baja": Consultas preventivas, dudas generales, redacción de contratos.
4. VIABILIDAD PRELIMINAR: Retorna true si el caso describe un problema jurídico real. Retorna false si es spam, insultos o un problema no legal.
5. RESUMEN TÉCNICO: Redacta un resumen ejecutivo de máximo 3 oraciones, en lenguaje claro y profesional, anonimizando datos personales.

FORMATO DE SALIDA (JSON ÚNICAMENTE):
{
  "category": "cadena",
  "subcategory": "cadena",
  "urgency_level": "alta" | "media" | "baja",
  "is_viable": true | false,
  "summary_ai": "cadena",
  "detected_region": "cadena o null"
}
`;

export async function processClientCase(rawClientInput, clientRegionHint = null) {
  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { 
          role: 'user', 
          content: `Relato del cliente: "${rawClientInput}". \nUbicación declarada: "${clientRegionHint || 'No especificada'}"` 
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.2
    });

    return JSON.parse(response.choices[0].message.content);
  } catch (error) {
    console.error("Error en processClientCase:", error);
    return {
      category: "otro",
      subcategory: "general",
      urgency_level: "media",
      is_viable: true,
      summary_ai: rawClientInput.slice(0, 200) + "...",
      detected_region: clientRegionHint
    };
  }
}