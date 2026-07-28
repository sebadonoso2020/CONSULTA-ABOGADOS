import cors from 'cors';
app.use(cors()); // Permite que el HTML envíe peticiones al backend

import express from 'express';
import dotenv from 'dotenv';
import casesRouter from './routes/cases.js';
import webhookRouter from './routes/webhook.js';

dotenv.config();

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rutas
app.use('/api/cases', casesRouter);
app.use('/api/webhooks', webhookRouter);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor escuchando en http://localhost:${PORT}`);
});