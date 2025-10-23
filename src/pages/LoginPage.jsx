// src/pages/LoginPage.js
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LoginForm from '../components/LoginForm';
import { Container, Card, Row, Col } from 'react-bootstrap';
import LoadingModal from '../components/LoadingModal';

const LoginPage = () => {
  const navigate = useNavigate();
  const { login, isAuthenticated } = useAuth();
  const [showModal, setShowModal] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });

  useEffect(() => {
    // Si el usuario ya está autenticado y no está en medio del prefetch (modal cerrado), redirigirlo a home
    if (isAuthenticated && !showModal) {
      navigate('/home', { replace: true });
    }
  }, [isAuthenticated, showModal, navigate]);

  const handleLogin = async (rut, username, password) => {
    // Abrir modal y resetear progreso
    setProgress({ current: 0, total: 0 });
    setShowModal(true);
    try {
      await login(rut, username, password, (current, total) => {
        setProgress({ current, total });
      });
    } finally {
      setShowModal(false);
    }
    // Redirección manejada por el useEffect cuando showModal === false
  };

  return (
    <Container>
      <Row className="justify-content-md-center mt-5">
        <Col md={6} lg={4}>
          <Card className="p-4">
            <Card.Body>
              <h1 className="text-center mb-3">Bienvenido</h1>
              <p className="text-center text-muted mb-4">Ingresa tus credenciales para consultar precios.</p>
              <LoginForm onLogin={handleLogin} />
            </Card.Body>
          </Card>
        </Col>
      </Row>
      <LoadingModal show={showModal} title="Cargando productos" current={progress.current} total={progress.total} />
    </Container>
  );
};

export default LoginPage;
