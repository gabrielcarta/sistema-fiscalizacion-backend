const express = require('express');
const cors = require('cors');
const pool = require('./db');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// --- RUTA 1: LIQUIDACIONES (La que ya arreglamos) ---
app.post('/api/liquidaciones', async (req, res) => {
  try {
    const { 
      id_fiscalizacion, numero, fecha, base, omiso, multa, intereses 
    } = req.body;

    console.log("📥 Recibiendo liquidación:", req.body);

    const query = `CALL fis.pr_i_liquidacion($1, $2, $3, $4, $5, $6, $7, $3)`;
    await pool.query(query, [id_fiscalizacion, numero, fecha, base, omiso, multa, intereses]);

    res.json({ success: true, message: 'Liquidación guardada correctamente.' });
  } catch (err) {
    console.error("❌ Error Liquidación:", err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// --- RUTA 2: BUSCAR CONTRIBUYENTE (Para el botón negro "Buscar") ---
app.get('/api/contribuyentes/:documento', async (req, res) => {
  try {
    const { documento } = req.params;
    // Buscamos por DNI o RUC en la tabla general
    const query = `
      SELECT id, nombre, domicilio_fiscal 
      FROM gen.gen_contribuyente 
      WHERE nro_documento_identidad = $1 OR ruc = $1 OR dni = $1
    `;
    const result = await pool.query(query, [documento]);

    if (result.rows.length === 0) {
      return res.status(404).json({ found: false, message: 'Contribuyente no encontrado' });
    }

    res.json({ found: true, data: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// --- RUTA 3: GUARDAR REQUERIMIENTO (CORREGIDA CON TIPOS EXPLÍCITOS) ---
app.post('/api/requerimientos', async (req, res) => {
  try {
    const { 
      id_fiscalizacion, 
      numero_req,
      fecha_emision,
      fecha_visita 
    } = req.body;

    console.log("📝 Enviando Requerimiento a BD:", req.body);

    // AQUÍ ESTÁ LA CLAVE: Usamos ::tipo para obligar a coincidir con tu imagen
    const query = `
      CALL fis.pr_i_requerimiento(
        $1::integer,   -- 1. id_fiscalizacion (INT)
        $2::text,      -- 2. numero (TEXT)
        $3::date,      -- 3. fecha_emision (DATE)
        $4::date,      -- 4. fecha_vencimiento (DATE)
        $5::text,      -- 5. tipo (TEXT)
        $6::text,      -- 6. descripcion (TEXT)
        $7::text       -- 7. evidencia (TEXT)
      )
    `;
    
    await pool.query(query, [
      id_fiscalizacion,       
      numero_req,             
      fecha_emision,          
      fecha_visita,           
      'FISCALIZACION',        // Valor fijo para 'tipo'
      'Requerimiento generado desde Web', // Valor fijo para 'descripcion'
      ''                      // Texto vacío para 'evidencia' (no puede ser null si pide TEXT)
    ]);

    res.json({ success: true, message: 'Requerimiento guardado correctamente' });
  } catch (err) {
    console.error("❌ Error en BD:", err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

const PORT = process.env.PORT || 4000;
// --- RUTA 4: GUARDAR ACTA DE INSPECCIÓN ---
app.post('/api/actas', async (req, res) => {
  try {
    const { 
      id_fiscalizacion, 
      numero_acta, 
      fecha_inspeccion, 
      hora_inicio, 
      hora_fin, 
      participantes, 
      observaciones 
    } = req.body;

    console.log("📝 Guardando Acta:", req.body);

    const query = `
      CALL fis.pr_i_acta_inspeccion(
        $1::integer, 
        $2::text, 
        $3::date, 
        $4::time, 
        $5::time, 
        $6::text, 
        $7::text
      )
    `;
    
    await pool.query(query, [
      id_fiscalizacion,
      numero_acta,
      fecha_inspeccion,
      hora_inicio,
      hora_fin,
      participantes,
      observaciones
    ]);

    res.json({ success: true, message: 'Acta guardada correctamente' });
  } catch (err) {
    console.error("❌ Error Acta:", err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// --- RUTA 5: GUARDAR RESOLUCIÓN ---
app.post('/api/resoluciones', async (req, res) => {
  try {
    const { 
      id_fiscalizacion, 
      numero, 
      tipo, 
      fecha, 
      fundamento, 
      disposiciones 
    } = req.body;

    console.log("⚖️ Emitiendo Resolución:", req.body);

    const query = `
      CALL fis.pr_i_resolucion(
        $1::integer, 
        $2::text, 
        $3::text, 
        $4::date, 
        $5::text, 
        $6::text
      )
    `;
    
    await pool.query(query, [
      id_fiscalizacion,
      numero,
      tipo,
      fecha,
      fundamento,
      disposiciones
    ]);

    res.json({ success: true, message: 'Resolución emitida y guardada correctamente' });
  } catch (err) {
    console.error("❌ Error Resolución:", err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// --- RUTA 6: GUARDAR FICHA TÉCNICA ---
app.post('/api/fichas', async (req, res) => {
  try {
    const { 
      id_fiscalizacion, 
      area_terreno, 
      frentera, 
      tipo_predio, 
      estado_conservacion 
    } = req.body;

    console.log("📐 Guardando Ficha Técnica:", req.body);

    const query = `
      CALL fis.pr_guardar_ficha(
        $1::integer, 
        $2::numeric, 
        $3::numeric, 
        $4::text, 
        $5::text
      )
    `;
    
    await pool.query(query, [
      id_fiscalizacion,
      area_terreno,
      frentera,
      tipo_predio,
      estado_conservacion
    ]);

    res.json({ success: true, message: 'Ficha Técnica actualizada correctamente' });
  } catch (err) {
    console.error("❌ Error Ficha:", err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`✅ Servidor backend corriendo en puerto ${PORT}`);
});