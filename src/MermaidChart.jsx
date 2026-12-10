import React, { useState, useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';

const MermaidChart = ({ chartDefinition, darkMode }) => {
  const [svg, setSvg] = useState('');
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadMermaid = async () => {
      try {
        if (!window.mermaid) {
          const script = document.createElement('script');
          script.src = 'https://cdn.jsdelivr.net/npm/mermaid@10.6.1/dist/mermaid.min.js';
          script.async = true;
          document.body.appendChild(script);
          await new Promise(resolve => script.onload = resolve);
        }
        
        window.mermaid.initialize({ 
            startOnLoad: false, 
            theme: darkMode ? 'dark' : 'default', 
            securityLevel: 'loose', 
            flowchart: { htmlLabels: true } 
        });
        
        renderChart();
      } catch (e) { 
        console.error("Mermaid load error:", e);
        setError("Failed to load charting library."); 
      }
    };

    const renderChart = async () => {
      if (!chartDefinition || !window.mermaid) return;
      try {
        // Cleanup
        let cleanDef = chartDefinition
          .replace(/```mermaid/g, '')
          .replace(/```/g, '')
          .replace(/%%.*$/gm, '') 
          .trim();
        
        const id = `mermaid-${Math.random().toString(36).substr(2, 9)}`;
        const { svg } = await window.mermaid.render(id, cleanDef);
        setSvg(svg); 
        setError(null);
      } catch (err) { 
        console.error("Mermaid parsing failed", err);
        setError("Could not render chart."); 
      }
    };

    loadMermaid();
  }, [chartDefinition, darkMode]);

  if (error) return (
    <div className="text-xs font-mono p-4 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg flex items-center gap-2">
      <AlertTriangle size={14} /> Map Unavailable (Syntax Error)
    </div>
  );
  
  return (
    <div 
      className="mermaid-container overflow-x-auto p-6 flex justify-center" 
      dangerouslySetInnerHTML={{ __html: svg }} 
    />
  );
};

export default MermaidChart;
