// src/pages/HomePage.js
import React, { useState, useEffect, useRef } from 'react';
import JsBarcode from 'jsbarcode';
import { searchProductsApi } from '../services/api';
import { Container} from 'react-bootstrap';
import './LoginPage.css';

const HomePage = () => {
  const [scanning, setScanning] = useState(true);
  const [codigo, setCodigo] = useState('');
  const bufferRef = useRef('');
  const lastKeyRef = useRef(0);
  const displayTimerRef = useRef(null);
  const [displayedProduct, setDisplayedProduct] = useState(null);
  const [countdown, setCountdown] = useState(20);
  const [message, setMessage] = useState('Acerca el lector al código del producto para saber su precio');
  const [popped, setPopped] = useState(false);
  const barcodeRef = useRef(null);
  const codigoTimerRef = useRef(null);

  useEffect(() => {
    // render barcode into the svg when the buffer or displayed product changes
    const codeToRender = (displayedProduct && displayedProduct.barcode) ? displayedProduct.barcode : codigo;
    if (!barcodeRef.current) return;
    try {
      if (!codeToRender || codeToRender.trim() === '') {
        // clear svg
        barcodeRef.current.innerHTML = '';
      } else {
        JsBarcode(barcodeRef.current, String(codeToRender), {
          format: 'CODE128',
          width: String(codeToRender).length / 3,
          height: 30,
          displayValue: true,
          fontSize: 18,
          margin: 8,
          lineColor: '#000'
        });
      }
    } catch (e) {
      // fail silently but log for debugging
      // console.warn('JsBarcode render failed', e);
    }
    // only when codigo or displayedProduct change
  }, [codigo, displayedProduct]);

  // Clear typed `codigo` after 10 seconds of inactivity
  useEffect(() => {
    if (codigoTimerRef.current) clearTimeout(codigoTimerRef.current);
    if (codigo && codigo.trim() !== '') {
      codigoTimerRef.current = setTimeout(() => {
        // clear both buffer and displayed codigo
        bufferRef.current = '';
        setCodigo('');
      }, 10000);
    }
    return () => {
      if (codigoTimerRef.current) clearTimeout(codigoTimerRef.current);
    };
  }, [codigo]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (!scanning) return;
      const now = Date.now();
      // allow up to 3s between keys before considering it a new input sequence
      if (now - lastKeyRef.current > 3000) {
        bufferRef.current = '';
      }
      
      lastKeyRef.current = now;

      if (e.key === 'Enter') {
        const code = bufferRef.current.trim();
        bufferRef.current = '';
        if (code) handleScan(code);
      } else if (e.key.length === 1) {
        bufferRef.current += e.key;
      }

         setCodigo(bufferRef.current.trim())
    };
    
   // window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keypress', onKeyDown);
    return () => window.removeEventListener('keypress', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scanning]);

  useEffect(() => {
    return () => {
      if (displayTimerRef.current) clearInterval(displayTimerRef.current);
    };
  }, []);

  const handleScan = async (code) => {
    setScanning(false);
    setMessage('Buscando producto...');
    try {
      const results = await searchProductsApi(code);
      const product = results && results.length ? results[0] : null;
        if (product) {
        setDisplayedProduct(product);
        setCountdown(20);
        setPopped(true);
        setTimeout(() => setPopped(false), 420);
        // start countdown
        displayTimerRef.current = setInterval(() => {
          setCountdown((c) => {
            if (c <= 1) {
              clearInterval(displayTimerRef.current);
              displayTimerRef.current = null;
              setDisplayedProduct(null);
              setScanning(true);
              debugger
              setMessage('Acerca el lector al código del producto para saber su precio');
              return 20;
            }
            return c - 1;
          });
        }, 1000);
      } else {
        setMessage('Producto no encontrado');
        setCodigo('');
        setTimeout(() => {
          setMessage('Acerca el lector al código del producto para saber su precio');
          setScanning(true);
        }, 10);
      }
    } catch (err) {
      setMessage('Error al buscar, intenta nuevamente');
      setTimeout(() => {
        setMessage('Acerca el lector al código del producto para saber su precio');
        setScanning(true);
      }, 1600);
    }
  };

  // Fullscreen handling
  const enterFullscreen = async () => {
    const el = document.documentElement;
    try {
      if (el.requestFullscreen) await el.requestFullscreen();
      else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
      else if (el.msRequestFullscreen) el.msRequestFullscreen();
      document.body.classList.add('fullscreen-mode');
      document.getElementById("codigo").focus();

    } catch (e) {
      console.warn('Fullscreen not supported', e);
    }
  };

  const exitFullscreen = async () => {
    try {
      if (document.exitFullscreen) await document.exitFullscreen();
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      else if (document.msExitFullscreen) document.msExitFullscreen();
      document.body.classList.remove('fullscreen-mode');
    } catch (e) {
      console.warn('Exit fullscreen failed', e);
    }
  };

  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) document.body.classList.remove('fullscreen-mode');
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  return (
  <Container fluid className="login-scanner-page" style={{ height: '100vh', padding: 0 }}>
      {!displayedProduct && (
        <>
          <img className="site-logo" src="https://elrevoltijosa.facturaexpress.com.uy/FacturaExpressCliente/images/RevoltijoLogo.png" alt="logo" />
          <div className="login-scanner-header" style={{ marginTop: '1.5rem' }}>{message}</div>
          <div id="codigo" className="login-scanner-header" style={{ marginTop: '0.5rem' }}>{codigo}</div>
          <div className="device-mock" style={{ width: '100%', height: 'calc(100vh - 80px)', borderRadius: 0, boxShadow: 'none' }}>
            <div className="device-screen" style={{ width: '100%', height: '100%', borderRadius: 0, padding: 0 }}>
              <svg
                ref={barcodeRef}
                className="barcode-svg"
                xmlns="http://www.w3.org/2000/svg"
                role="img"
                aria-label="barcode"
                preserveAspectRatio="xMidYMid meet"
                style={{ width: '100%', height: '100%' }}
              />
              <div className="scan-line" style={{ marginTop: '3rem' }} />
            </div>
          </div>
        </>
      )}

      {displayedProduct && (
        
        <div className="scanned-display">
          <div style={{ width: '100%' }}>
            {/* Reuse ProductCard to display main info but larger */}
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <div style={{ width: '100%' }}>
                <div className="product-card shadow-lg">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    <div style={{ flex: '0 0 40%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <img src={displayedProduct.image || ''} alt={displayedProduct.name} className="product-image" />
                    </div>
                    <div style={{ flex: '1 1 60%', padding: '28px 32px' }}>
                      <div className="product-name">{displayedProduct.name}</div>
                      <div className={`product-price ${popped ? 'pop' : ''}`}>{new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(displayedProduct.price)}</div>
                      <div className="product-meta" style={{ marginTop: 12 }}>Volverá a escanear en {countdown}s</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
             <div style={{ display: 'flex', justifyContent: 'center' }}>
            <div style={{ width: '100%', justifyContent: 'center' }}>
                <img className="site-logo" src="https://elrevoltijosa.facturaexpress.com.uy/FacturaExpressCliente/images/RevoltijoLogo.png" alt="logo" />
              </div>
            </div>
          </div>
          </div>
        
      )}
      {/* Fullscreen toggle button */}
      <button className="fullscreen-toggle" title="Pantalla completa" onClick={() => {
        if (!document.fullscreenElement) enterFullscreen(); else exitFullscreen();
      }}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 9V3h6" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/><path d="M21 15v6h-6" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/><path d="M3 15v6h6" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/><path d="M21 9V3h-6" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>
      </button>
    </Container>
  );
};

export default HomePage;
