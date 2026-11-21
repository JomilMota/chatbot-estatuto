import { useState, useRef } from 'react';
import { GoogleGenAI } from '@google/genai';
import './App.css';
import Query from './components/Query';
import Questions from './components/Questions';

function App() {
  const [conversation, setConversation] = useState([]);
  const [copiado, setCopiado] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');

  // Conserva la interacción de Gemini entre renderizados.
  const turn = useRef(null);

  // Evita crear varias instancias del cliente.
  const ai = useRef(null);

  // Evita que dos consultas se procesen simultáneamente.
  const procesando = useRef(false);

  const SYSTEM = `Presentar respuestas claras, breves y coherentes
  (citar la página en caso de que se pueda).

  Evitar respuestas inventadas o no relacionadas con el Estatuto.
  En este caso indicar que la consulta no está relacionada con el Estatuto.
  Indicar cuando no tenga información suficiente para responder.`;

  async function buscarRespuesta(request) {
    if (!request.trim() || procesando.current) return;

    procesando.current = true;
    setCargando(true);
    setError('');

    try {
      // Crear el cliente de Gemini una sola vez.
      if (!ai.current) {
        ai.current = new GoogleGenAI({
          apiKey: import.meta.env.VITE_API_KEY,
          apiVersion: 'v1beta'
        });
      }

      let respuesta;

      if (!turn.current) {
        // Primera interacción: cargar el PDF y las instrucciones.
        const pdfResponse = await fetch(
          '/ESTATUTO-ORGANICO-UASD.pdf'
        );

        if (!pdfResponse.ok) {
          throw new Error('No se pudo cargar el PDF del Estatuto.');
        }

        const pdfBlob = await pdfResponse.blob();

        const pdfB64 = await new Promise((resolve, reject) => {
          const reader = new FileReader();

          reader.onload = () => {
            const base64 = reader.result.split(',')[1];
            resolve(base64);
          };

          reader.onerror = () => {
            reject(new Error('Error al leer el PDF.'));
          };

          reader.readAsDataURL(pdfBlob);
        });

        const pdfPart = {
          type: 'document',
          data: pdfB64,
          mime_type: 'application/pdf'
        };

        // Primera interacción con el contexto completo.
        turn.current = await ai.current.interactions.create({
          model: 'gemini-4-hydrogen',
          store: true,
          input: [
            { type: 'text', text: SYSTEM },
            pdfPart,
            { type: 'text', text: request }
          ]
        });

      } else {
        // Interacciones posteriores: reutilizar el contexto anterior.
        turn.current = await ai.current.interactions.create({
          model: 'gemini-4-hydrogen',
          previous_interaction_id: turn.current.id,
          input: request
        });
      }

      respuesta = turn.current.output_text;

      if (!respuesta) {
        throw new Error('Gemini no devolvió una respuesta.');
      }

      const newConversation = {
        req: request,
        res: respuesta
      };

      setConversation((prev) => [...prev, newConversation]);

    } catch (err) {
      console.error('Error al consultar Gemini:', err);

      setError(err.message || 'Ocurrió un error al procesar la consulta.');

    } finally {
      procesando.current = false;
      setCargando(false);
    }
  }

  async function copiarConversacion() {
    if (conversation.length === 0) return;

    const conversacion = conversation
      .map((conv) => `Tú: ${conv.req}\n\nChatBot: ${conv.res}`)
      .join('\n\n------------------------------\n\n');

    const mensajeFinal =
      `Conversación con el ChatBot del Estatuto Orgánico de la UASD 🤖\n\n${conversacion}`;

    try {
      await navigator.clipboard.writeText(mensajeFinal);

      setCopiado(true);

      setTimeout(() => setCopiado(false), 2500);

    } catch (err) {
      setError('No se pudo copiar la conversación.');
      console.error(err);
    }
  }

  return (
    <section id="chatbot">

      <header className="chatbot-header">
        <div>
          <h1>ChatBot UASD</h1>
          <p>Consulta el Estatuto Orgánico de la UASD</p>
        </div>

        <button
          type="button"
          onClick={copiarConversacion}
          disabled={conversation.length === 0}
          className="copy-button"
        >
          {copiado ? '✓ Copiado' : '📋 Copiar conversación'}
        </button>
      </header>

      <section className="chat-content" aria-live="polite">

        {conversation.length === 0 && (
          <p className="welcome-message">
            ¡Bienvenido! Puedes realizar preguntas sobre el
            Estatuto Orgánico de la UASD.
          </p>
        )}

        {conversation.map((conv, index) => (
          <article key={index} className="conversation-item">

            <div className="message user-message">
              <strong>Tú</strong>
              <p>{conv.req}</p>
            </div>

            <div className="message bot-message">
              <strong>ChatBot 🤖</strong>
              <p>{conv.res}</p>
            </div>

          </article>
        ))}

        {cargando && (
          <p className="loading-message">
            Consultando el Estatuto...
          </p>
        )}

      </section>

      {error && (
        <p className="error-message">{error}</p>
      )}

      <Questions
        responder={buscarRespuesta}
        cargando={cargando}
      />

      <Query
        buscar={buscarRespuesta}
        cargando={cargando}
      />

    </section>
  );
}

export default App;
