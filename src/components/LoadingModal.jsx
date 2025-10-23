import React from 'react';
import { Modal, ProgressBar } from 'react-bootstrap';

const LoadingModal = ({ show, title = 'Cargando', current = 0, total = 0 }) => {
  const percent = total > 0 ? Math.min(100, Math.round((current / total) * 100)) : 0;
  return (
    <Modal show={show} centered backdrop="static">
      <Modal.Header>
        <Modal.Title>{title}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <div className="mb-2">Cargando {current} de {total || '...'} productos</div>
        <ProgressBar now={percent} label={`${percent}%`} />
      </Modal.Body>
    </Modal>
  );
};

export default LoadingModal;
