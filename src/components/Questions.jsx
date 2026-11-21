import { useState } from 'react';
import preguntas from '../assets/preguntasSugeridas';

function Questions({ responder, cargando }) {
  const [seleccion, setSeleccion] = useState([]);

  function agregarSeleccion(id) {
    setSeleccion((actuales) => {
      if (actuales.includes(id)) {
        return actuales;
      }

      return [...actuales, id];
    });
  }

  return (
    <section className="Questions">

      <p className="questions-title">Preguntas sugeridas</p>

      <div className="questions-list">
        {preguntas.map((pregunta) => {
          const seleccionada = seleccion.includes(pregunta.id);

          return (
            <button
              type="button"
              key={pregunta.id}
              className={`pregunta ${seleccionada ? 'seleccionada' : ''}`}
              onClick={() => {
                agregarSeleccion(pregunta.id);
                responder(pregunta.pregunta);
              }}
              disabled={seleccionada || cargando}
              aria-pressed={seleccionada}
            >
              {pregunta.pregunta}
            </button>
          );
        })}
      </div>

    </section>
  );
}

export default Questions;
