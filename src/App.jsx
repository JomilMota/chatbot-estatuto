import { useState, useRef } from 'react';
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

  // Evita que dos consultas se procesen simultáneamente.
  const procesando = useRef(false);

  async function buscarRespuesta(request) {
    if (!request.trim() || procesando.current) return;

    procesando.current = true;
    setCargando(true);
    setError("");

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: request.trim(),
          previousInteractionId: turn.current || null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "No se pudo obtener respuesta del servidor.");
      }

      if (!data.reply) {
        throw new Error("El servidor no devolvió una respuesta.");
      }

      if (data.interactionId) {
        turn.current = data.interactionId;
      }

      const newConversation = {
        req: request,
        res: data.reply,
      };

      setConversation((prev) => [...prev, newConversation]);
    } catch (err) {
      console.error("Error al consultar el servidor:", err);
      setError(err.message || "Ocurrió un error al procesar la consulta.");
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
