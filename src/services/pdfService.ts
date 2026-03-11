import React from 'react';
import { createRoot } from 'react-dom/client';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { Trip, StudentRegistration } from '../types';
import { ContractPDFRenderer } from '../components/ContractPDFRenderer';

export const generateInfinitePDF = async (trip: Trip, reg: StudentRegistration) => {
  const container = document.getElementById('pdf-render-container');
  if (!container) return;

  const root = createRoot(container);
  root.render(React.createElement(ContractPDFRenderer, { trip, reg }));

  await new Promise(resolve => setTimeout(resolve, 800));

  const element = document.getElementById('contract-pdf-content');
  if (!element) return;

  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    logging: false,
    backgroundColor: '#ffffff'
  });

  const imgData = canvas.toDataURL('image/png');
  
  const imgWidth = 210;
  const pageHeight = (canvas.height * imgWidth) / canvas.width;
  
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [imgWidth, pageHeight]
  });

  pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, pageHeight);
  
  const filename = `CONTRATO_PATITOUR_${reg.student.name.replace(/\s+/g, '_').toUpperCase()}.pdf`;
  pdf.save(filename);

  root.unmount();
  container.innerHTML = '';
};
