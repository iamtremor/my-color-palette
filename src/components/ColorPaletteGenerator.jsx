import React, { useState, useRef, useCallback } from 'react';

const ColorPaletteGenerator = () => {
  const [currentPalette, setCurrentPalette] = useState([]);
  const [generationMethod, setGenerationMethod] = useState('random');
  const [baseColor, setBaseColor] = useState('#3498db');
  const [showNotification, setShowNotification] = useState(false);
  const [uploadedImage, setUploadedImage] = useState(null);
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);


  const hslToHex = (h, s, l) => {
    l /= 100;
    const a = s * Math.min(l, 1 - l) / 100;
    const f = n => {
      const k = (n + h / 30) % 12;
      const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
      return Math.round(255 * color).toString(16).padStart(2, '0');
    };
    return `#${f(0)}${f(8)}${f(4)}`;
  };

  const hexToHsl = (hex) => {
    const r = parseInt(hex.slice(1, 3), 16) / 255;
    const g = parseInt(hex.slice(3, 5), 16) / 255;
    const b = parseInt(hex.slice(5, 7), 16) / 255;
    
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h, s, l = (max + min) / 2;
    
    if (max === min) {
      h = s = 0;
    } else {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r: h = (g - b) / d + (g < b ? 6 : 0); break;
        case g: h = (b - r) / d + 2; break;
        case b: h = (r - g) / d + 4; break;
      }
      h /= 6;
    }
    
    return { h: h * 360, s: s * 100, l: l * 100 };
  };

  const hexToRgb = (hex) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
      r: parseInt(result[1], 16),
      g: parseInt(result[2], 16),
      b: parseInt(result[3], 16)
    } : null;
  };

  const rgbToHex = (r, g, b) => {
    return `#${[r, g, b].map(x => {
      const hex = x.toString(16);
      return hex.length === 1 ? '0' + hex : hex;
    }).join('')}`;
  };

 
  const generateRandomPalette = useCallback(() => {
    setGenerationMethod('random');
    const palette = [];
    
    for (let i = 0; i < 5; i++) {
      const hue = Math.random() * 360;
      const saturation = 40 + Math.random() * 60;
      const lightness = 30 + Math.random() * 40;
      palette.push(hslToHex(hue, saturation, lightness));
    }
    
    setCurrentPalette(palette);
  }, []);

  const generateAnalogous = () => {
    setGenerationMethod('analogous');
    const baseHue = Math.random() * 360;
    const palette = [];
    
    for (let i = 0; i < 5; i++) {
      const hue = (baseHue + i * 30) % 360;
      const saturation = 60 + Math.random() * 30;
      const lightness = 40 + Math.random() * 30;
      palette.push(hslToHex(hue, saturation, lightness));
    }
    
    setCurrentPalette(palette);
  };

  const generateComplementary = () => {
    setGenerationMethod('complementary');
    const baseHue = Math.random() * 360;
    const complementHue = (baseHue + 180) % 360;
    const palette = [];
    
    palette.push(hslToHex(baseHue, 70, 50));
    palette.push(hslToHex(baseHue, 50, 70));
    palette.push(hslToHex(baseHue, 90, 30));
    palette.push(hslToHex(complementHue, 70, 50));
    palette.push(hslToHex(complementHue, 50, 70));
    
    setCurrentPalette(palette);
  };

  const generateTriadic = () => {
    setGenerationMethod('triadic');
    const baseHue = Math.random() * 360;
    const palette = [];
    
    const hues = [baseHue, (baseHue + 120) % 360, (baseHue + 240) % 360];
    
    hues.forEach(hue => {
      palette.push(hslToHex(hue, 70, 50));
    });
    
    palette.push(hslToHex(baseHue, 20, 80));
    palette.push(hslToHex(baseHue, 10, 20));
    
    setCurrentPalette(palette);
  };

  const generateFromBase = () => {
    const hsl = hexToHsl(baseColor);
    const palette = [];
    
    palette.push(baseColor);
    palette.push(hslToHex(hsl.h, hsl.s, Math.min(hsl.l + 20, 90)));
    palette.push(hslToHex(hsl.h, hsl.s, Math.max(hsl.l - 20, 10)));
    palette.push(hslToHex((hsl.h + 30) % 360, hsl.s, hsl.l));
    palette.push(hslToHex((hsl.h - 30 + 360) % 360, hsl.s, hsl.l));
    
    setCurrentPalette(palette);
  };

  
  const extractColorsFromImage = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        setUploadedImage(img.src);
        
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        
        canvas.width = Math.min(img.width, 400);
        canvas.height = Math.min(img.height, 300);
        
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const colors = extractDominantColors(imageData.data, 5);
        
        setCurrentPalette(colors);
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  };

  const extractDominantColors = (imageData, numColors) => {
    const colorCounts = {};
    
    for (let i = 0; i < imageData.length; i += 40) {
      const r = imageData[i];
      const g = imageData[i + 1];
      const b = imageData[i + 2];
      
      const brightness = (r + g + b) / 3;
      if (brightness > 240 || brightness < 20) continue;
      
      const color = rgbToHex(r, g, b);
      colorCounts[color] = (colorCounts[color] || 0) + 1;
    }
    
    const sortedColors = Object.entries(colorCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, numColors)
      .map(([color]) => color);
    
    return sortedColors.length >= numColors ? sortedColors : generateRandomColors();
  };

  const generateRandomColors = () => {
    const colors = [];
    for (let i = 0; i < 5; i++) {
      colors.push(hslToHex(Math.random() * 360, 50 + Math.random() * 50, 40 + Math.random() * 30));
    }
    return colors;
  };

 
  const getLuminance = (hex) => {
    const rgb = hexToRgb(hex);
    const [r, g, b] = [rgb.r, rgb.g, rgb.b].map(c => {
      c = c / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };

  const getContrastRatio = (color1, color2) => {
    const lum1 = getLuminance(color1);
    const lum2 = getLuminance(color2);
    const brightest = Math.max(lum1, lum2);
    const darkest = Math.min(lum1, lum2);
    return (brightest + 0.05) / (darkest + 0.05);
  };

  const getAccessibilityInfo = () => {
    if (currentPalette.length < 2) return 'Select colors to check contrast';
    
    const results = [];
    for (let i = 1; i < currentPalette.length; i++) {
      const ratio = getContrastRatio(currentPalette[0], currentPalette[i]);
      const rating = ratio >= 7 ? 'good' : ratio >= 4.5 ? 'fair' : 'poor';
      const level = ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : 'Fail';
      
      results.push({
        colors: [currentPalette[0], currentPalette[i]],
        ratio: ratio.toFixed(2),
        level,
        rating
      });
    }
    
    return results;
  };

  
  const copyColor = async (color) => {
    try {
      await navigator.clipboard.writeText(color);
      setShowNotification(true);
      setTimeout(() => setShowNotification(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const exportCSS = () => {
    let css = ':root {\n';
    currentPalette.forEach((color, index) => {
      css += `  --color-${index + 1}: ${color};\n`;
    });
    css += '}';
    downloadFile('palette.css', css);
  };

  const exportSASS = () => {
    let sass = '';
    currentPalette.forEach((color, index) => {
      sass += `$color-${index + 1}: ${color};\n`;
    });
    downloadFile('palette.scss', sass);
  };

  const exportJSON = () => {
    const json = JSON.stringify({
      palette: currentPalette,
      method: generationMethod,
      generated: new Date().toISOString()
    }, null, 2);
    downloadFile('palette.json', json);
  };

  const downloadFile = (filename, content) => {
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  React.useEffect(() => {
    generateRandomPalette();
  }, [generateRandomPalette]);

  const accessibilityResults = getAccessibilityInfo();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-100 px-6 py-6">
        <div className="max-w-7xl mx-auto text-center">
          <h1 className="text-4xl font-light text-gray-900 mb-2">
            Color Palette Generator
          </h1>
          {/* <p className="text-gray-500 text-lg font-light">Create beautiful color palettes with intelligent generation</p> */}
        </div>
      </div>

      
      <div className="max-w-6xl mx-auto px-6 py-12">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 mb-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-6">Generation Methods</h3>
              <div className="space-y-3">
                <button
                  onClick={generateRandomPalette}
                  className={`w-full px-4 py-3 rounded-xl font-medium transition-all duration-200 ${
                    generationMethod === 'random' 
                      ? 'bg-gray-900 text-white shadow-md' 
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Random Palette
                </button>
                <button
                  onClick={generateAnalogous}
                  className={`w-full px-4 py-3 rounded-xl font-medium transition-all duration-200 ${
                    generationMethod === 'analogous' 
                      ? 'bg-gray-900 text-white shadow-md' 
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Analogous
                </button>
                <button
                  onClick={generateComplementary}
                  className={`w-full px-4 py-3 rounded-xl font-medium transition-all duration-200 ${
                    generationMethod === 'complementary' 
                      ? 'bg-gray-900 text-white shadow-md' 
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Complementary
                </button>
                <button
                  onClick={generateTriadic}
                  className={`w-full px-4 py-3 rounded-xl font-medium transition-all duration-200 ${
                    generationMethod === 'triadic' 
                      ? 'bg-gray-900 text-white shadow-md' 
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Triadic
                </button>
              </div>
            </div>

            
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-6">Extract from Image</h3>
              <div className="border-2 border-dashed border-gray-200 rounded-xl p-6 text-center hover:border-gray-300 transition-colors">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={extractColorsFromImage}
                  className="hidden"
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full"
                >
                  <div className="mx-auto w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                    <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <p className="text-gray-500 text-sm">Click to upload image</p>
                </button>
                
                {uploadedImage && (
                  <div className="mt-4">
                    <img 
                      src={uploadedImage} 
                      alt="Uploaded" 
                      className="w-full h-32 object-cover rounded-lg"
                    />
                  </div>
                )}
              </div>
              <canvas
                ref={canvasRef}
                className="hidden"
                width={400}
                height={300}
              />
            </div>

            
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-6">Custom Base Color</h3>
              <div className="space-y-4">
                <div className="flex items-center space-x-4">
                  <input
                    type="color"
                    value={baseColor}
                    onChange={(e) => setBaseColor(e.target.value)}
                    className="w-16 h-16 rounded-xl border border-gray-200 cursor-pointer"
                  />
                  <div>
                    <div className="font-mono text-lg font-medium text-gray-900">{baseColor.toUpperCase()}</div>
                    <div className="text-sm text-gray-500">Selected base color</div>
                  </div>
                </div>
                <button
                  onClick={generateFromBase}
                  className="w-full px-4 py-3 bg-gray-900 text-white rounded-xl font-medium hover:bg-gray-800 transition-colors"
                >
                  Generate from Base
                </button>
              </div>
            </div>
          </div>
        </div>

        
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden mb-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
            {currentPalette.map((color, index) => {
              const rgb = hexToRgb(color);
              const hsl = hexToHsl(color);
              const isLight = hsl.l > 60;
              
              return (
                <div
                  key={index}
                  onClick={() => copyColor(color)}
                  className="relative group cursor-pointer transition-all duration-300 hover:scale-105"
                >
                  <div
                    className="h-48 relative"
                    style={{ backgroundColor: color }}
                  >
                    
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-all duration-200 flex items-center justify-center">
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                        <svg className={`w-6 h-6 ${isLight ? 'text-gray-800' : 'text-white'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                        </svg>
                      </div>
                    </div>
                  </div>
                  
                  <div className="p-6 text-center">
                    <div className="font-mono text-xl font-semibold text-gray-900 mb-2">
                      {color.toUpperCase()}
                    </div>
                    <div className="text-sm text-gray-500 mb-1">
                      RGB({rgb?.r}, {rgb?.g}, {rgb?.b})
                    </div>
                    <div className="text-xs text-gray-400">
                      HSL({Math.round(hsl.h)}°, {Math.round(hsl.s)}%, {Math.round(hsl.l)}%)
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          
          {Array.isArray(accessibilityResults) && (
            <div className="border-t border-gray-100 p-6">
              <h4 className="font-medium text-gray-900 mb-4">Accessibility Check</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {accessibilityResults.map((result, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="flex space-x-1">
                        <div
                          className="w-4 h-4 rounded-full border border-gray-200"
                          style={{ backgroundColor: result.colors[0] }}
                        />
                        <div
                          className="w-4 h-4 rounded-full border border-gray-200"
                          style={{ backgroundColor: result.colors[1] }}
                        />
                      </div>
                      <span className="text-sm text-gray-600">Contrast ratio</span>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-medium text-gray-900">{result.ratio}</div>
                      <div className={`text-xs px-2 py-1 rounded-full ${
                        result.rating === 'good' ? 'bg-green-100 text-green-700' : 
                        result.rating === 'fair' ? 'bg-yellow-100 text-yellow-700' : 
                        'bg-red-100 text-red-700'
                      }`}>
                        {result.level}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center">
          <h3 className="text-2xl font-light text-gray-900 mb-6">Export Your Palette</h3>
          <div className="flex flex-wrap justify-center gap-4">
            <button
              onClick={exportCSS}
              className="px-6 py-3 bg-white border border-gray-200 text-gray-700 rounded-xl font-medium hover:bg-gray-50 hover:border-gray-300 transition-all duration-200"
            >
              Export CSS
            </button>
            <button
              onClick={exportSASS}
              className="px-6 py-3 bg-white border border-gray-200 text-gray-700 rounded-xl font-medium hover:bg-gray-50 hover:border-gray-300 transition-all duration-200"
            >
              Export SASS
            </button>
            <button
              onClick={exportJSON}
              className="px-6 py-3 bg-white border border-gray-200 text-gray-700 rounded-xl font-medium hover:bg-gray-50 hover:border-gray-300 transition-all duration-200"
            >
              Export JSON
            </button>
          </div>
        </div>

        
        {showNotification && (
          <div className="fixed bottom-6 right-6 bg-gray-900 text-white px-6 py-3 rounded-xl font-medium shadow-lg z-50 animate-bounce">
            Color copied to clipboard!
          </div>
        )}
      </div>
    </div>
  );
};

export default ColorPaletteGenerator;