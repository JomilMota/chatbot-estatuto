import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

const SYSTEM = `Presentar respuestas claras, breves y coherentes
(citar la página en caso de que se pueda).

Evitar respuestas inventadas o no relacionadas con el Estatuto.
En este caso indicar que la consulta no está relacionada con el Estatuto.
Indicar cuando no tenga información suficiente para responder.`;

const MODEL = 'gemini-4-hydrogen';

const ai = new GoogleGenAI({
  apiKey: process.env.VITE_API_KEY,
  apiVersion: "v1beta",
});

app.use(cors());
app.use(express.json());

app.post("/api/chat", async (req, res) => {
  try {
    const { message, previousInteractionId } = req.body;

    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ error: "Debes enviar una consulta válida." });
    }

    if (!process.env.VITE_API_KEY) {
      return res
        .status(500)
        .json({ error: "Falta GEMINI_API_KEY en las variables de entorno." });
    }

    let interaction;

    if (!previousInteractionId) {
      const pdfPath = path.join(__dirname, "public", "ESTATUTO-ORGANICO-UASD.pdf");
      const pdfBuffer = await fs.readFile(pdfPath);
      const pdfB64 = pdfBuffer.toString("base64");

      const pdfPart = {
        type: "document",
        data: pdfB64,
        mime_type: "application/pdf",
      };

      interaction = await ai.interactions.create({
        model: MODEL,
        store: true,
        input: [
          { type: "text", text: SYSTEM },
          pdfPart,
          { type: "text", text: message.trim() },
        ],
      });
    } else {
      interaction = await ai.interactions.create({
        model: MODEL,
        previous_interaction_id: previousInteractionId,
        input: message.trim(),
      });
    }

    const respuesta = interaction.output_text;

    if (!respuesta) {
      return res.status(502).json({ error: "Gemini no devolvió una respuesta." });
    }

    return res.json({
      reply: respuesta,
      interactionId: interaction.id,
    });
  } catch (err) {
    console.error("Error en /api/chat:", err);
    return res.status(500).json({
      error: err.message || "Ocurrió un error al procesar la consulta.",
    });
  }
});

// Servir el frontend compilado por Vite en producción
const distPath = path.join(__dirname, "dist");
app.use(express.static(distPath));

// Soporte para rutas de React (SPA)
app.get("*", (req, res) => {
  res.sendFile(path.join(distPath, "index.html"));
});

app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
