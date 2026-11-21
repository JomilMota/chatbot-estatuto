import { useState } from 'react';

function Query({ buscar, cargando }) {
  const [request, setRequest] = useState('');

  function enviarConsulta(e) {
    e.preventDefault();

    const pregunta = request.trim();

    if (!pregunta || cargando) return;

    buscar(pregunta);
    setRequest('');
  }

  return (
    <form className="Query" onSubmit={enviarConsulta}>

      <input
        className="queryBar"
        name="queryBar"
        type="text"
        value={request}
        onChange={(e) => setRequest(e.target.value)}
        placeholder="Introduzca una consulta..."
        aria-label="Escriba su consulta"
        disabled={cargando}
      />

      <button
        type="submit"
        className="QueryButton"
        disabled={!request.trim() || cargando}
        aria-label="Enviar consulta"
      >
        {cargando ? '⏳' : '➤'}
      </button>

    </form>
  );
}

export default Query;