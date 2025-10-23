// src/components/LoginForm.js
import React, { useState } from 'react';
import { Form, Button, Spinner, Alert } from 'react-bootstrap';
import ErrorDetailModal from './ErrorDetailModal';

const REACT_APP_USER = process.env.REACT_APP_USER || "admin";
const REACT_APP_PASSWORD = process.env.REACT_APP_PASSWORD || "e939ab8d828e7e0aea9092cbef4805890552eabc40f6267c13ad3b6934f4ba3d";

const LoginForm = ({ onLogin }) => {
  const [rut, setRut] = useState('');
  const [username, setUsername] = useState(REACT_APP_USER); // Pre-llenado para facilitar pruebas
  const [password, setPassword] = useState(REACT_APP_PASSWORD); // Pre-llenado para facilitar pruebas
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [errorDetails, setErrorDetails] = useState(null);
  const [showErrorModal, setShowErrorModal] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      await onLogin(rut, username, password);
    } catch (err) {
      // Intentar formatear errores con estructura { mensaje, cod }
      let message = err.message || 'Ocurrió un error al iniciar sesión.';
      try {
        // algunos errores vienen como 'Login fallido (403): {"cod":403,...}'
        const jsonStart = message.indexOf('{');
        if (jsonStart !== -1) {
          const jsonPart = message.slice(jsonStart);
          const parsed = JSON.parse(jsonPart);
          message = parsed.mensaje || parsed.message || JSON.stringify(parsed);
        }
      } catch (e) {
        // noop
      }
      setError(message);
      // Si el error tiene campos adicionales attach, guardarlos para el modal
      if (err?.status || err?.serverData || err?.request) {
        setErrorDetails({ status: err.status, serverData: err.serverData, request: err.request });
      } else {
        setErrorDetails(null);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Form onSubmit={handleSubmit}>
      <Form.Group className="mb-3" controlId="formRut">
        <Form.Label>RUT (Opcional)</Form.Label>
        <Form.Control
          type="text"
          placeholder="Ingresa tu RUT"
          value={rut}
          onChange={(e) => setRut(e.target.value)}
        />
      </Form.Group>

      <Form.Group className="mb-3" controlId="formUsername">
        <Form.Label>Usuario</Form.Label>
        <Form.Control
          type="text"
          placeholder="Ingresa tu usuario"
          required
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />
      </Form.Group>

      <Form.Group className="mb-3" controlId="formPassword">
        <Form.Label>Contraseña</Form.Label>
        <Form.Control
          type="password"
          placeholder="Contraseña"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </Form.Group>

      {error && (
        <Alert variant="danger">
          <div>{error}</div>
          {errorDetails?.status && (
            <div className="mt-2">Código: <strong>{errorDetails.status}</strong></div>
          )}
          {errorDetails && (
            <div className="mt-2">
              <Button variant="outline-light" size="sm" onClick={() => setShowErrorModal(true)}>Ver detalles</Button>
            </div>
          )}
        </Alert>
      )}

      <Button variant="primary" type="submit" className="w-100 mt-3" disabled={loading}>
        {loading ? <Spinner as="span" animation="border" size="sm" role="status" aria-hidden="true" /> : 'Ingresar'}
      </Button>
      <ErrorDetailModal show={showErrorModal} onHide={() => setShowErrorModal(false)} details={errorDetails} />
    </Form>
  );
};

export default LoginForm;

