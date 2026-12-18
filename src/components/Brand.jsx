import React from 'react';
import { Link } from 'react-router-dom';
import './Brand.css';

export default function Brand() {
  return (
    <Link to="/" className="brand" aria-label="HPTC Solar home">
      <img src="/hptc-logo.png" alt="Hoshang Patel Techcenter" className="brand-image" />
      <span className="brand-text">
        <strong>HPTC Solar</strong>
        <small>Customer Portal</small>
      </span>
    </Link>
  );
}
