// src/components/Header.js
import React from 'react';
import { Navbar, Container, Button, Nav } from 'react-bootstrap';
import { useAuth } from '../context/AuthContext';
import logo from '../logo.svg';

const Header = () => {
  const { isAuthenticated, user, logout } = useAuth();

  return (
    <Navbar bg="dark" variant="dark" expand="lg">
      <Container>
        <Navbar.Brand href="/home">
          <img
            src={logo}
            height="30"
            className="d-inline-block align-top me-2"
            alt="Logo de la empresa"
          />
          <span className="d-none d-sm-inline-block">
            Portal de Precios
          </span>
        </Navbar.Brand>
        {isAuthenticated && (
          <Nav className="ms-auto">
            <Navbar.Text className="me-3">Bienvenido, {user?.name || 'Usuario'}</Navbar.Text>
            <Button variant="outline-light" onClick={logout}>Cerrar Sesión</Button>
          </Nav>
        )}
      </Container>
    </Navbar>
  );
}

export default Header;
