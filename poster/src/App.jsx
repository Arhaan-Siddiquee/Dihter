import React, { useState, useRef, useEffect } from 'react';
import { Upload, Download, RefreshCw, Sparkles, Settings, Palette, Image as ImageIcon, Zap, Grid, Waves } from 'lucide-react';

export default function DitherBoy() {
  const [image, setImage] = useState(null);
  const [processedImage, setProcessedImage] = useState(null);
  const [ditherStrength, setDitherStrength] = useState(128);
  const [ditherType, setDitherType] = useState('bayer');
  const [colorMode, setColorMode] = useState('grayscale');
  const [isProcessing, setIsProcessing] = useState(false);
  const [contrast, setContrast] = useState(1);
  const [brightness, setBrightness] = useState(0);
  const [saturation, setSaturation] = useState(1);
  const [pixelSize, setPixelSize] = useState(1);
  const [colorPalette, setColorPalette] = useState('bw');
  const [noiseAmount, setNoiseAmount] = useState(50);
  const [edgeDetection, setEdgeDetection] = useState(false);
  const [posterize, setPosterize] = useState(2);
  const [scanlines, setScanlines] = useState(false);
  const [chromaShift, setChromaShift] = useState(0);
  const [vignette, setVignette] = useState(0);
  const [grain, setGrain] = useState(0);
  const [hueShift, setHueShift] = useState(0);
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);

  const bayerMatrix2x2 = [
    [0, 2],
    [3, 1]
  ];

  const bayerMatrix4x4 = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5]
  ];

  const bayerMatrix8x8 = [
    [0, 32, 8, 40, 2, 34, 10, 42],
    [48, 16, 56, 24, 50, 18, 58, 26],
    [12, 44, 4, 36, 14, 46, 6, 38],
    [60, 28, 52, 20, 62, 30, 54, 22],
    [3, 35, 11, 43, 1, 33, 9, 41],
    [51, 19, 59, 27, 49, 17, 57, 25],
    [15, 47, 7, 39, 13, 45, 5, 37],
    [63, 31, 55, 23, 61, 29, 53, 21]
  ];

  const colorPalettes = {
    bw: [[0, 0, 0], [255, 255, 255]],
    gameboy: [[15, 56, 15], [48, 98, 48], [139, 172, 15], [155, 188, 15]],
    cga: [[0, 0, 0], [0, 255, 255], [255, 0, 255], [255, 255, 255]],
    commodore64: [[0, 0, 0], [98, 71, 170], [188, 82, 72], [255, 255, 255]],
    vaporwave: [[255, 113, 206], [1, 247, 161], [255, 252, 125], [179, 108, 255]],
    cyberpunk: [[255, 0, 110], [0, 255, 255], [255, 215, 0], [138, 43, 226]],
    sunset: [[18, 18, 64], [255, 72, 0], [255, 163, 0], [255, 242, 204]],
    earth: [[54, 38, 27], [89, 125, 69], [181, 155, 103], [233, 217, 186]],
    ice: [[11, 19, 43], [37, 116, 169], [125, 209, 240], [240, 247, 255]],
    fire: [[0, 0, 0], [128, 0, 0], [255, 69, 0], [255, 255, 0]],
    neon: [[10, 0, 20], [255, 0, 128], [0, 255, 255], [255, 255, 0]],
    pastel: [[255, 179, 186], [255, 223, 186], [255, 255, 186], [186, 255, 201]]
  };

  const applyColorAdjustments = (data, width, height) => {
    for (let i = 0; i < data.length; i += 4) {
      let r = data[i];
      let g = data[i + 1];
      let b = data[i + 2];

      // Brightness
      r += brightness;
      g += brightness;
      b += brightness;

      // Contrast
      r = ((r / 255 - 0.5) * contrast + 0.5) * 255;
      g = ((g / 255 - 0.5) * contrast + 0.5) * 255;
      b = ((b / 255 - 0.5) * contrast + 0.5) * 255;

      // Saturation
      const gray = 0.2989 * r + 0.5870 * g + 0.1140 * b;
      r = gray + (r - gray) * saturation;
      g = gray + (g - gray) * saturation;
      b = gray + (b - gray) * saturation;

      // Hue shift
      if (hueShift !== 0) {
        const hsl = rgbToHsl(r, g, b);
        hsl[0] = (hsl[0] + hueShift) % 360;
        const rgb = hslToRgb(hsl[0], hsl[1], hsl[2]);
        r = rgb[0];
        g = rgb[1];
        b = rgb[2];
      }

      data[i] = Math.max(0, Math.min(255, r));
      data[i + 1] = Math.max(0, Math.min(255, g));
      data[i + 2] = Math.max(0, Math.min(255, b));
    }
  };

  const rgbToHsl = (r, g, b) => {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h, s, l = (max + min) / 2;

    if (max === min) {
      h = s = 0;
    } else {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
        case g: h = ((b - r) / d + 2) / 6; break;
        case b: h = ((r - g) / d + 4) / 6; break;
      }
    }
    return [h * 360, s, l];
  };

  const hslToRgb = (h, s, l) => {
    h /= 360;
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    const r = hueToRgb(p, q, h + 1/3);
    const g = hueToRgb(p, q, h);
    const b = hueToRgb(p, q, h - 1/3);
    return [r * 255, g * 255, b * 255];
  };

  const hueToRgb = (p, q, t) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1/6) return p + (q - p) * 6 * t;
    if (t < 1/2) return q;
    if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
    return p;
  };

  const applyEdgeDetection = (data, width, height) => {
    const newData = new Uint8ClampedArray(data);
    const sobelX = [[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]];
    const sobelY = [[-1, -2, -1], [0, 0, 0], [1, 2, 1]];

    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        let gx = 0, gy = 0;
        for (let ky = -1; ky <= 1; ky++) {
          for (let kx = -1; kx <= 1; kx++) {
            const idx = ((y + ky) * width + (x + kx)) * 4;
            const gray = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
            gx += gray * sobelX[ky + 1][kx + 1];
            gy += gray * sobelY[ky + 1][kx + 1];
          }
        }
        const magnitude = Math.sqrt(gx * gx + gy * gy);
        const idx = (y * width + x) * 4;
        newData[idx] = magnitude;
        newData[idx + 1] = magnitude;
        newData[idx + 2] = magnitude;
      }
    }
    return newData;
  };

  const applyVignette = (data, width, height, amount) => {
    const centerX = width / 2;
    const centerY = height / 2;
    const maxDist = Math.sqrt(centerX * centerX + centerY * centerY);

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const dx = x - centerX;
        const dy = y - centerY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const vignetteFactor = 1 - (dist / maxDist) * amount;
        
        const idx = (y * width + x) * 4;
        data[idx] *= vignetteFactor;
        data[idx + 1] *= vignetteFactor;
        data[idx + 2] *= vignetteFactor;
      }
    }
  };

  const applyGrain = (data, amount) => {
    for (let i = 0; i < data.length; i += 4) {
      const noise = (Math.random() - 0.5) * amount;
      data[i] += noise;
      data[i + 1] += noise;
      data[i + 2] += noise;
    }
  };

  const applyScanlines = (data, width, height) => {
    for (let y = 0; y < height; y += 2) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        data[idx] *= 0.7;
        data[idx + 1] *= 0.7;
        data[idx + 2] *= 0.7;
      }
    }
  };

  const applyChromaShift = (data, width, height, shift) => {
    const newData = new Uint8ClampedArray(data);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        if (x + shift < width) {
          const shiftIdx = (y * width + (x + shift)) * 4;
          newData[idx] = data[shiftIdx];
        }
        if (x - shift >= 0) {
          const shiftIdx = (y * width + (x - shift)) * 4;
          newData[idx + 2] = data[shiftIdx + 2];
        }
      }
    }
    return newData;
  };

  const findClosestColor = (r, g, b, palette) => {
    let minDist = Infinity;
    let closest = palette[0];
    
    for (const color of palette) {
      const dist = Math.sqrt(
        Math.pow(r - color[0], 2) +
        Math.pow(g - color[1], 2) +
        Math.pow(b - color[2], 2)
      );
      if (dist < minDist) {
        minDist = dist;
        closest = color;
      }
    }
    return closest;
  };

  const applyDithering = (imageData, type, threshold, mode, palette) => {
    const data = imageData.data;
    const width = imageData.width;
    const height = imageData.height;
    const paletteColors = colorPalettes[palette];

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        let r = data[idx];
        let g = data[idx + 1];
        let b = data[idx + 2];

        let gray = (r + g + b) / 3;
        
        if (type === 'bayer2x2') {
          const matrixValue = bayerMatrix2x2[y % 2][x % 2];
          const adjustedThreshold = threshold + (matrixValue * 64) - 128;
          gray = gray > adjustedThreshold ? 255 : 0;
        } else if (type === 'bayer4x4') {
          const matrixValue = bayerMatrix4x4[y % 4][x % 4];
          const adjustedThreshold = threshold + (matrixValue * 16) - 128;
          gray = gray > adjustedThreshold ? 255 : 0;
        } else if (type === 'bayer8x8') {
          const matrixValue = bayerMatrix8x8[y % 8][x % 8];
          const adjustedThreshold = threshold + (matrixValue * 4) - 128;
          gray = gray > adjustedThreshold ? 255 : 0;
        } else if (type === 'floyd') {
          const oldPixel = gray;
          const newPixel = gray > threshold ? 255 : 0;
          const error = oldPixel - newPixel;
          gray = newPixel;
          
          if (x + 1 < width) {
            const i = idx + 4;
            data[i] += error * 7 / 16;
            data[i + 1] += error * 7 / 16;
            data[i + 2] += error * 7 / 16;
          }
          if (y + 1 < height) {
            if (x > 0) {
              const i = ((y + 1) * width + (x - 1)) * 4;
              data[i] += error * 3 / 16;
              data[i + 1] += error * 3 / 16;
              data[i + 2] += error * 3 / 16;
            }
            const i = ((y + 1) * width + x) * 4;
            data[i] += error * 5 / 16;
            data[i + 1] += error * 5 / 16;
            data[i + 2] += error * 5 / 16;
            if (x + 1 < width) {
              const i = ((y + 1) * width + (x + 1)) * 4;
              data[i] += error * 1 / 16;
              data[i + 1] += error * 1 / 16;
              data[i + 2] += error * 1 / 16;
            }
          }
        } else if (type === 'atkinson') {
          const oldPixel = gray;
          const newPixel = gray > threshold ? 255 : 0;
          const error = (oldPixel - newPixel) / 8;
          gray = newPixel;
          
          const offsets = [[1, 0], [2, 0], [-1, 1], [0, 1], [1, 1], [0, 2]];
          for (const [dx, dy] of offsets) {
            if (x + dx >= 0 && x + dx < width && y + dy < height) {
              const i = ((y + dy) * width + (x + dx)) * 4;
              data[i] += error;
              data[i + 1] += error;
              data[i + 2] += error;
            }
          }
        } else if (type === 'sierra') {
          const oldPixel = gray;
          const newPixel = gray > threshold ? 255 : 0;
          const error = oldPixel - newPixel;
          gray = newPixel;
          
          const kernel = [
            [[1, 0], 5/32], [[2, 0], 3/32],
            [[-2, 1], 2/32], [[-1, 1], 4/32], [[0, 1], 5/32], [[1, 1], 4/32], [[2, 1], 2/32],
            [[-1, 2], 2/32], [[0, 2], 3/32], [[1, 2], 2/32]
          ];
          
          for (const [[dx, dy], weight] of kernel) {
            if (x + dx >= 0 && x + dx < width && y + dy < height) {
              const i = ((y + dy) * width + (x + dx)) * 4;
              data[i] += error * weight;
              data[i + 1] += error * weight;
              data[i + 2] += error * weight;
            }
          }
        } else if (type === 'random') {
          const noise = (Math.random() - 0.5) * noiseAmount;
          gray = gray + noise > threshold ? 255 : 0;
        } else if (type === 'halftone') {
          const cellSize = 4;
          const cx = Math.floor(x / cellSize);
          const cy = Math.floor(y / cellSize);
          const cellX = x % cellSize;
          const cellY = y % cellSize;
          const dist = Math.sqrt(Math.pow(cellX - cellSize/2, 2) + Math.pow(cellY - cellSize/2, 2));
          const radius = (gray / 255) * (cellSize / 2);
          gray = dist < radius ? 0 : 255;
        } else if (type === 'crosshatch') {
          const pattern = ((x + y) % 4 < 2) ? 0 : 1;
          gray = (gray / 255 > (pattern + threshold / 255) / 2) ? 255 : 0;
        } else if (type === 'dots') {
          const dotSize = 3;
          const inDot = (x % dotSize === 0) && (y % dotSize === 0);
          gray = inDot && gray > threshold ? 0 : 255;
        }

        if (mode === 'grayscale') {
          if (palette !== 'bw') {
            const closest = findClosestColor(gray, gray, gray, paletteColors);
            data[idx] = closest[0];
            data[idx + 1] = closest[1];
            data[idx + 2] = closest[2];
          } else {
            data[idx] = gray;
            data[idx + 1] = gray;
            data[idx + 2] = gray;
          }
        } else if (mode === 'rgb') {
          r = r > threshold ? 255 : 0;
          g = g > threshold ? 255 : 0;
          b = b > threshold ? 255 : 0;
          if (palette !== 'bw') {
            const closest = findClosestColor(r, g, b, paletteColors);
            data[idx] = closest[0];
            data[idx + 1] = closest[1];
            data[idx + 2] = closest[2];
          } else {
            data[idx] = r;
            data[idx + 1] = g;
            data[idx + 2] = b;
          }
        } else if (mode === 'cyan-magenta') {
          data[idx] = gray > threshold ? 0 : 255;
          data[idx + 1] = gray > threshold ? 255 : 0;
          data[idx + 2] = gray > threshold ? 255 : 255;
        } else if (mode === 'posterize') {
          const levels = posterize;
          r = Math.floor(r / 255 * levels) * (255 / levels);
          g = Math.floor(g / 255 * levels) * (255 / levels);
          b = Math.floor(b / 255 * levels) * (255 / levels);
          if (palette !== 'bw') {
            const closest = findClosestColor(r, g, b, paletteColors);
            data[idx] = closest[0];
            data[idx + 1] = closest[1];
            data[idx + 2] = closest[2];
          } else {
            data[idx] = r;
            data[idx + 1] = g;
            data[idx + 2] = b;
          }
        }
      }
    }
    return imageData;
  };

  const processImage = () => {
    if (!image || !canvasRef.current) return;
    
    setIsProcessing(true);
    setTimeout(() => {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      const img = new Image();
      
      img.onload = () => {
        const maxWidth = 800;
        const scale = Math.min(1, maxWidth / img.width);
        canvas.width = img.width * scale / pixelSize;
        canvas.height = img.height * scale / pixelSize;
        
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        let imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        
        applyColorAdjustments(imageData.data, canvas.width, canvas.height);
        
        if (grain > 0) {
          applyGrain(imageData.data, grain);
        }
        
        if (edgeDetection) {
          imageData.data.set(applyEdgeDetection(imageData.data, canvas.width, canvas.height));
        }
        
        if (chromaShift > 0) {
          imageData.data.set(applyChromaShift(imageData.data, canvas.width, canvas.height, chromaShift));
        }
        
        if (vignette > 0) {
          applyVignette(imageData.data, canvas.width, canvas.height, vignette);
        }
        
        const processed = applyDithering(imageData, ditherType, ditherStrength, colorMode, colorPalette);
        ctx.putImageData(processed, 0, 0);
        
        if (scanlines) {
          applyScanlines(imageData.data, canvas.width, canvas.height);
          ctx.putImageData(imageData, 0, 0);
        }
        
        if (pixelSize > 1) {
          const tempCanvas = document.createElement('canvas');
          tempCanvas.width = canvas.width * pixelSize;
          tempCanvas.height = canvas.height * pixelSize;
          const tempCtx = tempCanvas.getContext('2d');
          tempCtx.imageSmoothingEnabled = false;
          tempCtx.drawImage(canvas, 0, 0, tempCanvas.width, tempCanvas.height);
          canvas.width = tempCanvas.width;
          canvas.height = tempCanvas.height;
          ctx.drawImage(tempCanvas, 0, 0);
        }
        
        setProcessedImage(canvas.toDataURL());
        setIsProcessing(false);
      };
      
      img.src = image;
    }, 100);
  };

  useEffect(() => {
    if (image) {
      processImage();
    }
  }, [image, ditherStrength, ditherType, colorMode, contrast, brightness, saturation, 
      pixelSize, colorPalette, noiseAmount, edgeDetection, posterize, scanlines, 
      chromaShift, vignette, grain, hueShift]);

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => setImage(e.target.result);
      reader.readAsDataURL(file);
    }
  };

  const handleDownload = () => {
    if (!processedImage) return;
    const link = document.createElement('a');
    link.download = 'dithered-image.png';
    link.href = processedImage;
    link.click();
  };

  const handleReset = () => {
    setImage(null);
    setProcessedImage(null);
    setDitherStrength(128);
    setContrast(1);
    setBrightness(0);
    setSaturation(1);
    setPixelSize(1);
    setNoiseAmount(50);
    setEdgeDetection(false);
    setPosterize(2);
    setScanlines(false);
    setChromaShift(0);
    setVignette(0);
    setGrain(0);
    setHueShift(0);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-zinc-950 via-neutral-900 to-stone-950 text-neutral-100">
      <header className="border-b border-neutral-800/50 backdrop-blur-xl bg-black/20 sticky top-0 z-50">
        <div className="max-w-[1800px] mx-auto px-6 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-light tracking-tight mb-1">
                DITHER<span className="font-extralight text-neutral-400">Polka</span>
              </h1>
              <p className="text-xs text-neutral-500 tracking-widest uppercase">Free and Open source provided by ArSid</p>
            </div>
            <Sparkles className="w-7 h-7 text-neutral-400" strokeWidth={1} />
          </div>
        </div>
      </header>

      <div className="max-w-[1800px] mx-auto px-6 py-8">
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-3 space-y-4 max-h-[calc(100vh-180px)] overflow-y-auto pr-2 custom-scrollbar">
            
            {/* Upload */}
            <div className="bg-neutral-900/50 backdrop-blur-sm border border-neutral-800/50 rounded-xl p-5">
              <div className="flex items-center gap-2 mb-4">
                <Upload className="w-4 h-4 text-neutral-400" strokeWidth={1.5} />
                <h3 className="text-xs tracking-widest uppercase text-neutral-400">Upload</h3>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
                id="file-upload"
              />
              <label
                htmlFor="file-upload"
                className="flex items-center justify-center gap-2 w-full py-3 px-4 border border-neutral-700 hover:border-neutral-600 rounded-lg cursor-pointer transition-all duration-300 hover:bg-neutral-800/30"
              >
                <ImageIcon className="w-4 h-4" strokeWidth={1.5} />
                <span className="text-xs tracking-wide">Choose Image</span>
              </label>
            </div>

            {/* Dithering Algorithm */}
            <div className="bg-neutral-900/50 backdrop-blur-sm border border-neutral-800/50 rounded-xl p-5">
              <div className="flex items-center gap-2 mb-4">
                <Grid className="w-4 h-4 text-neutral-400" strokeWidth={1.5} />
                <h3 className="text-xs tracking-widest uppercase text-neutral-400">Algorithm</h3>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { value: 'bayer2x2', label: 'Bayer 2×2' },
                  { value: 'bayer4x4', label: 'Bayer 4×4' },
                  { value: 'bayer8x8', label: 'Bayer 8×8' },
                  { value: 'floyd', label: 'Floyd-S' },
                  { value: 'atkinson', label: 'Atkinson' },
                  { value: 'sierra', label: 'Sierra' },
                  { value: 'random', label: 'Random' },
                  { value: 'halftone', label: 'Halftone' },
                  { value: 'crosshatch', label: 'Crosshatch' },
                  { value: 'dots', label: 'Dots' }
                ].map(({ value, label }) => (
                  <button
                    key={value}
                    onClick={() => setDitherType(value)}
                    className={`py-2 px-3 rounded-lg text-xs transition-all duration-300 ${
                      ditherType === value
                        ? 'bg-neutral-800 border border-neutral-700'
                        : 'bg-transparent border border-neutral-800 hover:border-neutral-700'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Color Palette */}
            <div className="bg-neutral-900/50 backdrop-blur-sm border border-neutral-800/50 rounded-xl p-5">
              <div className="flex items-center gap-2 mb-4">
                <Palette className="w-4 h-4 text-neutral-400" strokeWidth={1.5} />
                <h3 className="text-xs tracking-widest uppercase text-neutral-400">Palette</h3>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { value: 'bw', label: 'B&W' },
                  { value: 'gameboy', label: 'Game Boy' },
                  { value: 'cga', label: 'CGA' },
                  { value: 'commodore64', label: 'C64' },
                  { value: 'vaporwave', label: 'Vaporwave' },
                  { value: 'cyberpunk', label: 'Cyberpunk' },
                  { value: 'sunset', label: 'Sunset' },
                  { value: 'earth', label: 'Earth' },
                  { value: 'ice', label: 'Ice' },
                  { value: 'fire', label: 'Fire' },
                  { value: 'neon', label: 'Neon' },
                  { value: 'pastel', label: 'Pastel' }
                ].map(({ value, label }) => (
                  <button
                    key={value}
                    onClick={() => setColorPalette(value)}
                    className={`py-2 px-3 rounded-lg text-xs transition-all duration-300 ${
                      colorPalette === value
                        ? 'bg-neutral-800 border border-neutral-700'
                        : 'bg-transparent border border-neutral-800 hover:border-neutral-700'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Color Mode */}
            <div className="bg-neutral-900/50 backdrop-blur-sm border border-neutral-800/50 rounded-xl p-5">
              <div className="flex items-center gap-2 mb-4">
                <Waves className="w-4 h-4 text-neutral-400" strokeWidth={1.5} />
                <h3 className="text-xs tracking-widest uppercase text-neutral-400">Mode</h3>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { value: 'grayscale', label: 'Mono' },
                  { value: 'rgb', label: 'RGB' },
                  { value: 'cyan-magenta', label: 'Duotone' },
                  { value: 'posterize', label: 'Posterize' }
                ].map(({ value, label }) => (
                  <button
                    key={value}
                    onClick={() => setColorMode(value)}
                    className={`py-2 px-3 rounded-lg text-xs transition-all duration-300 ${
                      colorMode === value
                        ? 'bg-neutral-800 border border-neutral-700'
                        : 'bg-transparent border border-neutral-800 hover:border-neutral-700'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Effects */}
            <div className="bg-neutral-900/50 backdrop-blur-sm border border-neutral-800/50 rounded-xl p-5">
              <div className="flex items-center gap-2 mb-4">
                <Zap className="w-4 h-4 text-neutral-400" strokeWidth={1.5} />
                <h3 className="text-xs tracking-widest uppercase text-neutral-400">Effects</h3>
              </div>
              <div className="space-y-3">
                <label className="flex items-center justify-between">
                  <span className="text-xs text-neutral-400">Scanlines</span>
                  <input
                    type="checkbox"
                    checked={scanlines}
                    onChange={(e) => setScanlines(e.target.checked)}
                    className="w-4 h-4 accent-neutral-400"
                  />
                </label>
                <label className="flex items-center justify-between">
                  <span className="text-xs text-neutral-400">Edge Detect</span>
                  <input
                    type="checkbox"
                    checked={edgeDetection}
                    onChange={(e) => setEdgeDetection(e.target.checked)}
                    className="w-4 h-4 accent-neutral-400"
                  />
                </label>
              </div>
            </div>

            {/* Adjustments */}
            <div className="bg-neutral-900/50 backdrop-blur-sm border border-neutral-800/50 rounded-xl p-5">
              <div className="flex items-center gap-2 mb-4">
                <Settings className="w-4 h-4 text-neutral-400" strokeWidth={1.5} />
                <h3 className="text-xs tracking-widest uppercase text-neutral-400">Adjustments</h3>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="text-xs text-neutral-500 block mb-2">
                    Threshold: {ditherStrength}
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="255"
                    value={ditherStrength}
                    onChange={(e) => setDitherStrength(Number(e.target.value))}
                    className="w-full h-1 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-neutral-400"
                  />
                </div>
                
                <div>
                  <label className="text-xs text-neutral-500 block mb-2">
                    Brightness: {brightness}
                  </label>
                  <input
                    type="range"
                    min="-100"
                    max="100"
                    value={brightness}
                    onChange={(e) => setBrightness(Number(e.target.value))}
                    className="w-full h-1 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-neutral-400"
                  />
                </div>
                
                <div>
                  <label className="text-xs text-neutral-500 block mb-2">
                    Contrast: {contrast.toFixed(2)}
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="3"
                    step="0.1"
                    value={contrast}
                    onChange={(e) => setContrast(Number(e.target.value))}
                    className="w-full h-1 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-neutral-400"
                  />
                </div>
                
                <div>
                  <label className="text-xs text-neutral-500 block mb-2">
                    Saturation: {saturation.toFixed(2)}
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="2"
                    step="0.1"
                    value={saturation}
                    onChange={(e) => setSaturation(Number(e.target.value))}
                    className="w-full h-1 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-neutral-400"
                  />
                </div>

                <div>
                  <label className="text-xs text-neutral-500 block mb-2">
                    Hue Shift: {hueShift}°
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="360"
                    value={hueShift}
                    onChange={(e) => setHueShift(Number(e.target.value))}
                    className="w-full h-1 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-neutral-400"
                  />
                </div>
                
                <div>
                  <label className="text-xs text-neutral-500 block mb-2">
                    Pixel Size: {pixelSize}x
                  </label>
                  <input
                    type="range"
                    min="1"
                    max="8"
                    value={pixelSize}
                    onChange={(e) => setPixelSize(Number(e.target.value))}
                    className="w-full h-1 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-neutral-400"
                  />
                </div>

                {colorMode === 'posterize' && (
                  <div>
                    <label className="text-xs text-neutral-500 block mb-2">
                      Posterize Levels: {posterize}
                    </label>
                    <input
                      type="range"
                      min="2"
                      max="16"
                      value={posterize}
                      onChange={(e) => setPosterize(Number(e.target.value))}
                      className="w-full h-1 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-neutral-400"
                    />
                  </div>
                )}

                {ditherType === 'random' && (
                  <div>
                    <label className="text-xs text-neutral-500 block mb-2">
                      Noise Amount: {noiseAmount}
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="128"
                      value={noiseAmount}
                      onChange={(e) => setNoiseAmount(Number(e.target.value))}
                      className="w-full h-1 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-neutral-400"
                    />
                  </div>
                )}
                
                <div>
                  <label className="text-xs text-neutral-500 block mb-2">
                    Chroma Shift: {chromaShift}
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="20"
                    value={chromaShift}
                    onChange={(e) => setChromaShift(Number(e.target.value))}
                    className="w-full h-1 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-neutral-400"
                  />
                </div>
                
                <div>
                  <label className="text-xs text-neutral-500 block mb-2">
                    Vignette: {vignette.toFixed(2)}
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={vignette}
                    onChange={(e) => setVignette(Number(e.target.value))}
                    className="w-full h-1 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-neutral-400"
                  />
                </div>
                
                <div>
                  <label className="text-xs text-neutral-500 block mb-2">
                    Film Grain: {grain}
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="50"
                    value={grain}
                    onChange={(e) => setGrain(Number(e.target.value))}
                    className="w-full h-1 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-neutral-400"
                  />
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="bg-neutral-900/50 backdrop-blur-sm border border-neutral-800/50 rounded-xl p-5">
              <div className="flex gap-3">
                <button
                  onClick={handleDownload}
                  disabled={!processedImage}
                  className="flex-1 flex items-center justify-center gap-2 py-3 px-4 bg-neutral-100 text-neutral-900 rounded-lg hover:bg-white transition-all duration-300 disabled:opacity-30 disabled:cursor-not-allowed text-xs font-medium"
                >
                  <Download className="w-4 h-4" strokeWidth={1.5} />
                  Export
                </button>
                <button
                  onClick={handleReset}
                  disabled={!image}
                  className="flex items-center justify-center p-3 border border-neutral-700 hover:border-neutral-600 rounded-lg transition-all duration-300 disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <RefreshCw className="w-4 h-4" strokeWidth={1.5} />
                </button>
              </div>
            </div>
          </div>

          {/* Canvas Area */}
          <div className="lg:col-span-9">
            <div className="bg-neutral-900/50 backdrop-blur-sm border border-neutral-800/50 rounded-xl p-8 min-h-[calc(100vh-180px)] flex items-center justify-center">
              {!image ? (
                <div className="text-center">
                  <div className="w-20 h-20 mx-auto mb-6 rounded-full border-2 border-dashed border-neutral-700 flex items-center justify-center">
                    <Upload className="w-8 h-8 text-neutral-600" strokeWidth={1} />
                  </div>
                  <p className="text-neutral-500 text-sm tracking-wide mb-2">
                    Upload an image to begin
                  </p>
                  <p className="text-neutral-700 text-xs">
                    Supports JPG, PNG, GIF, WebP
                  </p>
                </div>
              ) : (
                <div className="relative w-full flex items-center justify-center">
                  {isProcessing && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/50 backdrop-blur-sm rounded-xl z-10">
                      <div className="text-center">
                        <div className="w-8 h-8 border-2 border-neutral-400 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                        <p className="text-xs text-neutral-400 tracking-wide">Processing...</p>
                      </div>
                    </div>
                  )}
                  <canvas
                    ref={canvasRef}
                    className="max-w-full h-auto rounded-xl shadow-2xl"
                    style={{ imageRendering: 'pixelated' }}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(38, 38, 38, 0.3);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(115, 115, 115, 0.5);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(163, 163, 163, 0.7);
        }
      `}</style>
    </div>
  );
}