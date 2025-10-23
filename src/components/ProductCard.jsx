// src/components/ProductCard.js
import React from 'react';
import { Card, Row, Col } from 'react-bootstrap';
import './ProductCard.css';

const ProductCard = ({ product }) => {
  // Formatear el precio a moneda chilena
  const formattedPrice = new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency: 'CLP',
  }).format(product.price);

  return (
    <Card className="h-100 shadow-sm product-card">
      <Row className="g-0 align-items-center">
        <Col xs={4} md={3} className="text-center">
          <img src={product.image} alt={product.name} className="product-image" />
        </Col>
        <Col xs={8} md={9}>
          <Card.Body className="product-body">
            <div className="product-name">{product.name}</div>
            <div className="product-price">{formattedPrice}</div>
            <div className="product-meta">ID: {product.id}{product.barcode ? ` • Código: ${product.barcode}` : ''}</div>
          </Card.Body>
        </Col>
      </Row>
    </Card>
  );
};

export default ProductCard;
